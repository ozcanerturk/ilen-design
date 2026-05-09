import React, { useState, useEffect } from 'react';
import { db } from '../../services/firebaseDb';
import { collection, getDocs, getDoc, deleteDoc, doc, setDoc, addDoc, writeBatch, serverTimestamp } from 'firebase/firestore/lite';
import { Plus, Trash2, Edit2, Pencil, X, CheckCircle, ChevronDown, ChevronUp, Pin } from 'lucide-react';
import { writeHomepageAnnouncementSnapshot } from '../../services/homepageSnapshotAdmin';
import { removeLocalStorageIfPresent, writeJsonLocalStorageIfChanged, writeLocalStorageIfChanged } from '../../utils/localStorage';
import { showAdminToast } from '../ui/AdminToast';
import type { TopBannerMessage } from '../layout/appHeaderTypes';

interface Banner {
  id: string;
  text: string;
  order: number;
  position?: 'left' | 'center' | 'right';
  animationMode?: 'marquee' | 'marqueeReverse' | 'marqueeSingle' | 'marqueeSingleFast' | 'slider' | 'countdown';
  animationSpeed?: number;
  backgroundColor?: string;
  textColor?: string;
  fontSize?: number;
  countdownEndsAt?: string;
  borderBottomEnabled?: boolean;
  isSticky?: boolean;
}

interface AdminAnnouncementsProps {
  openSections: { [key: string]: boolean };
  toggleSection: (section: string) => void;
}

type AnnouncementSettings = {
  animationMode: NonNullable<Banner['animationMode']>;
  animationSpeed: number;
  backgroundColor: string;
  textColor: string;
  fontSize: number;
  borderBottomEnabled: boolean;
};

const DEFAULT_ANNOUNCEMENT_BACKGROUND = '#0a261d';
const DEFAULT_ANNOUNCEMENT_TEXT = '#D4AF37';
const DEFAULT_ANNOUNCEMENT_SETTINGS: AnnouncementSettings = {
  animationMode: 'marquee',
  animationSpeed: 5,
  backgroundColor: DEFAULT_ANNOUNCEMENT_BACKGROUND,
  textColor: DEFAULT_ANNOUNCEMENT_TEXT,
  fontSize: 12,
  borderBottomEnabled: false,
};
const ANNOUNCEMENT_SETTINGS_DOC = doc(db, 'settings', 'announcement');

const getErrorMessage = (error: unknown) =>
  error instanceof Error ? error.message : String(error);

const toDatetimeLocalValue = (value?: string) => {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  const timezoneOffsetMs = date.getTimezoneOffset() * 60000;
  return new Date(date.getTime() - timezoneOffsetMs).toISOString().slice(0, 16);
};

export default function AdminAnnouncements({
  openSections,
  toggleSection,
}: AdminAnnouncementsProps) {
  const normalizeAnimationMode = React.useCallback((mode?: unknown): NonNullable<Banner['animationMode']> => {
    if (mode === 'marqueeFast' || mode === 'marqueeSlow') return 'marquee';
    if (
      mode === 'marquee' ||
      mode === 'marqueeReverse' ||
      mode === 'marqueeSingle' ||
      mode === 'marqueeSingleFast' ||
      mode === 'slider' ||
      mode === 'countdown'
    ) {
      return mode;
    }
    return 'marquee';
  }, []);

  const normalizeAnimationSpeed = React.useCallback((speed?: number) => {
    if (typeof speed !== 'number' || Number.isNaN(speed)) return 5;
    return Math.min(10, Math.max(1, Math.round(speed)));
  }, []);

  const normalizeColor = React.useCallback((value: unknown, fallback: string) => {
    if (typeof value === 'string' && /^#[0-9a-f]{6}$/iu.test(value.trim())) {
      return value.trim();
    }
    return fallback;
  }, []);

  const normalizeFontSize = React.useCallback((size?: number) => {
    if (typeof size !== 'number' || Number.isNaN(size)) return 12;
    return Math.min(18, Math.max(9, Math.round(size)));
  }, []);

  const syncPublicBannerPreview = React.useCallback((nextBanners: Banner[], settings?: AnnouncementSettings) => {
    const previewItems: TopBannerMessage[] = [...nextBanners]
      .sort((a, b) => (a.order || 0) - (b.order || 0))
      .filter((banner) => banner.text.trim().length > 0)
      .map((banner) => ({
        text: banner.text,
        position: banner.position || 'center',
        animationMode: settings?.animationMode ?? normalizeAnimationMode(banner.animationMode),
        animationSpeed: settings?.animationSpeed ?? normalizeAnimationSpeed(banner.animationSpeed),
        backgroundColor: settings?.backgroundColor ?? normalizeColor(banner.backgroundColor, DEFAULT_ANNOUNCEMENT_BACKGROUND),
        textColor: settings?.textColor ?? normalizeColor(banner.textColor, DEFAULT_ANNOUNCEMENT_TEXT),
        fontSize: settings?.fontSize ?? normalizeFontSize(banner.fontSize),
        countdownEndsAt: banner.countdownEndsAt,
        borderBottomEnabled: settings?.borderBottomEnabled ?? (banner.borderBottomEnabled === true),
        isSticky: !!banner.isSticky,
        order: banner.order || 0,
      }));

    try {
      if (previewItems.length > 0) {
        writeLocalStorageIfChanged('hasBanner', 'true');
        writeJsonLocalStorageIfChanged('cachedBannerMessages', previewItems);
        writeLocalStorageIfChanged('cachedBannerMessagesUpdatedAt', String(Date.now()));
      } else {
        writeLocalStorageIfChanged('hasBanner', 'false');
        removeLocalStorageIfPresent('cachedBannerMessages');
        writeLocalStorageIfChanged('cachedBannerMessagesUpdatedAt', String(Date.now()));
      }
    } catch {
      // Same-tab preview sync is best-effort; Firestore is still the source of truth.
    }

    void writeHomepageAnnouncementSnapshot(previewItems).catch((error) => {
      console.warn('Public duyuru snapshot güncellenemedi:', error);
    });
    window.dispatchEvent(new CustomEvent('announcementBannersChanged', { detail: previewItems }));
  }, [normalizeAnimationMode, normalizeAnimationSpeed, normalizeColor, normalizeFontSize]);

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
    syncPublicBannerPreview(updatedList, announcementSettings);
    try {
      const batch = writeBatch(db);
      updatedList.forEach((banner, index) => {
        batch.set(doc(db, 'banners', banner.id), { order: index }, { merge: true });
      });
      await batch.commit();
    } catch (err: unknown) { showAdminToast('Sıralama güncellenemedi: ' + getErrorMessage(err)); }
  };
  const [banners, setBanners] = useState<Banner[]>([]);
  const [newBannerText, setNewBannerText] = useState('');
  const [announcementSettings, setAnnouncementSettings] = useState<AnnouncementSettings>(DEFAULT_ANNOUNCEMENT_SETTINGS);
  const persistedAnnouncementSettingsRef = React.useRef<AnnouncementSettings>(DEFAULT_ANNOUNCEMENT_SETTINGS);
  const [newBannerSticky, setNewBannerSticky] = useState(false);
  const [newBannerCountdownEndsAt, setNewBannerCountdownEndsAt] = useState('');
  const [editingAnnouncementId, setEditingAnnouncementId] = useState<string | null>(null);
  const [editAnnouncementText, setEditAnnouncementText] = useState('');

  const persistAnnouncementSettings = React.useCallback(async (nextSettings: AnnouncementSettings) => {
    const previousSettings = persistedAnnouncementSettingsRef.current;
    const hasChanged =
      previousSettings.animationMode !== nextSettings.animationMode ||
      previousSettings.animationSpeed !== nextSettings.animationSpeed ||
      previousSettings.backgroundColor !== nextSettings.backgroundColor ||
      previousSettings.textColor !== nextSettings.textColor ||
      previousSettings.fontSize !== nextSettings.fontSize ||
      previousSettings.borderBottomEnabled !== nextSettings.borderBottomEnabled;

    if (!hasChanged) return false;

    await setDoc(ANNOUNCEMENT_SETTINGS_DOC, {
      ...nextSettings,
      updatedAt: serverTimestamp(),
    }, { merge: true });
    persistedAnnouncementSettingsRef.current = nextSettings;
    return true;
  }, []);

  const loadBanners = React.useCallback(async () => {
    try {
      const [snapshot, settingsSnapshot] = await Promise.all([
        getDocs(collection(db, 'banners')),
        getDoc(ANNOUNCEMENT_SETTINGS_DOC),
      ]);
      const items: Banner[] = [];
      snapshot.forEach(d => items.push({ id: d.id, ...d.data() } as Banner));
      items.sort((a, b) => (a.order || 0) - (b.order || 0));
      const settingsData = settingsSnapshot.exists() ? settingsSnapshot.data() : {};
      const nextSettings = {
        animationMode: normalizeAnimationMode(settingsData.animationMode ?? items[0]?.animationMode),
        animationSpeed: normalizeAnimationSpeed((settingsData.animationSpeed as number | undefined) ?? items[0]?.animationSpeed),
        backgroundColor: normalizeColor(settingsData.backgroundColor ?? items[0]?.backgroundColor, DEFAULT_ANNOUNCEMENT_BACKGROUND),
        textColor: normalizeColor(settingsData.textColor ?? items[0]?.textColor, DEFAULT_ANNOUNCEMENT_TEXT),
        fontSize: normalizeFontSize((settingsData.fontSize as number | undefined) ?? items[0]?.fontSize),
        borderBottomEnabled: typeof settingsData.borderBottomEnabled === 'boolean'
          ? settingsData.borderBottomEnabled
          : items[0]?.borderBottomEnabled === true,
      };
      setBanners(items);
      setAnnouncementSettings(nextSettings);
      persistedAnnouncementSettingsRef.current = nextSettings;
      syncPublicBannerPreview(items, nextSettings);
      return items;
    } catch (err) { console.error("Duyurular yüklenirken hata:", err); }
    return [];
  }, [normalizeAnimationMode, normalizeAnimationSpeed, normalizeColor, normalizeFontSize, syncPublicBannerPreview]);

  useEffect(() => { loadBanners(); }, [loadBanners]);

  const handleAddBanner = async () => {
    if (!newBannerText.trim()) return;
    try {
      await addDoc(collection(db, 'banners'), {
        text: newBannerText.trim(),
        ...(announcementSettings.animationMode === 'countdown' && newBannerCountdownEndsAt ? { countdownEndsAt: new Date(newBannerCountdownEndsAt).toISOString() } : {}),
        isSticky: newBannerSticky,
        order: banners.length
      });
      setNewBannerText('');
      setNewBannerSticky(false);
      setNewBannerCountdownEndsAt('');
      await loadBanners();
    } catch (e: unknown) { showAdminToast('Eklenemedi: ' + getErrorMessage(e)); }
  };

  const handleAnimationModeChange = async (mode: NonNullable<Banner['animationMode']>) => {
    const normalizedMode = normalizeAnimationMode(mode);
    const nextSettings = { ...announcementSettings, animationMode: normalizedMode };
    setAnnouncementSettings(nextSettings);
    try {
      await persistAnnouncementSettings(nextSettings);
      const updatedBanners = banners.map(banner => ({ ...banner, animationMode: normalizedMode }));
      setBanners(updatedBanners);
      syncPublicBannerPreview(updatedBanners, nextSettings);
    } catch (err: unknown) {
      showAdminToast('Hareket modu güncellenemedi: ' + getErrorMessage(err));
      loadBanners();
    }
  };

  const handleAnimationSpeedChange = async (speed: number) => {
    const normalizedSpeed = normalizeAnimationSpeed(speed);
    const nextSettings = { ...announcementSettings, animationSpeed: normalizedSpeed };
    setAnnouncementSettings(nextSettings);

    try {
      await persistAnnouncementSettings(nextSettings);
      const updatedBanners = banners.map(banner => ({ ...banner, animationSpeed: normalizedSpeed }));
      setBanners(updatedBanners);
      syncPublicBannerPreview(updatedBanners, nextSettings);
    } catch (err: unknown) {
      showAdminToast('Hareket hızı güncellenemedi: ' + getErrorMessage(err));
      loadBanners();
    }
  };

  const handleStyleSettingChange = async (patch: Partial<Pick<Banner, 'backgroundColor' | 'textColor' | 'fontSize' | 'borderBottomEnabled'>>) => {
    const normalizedPatch = {
      ...(patch.backgroundColor ? { backgroundColor: normalizeColor(patch.backgroundColor, DEFAULT_ANNOUNCEMENT_BACKGROUND) } : {}),
      ...(patch.textColor ? { textColor: normalizeColor(patch.textColor, DEFAULT_ANNOUNCEMENT_TEXT) } : {}),
      ...(typeof patch.fontSize === 'number' ? { fontSize: normalizeFontSize(patch.fontSize) } : {}),
      ...(typeof patch.borderBottomEnabled === 'boolean' ? { borderBottomEnabled: patch.borderBottomEnabled } : {}),
    };

    if (Object.keys(normalizedPatch).length === 0) return;

    const nextSettings = { ...announcementSettings, ...normalizedPatch };
    setAnnouncementSettings(nextSettings);

    try {
      await persistAnnouncementSettings(nextSettings);
      const updatedBanners = banners.map((banner) => ({ ...banner, ...normalizedPatch }));
      setBanners(updatedBanners);
      syncPublicBannerPreview(updatedBanners, nextSettings);
    } catch (err: unknown) {
      showAdminToast('Duyuru tasarımı güncellenemedi: ' + getErrorMessage(err));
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
      syncPublicBannerPreview(updatedBanners, announcementSettings);
    } catch (err: unknown) { showAdminToast('Güncellenemedi: ' + getErrorMessage(err)); }
  };

  const handleBannerPatch = async (id: string, patch: Partial<Banner>) => {
    try {
      await setDoc(doc(db, 'banners', id), patch, { merge: true });
      const updatedBanners = banners.map((banner) =>
        banner.id === id ? { ...banner, ...patch } : banner
      );
      setBanners(updatedBanners);
      syncPublicBannerPreview(updatedBanners, announcementSettings);
    } catch (err: unknown) {
      showAdminToast('Duyuru güncellenemedi: ' + getErrorMessage(err));
    }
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
                <option value="marqueeReverse">Ters yönde şerit</option>
                <option value="marqueeSingle">Tek tek kayan</option>
                <option value="marqueeSingleFast">Hızlı tek tek kayan</option>
                <option value="slider">Slider</option>
                <option value="countdown">Geri sayım</option>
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

          {/* Duyuru tasarımı */}
          <div className="grid gap-4 rounded-xl border border-stone-200 bg-stone-50 p-5 md:grid-cols-4">
            <div>
              <label className="mb-2 block text-xs font-bold uppercase tracking-wider text-stone-500">
                Arka plan rengi
              </label>
              <div className="flex items-center gap-3">
                <input
                  type="color"
                  value={normalizeColor(announcementSettings.backgroundColor, DEFAULT_ANNOUNCEMENT_BACKGROUND)}
                  onChange={(e) => setAnnouncementSettings((prev) => ({ ...prev, backgroundColor: e.target.value }))}
                  onBlur={(e) => handleStyleSettingChange({ backgroundColor: e.currentTarget.value })}
                  className="h-11 w-14 cursor-pointer rounded-lg border border-stone-300 bg-white p-1"
                  aria-label="Duyuru arka plan rengi"
                />
                <input
                  type="text"
                  value={announcementSettings.backgroundColor}
                  onChange={(e) => setAnnouncementSettings((prev) => ({ ...prev, backgroundColor: e.target.value }))}
                  onBlur={(e) => handleStyleSettingChange({ backgroundColor: e.currentTarget.value })}
                  className="min-w-0 flex-1 rounded-xl border border-stone-300 bg-white p-3 text-sm font-mono outline-none focus:border-[#D4AF37] focus:ring-2 focus:ring-[#D4AF37]/20"
                />
              </div>
            </div>

            <div>
              <label className="mb-2 block text-xs font-bold uppercase tracking-wider text-stone-500">
                Yazı rengi
              </label>
              <div className="flex items-center gap-3">
                <input
                  type="color"
                  value={normalizeColor(announcementSettings.textColor, DEFAULT_ANNOUNCEMENT_TEXT)}
                  onChange={(e) => setAnnouncementSettings((prev) => ({ ...prev, textColor: e.target.value }))}
                  onBlur={(e) => handleStyleSettingChange({ textColor: e.currentTarget.value })}
                  className="h-11 w-14 cursor-pointer rounded-lg border border-stone-300 bg-white p-1"
                  aria-label="Duyuru yazı rengi"
                />
                <input
                  type="text"
                  value={announcementSettings.textColor}
                  onChange={(e) => setAnnouncementSettings((prev) => ({ ...prev, textColor: e.target.value }))}
                  onBlur={(e) => handleStyleSettingChange({ textColor: e.currentTarget.value })}
                  className="min-w-0 flex-1 rounded-xl border border-stone-300 bg-white p-3 text-sm font-mono outline-none focus:border-[#D4AF37] focus:ring-2 focus:ring-[#D4AF37]/20"
                />
              </div>
            </div>

            <div>
              <div className="mb-2 flex items-center justify-between gap-3">
                <label className="block text-xs font-bold uppercase tracking-wider text-stone-500">
                  Font boyutu
                </label>
                <span className="rounded-full bg-white px-2.5 py-1 text-xs font-bold text-stone-600">
                  {announcementSettings.fontSize}px
                </span>
              </div>
              <input
                type="range"
                min={9}
                max={18}
                step={1}
                value={announcementSettings.fontSize}
                onChange={(e) => setAnnouncementSettings((prev) => ({ ...prev, fontSize: Number(e.target.value) }))}
                onMouseUp={(e) => handleStyleSettingChange({ fontSize: Number(e.currentTarget.value) })}
                onTouchEnd={(e) => handleStyleSettingChange({ fontSize: Number(e.currentTarget.value) })}
                onBlur={(e) => handleStyleSettingChange({ fontSize: Number(e.currentTarget.value) })}
                className="w-full accent-[#0a261d]"
              />
            </div>

            <div>
              <label className="mb-2 block text-xs font-bold uppercase tracking-wider text-stone-500">
                Alt sarı çizgi
              </label>
              <button
                type="button"
                onClick={() => {
                  const nextValue = !announcementSettings.borderBottomEnabled;
                  setAnnouncementSettings((prev) => ({ ...prev, borderBottomEnabled: nextValue }));
                  void handleStyleSettingChange({ borderBottomEnabled: nextValue });
                }}
                className={`flex h-11 w-full items-center justify-between rounded-xl border px-3 text-sm font-bold transition-colors ${
                  announcementSettings.borderBottomEnabled
                    ? 'border-[#D4AF37] bg-[#0a261d] text-[#D4AF37]'
                    : 'border-stone-300 bg-white text-stone-600 hover:bg-stone-50'
                }`}
                aria-pressed={announcementSettings.borderBottomEnabled}
              >
                <span>{announcementSettings.borderBottomEnabled ? 'Açık' : 'Kapalı'}</span>
                <span
                  className={`relative h-5 w-9 rounded-full transition-colors ${
                    announcementSettings.borderBottomEnabled ? 'bg-[#D4AF37]' : 'bg-stone-300'
                  }`}
                >
                  <span
                    className={`absolute top-0.5 h-4 w-4 rounded-full bg-white shadow-sm transition-transform ${
                      announcementSettings.borderBottomEnabled ? 'left-4' : 'left-0.5'
                    }`}
                  />
                </span>
              </button>
            </div>

            <div
              className="md:col-span-4 rounded-xl px-4 py-3 text-center text-xs font-bold uppercase tracking-[0.16em]"
              style={{
                backgroundColor: normalizeColor(announcementSettings.backgroundColor, DEFAULT_ANNOUNCEMENT_BACKGROUND),
                color: normalizeColor(announcementSettings.textColor, DEFAULT_ANNOUNCEMENT_TEXT),
                fontSize: `${normalizeFontSize(announcementSettings.fontSize)}px`,
                borderBottom: announcementSettings.borderBottomEnabled ? '3px solid #D4AF37' : '0 solid transparent',
              }}
            >
              Duyuru önizleme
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
                placeholder="Örn: 6000 TL VE ÜZERİ SİPARİŞLERDE KARGO BEDAVA!"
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
              {announcementSettings.animationMode === 'countdown' && (
                <div>
                  <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-stone-500">
                    Geri sayım bitiş tarihi
                  </label>
                  <input
                    type="datetime-local"
                    value={newBannerCountdownEndsAt}
                    onChange={(e) => setNewBannerCountdownEndsAt(e.target.value)}
                    className="w-full rounded-xl border border-stone-300 bg-white p-3 text-sm outline-none transition-all focus:border-[#D4AF37] focus:ring-2 focus:ring-[#D4AF37]/20"
                  />
                </div>
              )}
              <div className="flex flex-wrap gap-3">
                <label className="flex items-center gap-2 cursor-pointer px-4 border border-stone-300 rounded-xl bg-white hover:bg-stone-50 transition-colors select-none h-[42px]">
                  <input
                    type="checkbox"
                    checked={newBannerSticky}
                    onChange={e => setNewBannerSticky(e.target.checked)}
                    className="w-4 h-4 rounded accent-[#0a261d]"
                  />
                  <span className="inline-flex items-center gap-1.5 text-sm font-medium text-stone-700 whitespace-nowrap">
                    <Pin className="h-3.5 w-3.5" />
                    Sabit (Sticky)
                  </span>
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
                      <div className="space-y-2">
                        <span
                          className="block truncate text-sm font-medium text-stone-800 cursor-pointer hover:text-[#0a261d] transition-colors"
                          onDoubleClick={() => { setEditingAnnouncementId(b.id); setEditAnnouncementText(b.text); }}
                          title="Düzenlemek için çift tıklayın"
                        >
                          {b.text}
                        </span>
                        {announcementSettings.animationMode === 'countdown' && (
                          <label className="flex max-w-sm items-center gap-2 text-[11px] font-semibold text-stone-500">
                            <span className="shrink-0">Bitiş</span>
                            <input
                              type="datetime-local"
                              value={toDatetimeLocalValue(b.countdownEndsAt)}
                              onChange={(event) => {
                                const nextValue = event.target.value
                                  ? new Date(event.target.value).toISOString()
                                  : '';
                                void handleBannerPatch(b.id, { countdownEndsAt: nextValue });
                              }}
                              className="min-w-0 flex-1 rounded-lg border border-stone-200 bg-stone-50 px-2 py-1.5 text-xs outline-none focus:border-[#D4AF37] focus:ring-2 focus:ring-[#D4AF37]/20"
                            />
                          </label>
                        )}
                      </div>
                    )}
                  </div>

                  {b.isSticky && (
                    <span className="inline-flex shrink-0 items-center gap-1 text-[10px] font-bold bg-amber-50 text-amber-600 border border-amber-200 px-2 py-0.5 rounded-full" title="Sticky (sabit)">
                      <Pin className="h-3 w-3" />
                      Sabit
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
                            syncPublicBannerPreview(updatedBanners, announcementSettings);
                          } catch (e: unknown) { showAdminToast('Silinemedi: ' + getErrorMessage(e)); }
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
