import React, { useState, useEffect } from 'react';
import { db } from '../../services/firebaseDb';
import { collection, getDocs, deleteDoc, doc, setDoc, addDoc, writeBatch } from 'firebase/firestore';
import { Plus, Trash2, Edit2, Pencil, X, CheckCircle, ChevronDown, ChevronUp } from 'lucide-react';
import { removeLocalStorageIfPresent, writeJsonLocalStorageIfChanged, writeLocalStorageIfChanged } from '../../utils/localStorage';

interface Banner {
  id: string;
  text: string;
  order: number;
  position?: 'left' | 'center' | 'right';
  animationMode?: 'marquee' | 'marqueeFast' | 'marqueeSlow' | 'marqueeReverse' | 'marqueeSingle' | 'marqueeSingleFast';
  animationSpeed?: number;
  isSticky?: boolean;
}

interface AdminAnnouncementsProps {
  openSections: { [key: string]: boolean };
  toggleSection: (section: string) => void;
}

type AnnouncementSettings = {
  animationMode: NonNullable<Banner['animationMode']>;
  animationSpeed: number;
};

export default function AdminAnnouncements({
  openSections,
  toggleSection,
}: AdminAnnouncementsProps) {
  const normalizeAnimationMode = React.useCallback((mode?: unknown): NonNullable<Banner['animationMode']> => {
    if (mode === 'marqueeSingleFast') return 'marqueeSingle';
    if (
      mode === 'marquee' ||
      mode === 'marqueeFast' ||
      mode === 'marqueeSlow' ||
      mode === 'marqueeReverse' ||
      mode === 'marqueeSingle'
    ) {
      return mode;
    }
    return 'marquee';
  }, []);

  const normalizeAnimationSpeed = React.useCallback((speed?: number) => {
    if (typeof speed !== 'number' || Number.isNaN(speed)) return 5;
    return Math.min(10, Math.max(1, Math.round(speed)));
  }, []);

  const syncPublicBannerPreview = React.useCallback((nextBanners: Banner[]) => {
    const previewItems = [...nextBanners]
      .sort((a, b) => (a.order || 0) - (b.order || 0))
      .filter((banner) => banner.text.trim().length > 0)
      .map((banner) => ({
        text: banner.text,
        position: banner.position || 'center',
        animationMode: normalizeAnimationMode(banner.animationMode),
        animationSpeed: normalizeAnimationSpeed(banner.animationSpeed),
        isSticky: !!banner.isSticky,
        order: banner.order || 0,
      }));

    try {
      if (previewItems.length > 0) {
        writeLocalStorageIfChanged('hasBanner', 'true');
        writeJsonLocalStorageIfChanged('cachedBannerMessages', previewItems);
      } else {
        writeLocalStorageIfChanged('hasBanner', 'false');
        removeLocalStorageIfPresent('cachedBannerMessages');
      }
    } catch {
      // Same-tab preview sync is best-effort; Firestore is still the source of truth.
    }

    window.dispatchEvent(new CustomEvent('announcementBannersChanged', { detail: previewItems }));
  }, [normalizeAnimationMode, normalizeAnimationSpeed]);

  const [draggedAnnouncementIdx, setDraggedAnnouncementIdx] = useState<number | null>(null);

  const handleDragStart = (e: React.DragEvent, idx: number) => {
    e.dataTransfer.setData('text/plain', idx.toString());
    setDraggedAnnouncementIdx(idx);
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
      setDraggedAnnouncementIdx(null);
      return;
    }

    setDraggedAnnouncementIdx(null);
    const newList = [...banners];
    const item = newList.splice(draggedIdx, 1)[0];
    newList.splice(dropIdx, 0, item);
    const updatedList = newList.map((b, i) => ({ ...b, order: i }));
    setBanners(updatedList);
    syncPublicBannerPreview(updatedList);
    try {
      const batch = writeBatch(db);
      updatedList.forEach((banner, index) => {
        batch.set(doc(db, 'banners', banner.id), { order: index }, { merge: true });
      });
      await batch.commit();
    } catch (err: any) { alert('Sıralama güncellenemedi: ' + err.message); }
  };
  const [banners, setBanners] = useState<Banner[]>([]);
  const [newBannerText, setNewBannerText] = useState('');
  const [announcementSettings, setAnnouncementSettings] = useState<AnnouncementSettings>({
    animationMode: 'marquee',
    animationSpeed: 5,
  });
  const [newBannerSticky, setNewBannerSticky] = useState(false);
  const [editingAnnouncementId, setEditingAnnouncementId] = useState<string | null>(null);
  const [editAnnouncementText, setEditAnnouncementText] = useState('');

  const loadBanners = React.useCallback(async () => {
    try {
      const snapshot = await getDocs(collection(db, 'banners'));
      const items: Banner[] = [];
      snapshot.forEach(d => items.push({ id: d.id, ...d.data() } as Banner));
      items.sort((a, b) => (a.order || 0) - (b.order || 0));
      setBanners(items);
      setAnnouncementSettings({
        animationMode: normalizeAnimationMode(items[0]?.animationMode),
        animationSpeed: normalizeAnimationSpeed(items[0]?.animationSpeed),
      });
      syncPublicBannerPreview(items);
      return items;
    } catch (err) { console.error("Duyurular yüklenirken hata:", err); }
    return [];
  }, [normalizeAnimationMode, normalizeAnimationSpeed, syncPublicBannerPreview]);

  useEffect(() => { loadBanners(); }, [loadBanners]);

  const handleAddBanner = async () => {
    if (!newBannerText.trim()) return;
    try {
      await addDoc(collection(db, 'banners'), {
        text: newBannerText.trim(),
        animationMode: announcementSettings.animationMode,
        animationSpeed: announcementSettings.animationSpeed,
        isSticky: newBannerSticky,
        order: banners.length
      });
      setNewBannerText('');
      setNewBannerSticky(false);
      await loadBanners();
    } catch (e: any) { alert('Eklenemedi: ' + e.message); }
  };

  const handleAnimationModeChange = async (mode: NonNullable<Banner['animationMode']>) => {
    const normalizedMode = normalizeAnimationMode(mode);
    setAnnouncementSettings((prev) => ({ ...prev, animationMode: normalizedMode }));
    try {
      await Promise.all(
        banners.map((banner) =>
          setDoc(doc(db, 'banners', banner.id), { animationMode: normalizedMode }, { merge: true })
        )
      );
      const updatedBanners = banners.map(banner => ({ ...banner, animationMode: normalizedMode }));
      setBanners(updatedBanners);
      syncPublicBannerPreview(updatedBanners);
    } catch (err: any) {
      alert('Hareket modu güncellenemedi: ' + err.message);
      loadBanners();
    }
  };

  const handleAnimationSpeedChange = async (speed: number) => {
    const normalizedSpeed = normalizeAnimationSpeed(speed);
    setAnnouncementSettings((prev) => ({ ...prev, animationSpeed: normalizedSpeed }));

    try {
      await Promise.all(
        banners.map((banner) =>
          setDoc(doc(db, 'banners', banner.id), { animationSpeed: normalizedSpeed }, { merge: true })
        )
      );
      const updatedBanners = banners.map(banner => ({ ...banner, animationSpeed: normalizedSpeed }));
      setBanners(updatedBanners);
      syncPublicBannerPreview(updatedBanners);
    } catch (err: any) {
      alert('Hareket hızı güncellenemedi: ' + err.message);
      loadBanners();
    }
  };

  const handleSaveEdit = async (id: string) => {
    if (!editAnnouncementText.trim()) return;
    try {
      await setDoc(doc(db, 'banners', id), { text: editAnnouncementText.trim() }, { merge: true });
      setEditingAnnouncementId(null);
      const updatedBanners = banners.map((banner) =>
        banner.id === id ? { ...banner, text: editAnnouncementText.trim() } : banner
      );
      setBanners(updatedBanners);
      syncPublicBannerPreview(updatedBanners);
    } catch (err: any) { alert('Güncellenemedi: ' + err.message); }
  };

  return (
    <div className="mb-6 bg-white rounded-xl shadow-sm border border-stone-100 overflow-hidden">
      <button
        onClick={() => toggleSection('announcement')}
        className="w-full flex items-center justify-between p-6 bg-stone-50 hover:bg-stone-100 transition-colors"
      >
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-amber-100 flex items-center justify-center shrink-0">
            <Pencil className="w-5 h-5 text-amber-600" />
          </div>
          <div className="text-left">
            <h2 className="text-xl font-bold text-stone-900">Duyuru Bantı Yönetimi</h2>
            <p className="text-sm text-stone-500 font-normal">Sitenin en üstünde kayan duyuru yazılarını yönetin</p>
          </div>
        </div>
        <div className="flex items-center gap-3 shrink-0 ml-4">
          {banners.length > 0 && (
            <span className="bg-amber-100 text-amber-700 text-xs font-bold px-2.5 py-1 rounded-full">
              {banners.length} duyuru
            </span>
          )}
          {openSections.announcement ? <ChevronUp className="w-5 h-5 text-stone-500" /> : <ChevronDown className="w-5 h-5 text-stone-500" />}
        </div>
      </button>

      {openSections.announcement && (
        <div className="p-6 border-t border-stone-100 space-y-6">

          {/* Duyuru hareket modu */}
          <div className="grid gap-4 rounded-xl border border-stone-200 bg-white p-5 lg:grid-cols-[minmax(220px,0.8fr)_1fr]">
            <div>
              <label className="mb-2 block text-xs font-bold uppercase tracking-wider text-stone-500">
                Duyuru hareket modu
              </label>
              <select
                value={announcementSettings.animationMode}
                onChange={(e) => handleAnimationModeChange(e.target.value as NonNullable<Banner['animationMode']>)}
                className="w-full cursor-pointer rounded-xl border border-stone-300 bg-white p-3 text-sm outline-none transition-all focus:border-[#D4AF37] focus:ring-2 focus:ring-[#D4AF37]/20"
              >
                <option value="marquee">Sürekli şerit</option>
                <option value="marqueeFast">Hızlı şerit</option>
                <option value="marqueeSlow">Yavaş şerit</option>
                <option value="marqueeReverse">Ters yönde şerit</option>
                <option value="marqueeSingle">Tek tek kayan</option>
              </select>
            </div>

            <div>
              <div className="mb-2 flex items-center justify-between gap-3">
                <label className="block text-xs font-bold uppercase tracking-wider text-stone-500">
                  Hareket hızı
                </label>
                <span className="rounded-full bg-amber-50 px-2.5 py-1 text-xs font-bold text-amber-700">
                  {announcementSettings.animationSpeed}/10
                </span>
              </div>
              <input
                type="range"
                min={1}
                max={10}
                step={1}
                value={announcementSettings.animationSpeed}
                onChange={(e) => setAnnouncementSettings((prev) => ({ ...prev, animationSpeed: Number(e.target.value) }))}
                onMouseUp={(e) => handleAnimationSpeedChange(Number(e.currentTarget.value))}
                onTouchEnd={(e) => handleAnimationSpeedChange(Number(e.currentTarget.value))}
                onBlur={(e) => handleAnimationSpeedChange(Number(e.currentTarget.value))}
                onKeyUp={(e) => handleAnimationSpeedChange(Number(e.currentTarget.value))}
                className="w-full accent-[#0a261d]"
              />
              <div className="mt-2 flex justify-between text-[11px] font-semibold text-stone-400">
                <span>Yavaş</span>
                <span>Hızlı</span>
              </div>
            </div>
          </div>

          {/* Yeni duyuru ekle */}
          <div className="bg-stone-50 border border-stone-200 rounded-xl p-5">
            <h3 className="font-bold text-sm text-stone-800 mb-3 flex items-center gap-2">
              <Plus className="w-4 h-4 text-[#0a261d]" /> Yeni Duyuru Ekle
            </h3>
            <div className="space-y-3">
              <input
                type="text"
                placeholder="Örn: 6000 TL VE ÜZERİ SİPARİşžLERDE KARGO BEDAVA!"
                value={newBannerText}
                onChange={e => setNewBannerText(e.target.value)}
                onKeyDown={async e => {
                  if (e.key === 'Enter' && newBannerText.trim()) {
                    e.preventDefault();
                    await handleAddBanner();
                  }
                }}
                className="w-full border border-stone-300 focus:border-[#D4AF37] focus:ring-2 focus:ring-[#D4AF37]/20 p-3 rounded-xl text-sm outline-none transition-all"
              />
              <div className="flex flex-wrap gap-3">
                <label className="flex items-center gap-2 cursor-pointer px-4 border border-stone-300 rounded-xl bg-white hover:bg-stone-50 transition-colors select-none h-[42px]">
                  <input
                    type="checkbox"
                    checked={newBannerSticky}
                    onChange={e => setNewBannerSticky(e.target.checked)}
                    className="w-4 h-4 rounded accent-[#0a261d]"
                  />
                  <span className="text-sm font-medium text-stone-700 whitespace-nowrap">ðŸ“Œ Sabit (Sticky)</span>
                </label>
                <button
                  onClick={handleAddBanner}
                  disabled={!newBannerText.trim()}
                  className="bg-[#0a261d] text-white px-5 py-2.5 rounded-xl text-sm hover:bg-[#D4AF37] hover:text-[#0a261d] transition-colors font-bold flex items-center gap-2 disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  <Plus className="w-4 h-4" /> Ekle
                </button>
              </div>
            </div>
          </div>

          {/* Duyuru listesi */}
          {banners.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 border-2 border-dashed border-stone-200 rounded-xl bg-stone-50">
              <div className="w-12 h-12 rounded-full bg-stone-200 flex items-center justify-center mb-3">
                <Pencil className="w-5 h-5 text-stone-400" />
              </div>
              <p className="text-stone-500 font-medium">Henüz duyuru eklenmemiş</p>
              <p className="text-stone-400 text-sm mt-1">Yukarıdaki formdan ilk duyuruyu ekleyin.</p>
            </div>
          ) : (
            <div className="space-y-2">
              <div className="flex items-center justify-between mb-1">
                <p className="text-xs font-bold uppercase tracking-wider text-stone-400">Aktif Duyurular</p>
                <p className="text-xs text-stone-400">Satırı sürükleyerek sıralayabilirsiniz</p>
              </div>
              {banners.map((b, idx) => (
                <div
                  key={b.id}
                  draggable
                  onDragStart={(e) => handleDragStart(e, idx)}
                  onDragOver={handleDragOver}
                  onDrop={(e) => handleDropItem(e, idx)}
                  className={`flex items-center gap-3 bg-white border border-stone-200 px-4 py-3 rounded-xl shadow-sm hover:border-[#D4AF37]/50 hover:shadow-md transition-all group ${draggedAnnouncementIdx === idx ? 'opacity-40 scale-[0.98] border-[#D4AF37]' : ''}`}
                >
                  {/* Drag handle */}
                  <div className="cursor-grab active:cursor-grabbing text-stone-300 hover:text-stone-500 transition-colors shrink-0">
                    <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
                      <circle cx="9" cy="5" r="1.5" /><circle cx="15" cy="5" r="1.5" />
                      <circle cx="9" cy="12" r="1.5" /><circle cx="15" cy="12" r="1.5" />
                      <circle cx="9" cy="19" r="1.5" /><circle cx="15" cy="19" r="1.5" />
                    </svg>
                  </div>

                  {/* Order badge */}
                  <span className="text-xs font-mono font-bold text-stone-400 bg-stone-100 w-6 h-6 flex items-center justify-center rounded-full shrink-0">
                    {idx + 1}
                  </span>

                  {/* Content - inline edit or view mode */}
                  <div className="flex-1 min-w-0">
                    {editingAnnouncementId === b.id ? (
                      <div className="flex items-center gap-2">
                        <input
                          type="text"
                          value={editAnnouncementText}
                          onChange={e => setEditAnnouncementText(e.target.value)}
                          onKeyDown={async (e) => {
                            if (e.key === 'Enter' && editAnnouncementText.trim()) {
                              await handleSaveEdit(b.id);
                            }
                            if (e.key === 'Escape') setEditingAnnouncementId(null);
                          }}
                          autoFocus
                          className="flex-1 border border-[#D4AF37] focus:ring-2 focus:ring-[#D4AF37]/20 p-2 rounded-xl text-sm outline-none font-medium bg-amber-50 min-w-0"
                        />
                        <button
                          onClick={() => handleSaveEdit(b.id)}
                          className="bg-[#0a261d] text-white p-2 rounded-xl hover:bg-[#D4AF37] hover:text-[#0a261d] transition-colors shrink-0"
                          title="Kaydet"
                        >
                          <CheckCircle className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => setEditingAnnouncementId(null)}
                          className="text-stone-400 hover:text-stone-700 p-2 rounded-xl hover:bg-stone-100 transition-colors shrink-0"
                          title="İptal"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                    ) : (
                      <span
                        className="text-sm font-medium text-stone-800 cursor-pointer hover:text-[#0a261d] transition-colors block truncate"
                        onDoubleClick={() => { setEditingAnnouncementId(b.id); setEditAnnouncementText(b.text); }}
                        title="Düzenlemek için çift tıklayın"
                      >
                        {b.text}
                      </span>
                    )}
                  </div>

                  {b.isSticky && (
                    <span className="shrink-0 text-[10px] font-bold bg-amber-50 text-amber-600 border border-amber-200 px-2 py-0.5 rounded-full" title="Sticky (sabit)">
                      ðŸ“Œ
                    </span>
                  )}

                  {/* Action buttons - visible on hover */}
                  <div className="flex items-center gap-1 shrink-0 opacity-0 group-hover:opacity-100 transition-opacity">
                    <button
                      onClick={() => { setEditingAnnouncementId(b.id); setEditAnnouncementText(b.text); }}
                      className="text-stone-400 hover:text-[#0a261d] p-1.5 rounded-lg hover:bg-stone-100 transition-colors"
                      title="Düzenle"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={async () => {
                        if (confirm('Bu duyuruyu silmek istiyor musunuz?')) {
                          try {
                            await deleteDoc(doc(db, 'banners', b.id));
                            const updatedBanners = banners
                              .filter((banner) => banner.id !== b.id)
                              .map((banner, nextIndex) => ({ ...banner, order: nextIndex }));
                            setBanners(updatedBanners);
                            syncPublicBannerPreview(updatedBanners);
                          } catch (e: any) { alert('Silinemedi: ' + e.message); }
                        }
                      }}
                      className="text-stone-300 hover:text-red-500 p-1.5 rounded-lg hover:bg-red-50 transition-colors"
                      title="Sil"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
