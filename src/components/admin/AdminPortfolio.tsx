import React, { useState, useEffect } from 'react';
import { db } from '../../services/firebaseDb';
import { collection, getDocs, deleteDoc, doc, setDoc, addDoc, serverTimestamp, writeBatch } from 'firebase/firestore/lite';
import { Plus, Trash2, Image as ImageIcon, X, ChevronDown, ChevronUp, BriefcaseBusiness, GripVertical, Pencil, Images, PlayCircle } from 'lucide-react';
import { uploadResponsiveImageToCloudflareR2, uploadResponsiveImagesToCloudflareR2 } from '../../utils/imageUpload';
import { CONTENT_IMAGE_VARIANTS, type ResponsiveImageVariant } from '../../utils/imageVariants';
import { extractYoutubeId } from '../../utils/youtube';
import { useObjectUrl, useObjectUrls } from '../../hooks/useObjectUrls';
import { useImageCropQueue } from '../../hooks/useImageCropQueue';
import { invalidatePublicPortfolioCache } from '../../services/publicContentQueries';
import { showAdminToast } from '../ui/AdminToast';

interface PortfolioImage {
  id: string;
  imageUrl: string;
  imageVariants?: ResponsiveImageVariant[];
  gallery?: string[];
  galleryImageVariants?: Record<string, ResponsiveImageVariant[]>;
  projectName?: string;
  category?: string;
  location?: string;
  year?: string;
  description?: string;
  caption?: string;
  order?: number;
  youtubeUrl?: string;
}

interface AdminPortfolioProps {
  openSections: { [key: string]: boolean };
  toggleSection: (section: string) => void;
}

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

const readGalleryImageVariants = (value: unknown): Record<string, ResponsiveImageVariant[]> => {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return {};

  return Object.fromEntries(
    Object.entries(value as Record<string, unknown>)
      .map(([url, variants]) => [url, readImageVariants(variants)] as const)
      .filter(([url, variants]) => url.trim().length > 0 && variants.length > 0)
  );
};

export default function AdminPortfolio({
  openSections,
  toggleSection,
}: AdminPortfolioProps) {
  const [draggedPortfolioIdx, setDraggedPortfolioIdx] = useState<number | null>(null);

  const handleDragStart = (e: React.DragEvent, idx: number) => {
    e.dataTransfer.setData('text/plain', idx.toString());
    setDraggedPortfolioIdx(idx);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
  };

  const handleDropItem = async (e: React.DragEvent, dropIdx: number) => {
    e.preventDefault();
    const draggedIdxStr = e.dataTransfer.getData('text/plain');
    if (!draggedIdxStr) return;
    const draggedIdx = parseInt(draggedIdxStr, 10);
    if (draggedIdx === dropIdx) {
      setDraggedPortfolioIdx(null);
      return;
    }

    setDraggedPortfolioIdx(null);
    const newList = [...portfolioImages];
    const item = newList.splice(draggedIdx, 1)[0];
    newList.splice(dropIdx, 0, item);
    const updatedList = newList.map((b, i) => ({ ...b, order: i }));
    setPortfolioImages(updatedList);
    try {
      const batch = writeBatch(db);
      updatedList.forEach((item, index) => {
        batch.set(doc(db, 'portfolio', item.id), { order: index }, { merge: true });
      });
      await batch.commit();
      invalidatePublicPortfolioCache();
    } catch (err: unknown) { showAdminToast('Sıralama güncellenemedi: ' + getErrorMessage(err)); }
  };
  const [portfolioImages, setPortfolioImages] = useState<PortfolioImage[]>([]);
  const [editingPortfolioId, setEditingPortfolioId] = useState<string | null>(null);
  const [portfolioFormData, setPortfolioFormData] = useState({
    imageUrl: '', imageVariants: [] as ResponsiveImageVariant[], gallery: [] as string[], galleryImageVariants: {} as Record<string, ResponsiveImageVariant[]>, projectName: '', category: '',
    location: '', year: '', youtubeUrl: '', description: ''
  });
  const [portfolioImageFile, setPortfolioImageFile] = useState<File | null>(null);
  const [portfolioGalleryFiles, setPortfolioGalleryFiles] = useState<File[]>([]);
  const [portfolioUploading, setPortfolioUploading] = useState(false);
  const portfolioImagePreviewUrl = useObjectUrl(portfolioImageFile);
  const portfolioGalleryPreviewUrls = useObjectUrls(portfolioGalleryFiles);
  // Portfolyo gorselleri 4:5 (dikey portre) orana kirpilir (Portfolio.tsx aspect-[4/5]).
  const portfolioImageCrop = useImageCropQueue({
    aspectRatio: 4 / 5,
    title: 'Ana Görseli Kırp',
    onComplete: (files) => {
      if (files[0]) setPortfolioImageFile(files[0]);
    },
  });
  const portfolioGalleryCrop = useImageCropQueue({
    aspectRatio: 4 / 5,
    title: 'Galeri Görselini Kırp',
    onComplete: (files) => setPortfolioGalleryFiles((prev) => [...prev, ...files]),
  });
  const portfolioMainPreview = portfolioImagePreviewUrl || portfolioFormData.imageUrl;
  const portfolioPreviewYoutubeId = extractYoutubeId(portfolioFormData.youtubeUrl || '');
  const portfolioPreviewCount = (portfolioFormData.gallery?.length || 0) + portfolioGalleryFiles.length + (portfolioMainPreview ? 1 : 0);

  const loadPortfolio = async () => {
    try {
      const snapshot = await getDocs(collection(db, 'portfolio'));
      const imgs: PortfolioImage[] = [];
      snapshot.forEach(d => {
        const data = d.data();
        imgs.push({
          id: d.id,
          imageUrl: data.imageUrl,
          imageVariants: readImageVariants(data.imageVariants),
          gallery: Array.isArray(data.gallery) ? data.gallery.filter((item): item is string => typeof item === 'string') : [],
          galleryImageVariants: readGalleryImageVariants(data.galleryImageVariants),
          projectName: data.projectName || '',
          category: data.category || '',
          location: data.location || '',
          year: data.year || '',
          description: data.description || '',
          caption: data.caption || '',
          youtubeUrl: data.youtubeUrl || '',
          order: data.order ?? 9999,
        });
      });
      imgs.sort((a, b) => (a.order ?? 9999) - (b.order ?? 9999));
      setPortfolioImages(imgs);
    } catch (err) { console.error("Portfolio yüklenemedi:", err); }
  };

  useEffect(() => { loadPortfolio(); }, []);

  const handleSavePortfolio = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingPortfolioId) return;
    setPortfolioUploading(true);
    try {
      let finalImageUrl = portfolioFormData.imageUrl;
      let finalImageVariants = portfolioFormData.imageVariants || [];
      const finalGalleryImageVariants = { ...(portfolioFormData.galleryImageVariants || {}) };
      if (portfolioImageFile) {
        const uploadedImage = await uploadResponsiveImageToCloudflareR2(
          portfolioImageFile,
          CONTENT_IMAGE_VARIANTS,
          { nameHint: portfolioFormData.projectName || portfolioFormData.category || 'portfolyo' }
        );
        finalImageUrl = uploadedImage.url;
        finalImageVariants = uploadedImage.variants;
      }

      const finalGalleryUrls = [...(portfolioFormData.gallery || [])];
      if (portfolioGalleryFiles.length > 0) {
        const uploadedGallery = await uploadResponsiveImagesToCloudflareR2(
          portfolioGalleryFiles,
          CONTENT_IMAGE_VARIANTS,
          {
            concurrency: 2,
            nameHintForFile: (_file, index) =>
              `${portfolioFormData.projectName || portfolioFormData.category || 'portfolyo'}-galeri-${finalGalleryUrls.length + index + 1}`,
          }
        );
        uploadedGallery.forEach((uploaded) => {
          finalGalleryUrls.push(uploaded.url);
          if (uploaded.variants.length > 0) {
            finalGalleryImageVariants[uploaded.url] = uploaded.variants;
          }
        });
      }

      if (!finalImageUrl && !portfolioFormData.youtubeUrl) {
        throw new Error("Lütfen bir ana görsel seçin veya YouTube linki girin.");
      }

      const updateData = {
        projectName: portfolioFormData.projectName.trim(),
        category: portfolioFormData.category.trim(),
        caption: '',
        location: portfolioFormData.location.trim(),
        year: portfolioFormData.year.trim(),
        youtubeUrl: portfolioFormData.youtubeUrl.trim(),
        description: portfolioFormData.description.trim(),
        imageUrl: finalImageUrl || "",
        imageVariants: finalImageVariants,
        gallery: finalGalleryUrls,
        galleryImageVariants: Object.fromEntries(
          finalGalleryUrls
            .map((url) => [url, finalGalleryImageVariants[url]] as const)
            .filter(([, variants]) => Array.isArray(variants) && variants.length > 0)
        ),
        updatedAt: serverTimestamp()
      };

      if (editingPortfolioId === 'new') {
        const order = portfolioImages.length > 0
          ? Math.max(...portfolioImages.map(i => i.order ?? 0)) + 1
          : 0;
        await addDoc(collection(db, 'portfolio'), { ...updateData, order, createdAt: serverTimestamp() });
      } else {
        await setDoc(doc(db, 'portfolio', editingPortfolioId), updateData, { merge: true });
      }

      setEditingPortfolioId(null);
      setPortfolioImageFile(null);
      setPortfolioGalleryFiles([]);
      invalidatePublicPortfolioCache();
      await loadPortfolio();
      showAdminToast("Çalışma başarıyla kaydedildi!");
    } catch (err: unknown) {
      showAdminToast("Kaydedilemedi: " + getErrorMessage(err));
    } finally {
      setPortfolioUploading(false);
    }
  };

  const handlePortfolioDelete = async (id: string) => {
    if (confirm("Bu çalışmayı silmek istediğinize emin misiniz?")) {
      try {
        await deleteDoc(doc(db, 'portfolio', id));
        invalidatePublicPortfolioCache();
        loadPortfolio();
      } catch (err: unknown) {
        showAdminToast("Silinemedi: " + getErrorMessage(err));
      }
    }
  };

  const handlePortfolioReorder = async (index: number, direction: 'up' | 'down') => {
    if ((direction === 'up' && index === 0) || (direction === 'down' && index === portfolioImages.length - 1)) return;
    const swapIndex = direction === 'up' ? index - 1 : index + 1;
    const previousImages = portfolioImages;
    const nextImages = [...portfolioImages];
    const [item] = nextImages.splice(index, 1);
    nextImages.splice(swapIndex, 0, item);
    const updatedImages = nextImages.map((image, order) => ({ ...image, order }));
    setPortfolioImages(updatedImages);

    try {
      const batch = writeBatch(db);
      let writeCount = 0;
      updatedImages.forEach((image) => {
        const previousImage = previousImages.find((previous) => previous.id === image.id);
        if (previousImage?.order !== image.order) {
          batch.set(doc(db, 'portfolio', image.id), { order: image.order }, { merge: true });
          writeCount += 1;
        }
      });
      if (writeCount > 0) await batch.commit();
      invalidatePublicPortfolioCache();
    } catch (err: unknown) {
      setPortfolioImages(previousImages);
      showAdminToast('Sıralama güncellenemedi: ' + getErrorMessage(err));
    }
  };

  return (
    <div className="mb-6 overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-sm">
      <button
        onClick={() => toggleSection('portfolio')}
        className="flex w-full items-center justify-between gap-4 bg-white p-5 text-left transition-colors hover:bg-stone-50"
      >
        <div className="flex min-w-0 items-center gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#0A261D]/10 text-[#0A261D]">
            <BriefcaseBusiness className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <h2 className="text-lg font-bold text-stone-900">Portfolyo Yönetimi</h2>
            <p className="mt-0.5 text-sm text-stone-500">Pinterest tarzı portfolyo akışı için görsel, video ve galeri içeriklerini yönetin.</p>
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-3">
          <span className="rounded-full bg-stone-100 px-3 py-1 text-xs font-bold text-stone-600">{portfolioImages.length} proje</span>
          {openSections.portfolio ? <ChevronUp className="h-5 w-5 text-stone-500" /> : <ChevronDown className="h-5 w-5 text-stone-500" />}
        </div>
      </button>

      {openSections.portfolio && (
        <div className="border-t border-stone-100 bg-[#F8F6F0] p-4 sm:p-5">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-stone-200 bg-white px-4 py-3 shadow-sm">
            <div>
              <h3 className="text-sm font-bold text-stone-900">Portfolyo Akışı</h3>
              <p className="mt-0.5 text-xs text-stone-500">Kartlar sitede Pinterest benzeri değişken yükseklikli akışta görünür.</p>
            </div>
            <button
              onClick={() => {
                setEditingPortfolioId('new');
                setPortfolioFormData({ imageUrl: '', imageVariants: [], gallery: [], galleryImageVariants: {}, projectName: '', category: '', location: '', year: '', youtubeUrl: '', description: '' });
                setPortfolioImageFile(null);
              }}
              className="inline-flex h-10 items-center gap-2 rounded-xl bg-[#0A261D] px-4 text-sm font-bold text-white transition-colors hover:bg-[#D4AF37] hover:text-[#0A261D]"
            >
              <Plus className="h-4 w-4" />
              Yeni Portfolyo
            </button>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {portfolioImages.length === 0 ? (
              <div className="flex min-h-[120px] items-center justify-center rounded-2xl border border-dashed border-stone-300 bg-white px-4 text-center text-sm font-bold text-stone-400 lg:col-span-2 xl:col-span-3">
                Portfolyoda henüz proje yok.
              </div>
            ) : (
              portfolioImages.map((img, idx) => (
                <div
                  key={img.id}
                  draggable
                  onDragStart={(e) => handleDragStart(e, idx)}
                  onDragOver={handleDragOver}
                  onDrop={(e) => handleDropItem(e, idx)}
                  className={`group flex h-full flex-col overflow-hidden rounded-2xl border bg-white shadow-sm transition-all hover:-translate-y-0.5 hover:border-stone-300 hover:shadow-md ${draggedPortfolioIdx === idx ? 'border-[#D4AF37] opacity-60' : 'border-stone-200'}`}
                >
                  <div className="relative h-44 w-full shrink-0 overflow-hidden bg-stone-100">
                    {img.youtubeUrl ? (
                      <>
                          <img
                            src={`https://img.youtube.com/vi/${extractYoutubeId(img.youtubeUrl)}/maxresdefault.jpg`}
                            alt="Video Thumbnail"
                            className="h-full w-full object-cover opacity-80 transition-transform duration-500 group-hover:scale-105"
                            onError={(e) => {
                              (e.target as HTMLImageElement).src = `https://img.youtube.com/vi/${extractYoutubeId(img.youtubeUrl)}/hqdefault.jpg`;
                            }}
                          />
                        <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                          <div className="flex h-7 w-7 items-center justify-center rounded-full bg-red-600 text-white shadow-lg">
                            <PlayCircle className="h-4 w-4" />
                          </div>
                        </div>
                      </>
                    ) : (
                      <img src={img.imageUrl} alt="portfolio" className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" />
                    )}
                    <div className="absolute left-1 top-1 flex items-center rounded-full bg-black/55 px-2 py-1 text-white backdrop-blur-sm">
                        <GripVertical className="h-3 w-3 cursor-grab active:cursor-grabbing" />
                    </div>
                  </div>
                  <div className="flex min-h-0 min-w-0 flex-1 flex-col p-3">
                    <div className="mb-3 flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <h3 className="truncate text-sm font-bold text-stone-900" title={img.projectName || 'İsimsiz Proje'}>{img.projectName || 'İsimsiz Proje'}</h3>
                        <p className="mt-1 truncate text-[11px] font-bold uppercase tracking-[0.1em] text-stone-400" title={img.category || 'Kategori Yok'}>{img.category || 'Kategori Yok'}</p>
                      </div>
                      <span className="shrink-0 rounded-full bg-stone-100 px-2 py-1 text-[10px] font-bold text-stone-500">#{idx + 1}</span>
                    </div>
                    <div className="mb-3 grid grid-cols-3 gap-2 text-[11px] font-bold text-stone-500">
                      <span className="truncate rounded-lg bg-stone-50 px-2 py-1.5">{img.location || 'Lokasyon yok'}</span>
                      <span className="truncate rounded-lg bg-stone-50 px-2 py-1.5">{img.year || 'Yıl yok'}</span>
                      <span className="inline-flex min-w-0 items-center justify-center gap-1 rounded-lg bg-stone-50 px-2 py-1.5">
                        <Images className="h-3.5 w-3.5 shrink-0" />
                        {(img.gallery?.length || 0) + (img.imageUrl ? 1 : 0)}
                      </span>
                    </div>
                    <div className="mt-auto flex items-center gap-1.5">
                      <button type="button" disabled={idx === 0} onClick={() => handlePortfolioReorder(idx, 'up')} className="rounded-lg border border-stone-200 p-1.5 text-stone-500 hover:bg-stone-50 disabled:cursor-not-allowed disabled:opacity-30" title="Yukari tasi">
                        <ChevronUp className="h-3.5 w-3.5" />
                      </button>
                      <button type="button" disabled={idx === portfolioImages.length - 1} onClick={() => handlePortfolioReorder(idx, 'down')} className="rounded-lg border border-stone-200 p-1.5 text-stone-500 hover:bg-stone-50 disabled:cursor-not-allowed disabled:opacity-30" title="Asagi tasi">
                        <ChevronDown className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setEditingPortfolioId(img.id);
                          setPortfolioFormData({
                            imageUrl: img.imageUrl,
                            imageVariants: img.imageVariants || [],
                            gallery: img.gallery || [],
                            galleryImageVariants: img.galleryImageVariants || {},
                            projectName: img.projectName || '',
                            category: img.category || '',
                            location: img.location || '',
                            year: img.year || '',
                            youtubeUrl: img.youtubeUrl || '',
                            description: img.description || ''
                          });
                          setPortfolioImageFile(null);
                          setPortfolioGalleryFiles([]);
                        }}
                        className="ml-auto inline-flex items-center justify-center gap-1 rounded-lg bg-stone-100 px-2.5 py-1.5 text-xs font-bold text-stone-700 transition-colors hover:bg-[#0A261D] hover:text-white"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                        Düzenle
                      </button>
                      <button
                        type="button"
                        onClick={() => handlePortfolioDelete(img.id)}
                        className="inline-flex items-center justify-center rounded-lg bg-red-50 p-1.5 text-red-600 transition-colors hover:bg-red-100"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Portfolio Düzenleme Modal/Form */}
          {editingPortfolioId && (
            <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[100] flex items-center justify-center p-4">
              <div className="bg-white rounded-2xl w-full max-w-5xl shadow-2xl flex flex-col max-h-[95vh]">
                <div className="px-6 py-4 border-b border-stone-100 flex justify-between items-center bg-stone-50 rounded-t-2xl shrink-0">
                  <h3 className="font-bold text-stone-900">{editingPortfolioId === 'new' ? 'Yeni Portfolyo Ekle' : 'Portfolyoyu Düzenle'}</h3>
                  <button
                    onClick={() => {
                      setEditingPortfolioId(null);
                      setPortfolioImageFile(null);
                      setPortfolioGalleryFiles([]);
                    }}
                    className="text-stone-400 hover:text-stone-900 transition-colors"
                  >
                    <X className="w-6 h-6" />
                  </button>
                </div>
                <form onSubmit={handleSavePortfolio} className="p-6 space-y-5 overflow-y-auto flex-1">
                  <div className="rounded-2xl border border-stone-200 bg-stone-50 p-4">
                    <div className="mb-3 flex items-center justify-between gap-3">
                      <div>
                        <p className="text-xs font-bold uppercase tracking-wider text-stone-500">Canli onizleme</p>
                        <p className="mt-0.5 text-xs text-stone-400">Portfolyo kartinin sitedeki genel gorunumunu kontrol edin.</p>
                      </div>
                      <span className="shrink-0 rounded-full bg-white px-2.5 py-1 text-[10px] font-bold text-stone-500">
                        {portfolioPreviewCount} medya
                      </span>
                    </div>
                    <div className="mx-auto max-w-sm overflow-hidden rounded-2xl border border-white/10 bg-[#1b1b1b] shadow-sm shadow-black/20">
                      <div className="relative aspect-[4/5] bg-[#101010]">
                        {portfolioPreviewYoutubeId ? (
                          <>
                            <img
                              src={`https://img.youtube.com/vi/${portfolioPreviewYoutubeId}/hqdefault.jpg`}
                              alt=""
                              className="h-full w-full object-cover opacity-80"
                            />
                            <div className="absolute inset-0 flex items-center justify-center bg-black/20">
                              <PlayCircle className="h-10 w-10 text-white drop-shadow" />
                            </div>
                          </>
                        ) : portfolioMainPreview ? (
                          <img src={portfolioMainPreview} alt="" className="h-full w-full object-cover" />
                        ) : (
                          <div className="flex h-full w-full flex-col items-center justify-center gap-2 text-stone-500">
                            <ImageIcon className="h-8 w-8" />
                            <span className="text-xs font-bold">Gorsel veya video bekleniyor</span>
                          </div>
                        )}
                        {(portfolioFormData.category || portfolioFormData.projectName) && (
                          <span className="absolute left-3 top-3 rounded-full border border-[#D4AF37]/25 bg-black/65 px-3 py-1 text-[10px] font-normal uppercase tracking-[0.14em] text-[#D4AF37] backdrop-blur-md">
                            {portfolioFormData.category || portfolioFormData.projectName}
                          </span>
                        )}
                      </div>
                      {(portfolioFormData.projectName || portfolioFormData.location || portfolioFormData.year) && (
                        <div className="p-4">
                          {portfolioFormData.projectName && (
                            <h4 className="truncate text-sm font-normal text-stone-100">{portfolioFormData.projectName}</h4>
                          )}
                          {(portfolioFormData.location || portfolioFormData.year) && (
                            <div className={`${portfolioFormData.projectName ? 'mt-3 border-t border-white/10 pt-2.5' : ''} flex items-center gap-1.5 text-[9px] font-normal uppercase tracking-wider text-[#D4AF37]`}>
                              {portfolioFormData.location && <span className="truncate">{portfolioFormData.location}</span>}
                              {portfolioFormData.location && portfolioFormData.year && <span className="h-1 w-1 shrink-0 rounded-full bg-[#D4AF37]" />}
                              {portfolioFormData.year && <span>{portfolioFormData.year}</span>}
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                    {/* Sol: Görsel Yönetimi */}
                    <div className="space-y-4">
                      <div>
                        <label className="block text-xs font-bold uppercase tracking-wider text-stone-500 mb-2">Ana Görsel</label>
                        <div className="relative rounded-xl overflow-hidden border border-stone-200 bg-stone-100 mb-3" style={{ aspectRatio: '4/3' }}>
                          {(portfolioImageFile || portfolioFormData.imageUrl) ? (
                            <img
                              src={portfolioImagePreviewUrl || portfolioFormData.imageUrl}
                              className="w-full h-full object-contain"
                              alt="preview"
                            />
                          ) : (
                            <div className="w-full h-full flex flex-col items-center justify-center text-stone-400 gap-2">
                              <ImageIcon className="w-10 h-10 opacity-30" />
                              <span className="text-xs">Henüz görsel seçilmedi</span>
                            </div>
                          )}
                          {portfolioImageFile && (
                            <button
                              type="button"
                              onClick={() => setPortfolioImageFile(null)}
                              className="absolute top-2 right-2 bg-red-500 text-white rounded-full p-1 shadow-lg hover:bg-red-600 transition-colors"
                              title="Görseli Kaldır"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                        <label className="flex items-center justify-center gap-2 cursor-pointer w-full border-2 border-dashed border-stone-300 hover:border-[#D4AF37] p-3 rounded-xl text-sm text-stone-500 hover:text-[#D4AF37] transition-all bg-stone-50 hover:bg-white">
                          <ImageIcon className="w-4 h-4" />
                          <span className="font-semibold">{portfolioImageFile ? 'Görseli Değiştir' : (portfolioFormData.imageUrl ? 'Görseli Değiştir' : 'Görsel Seç')}</span>
                          <input
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={(e) => {
                              portfolioImageCrop.enqueueFiles(e.target.files);
                              e.target.value = '';
                            }}
                          />
                        </label>
                        {portfolioImageCrop.modal}
                        <div className="mt-2 rounded-lg border border-amber-200 bg-amber-50/60 px-3 py-2 text-[11px] leading-relaxed text-stone-600">
                          <div className="mb-1 font-bold uppercase tracking-wider text-stone-700">Önerilen ölçüler</div>
                          <ul className="list-disc pl-4 space-y-0.5">
                            <li><span className="font-semibold">Oran:</span> 4:5 (dikey portre) — portfolyo kartı bu çerçevede gösterilir.</li>
                            <li><span className="font-semibold">Çözünürlük:</span> en az 1200 × 1500 px, ideal 1600 × 2000 px.</li>
                            <li><span className="font-semibold">Format:</span> JPG / WebP, maks. 2 MB.</li>
                            <li><span className="font-semibold">İpucu:</span> projenin en güçlü kadrajını seçin; kategori etiketi sol üstte görsel üzerine yerleşir, üst kısımda %15 sade alan bırakın.</li>
                          </ul>
                        </div>
                      </div>

                      <div>
                        <div className="flex items-center justify-between mb-2">
                          <label className="block text-xs font-bold uppercase tracking-wider text-stone-500">
                            Galeri Görselleri
                            {(portfolioFormData.gallery?.length || 0) + portfolioGalleryFiles.length > 0 && (
                              <span className="ml-1.5 bg-stone-200 text-stone-600 px-1.5 py-0.5 rounded text-[10px] font-bold">
                                {(portfolioFormData.gallery?.length || 0) + portfolioGalleryFiles.length}
                              </span>
                            )}
                          </label>
                          {portfolioGalleryFiles.length > 0 && (
                            <button type="button" onClick={() => setPortfolioGalleryFiles([])} className="text-[10px] text-red-500 hover:text-red-700 font-bold">
                              Yeni Seçimi Temizle
                            </button>
                          )}
                        </div>

                        {(portfolioFormData.gallery && portfolioFormData.gallery.length > 0) || portfolioGalleryFiles.length > 0 ? (
                          <div className="flex flex-wrap gap-2 mb-3 p-3 bg-stone-50 rounded-xl border border-stone-200">
                            {portfolioFormData.gallery?.map((gUrl, i) => (
                              <div key={`old-${i}`} className="relative group shrink-0">
                                <img src={gUrl} alt={`galeri-${i + 1}`} className="h-16 w-16 object-cover rounded-lg border border-stone-200 shadow-sm" />
                                <button
                                  type="button"
                                  onClick={() => {
                                    const newG = [...portfolioFormData.gallery!];
                                    const [removedUrl] = newG.splice(i, 1);
                                    const galleryImageVariants = { ...(portfolioFormData.galleryImageVariants || {}) };
                                    if (removedUrl) delete galleryImageVariants[removedUrl];
                                    setPortfolioFormData({ ...portfolioFormData, gallery: newG, galleryImageVariants });
                                  }}
                                  className="absolute -top-1.5 -right-1.5 bg-red-500 text-white rounded-full p-0.5 shadow opacity-0 group-hover:opacity-100 transition-opacity hover:bg-red-600"
                                >
                                  <X className="w-3 h-3" />
                                </button>
                                <div className="absolute bottom-0 left-0 right-0 bg-black/50 text-white text-[8px] text-center py-0.5 rounded-b-lg opacity-0 group-hover:opacity-100 transition-opacity">Kaldır</div>
                              </div>
                            ))}
                            {portfolioGalleryFiles.map((f, i) => (
                              <div key={`new-${i}`} className="relative group shrink-0">
                                <img
                                  src={portfolioGalleryPreviewUrls[i] || ''}
                                  alt={`yeni-${i + 1}`}
                                  className="h-16 w-16 object-cover rounded-lg border-2 border-[#D4AF37] shadow-sm"
                                />
                                <button
                                  type="button"
                                  onClick={() => setPortfolioGalleryFiles(prev => prev.filter((_, fi) => fi !== i))}
                                  className="absolute -top-1.5 -right-1.5 bg-red-500 text-white rounded-full p-0.5 shadow opacity-0 group-hover:opacity-100 transition-opacity hover:bg-red-600"
                                >
                                  <X className="w-3 h-3" />
                                </button>
                                <div className="absolute top-0 left-0 bg-[#D4AF37] text-white text-[8px] font-bold px-1 py-0.5 rounded-tl-lg rounded-br-lg">YENİ</div>
                              </div>
                            ))}
                          </div>
                        ) : null}

                        <label className="flex items-center justify-center gap-2 cursor-pointer w-full border-2 border-dashed border-stone-300 hover:border-[#D4AF37] p-2.5 rounded-xl text-sm text-stone-500 hover:text-[#D4AF37] transition-all bg-stone-50 hover:bg-white">
                          <ImageIcon className="w-4 h-4" />
                          <span className="font-semibold text-xs">Galeri Görseli Ekle (Çoklu Seçim)</span>
                          <input
                            type="file"
                            accept="image/*"
                            multiple
                            className="hidden"
                            onChange={(e) => {
                              portfolioGalleryCrop.enqueueFiles(e.target.files);
                              e.target.value = '';
                            }}
                          />
                        </label>
                        {portfolioGalleryCrop.modal}
                        <div className="mt-2 rounded-lg border border-amber-200 bg-amber-50/60 px-3 py-2 text-[11px] leading-relaxed text-stone-600">
                          <div className="mb-1 font-bold uppercase tracking-wider text-stone-700">Galeri görselleri için öneri</div>
                          <ul className="list-disc pl-4 space-y-0.5">
                            <li><span className="font-semibold">Oran:</span> 4:5 (dikey) veya 1:1 — projenin tamamı aynı oranda olsun.</li>
                            <li><span className="font-semibold">Çözünürlük:</span> 1600 × 2000 px (4:5) veya 1600 × 1600 px (1:1).</li>
                            <li><span className="font-semibold">Format:</span> JPG / WebP, dosya başı maks. 1.5 MB.</li>
                            <li><span className="font-semibold">İpucu:</span> ilk görsel proje kapağı yerine geçer; farklı açılar ve detay çekimleri ekleyin.</li>
                          </ul>
                        </div>
                      </div>
                    </div>

                    {/* Sağ: Proje Bilgileri */}
                    <div className="space-y-3">
                      <div>
                        <label className="block text-xs font-bold uppercase tracking-wider text-stone-500 mb-1.5">Proje Adı</label>
                        <input
                          type="text"
                          value={portfolioFormData.projectName}
                          onChange={(e) => setPortfolioFormData({ ...portfolioFormData, projectName: e.target.value })}
                          className="w-full border border-stone-300 p-2.5 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#D4AF37]/40 focus:border-[#D4AF37]"
                          placeholder="Örn: Ahşap Saksı Serisi"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-bold uppercase tracking-wider text-stone-500 mb-1.5">Kategori Etiketi</label>
                        <input
                          type="text"
                          value={portfolioFormData.category}
                          onChange={(e) => setPortfolioFormData({ ...portfolioFormData, category: e.target.value })}
                          className="w-full border border-stone-300 p-2.5 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#D4AF37]/40 focus:border-[#D4AF37]"
                          placeholder="Örn: İÇ MEKAN SAKSI"
                        />
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label className="block text-xs font-bold uppercase tracking-wider text-stone-500 mb-1.5">Lokasyon</label>
                          <input
                            type="text"
                            value={portfolioFormData.location}
                            onChange={(e) => setPortfolioFormData({ ...portfolioFormData, location: e.target.value })}
                            className="w-full border border-stone-300 p-2.5 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#D4AF37]/40 focus:border-[#D4AF37]"
                            placeholder="Örn: İstanbul"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-bold uppercase tracking-wider text-stone-500 mb-1.5">Yıl</label>
                          <input
                            type="text"
                            value={portfolioFormData.year}
                            onChange={(e) => setPortfolioFormData({ ...portfolioFormData, year: e.target.value })}
                            className="w-full border border-stone-300 p-2.5 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#D4AF37]/40 focus:border-[#D4AF37]"
                            placeholder="Örn: 2024"
                          />
                        </div>
                      </div>
                      <div>
                        <label className="block text-xs font-bold uppercase tracking-wider text-stone-500 mb-1.5">
                          YouTube Linki
                          <span className="ml-1 text-stone-400 normal-case font-normal">(opsiyonel)</span>
                        </label>
                        <input
                          type="text"
                          value={portfolioFormData.youtubeUrl || ''}
                          onChange={(e) => setPortfolioFormData({ ...portfolioFormData, youtubeUrl: e.target.value })}
                          className="w-full border border-stone-300 p-2.5 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#D4AF37]/40 focus:border-[#D4AF37]"
                          placeholder="https://www.youtube.com/watch?v=..."
                        />
                        <p className="text-[10px] text-stone-400 mt-1 leading-relaxed">
                          YouTube linki girilirse portfolyoda görsel yerine video oynatılır.
                        </p>
                      </div>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-stone-500 mb-1.5">Proje Detayları / Açıklama</label>
                    <textarea
                      value={portfolioFormData.description || ''}
                      onChange={(e) => setPortfolioFormData({ ...portfolioFormData, description: e.target.value })}
                      className="w-full border border-stone-300 p-3 rounded-xl text-sm min-h-[100px] focus:outline-none focus:ring-2 focus:ring-[#D4AF37]/40 focus:border-[#D4AF37] resize-y"
                      placeholder="Proje hakkında detaylı açıklama ekleyin..."
                    />
                  </div>

                  <div className="flex gap-3 pt-1 pb-1">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingPortfolioId(null);
                        setPortfolioImageFile(null);
                        setPortfolioGalleryFiles([]);
                      }}
                      className="flex-1 py-3 border border-stone-200 rounded-xl font-bold text-stone-600 hover:bg-stone-50 transition-colors"
                    >
                      İptal
                    </button>
                    <button
                      type="submit"
                      disabled={portfolioUploading}
                      className="flex-[2] py-3 bg-[#0a261d] text-white rounded-xl font-bold hover:bg-[#D4AF37] hover:text-[#0a261d] transition-all disabled:opacity-60 flex items-center justify-center gap-2"
                    >
                      {portfolioUploading ? (
                        <>
                          <svg className="animate-spin w-4 h-4" fill="none" viewBox="0 0 24 24">
                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
                            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z"/>
                          </svg>
                          Yükleniyor...
                        </>
                      ) : 'Değişiklikleri Kaydet'}
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
