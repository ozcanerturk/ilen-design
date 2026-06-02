import React, { useEffect, useState } from 'react';
import { addDoc, collection, deleteDoc, doc, getDocs, serverTimestamp, writeBatch } from 'firebase/firestore/lite';
import { ArrowDown, ArrowUp, ChevronDown, ChevronUp, ImagePlus, Images, Loader2, Trash2 } from 'lucide-react';
import { db } from '../../services/firebaseDb';
import { invalidatePublicAboutImagesCache } from '../../services/publicContentQueries';
import { useObjectUrls } from '../../hooks/useObjectUrls';
import { useImageCropQueue } from '../../hooks/useImageCropQueue';
import { uploadResponsiveImagesToCloudflareR2 } from '../../utils/imageUpload';
import { CONTENT_IMAGE_VARIANTS, type ResponsiveImageVariant } from '../../utils/imageVariants';
import { showAdminToast } from '../ui/AdminToast';

type AboutImage = {
  id: string;
  imageUrl: string;
  imageVariants?: ResponsiveImageVariant[];
  alt: string;
  order: number;
};

interface AdminAboutProps {
  openSections: { [key: string]: boolean };
  toggleSection: (section: string) => void;
}

const normalizeOrder = (value: unknown, fallback: number) =>
  typeof value === 'number' && Number.isFinite(value) ? value : fallback;

const sortAboutImages = (items: AboutImage[]) =>
  [...items].sort((a, b) => a.order - b.order);

const getNextOrder = (items: AboutImage[]) =>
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

const moveItem = (items: AboutImage[], fromIndex: number, toIndex: number) => {
  const nextItems = [...items];
  const [item] = nextItems.splice(fromIndex, 1);
  nextItems.splice(toIndex, 0, item);
  return nextItems.map((aboutImage, order) => ({ ...aboutImage, order }));
};

export default function AdminAbout({ openSections, toggleSection }: AdminAboutProps) {
  const [aboutImages, setAboutImages] = useState<AboutImage[]>([]);
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  // Hakkimizda galerisi 4:5 (dikey portre) orana kirpilir; secim mevcut listeyi degistirir.
  const galleryCrop = useImageCropQueue({
    aspectRatio: 4 / 5,
    title: 'Görseli Kırp',
    onComplete: (files) => setSelectedFiles(files),
  });
  const [isLoading, setIsLoading] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const previewUrls = useObjectUrls(selectedFiles);

  const loadAboutImages = async () => {
    setIsLoading(true);
    try {
      const snapshot = await getDocs(collection(db, 'aboutImages'));
      const items: AboutImage[] = [];
      let fallbackOrder = 0;

      snapshot.forEach((docSnap) => {
        const data = docSnap.data();
        items.push({
          id: docSnap.id,
          imageUrl: typeof data.imageUrl === 'string' ? data.imageUrl : '',
          imageVariants: readImageVariants(data.imageVariants),
          alt: typeof data.alt === 'string' ? data.alt : 'İlen Design hakkımızda görseli',
          order: normalizeOrder(data.order, fallbackOrder),
        });
        fallbackOrder += 1;
      });

      setAboutImages(sortAboutImages(items).filter((image) => image.imageUrl));
    } catch (err) {
      showAdminToast('Hakkımızda görselleri yüklenemedi: ' + getErrorMessage(err));
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    void loadAboutImages();
  }, []);

  const handleAddImages = async (event: React.FormEvent) => {
    event.preventDefault();
    if (selectedFiles.length === 0 || isUploading) return;

    setIsUploading(true);
    try {
      const startOrder = getNextOrder(aboutImages);
      const uploadedImages = await uploadResponsiveImagesToCloudflareR2(
        selectedFiles,
        CONTENT_IMAGE_VARIANTS,
        {
          concurrency: 2,
          nameHintForFile: (_file, index) => `hakkimizda-${startOrder + index + 1}`,
        }
      );

      await Promise.all(uploadedImages.map((uploaded, index) =>
        addDoc(collection(db, 'aboutImages'), {
          imageUrl: uploaded.url,
          imageVariants: uploaded.variants,
          alt: `İlen Design hakkımızda görseli ${startOrder + index + 1}`,
          order: startOrder + index,
          isActive: true,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        })
      ));

      setSelectedFiles([]);
      invalidatePublicAboutImagesCache();
      await loadAboutImages();
      showAdminToast(`${selectedFiles.length} görsel Hakkımızda sayfasına eklendi.`);
    } catch (err) {
      showAdminToast('Görsel eklenemedi: ' + getErrorMessage(err));
    } finally {
      setIsUploading(false);
    }
  };

  const handleDeleteImage = async (image: AboutImage) => {
    if (!window.confirm('Bu Hakkımızda görselini silmek istiyor musunuz?')) return;
    const previousImages = aboutImages;
    const nextImages = aboutImages.filter((item) => item.id !== image.id).map((item, order) => ({ ...item, order }));
    setAboutImages(nextImages);

    try {
      await deleteDoc(doc(db, 'aboutImages', image.id));
      const batch = writeBatch(db);
      nextImages.forEach((item) => {
        batch.set(doc(db, 'aboutImages', item.id), { order: item.order, updatedAt: serverTimestamp() }, { merge: true });
      });
      await batch.commit();
      invalidatePublicAboutImagesCache();
      showAdminToast('Hakkımızda görseli silindi.');
    } catch (err) {
      setAboutImages(previousImages);
      showAdminToast('Görsel silinemedi: ' + getErrorMessage(err));
    }
  };

  const handleMoveImage = async (index: number, direction: 'up' | 'down') => {
    if ((direction === 'up' && index === 0) || (direction === 'down' && index === aboutImages.length - 1)) return;
    const previousImages = aboutImages;
    const swapIndex = direction === 'up' ? index - 1 : index + 1;
    const nextImages = moveItem(aboutImages, index, swapIndex);
    setAboutImages(nextImages);

    try {
      const batch = writeBatch(db);
      nextImages.forEach((item) => {
        batch.set(doc(db, 'aboutImages', item.id), { order: item.order, updatedAt: serverTimestamp() }, { merge: true });
      });
      await batch.commit();
      invalidatePublicAboutImagesCache();
    } catch (err) {
      setAboutImages(previousImages);
      showAdminToast('Sıralama güncellenemedi: ' + getErrorMessage(err));
    }
  };

  return (
    <div className="mb-6 overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-sm">
      <button
        type="button"
        onClick={() => toggleSection('about')}
        className="flex w-full items-center justify-between gap-4 bg-white p-5 text-left transition-colors hover:bg-stone-50"
      >
        <div className="flex min-w-0 items-center gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#0A261D]/10 text-[#0A261D]">
            <Images className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <h2 className="text-lg font-bold text-stone-900">Hakkımızda Yönetimi</h2>
            <p className="mt-0.5 text-sm text-stone-500">Hakkımızda sayfasındaki görselleri ekleyin, silin ve sıralayın.</p>
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-3">
          <span className="rounded-full bg-stone-100 px-3 py-1 text-xs font-bold text-stone-600">{aboutImages.length} görsel</span>
          {openSections.about ? <ChevronUp className="h-5 w-5 text-stone-500" /> : <ChevronDown className="h-5 w-5 text-stone-500" />}
        </div>
      </button>

      {openSections.about && (
        <div className="border-t border-stone-100 bg-[#F8F6F0] p-4 sm:p-5">
          <div className="grid grid-cols-1 gap-4 xl:grid-cols-[320px_minmax(0,1fr)]">
            <form onSubmit={handleAddImages} className="rounded-2xl border border-stone-200 bg-white p-4 shadow-sm">
              <div className="mb-4 flex items-center justify-between gap-3">
                <div>
                  <h3 className="text-sm font-bold text-stone-900">Yeni Görsel Ekle</h3>
                  <p className="mt-0.5 text-xs text-stone-500">Birden fazla görseli tek seferde yükleyebilirsiniz.</p>
                </div>
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#D4AF37]/15 text-[#0A261D]">
                  <ImagePlus className="h-4 w-4" />
                </div>
              </div>

              <div className="space-y-3">
                <div>
                  <label className="mb-1 block text-xs font-bold uppercase tracking-[0.08em] text-stone-500">Görseller</label>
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
                    <ul className="list-disc pl-4 space-y-0.5">
                      <li><span className="font-semibold">Oran:</span> 4:5 (dikey portre) — hakkımızda kartları bu çerçevede gösterilir.</li>
                      <li><span className="font-semibold">Çözünürlük:</span> en az 1200 × 1500 px, ideal 1600 × 2000 px.</li>
                      <li><span className="font-semibold">Format:</span> JPG / WebP, dosya başı maks. 2 MB.</li>
                      <li><span className="font-semibold">İpucu:</span> ilk yüklenen görsel ana büyük görsel olarak kullanılır; sıralamayı aşağıdan değiştirebilirsiniz.</li>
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
                  {isUploading ? 'Yükleniyor...' : 'Görselleri Ekle'}
                </button>
              </div>
            </form>

            <div className="overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-sm">
              <div className="flex items-center justify-between gap-3 border-b border-stone-100 px-4 py-3">
                <div>
                  <h3 className="text-sm font-bold text-stone-900">Görsel Sırası</h3>
                  <p className="mt-0.5 text-xs text-stone-500">İlk görsel ana büyük görsel olarak kullanılır.</p>
                </div>
                <span className="rounded-full bg-[#0A261D]/10 px-2.5 py-1 text-xs font-bold text-[#0A261D]">{aboutImages.length}</span>
              </div>

              <div className="grid grid-cols-2 gap-3 p-3 sm:grid-cols-3 lg:grid-cols-4 2xl:grid-cols-5">
                {isLoading ? (
                  <div className="col-span-full flex min-h-[160px] items-center justify-center rounded-xl border border-dashed border-stone-300 bg-stone-50 text-sm font-bold text-stone-400">
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Yükleniyor...
                  </div>
                ) : aboutImages.length === 0 ? (
                  <div className="col-span-full flex min-h-[160px] items-center justify-center rounded-xl border border-dashed border-stone-300 bg-stone-50 px-4 text-center text-sm font-bold text-stone-400">
                    Henüz görsel eklenmedi. Sayfada varsayılan görsel gösterilir.
                  </div>
                ) : (
                  aboutImages.map((image, index) => (
                    <div key={image.id} className="overflow-hidden rounded-xl border border-stone-200 bg-white shadow-sm">
                      <div className="relative aspect-[4/5] bg-stone-100">
                        <img src={image.imageUrl} alt={image.alt} className="h-full w-full object-cover" />
                        <span className="absolute left-2 top-2 rounded-full bg-black/55 px-2 py-0.5 text-[11px] font-bold text-white backdrop-blur-sm">#{index + 1}</span>
                      </div>

                      <div className="grid grid-cols-3 gap-1.5 p-2">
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
                          disabled={index === aboutImages.length - 1}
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
