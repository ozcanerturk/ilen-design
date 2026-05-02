import React, { useState, useEffect } from 'react';
import { db } from '../../services/firebaseDb';
import { collection, getDocs, deleteDoc, doc, setDoc, addDoc, serverTimestamp } from 'firebase/firestore';
import { Plus, Trash2, Image as ImageIcon, X, ArrowUp, ArrowDown, ChevronDown, ChevronUp } from 'lucide-react';
import { uploadToCloudflareR2 } from '../../utils/imageUpload';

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
      for (let i = 0; i < updatedList.length; i++) {
        await setDoc(doc(db, 'portfolio', updatedList[i].id), { order: i }, { merge: true });
      }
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

      let finalGalleryUrls = [...(portfolioFormData.gallery || [])];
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
    try {
      const normalized = [...portfolioImages];
      for (let i = 0; i < normalized.length; i++) {
        if (normalized[i].order !== i) {
          await setDoc(doc(db, 'portfolio', normalized[i].id), { order: i }, { merge: true });
          normalized[i] = { ...normalized[i], order: i };
        }
      }
      const orderA = swapIndex;
      const orderB = index;
      await setDoc(doc(db, 'portfolio', normalized[index].id), { order: orderA }, { merge: true });
      await setDoc(doc(db, 'portfolio', normalized[swapIndex].id), { order: orderB }, { merge: true });
      loadPortfolio();
    } catch (err: any) {
      alert('Sıralama güncellenemedi: ' + err.message);
    }
  };

  return (
    <div className="mb-6 bg-white rounded-xl shadow-sm border border-stone-100 overflow-hidden">
      <button
        onClick={() => toggleSection('portfolio')}
        className="w-full flex items-center justify-between p-6 bg-stone-50 hover:bg-stone-100 transition-colors"
      >
        <h2 className="text-xl font-bold text-stone-900">Çalışmalarımız (Portfolyo) Yönetimi</h2>
        {openSections.portfolio ? <ChevronUp className="w-5 h-5 text-stone-500" /> : <ChevronDown className="w-5 h-5 text-stone-500" />}
      </button>

      {openSections.portfolio && (
        <div className="p-6 border-t border-stone-100">
          <div className="flex justify-end mb-6">
            <button
              onClick={() => {
                setEditingPortfolioId('new');
                setPortfolioFormData({ imageUrl: '', gallery: [], projectName: '', category: '', location: '', year: '', youtubeUrl: '', description: '' });
                setPortfolioImageFile(null);
              }}
              className="flex items-center gap-2 bg-[#0a261d] text-white px-4 py-2 rounded font-bold hover:bg-[#D4AF37] hover:text-[#0a261d] transition-colors"
            >
              <Plus className="w-4 h-4" /> Yeni Çalışma Ekle
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4">
            {portfolioImages.length === 0 ? (
              <div className="col-span-full text-stone-500 py-4">Portfolyoda henüz görsel yok.</div>
            ) : (
              portfolioImages.map((img, idx) => (
                <div
                  key={img.id}
                  draggable
                  onDragStart={(e) => handleDragStart(e, idx)}
                  onDragOver={handleDragOver}
                  onDrop={(e) => handleDropItem(e, idx)}
                  className={`flex flex-col gap-2 cursor-grab active:cursor-grabbing ${draggedPortfolioIdx === idx ? 'opacity-50' : ''}`}
                >
                  {/* Görsel + kontrol butonları */}
                  <div className="relative group aspect-square rounded-lg overflow-hidden border border-stone-200 bg-black flex items-center justify-center">
                    {img.youtubeUrl ? (
                      <>
                        <img
                          src={`https://img.youtube.com/vi/${img.youtubeUrl.split('v=')[1]?.split('&')[0] || img.youtubeUrl.split('/').pop()}/maxresdefault.jpg`}
                          alt="Video Thumbnail"
                          className="w-full h-full object-cover opacity-70"
                          onError={(e) => {
                            (e.target as HTMLImageElement).src = `https://img.youtube.com/vi/${img.youtubeUrl?.split('v=')[1]?.split('&')[0] || img.youtubeUrl?.split('/').pop()}/hqdefault.jpg`;
                          }}
                        />
                        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                          <div className="w-8 h-8 bg-red-600 rounded-full flex items-center justify-center">
                            <div className="w-0 h-0 border-t-[6px] border-t-transparent border-l-[10px] border-l-white border-b-[6px] border-b-transparent ml-1"></div>
                          </div>
                        </div>
                      </>
                    ) : (
                      <img src={img.imageUrl} alt="portfolio" className="w-full h-full object-cover" />
                    )}
                    {/* Sıralama + Sil - hover'da üst kenarda */}
                    <div className="absolute top-2 inset-x-2 flex justify-between opacity-0 group-hover:opacity-100 transition-opacity">
                      <div className="flex gap-1">
                        <button
                          disabled={idx === 0}
                          onClick={() => handlePortfolioReorder(idx, 'up')}
                          className="bg-white/90 text-stone-700 p-1.5 rounded-full hover:bg-[#0a261d] hover:text-white disabled:opacity-30 disabled:cursor-not-allowed transition-colors shadow-sm"
                          title="Yukarı Taş"
                        >
                          <ArrowUp className="w-3 h-3" />
                        </button>
                        <button
                          disabled={idx === portfolioImages.length - 1}
                          onClick={() => handlePortfolioReorder(idx, 'down')}
                          className="bg-white/90 text-stone-700 p-1.5 rounded-full hover:bg-[#0a261d] hover:text-white disabled:opacity-30 disabled:cursor-not-allowed transition-colors shadow-sm"
                          title="Aşağı Taş"
                        >
                          <ArrowDown className="w-3 h-3" />
                        </button>
                      </div>
                      <button
                        onClick={() => handlePortfolioDelete(img.id)}
                        className="bg-red-500 text-white p-1.5 rounded-full hover:bg-red-600 shadow-sm"
                        title="Sil"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                    {/* Sıra numarası */}
                    <div className="absolute bottom-2 left-2 bg-black/60 text-white text-[10px] font-bold px-1.5 py-0.5 rounded opacity-0 group-hover:opacity-100 transition-opacity">
                      #{idx + 1}
                    </div>
                  </div>
                  {/* Proje Bilgileri & Düzenleme */}
                  <div className="flex flex-col flex-1 p-1.5 bg-stone-50 rounded border border-stone-100">
                    <h3 className="font-bold text-[11px] mb-0.5 truncate" title={img.projectName || 'İsimsiz Proje'}>{img.projectName || 'İsimsiz Proje'}</h3>
                    <p className="text-[9px] text-stone-500 truncate" title={img.category || 'Kategori Yok'}>{img.category || 'Kategori Yok'}</p>
                    {img.gallery && img.gallery.length > 0 && (
                      <p className="text-[9px] text-[#D4AF37] font-bold mt-0.5">{img.gallery.length + 1} görsel</p>
                    )}
                    <button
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
                      className="mt-auto pt-2 w-full py-1.5 bg-stone-200 hover:bg-[#D4AF37] hover:text-stone-900 transition-colors text-xs font-bold rounded"
                    >
                      Düzenle
                    </button>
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
                              src={portfolioImageFile ? URL.createObjectURL(portfolioImageFile) : portfolioFormData.imageUrl}
                              onLoad={(e) => { if (portfolioImageFile) URL.revokeObjectURL(e.currentTarget.src); }}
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
                                  src={URL.createObjectURL(f)}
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
