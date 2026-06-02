import React, { useEffect, useState } from 'react';
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  serverTimestamp,
  setDoc,
  writeBatch,
} from 'firebase/firestore/lite';
import {
  ArrowDown,
  ArrowUp,
  ChevronDown,
  ChevronUp,
  Factory,
  ImagePlus,
  Loader2,
  Save,
  Trash2,
} from 'lucide-react';
import { db } from '../../services/firebaseDb';
import { invalidatePublicProductionProcessCache } from '../../services/publicContentQueries';
import { useObjectUrls } from '../../hooks/useObjectUrls';
import { useImageCropQueue } from '../../hooks/useImageCropQueue';
import { uploadResponsiveImagesToCloudflareR2 } from '../../utils/imageUpload';
import { extractYoutubeId } from '../../utils/youtube';
import { CONTENT_IMAGE_VARIANTS, type ResponsiveImageVariant } from '../../utils/imageVariants';
import { showAdminToast } from '../ui/AdminToast';

type ProductionProcessImage = {
  id: string;
  imageUrl: string;
  imageVariants?: ResponsiveImageVariant[];
  alt: string;
  caption: string;
  order: number;
};

type ProductionProcessSettings = {
  youtubeUrl: string;
  videoTitle: string;
  intro: string;
};

interface AdminProductionProcessProps {
  openSections: { [key: string]: boolean };
  toggleSection: (section: string) => void;
}

const EMPTY_SETTINGS: ProductionProcessSettings = { youtubeUrl: '', videoTitle: '', intro: '' };

const normalizeOrder = (value: unknown, fallback: number) =>
  typeof value === 'number' && Number.isFinite(value) ? value : fallback;

const sortImages = (items: ProductionProcessImage[]) =>
  [...items].sort((a, b) => a.order - b.order);

const getNextOrder = (items: ProductionProcessImage[]) =>
  items.reduce((maxOrder, item) => Math.max(maxOrder, normalizeOrder(item.order, -1)), -1) + 1;

const getErrorMessage = (error: unknown) =>
  error instanceof Error ? error.message : typeof error === 'string' ? error : 'Bilinmeyen hata';

const readImageVariants = (value: unknown): ResponsiveImageVariant[] =>
  Array.isArray(value)
    ? value.filter((variant): variant is ResponsiveImageVariant => (
        typeof variant?.url === 'string' &&
        typeof variant?.width === 'number' &&
        variant.width > 0
      ))
    : [];

const moveItem = (items: ProductionProcessImage[], fromIndex: number, toIndex: number) => {
  const next = [...items];
  const [item] = next.splice(fromIndex, 1);
  next.splice(toIndex, 0, item);
  return next.map((image, order) => ({ ...image, order }));
};

export default function AdminProductionProcess({ openSections, toggleSection }: AdminProductionProcessProps) {
  const [images, setImages] = useState<ProductionProcessImage[]>([]);
  const [settings, setSettings] = useState<ProductionProcessSettings>(EMPTY_SETTINGS);
  const [settingsDraft, setSettingsDraft] = useState<ProductionProcessSettings>(EMPTY_SETTINGS);
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  // Uretim sureci galerisi 4:5 (dikey) orana kirpilir; secim mevcut listeyi degistirir.
  const galleryCrop = useImageCropQueue({
    aspectRatio: 4 / 5,
    title: 'Fotoğrafı Kırp',
    onComplete: (files) => setSelectedFiles(files),
  });
  const [isLoading, setIsLoading] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [isSavingSettings, setIsSavingSettings] = useState(false);
  const [editingCaptionId, setEditingCaptionId] = useState<string | null>(null);
  const [captionDraft, setCaptionDraft] = useState('');
  const previewUrls = useObjectUrls(selectedFiles);

  const isOpen = openSections.productionProcess;
  const youtubePreviewId = extractYoutubeId(settingsDraft.youtubeUrl);
  const isSettingsDirty =
    settings.youtubeUrl !== settingsDraft.youtubeUrl ||
    settings.videoTitle !== settingsDraft.videoTitle ||
    settings.intro !== settingsDraft.intro;

  const loadData = async () => {
    setIsLoading(true);
    try {
      const [imagesSnapshot, settingsSnapshot] = await Promise.all([
        getDocs(collection(db, 'productionProcessImages')),
        getDoc(doc(db, 'settings', 'productionProcess')),
      ]);

      const items: ProductionProcessImage[] = [];
      let fallbackOrder = 0;

      imagesSnapshot.forEach((docSnap) => {
        const data = docSnap.data();
        items.push({
          id: docSnap.id,
          imageUrl: typeof data.imageUrl === 'string' ? data.imageUrl : '',
          imageVariants: readImageVariants(data.imageVariants),
          alt: typeof data.alt === 'string' ? data.alt : 'İlen Design atolye gorseli',
          caption: typeof data.caption === 'string' ? data.caption : '',
          order: normalizeOrder(data.order, fallbackOrder),
        });
        fallbackOrder += 1;
      });

      setImages(sortImages(items).filter((image) => image.imageUrl));

      const settingsData = settingsSnapshot.exists() ? settingsSnapshot.data() : {};
      const loadedSettings: ProductionProcessSettings = {
        youtubeUrl: typeof settingsData?.youtubeUrl === 'string' ? settingsData.youtubeUrl : '',
        videoTitle: typeof settingsData?.videoTitle === 'string' ? settingsData.videoTitle : '',
        intro: typeof settingsData?.intro === 'string' ? settingsData.intro : '',
      };
      setSettings(loadedSettings);
      setSettingsDraft(loadedSettings);
    } catch (err) {
      showAdminToast('Üretim süreci içeriği yüklenemedi: ' + getErrorMessage(err));
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (!isOpen) return;
    void loadData();
  }, [isOpen]);

  const handleAddImages = async (event: React.FormEvent) => {
    event.preventDefault();
    if (selectedFiles.length === 0 || isUploading) return;

    setIsUploading(true);
    try {
      const startOrder = getNextOrder(images);
      const uploadedImages = await uploadResponsiveImagesToCloudflareR2(
        selectedFiles,
        CONTENT_IMAGE_VARIANTS,
        {
          concurrency: 2,
          nameHintForFile: (_file, index) => `uretim-sureci-${startOrder + index + 1}`,
        }
      );

      await Promise.all(uploadedImages.map((uploaded, index) =>
        addDoc(collection(db, 'productionProcessImages'), {
          imageUrl: uploaded.url,
          imageVariants: uploaded.variants,
          alt: `İlen Design atolye gorseli ${startOrder + index + 1}`,
          caption: '',
          order: startOrder + index,
          isActive: true,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        })
      ));

      setSelectedFiles([]);
      invalidatePublicProductionProcessCache();
      await loadData();
      showAdminToast(`${selectedFiles.length} fotoğraf üretim sürecine eklendi.`);
    } catch (err) {
      showAdminToast('Fotoğraf eklenemedi: ' + getErrorMessage(err));
    } finally {
      setIsUploading(false);
    }
  };

  const handleDeleteImage = async (image: ProductionProcessImage) => {
    if (!window.confirm('Bu atölye fotoğrafını silmek istiyor musunuz?')) return;
    const previousImages = images;
    const nextImages = images
      .filter((item) => item.id !== image.id)
      .map((item, order) => ({ ...item, order }));
    setImages(nextImages);

    try {
      await deleteDoc(doc(db, 'productionProcessImages', image.id));
      const batch = writeBatch(db);
      nextImages.forEach((item) => {
        batch.set(
          doc(db, 'productionProcessImages', item.id),
          { order: item.order, updatedAt: serverTimestamp() },
          { merge: true },
        );
      });
      await batch.commit();
      invalidatePublicProductionProcessCache();
      showAdminToast('Atölye fotoğrafı silindi.');
    } catch (err) {
      setImages(previousImages);
      showAdminToast('Fotoğraf silinemedi: ' + getErrorMessage(err));
    }
  };

  const handleMoveImage = async (index: number, direction: 'up' | 'down') => {
    if ((direction === 'up' && index === 0) || (direction === 'down' && index === images.length - 1)) return;
    const previousImages = images;
    const swapIndex = direction === 'up' ? index - 1 : index + 1;
    const nextImages = moveItem(images, index, swapIndex);
    setImages(nextImages);

    try {
      const batch = writeBatch(db);
      nextImages.forEach((item) => {
        batch.set(
          doc(db, 'productionProcessImages', item.id),
          { order: item.order, updatedAt: serverTimestamp() },
          { merge: true },
        );
      });
      await batch.commit();
      invalidatePublicProductionProcessCache();
    } catch (err) {
      setImages(previousImages);
      showAdminToast('Sıralama güncellenemedi: ' + getErrorMessage(err));
    }
  };

  const startEditingCaption = (image: ProductionProcessImage) => {
    setEditingCaptionId(image.id);
    setCaptionDraft(image.caption || '');
  };

  const cancelEditingCaption = () => {
    setEditingCaptionId(null);
    setCaptionDraft('');
  };

  const saveCaption = async (image: ProductionProcessImage) => {
    const previousImages = images;
    const trimmed = captionDraft.trim().slice(0, 200);
    const nextImages = images.map((item) =>
      item.id === image.id ? { ...item, caption: trimmed } : item,
    );
    setImages(nextImages);
    setEditingCaptionId(null);
    setCaptionDraft('');

    try {
      await setDoc(
        doc(db, 'productionProcessImages', image.id),
        {
          imageUrl: image.imageUrl,
          alt: image.alt,
          order: image.order,
          caption: trimmed,
          updatedAt: serverTimestamp(),
        },
        { merge: true },
      );
      invalidatePublicProductionProcessCache();
      showAdminToast('Açıklama güncellendi.');
    } catch (err) {
      setImages(previousImages);
      showAdminToast('Açıklama kaydedilemedi: ' + getErrorMessage(err));
    }
  };

  const handleSaveSettings = async (event: React.FormEvent) => {
    event.preventDefault();
    if (isSavingSettings) return;

    setIsSavingSettings(true);
    try {
      const payload = {
        youtubeUrl: settingsDraft.youtubeUrl.trim(),
        videoTitle: settingsDraft.videoTitle.trim(),
        intro: settingsDraft.intro.trim(),
        updatedAt: serverTimestamp(),
      };
      await setDoc(doc(db, 'settings', 'productionProcess'), payload);
      const nextSettings: ProductionProcessSettings = {
        youtubeUrl: payload.youtubeUrl,
        videoTitle: payload.videoTitle,
        intro: payload.intro,
      };
      setSettings(nextSettings);
      setSettingsDraft(nextSettings);
      invalidatePublicProductionProcessCache();
      showAdminToast('Üretim süreci ayarları kaydedildi.');
    } catch (err) {
      showAdminToast('Ayarlar kaydedilemedi: ' + getErrorMessage(err));
    } finally {
      setIsSavingSettings(false);
    }
  };

  return (
    <div className="mb-6 overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-sm">
      <button
        type="button"
        onClick={() => toggleSection('productionProcess')}
        className="flex w-full items-center justify-between gap-4 bg-white p-5 text-left transition-colors hover:bg-stone-50"
      >
        <div className="flex min-w-0 items-center gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-800">
            <Factory className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <h2 className="text-lg font-bold text-stone-900">Üretim Sürecimiz</h2>
            <p className="mt-0.5 text-sm text-stone-500">Atölye fotoğraflarını, YouTube videosunu ve giriş yazısını yönetin.</p>
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-3">
          <span className="rounded-full bg-stone-100 px-3 py-1 text-xs font-bold text-stone-600">{images.length} foto</span>
          {isOpen ? <ChevronUp className="h-5 w-5 text-stone-500" /> : <ChevronDown className="h-5 w-5 text-stone-500" />}
        </div>
      </button>

      {isOpen && (
        <div className="space-y-5 border-t border-stone-100 bg-[#F8F6F0] p-4 sm:p-5">
          {/* Settings form */}
          <form onSubmit={handleSaveSettings} className="rounded-2xl border border-stone-200 bg-white p-4 shadow-sm sm:p-5">
            <div className="mb-4">
              <h3 className="text-sm font-bold text-stone-900">Video & Giriş Yazısı</h3>
              <p className="mt-0.5 text-xs text-stone-500">YouTube videosu ve sayfanın üst kısmındaki kısa tanıtım yazısı.</p>
            </div>

            <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-bold uppercase tracking-[0.08em] text-stone-500">YouTube Video URL'si</label>
                <input
                  type="url"
                  value={settingsDraft.youtubeUrl}
                  onChange={(event) => setSettingsDraft((prev) => ({ ...prev, youtubeUrl: event.target.value }))}
                  placeholder="https://www.youtube.com/watch?v=..."
                  className="w-full rounded-lg border border-stone-200 bg-white px-3 py-2 text-sm text-stone-800 focus:border-[#D4AF37] focus:outline-none focus:ring-2 focus:ring-[#D4AF37]/20"
                />
                <p className="mt-1 text-[11px] text-stone-500">
                  {youtubePreviewId
                    ? `Algilanan video ID: ${youtubePreviewId}`
                    : 'Bos birakilirsa video bolumu sayfada gosterilmez.'}
                </p>
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold uppercase tracking-[0.08em] text-stone-500">Video Başlığı (opsiyonel)</label>
                <input
                  type="text"
                  value={settingsDraft.videoTitle}
                  onChange={(event) => setSettingsDraft((prev) => ({ ...prev, videoTitle: event.target.value }))}
                  placeholder="Sürecimize Bir Bakış"
                  maxLength={200}
                  className="w-full rounded-lg border border-stone-200 bg-white px-3 py-2 text-sm text-stone-800 focus:border-[#D4AF37] focus:outline-none focus:ring-2 focus:ring-[#D4AF37]/20"
                />
              </div>
              <div className="lg:col-span-2">
                <label className="mb-1 block text-xs font-bold uppercase tracking-[0.08em] text-stone-500">Giriş Yazısı (opsiyonel)</label>
                <textarea
                  value={settingsDraft.intro}
                  onChange={(event) => setSettingsDraft((prev) => ({ ...prev, intro: event.target.value }))}
                  rows={3}
                  maxLength={2000}
                  placeholder="Sayfanın üst kısmında gösterilecek kısa tanıtım metni..."
                  className="w-full rounded-lg border border-stone-200 bg-white px-3 py-2 text-sm leading-relaxed text-stone-800 focus:border-[#D4AF37] focus:outline-none focus:ring-2 focus:ring-[#D4AF37]/20"
                />
                <p className="mt-1 text-[11px] text-stone-500">{settingsDraft.intro.length}/2000 karakter — boş bırakılırsa varsayılan metin gösterilir.</p>
              </div>
            </div>

            <div className="mt-4 flex items-center justify-end gap-3">
              <button
                type="submit"
                disabled={isSavingSettings || !isSettingsDirty}
                className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-[#0A261D] px-5 text-sm font-bold text-white transition-colors hover:bg-[#D4AF37] hover:text-[#0A261D] disabled:cursor-not-allowed disabled:opacity-50"
              >
                {isSavingSettings ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                {isSavingSettings ? 'Kaydediliyor...' : 'Ayarları Kaydet'}
              </button>
            </div>
          </form>

          {/* Photo manager */}
          <div className="grid grid-cols-1 gap-4 xl:grid-cols-[320px_minmax(0,1fr)]">
            <form onSubmit={handleAddImages} className="rounded-2xl border border-stone-200 bg-white p-4 shadow-sm">
              <div className="mb-4 flex items-center justify-between gap-3">
                <div>
                  <h3 className="text-sm font-bold text-stone-900">Yeni Fotoğraf Ekle</h3>
                  <p className="mt-0.5 text-xs text-stone-500">Birden fazla atölye fotoğrafını tek seferde yükleyin.</p>
                </div>
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#D4AF37]/15 text-[#0A261D]">
                  <ImagePlus className="h-4 w-4" />
                </div>
              </div>

              <div className="space-y-3">
                <div>
                  <label className="mb-1 block text-xs font-bold uppercase tracking-[0.08em] text-stone-500">Fotoğraflar</label>
                  <input
                    type="file"
                    accept="image/*"
                    multiple
                    onChange={(event) => { galleryCrop.enqueueFiles(event.target.files); event.target.value = ''; }}
                    className="block w-full text-xs text-stone-500 file:mr-3 file:rounded-lg file:border-0 file:bg-stone-100 file:px-3 file:py-2 file:text-xs file:font-bold file:text-stone-700"
                  />
                  {galleryCrop.modal}
                  <div className="mt-2 rounded-lg border border-amber-200 bg-amber-50/60 px-3 py-2 text-[11px] leading-relaxed text-stone-600">
                    <div className="mb-1 font-bold uppercase tracking-wider text-stone-700">Önerilen ölçüler</div>
                    <ul className="list-disc space-y-0.5 pl-4">
                      <li><span className="font-semibold">Oran:</span> 4:5 (dikey) — galeri kareleri bu çerçevede gösterilir.</li>
                      <li><span className="font-semibold">Çözünürlük:</span> en az 1200 × 1500 px.</li>
                      <li><span className="font-semibold">Format:</span> JPG / WebP, dosya başı maks. 2 MB.</li>
                      <li><span className="font-semibold">Açıklama:</span> her fotoğraf altında kısa bir açıklama yazabilirsiniz (opsiyonel).</li>
                    </ul>
                  </div>
                </div>

                {previewUrls.length > 0 && (
                  <div className="grid grid-cols-4 gap-2">
                    {previewUrls.slice(0, 8).map((url, index) => (
                      <div key={`${url}-${index}`} className="aspect-square overflow-hidden rounded-lg border border-stone-200 bg-stone-100">
                        <img src={url} alt="" className="h-full w-full object-cover" />
                      </div>
                    ))}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={isUploading || selectedFiles.length === 0}
                  className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-xl bg-[#0A261D] px-4 text-sm font-bold text-white transition-colors hover:bg-[#D4AF37] hover:text-[#0A261D] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {isUploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <ImagePlus className="h-4 w-4" />}
                  {isUploading ? 'Yükleniyor...' : 'Fotoğrafları Ekle'}
                </button>
              </div>
            </form>

            <div className="overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-sm">
              <div className="flex items-center justify-between gap-3 border-b border-stone-100 px-4 py-3">
                <div>
                  <h3 className="text-sm font-bold text-stone-900">Fotoğraf Sırası</h3>
                  <p className="mt-0.5 text-xs text-stone-500">Galeride bu sırayla görüntülenir.</p>
                </div>
                <span className="rounded-full bg-[#0A261D]/10 px-2.5 py-1 text-xs font-bold text-[#0A261D]">{images.length}</span>
              </div>

              <div className="grid grid-cols-2 gap-3 p-3 sm:grid-cols-3 lg:grid-cols-3 2xl:grid-cols-4">
                {isLoading ? (
                  <div className="col-span-full flex min-h-[160px] items-center justify-center rounded-xl border border-dashed border-stone-300 bg-stone-50 text-sm font-bold text-stone-400">
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Yükleniyor...
                  </div>
                ) : images.length === 0 ? (
                  <div className="col-span-full flex min-h-[160px] items-center justify-center rounded-xl border border-dashed border-stone-300 bg-stone-50 px-4 text-center text-sm font-bold text-stone-400">
                    Henüz atölye fotoğrafı eklenmedi.
                  </div>
                ) : (
                  images.map((image, index) => (
                    <div key={image.id} className="overflow-hidden rounded-xl border border-stone-200 bg-white shadow-sm">
                      <div className="relative aspect-[4/5] bg-stone-100">
                        <img src={image.imageUrl} alt={image.alt} className="h-full w-full object-cover" />
                        <span className="absolute left-2 top-2 rounded-full bg-black/55 px-2 py-0.5 text-[11px] font-bold text-white backdrop-blur-sm">#{index + 1}</span>
                      </div>

                      <div className="space-y-2 p-2">
                        {editingCaptionId === image.id ? (
                          <div className="space-y-1.5">
                            <textarea
                              value={captionDraft}
                              onChange={(event) => setCaptionDraft(event.target.value)}
                              rows={2}
                              maxLength={200}
                              placeholder="Kısa açıklama..."
                              className="w-full rounded-lg border border-stone-200 bg-white px-2 py-1.5 text-[11px] leading-snug text-stone-800 focus:border-[#D4AF37] focus:outline-none"
                            />
                            <div className="flex gap-1.5">
                              <button
                                type="button"
                                onClick={() => saveCaption(image)}
                                className="inline-flex h-7 flex-1 items-center justify-center rounded-md bg-[#0A261D] text-[11px] font-bold text-white hover:bg-[#D4AF37] hover:text-[#0A261D]"
                              >
                                Kaydet
                              </button>
                              <button
                                type="button"
                                onClick={cancelEditingCaption}
                                className="inline-flex h-7 flex-1 items-center justify-center rounded-md border border-stone-200 text-[11px] font-bold text-stone-600 hover:bg-stone-50"
                              >
                                Vazgeç
                              </button>
                            </div>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => startEditingCaption(image)}
                            className="block w-full rounded-md border border-dashed border-stone-200 px-2 py-1.5 text-left text-[11px] leading-snug text-stone-600 transition-colors hover:border-[#D4AF37]/60 hover:bg-stone-50"
                          >
                            {image.caption || <span className="italic text-stone-400">+ Açıklama ekle</span>}
                          </button>
                        )}

                        <div className="grid grid-cols-3 gap-1.5">
                          <button
                            type="button"
                            disabled={index === 0}
                            onClick={() => handleMoveImage(index, 'up')}
                            className="inline-flex h-8 items-center justify-center rounded-lg border border-stone-200 text-stone-500 transition-colors hover:bg-stone-50 disabled:cursor-not-allowed disabled:opacity-30"
                            aria-label="Yukarı taşı"
                          >
                            <ArrowUp className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            disabled={index === images.length - 1}
                            onClick={() => handleMoveImage(index, 'down')}
                            className="inline-flex h-8 items-center justify-center rounded-lg border border-stone-200 text-stone-500 transition-colors hover:bg-stone-50 disabled:cursor-not-allowed disabled:opacity-30"
                            aria-label="Aşağı taşı"
                          >
                            <ArrowDown className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteImage(image)}
                            className="inline-flex h-8 items-center justify-center rounded-lg bg-red-50 text-red-600 transition-colors hover:bg-red-100"
                            aria-label="Sil"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
