import React, { useState, useEffect } from 'react';
import { db } from '../../services/firebaseDb';
import { collection, getDocs, deleteDoc, doc, setDoc, addDoc, serverTimestamp, writeBatch } from 'firebase/firestore';
import { Plus, Trash2, Image as ImageIcon, X, ArrowUp, ArrowDown, ChevronDown, ChevronUp, BriefcaseBusiness, GripVertical, Pencil, Images, PlayCircle } from 'lucide-react';
import { uploadToCloudflareR2 } from '../../utils/imageUpload';
import { extractYoutubeId } from '../../utils/youtube';

interface PortfolioImage {
  id: string;
  imageUrl: string;
  gallery?: string[];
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

const useObjectUrl = (file: File | null) => {
  const [url, setUrl] = useState('');

  useEffect(() => {
    if (!file) {
      setUrl('');
      return;
    }

    const objectUrl = URL.createObjectURL(file);
    setUrl(objectUrl);
    return () => URL.revokeObjectURL(objectUrl);
  }, [file]);

  return url;
};

const useObjectUrls = (files: File[]) => {
  const [urls, setUrls] = useState<string[]>([]);

  useEffect(() => {
    if (files.length === 0) {
      setUrls([]);
      return;
    }

    const objectUrls = files.map(file => URL.createObjectURL(file));
    setUrls(objectUrls);
    return () => objectUrls.forEach(url => URL.revokeObjectURL(url));
  }, [files]);

  return urls;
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
    } catch (err: any) { alert('Sıralama güncellenemedi: ' + err.message); }
  };
  const [portfolioImages, setPortfolioImages] = useState<PortfolioImage[]>([]);
  const [editingPortfolioId, setEditingPortfolioId] = useState<string | null>(null);
  const [portfolioFormData, setPortfolioFormData] = useState({
    imageUrl: '', gallery: [] as string[], projectName: '', category: '',
    location: '', year: '', youtubeUrl: '', description: ''
  });
  const [portfolioImageFile, setPortfolioImageFile] = useState<File | null>(null);
  const [portfolioGalleryFiles, setPortfolioGalleryFiles] = useState<File[]>([]);
  const [portfolioUploading, setPortfolioUploading] = useState(false);
  const portfolioImagePreviewUrl = useObjectUrl(portfolioImageFile);
  const portfolioGalleryPreviewUrls = useObjectUrls(portfolioGalleryFiles);

  const loadPortfolio = async () => {
    try {
      const snapshot = await getDocs(collection(db, 'portfolio'));
      const imgs: PortfolioImage[] = [];
      snapshot.forEach(d => {
        const data = d.data();
        imgs.push({
          id: d.id,
          imageUrl: data.imageUrl,
          gallery: data.gallery || [],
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
      if (portfolioImageFile) {
        finalImageUrl = await uploadToCloudflareR2(portfolioImageFile);
      }

      const finalGalleryUrls = [...(portfolioFormData.gallery || [])];
      if (portfolioGalleryFiles.length > 0) {
        for (const file of portfolioGalleryFiles) {
          const gUrl = await uploadToCloudflareR2(file);
          finalGalleryUrls.push(gUrl);
        }
      }

      if (!finalImageUrl && !portfolioFormData.youtubeUrl) {
        throw new Error("Lütfen bir ana görsel seçin veya YouTube linki girin.");
      }

      const updateData = {
        projectName: portfolioFormData.projectName,
        category: portfolioFormData.category,
        location: portfolioFormData.location,
        year: portfolioFormData.year,
        youtubeUrl: portfolioFormData.youtubeUrl,
        description: portfolioFormData.description,
        imageUrl: finalImageUrl || "",
        gallery: finalGalleryUrls,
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
      await loadPortfolio();
      alert("Çalışma başarıyla kaydedildi!");
    } catch (err: any) {
      alert("Kaydedilemedi: " + err.message);
    } finally {
      setPortfolioUploading(false);
    }
  };

  const handlePortfolioDelete = async (id: string) => {
    if (confirm("Bu çalışmayı silmek istediğinize emin misiniz?")) {
      try {
        await deleteDoc(doc(db, 'portfolio', id));
        loadPortfolio();
      } catch (err: any) {
        alert("Silinemedi: " + err.message);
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
    } catch (err: any) {
      setPortfolioImages(previousImages);
      alert('Sıralama güncellenemedi: ' + err.message);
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
            <h2 className="text-lg font-bold text-stone-900">Çalışmalarımız Yönetimi</h2>
            <p className="mt-0.5 text-sm text-stone-500">Portfolyo projelerini görsel, video ve galeri içerikleriyle yönetin.</p>
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-3">
          <span className="rounded-full bg-stone-100 px-3 py-1 text-xs font-bold text-stone-600">{portfolioImages.length} çalışma</span>
          {openSections.portfolio ? <ChevronUp className="h-5 w-5 text-stone-500" /> : <ChevronDown className="h-5 w-5 text-stone-500" />}
        </div>
      </button>

      {openSections.portfolio && (
        <div className="border-t border-stone-100 bg-[#F8F6F0] p-4 sm:p-5">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-stone-200 bg-white px-4 py-3 shadow-sm">
            <div>
              <h3 className="text-sm font-bold text-stone-900">Proje Galerisi</h3>
              <p className="mt-0.5 text-xs text-stone-500">Kartları sürükleyerek veya oklarla sıralayın.</p>
            </div>
            <button
              onClick={() => {
                setEditingPortfolioId('new');
                setPortfolioFormData({ imageUrl: '', gallery: [], projectName: '', category: '', location: '', year: '', youtubeUrl: '', description: '' });
                setPortfolioImageFile(null);
              }}
              className="inline-flex h-10 items-center gap-2 rounded-xl bg-[#0A261D] px-4 text-sm font-bold text-white transition-colors hover:bg-[#D4AF37] hover:text-[#0A261D]"
            >
              <Plus className="h-4 w-4" />
              Yeni Çalışma
            </button>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
            {portfolioImages.length === 0 ? (
              <div className="col-span-full flex min-h-[220px] items-center justify-center rounded-2xl border border-dashed border-stone-300 bg-white px-4 text-center text-sm font-bold text-stone-400">
                Portfolyoda henüz çalışma yok.
              </div>
            ) : (
              portfolioImages.map((img, idx) => (
                <div
                  key={img.id}
                  draggable
                  onDragStart={(e) => handleDragStart(e, idx)}
                  onDragOver={handleDragOver}
                  onDrop={(e) => handleDropItem(e, idx)}
                  className={`group overflow-hidden rounded-2xl border bg-white shadow-sm transition-all hover:border-[#D4AF37]/60 hover:shadow-lg ${draggedPortfolioIdx === idx ? 'border-[#D4AF37] opacity-60' : 'border-stone-200'}`}
                >
                  <div className="relative aspect-[4/3] overflow-hidden bg-stone-100">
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
                          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-red-600 text-white shadow-lg">
                            <PlayCircle className="h-7 w-7" />
                          </div>
                        </div>
                      </>
                    ) : (
                      <img src={img.imageUrl} alt="portfolio" className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" />
                    )}
                    <div className="absolute inset-x-3 top-3 flex items-center justify-between">
                      <div className="flex items-center gap-1 rounded-full bg-black/55 px-2 py-1 text-white backdrop-blur-sm">
                        <GripVertical className="h-3.5 w-3.5 cursor-grab active:cursor-grabbing" />
                        <span className="text-[10px] font-bold">#{idx + 1}</span>
                      </div>
                      <div className="flex gap-1 opacity-0 transition-opacity group-hover:opacity-100">
                        <button
                          type="button"
                          disabled={idx === 0}
                          onClick={() => handlePortfolioReorder(idx, 'up')}
                          className="flex h-8 w-8 items-center justify-center rounded-full bg-white/95 text-stone-700 shadow-sm transition-colors hover:bg-[#0A261D] hover:text-white disabled:cursor-not-allowed disabled:opacity-30"
                          title="Yukarı Taş"
                        >
                          <ArrowUp className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={idx === portfolioImages.length - 1}
                          onClick={() => handlePortfolioReorder(idx, 'down')}
                          className="flex h-8 w-8 items-center justify-center rounded-full bg-white/95 text-stone-700 shadow-sm transition-colors hover:bg-[#0A261D] hover:text-white disabled:cursor-not-allowed disabled:opacity-30"
                          title="Aşağı Taş"
                        >
                          <ArrowDown className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                  <div className="flex min-h-[150px] flex-col p-4">
                    <div className="mb-3 flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <h3 className="truncate text-sm font-bold text-stone-900" title={img.projectName || 'İsimsiz Proje'}>{img.projectName || 'İsimsiz Proje'}</h3>
                        <p className="mt-1 truncate text-[11px] font-bold uppercase tracking-[0.1em] text-stone-400" title={img.category || 'Kategori Yok'}>{img.category || 'Kategori Yok'}</p>
                      </div>
                      <div className="flex shrink-0 items-center gap-1 rounded-full bg-stone-100 px-2 py-1 text-[10px] font-bold text-stone-500">
                        <Images className="h-3.5 w-3.5" />
                        {(img.gallery?.length || 0) + (img.imageUrl ? 1 : 0)}
                      </div>
                    </div>
                    <div className="mb-4 grid grid-cols-2 gap-2 text-[11px] font-bold text-stone-500">
                      <span className="truncate rounded-lg bg-stone-50 px-2 py-1.5">{img.location || 'Lokasyon yok'}</span>
                      <span className="truncate rounded-lg bg-stone-50 px-2 py-1.5">{img.year || 'Yıl yok'}</span>
                    </div>
                    <div className="mt-auto grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingPortfolioId(img.id);
                          setPortfolioFormData({
                            imageUrl: img.imageUrl,
                            gallery: img.gallery || [],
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
                        className="inline-flex h-9 items-center justify-center gap-2 rounded-xl bg-stone-100 text-xs font-bold text-stone-700 transition-colors hover:bg-[#D4AF37]/20 hover:text-[#0A261D]"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                        Düzenle
                      </button>
                      <button
                        type="button"
                        onClick={() => handlePortfolioDelete(img.id)}
                        className="inline-flex h-9 items-center justify-center gap-2 rounded-xl bg-stone-100 text-xs font-bold text-stone-700 transition-colors hover:bg-red-50 hover:text-red-500"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Sil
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
              <div className="bg-white rounded-2xl w-full max-w-2xl shadow-2xl flex flex-col max-h-[95vh]">
                <div className="px-6 py-4 border-b border-stone-100 flex justify-between items-center bg-stone-50 rounded-t-2xl shrink-0">
                  <h3 className="font-bold text-stone-900">{editingPortfolioId === 'new' ? 'Yeni Çalışma Ekle' : 'Çalışmayı Düzenle'}</h3>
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
                              if (e.target.files && e.target.files[0]) setPortfolioImageFile(e.target.files[0]);
                            }}
                          />
                        </label>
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
                                    newG.splice(i, 1);
                                    setPortfolioFormData({ ...portfolioFormData, gallery: newG });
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
                              if (e.target.files) {
                                setPortfolioGalleryFiles(prev => [...prev, ...Array.from(e.target.files!)]);
                              }
                            }}
                          />
                        </label>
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
