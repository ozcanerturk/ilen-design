import React, { useState, useEffect } from 'react';
import { db } from '../../services/firebaseDb';
import { collection, getDocs, getDoc, deleteDoc, doc, setDoc, addDoc, writeBatch } from 'firebase/firestore/lite';
import { Pencil, Trash2, X, ChevronDown, ChevronUp, Film, GripVertical, ImagePlus, Link2, Plus, Save } from 'lucide-react';
import { uploadResponsiveImageToCloudflareR2, uploadToCloudflareR2 } from '../../utils/imageUpload';
import { writeHomepageStorySettingsSnapshot, writeHomepageStorySnapshot } from '../../services/homepageSnapshotAdmin';
import { DEFAULT_HOMEPAGE_STORY_SETTINGS, readCachedHomepageSnapshot } from '../../services/homepageSnapshot';
import { extractYoutubeId } from '../../utils/youtube';
import { showAdminToast } from '../ui/AdminToast';
import { useObjectUrl } from '../../hooks/useObjectUrls';
import ImageFocusPicker from './ImageFocusPicker';
import { STORY_THUMBNAIL_VARIANTS, type ResponsiveImageVariant } from '../../utils/imageVariants';

interface StoryItem {
  type: 'image' | 'video' | 'youtube';
  url: string;
}

interface Story {
  id: string;
  imageUrl?: string;
  thumbnailUrl?: string;
  thumbnailVariants?: ResponsiveImageVariant[];
  thumbnailObjectPosition?: string;
  thumbnailObjectPositionMobile?: string;
  title?: string;
  items?: StoryItem[];
  order: number;
}

interface AdminStoriesProps {
  openSections: { [key: string]: boolean };
  toggleSection: (section: string) => void;
}

const STORY_ITEM_TYPES = new Set<StoryItem['type']>(['image', 'video', 'youtube']);

const normalizeStoryOrder = (value: unknown, fallback: number) =>
  typeof value === 'number' && Number.isFinite(value) ? value : fallback;

const getErrorMessage = (error: unknown) =>
  error instanceof Error ? error.message : typeof error === 'string' ? error : 'Bilinmeyen hata';

const isStoryItem = (value: unknown): value is StoryItem => {
  if (!value || typeof value !== 'object') return false;
  const item = value as Partial<StoryItem>;
  return typeof item.url === 'string' &&
    typeof item.type === 'string' &&
    STORY_ITEM_TYPES.has(item.type as StoryItem['type']);
};

const normalizeStoryItems = (items: unknown): StoryItem[] =>
  Array.isArray(items) ? items.filter(isStoryItem) : [];

const sortStoriesByOrder = (items: Story[]) => [...items].sort((a, b) => a.order - b.order);

const getNextStoryOrder = (items: Story[]) =>
  items.reduce((maxOrder, story) => Math.max(maxOrder, normalizeStoryOrder(story.order, -1)), -1) + 1;

const syncHomepageStorySnapshot = async (items: Story[]) => {
  try {
    await writeHomepageStorySnapshot(items);
    return true;
  } catch (err) {
    console.warn('Hikaye snapshot guncellenemedi:', err);
    return false;
  }
};

export default function AdminStories({
  openSections,
  toggleSection,
}: AdminStoriesProps) {
  const [draggedStoryIdx, setDraggedStoryIdx] = useState<number | null>(null);

  const handleDragStart = (e: React.DragEvent, idx: number) => {
    e.dataTransfer.setData('text/plain', idx.toString());
    setDraggedStoryIdx(idx);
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
      setDraggedStoryIdx(null);
      return;
    }

    setDraggedStoryIdx(null);
    const newList = [...stories];
    const item = newList.splice(draggedIdx, 1)[0];
    newList.splice(dropIdx, 0, item);
    const updatedList = newList.map((b, i) => ({ ...b, order: i }));
    setStories(updatedList);
    try {
      const batch = writeBatch(db);
      updatedList.forEach((story, index) => {
        batch.set(doc(db, 'stories', story.id), { order: index }, { merge: true });
      });
      await batch.commit();
      const snapshotSynced = await syncHomepageStorySnapshot(updatedList);
      if (!snapshotSynced) {
        showAdminToast('Sıralama güncellendi, ancak anasayfa hikaye önbelleği güncellenemedi. Firestore rules yayında değilse rules deploy edilmelidir.');
      }
    } catch (err: unknown) { showAdminToast('Sıralama güncellenemedi: ' + getErrorMessage(err)); }
  };
  const handleStoryReorder = async (index: number, direction: 'up' | 'down') => {
    if ((direction === 'up' && index === 0) || (direction === 'down' && index === stories.length - 1)) return;
    const swapIndex = direction === 'up' ? index - 1 : index + 1;
    const previousStories = stories;
    const nextStories = [...stories];
    [nextStories[index], nextStories[swapIndex]] = [nextStories[swapIndex], nextStories[index]];
    const updatedStories = nextStories.map((story, order) => ({ ...story, order }));
    setStories(updatedStories);

    try {
      const batch = writeBatch(db);
      updatedStories.forEach((story) => {
        batch.set(doc(db, 'stories', story.id), { order: story.order }, { merge: true });
      });
      await batch.commit();
      const snapshotSynced = await syncHomepageStorySnapshot(updatedStories);
      if (!snapshotSynced) {
        showAdminToast('Sıralama güncellendi, ancak anasayfa hikaye önbelleği güncellenemedi. Firestore rules yayında değilse rules deploy edilmelidir.');
      }
    } catch (err: unknown) {
      setStories(previousStories);
      showAdminToast('Sıralama güncellenemedi: ' + getErrorMessage(err));
    }
  };
  const [stories, setStories] = useState<Story[]>([]);
  const [newStoryTitle, setNewStoryTitle] = useState('');
  const [newStoryFiles, setNewStoryFiles] = useState<File[]>([]);
  const [newStoryYoutube, setNewStoryYoutube] = useState('');
  const [newStoryThumbnail, setNewStoryThumbnail] = useState<File | null>(null);
  const [storyUploading, setStoryUploading] = useState(false);
  const [editingStoryId, setEditingStoryId] = useState<string | null>(null);
  const [editingStoryItems, setEditingStoryItems] = useState<StoryItem[]>([]);
  const [editingStoryThumbnailUrl, setEditingStoryThumbnailUrl] = useState<string>('');
  const [storyThumbnailObjectPosition, setStoryThumbnailObjectPosition] = useState('50% 50%');
  const [storyThumbnailObjectPositionMobile, setStoryThumbnailObjectPositionMobile] = useState<string | undefined>(undefined);
  const [showStoryTitles, setShowStoryTitles] = useState(() => readCachedHomepageSnapshot()?.storySettings?.showTitles ?? DEFAULT_HOMEPAGE_STORY_SETTINGS.showTitles);
  const [storyTitlesSaving, setStoryTitlesSaving] = useState(false);
  const newStoryThumbnailPreviewUrl = useObjectUrl(newStoryThumbnail);

  const loadStories = async () => {
    try {
      const snapshot = await getDocs(collection(db, 'stories'));
      const items: Story[] = [];
      let fallbackOrder = 0;
      snapshot.forEach((docSnap) => {
        const data = docSnap.data();
        items.push({
          id: docSnap.id,
          imageUrl: typeof data.imageUrl === 'string' ? data.imageUrl : undefined,
          thumbnailUrl: typeof data.thumbnailUrl === 'string' ? data.thumbnailUrl : undefined,
          thumbnailVariants: Array.isArray(data.thumbnailVariants) ? data.thumbnailVariants : undefined,
          thumbnailObjectPosition: typeof data.thumbnailObjectPosition === 'string' ? data.thumbnailObjectPosition : undefined,
          title: typeof data.title === 'string' ? data.title : undefined,
          items: normalizeStoryItems(data.items),
          order: normalizeStoryOrder(data.order, fallbackOrder),
        });
        fallbackOrder += 1;
      });
      const sortedStories = sortStoriesByOrder(items);
      setStories(sortedStories);
      return sortedStories;
    } catch (err) {
      console.error("Hikayeler yüklenirken hata:", err);
      throw err;
    }
  };

  useEffect(() => { void loadStories().catch(() => undefined); }, []);

  useEffect(() => {
    let isMounted = true;
    getDoc(doc(db, 'settings', 'homepageSnapshot'))
      .then((snapshot) => {
        if (!isMounted || !snapshot.exists()) return;
        const settings = snapshot.data().storySettings;
        if (settings && typeof settings.showTitles === 'boolean') {
          setShowStoryTitles(settings.showTitles);
        }
      })
      .catch((err) => console.warn('Hikaye gorunum ayari yuklenemedi:', err));

    return () => {
      isMounted = false;
    };
  }, []);

  const handleStoryTitleVisibilityChange = async (nextValue: boolean) => {
    const previousValue = showStoryTitles;
    setShowStoryTitles(nextValue);
    setStoryTitlesSaving(true);

    try {
      await writeHomepageStorySettingsSnapshot({ showTitles: nextValue });
    } catch (err: unknown) {
      setShowStoryTitles(previousValue);
      showAdminToast('Hikaye baslik ayari kaydedilemedi: ' + getErrorMessage(err));
    } finally {
      setStoryTitlesSaving(false);
    }
  };

  const handleAddStory = async () => {
    if (newStoryFiles.length === 0 && !newStoryYoutube.trim()) return;
    setStoryUploading(true);
    try {
      let thumbUrl = '';
      let thumbnailVariants: ResponsiveImageVariant[] = [];
      if (newStoryThumbnail) {
        const uploadedThumbnail = await uploadResponsiveImageToCloudflareR2(newStoryThumbnail, STORY_THUMBNAIL_VARIANTS);
        thumbUrl = uploadedThumbnail.url;
        thumbnailVariants = uploadedThumbnail.variants;
      }

      const items: StoryItem[] = [];

      if (newStoryYoutube.trim()) {
        items.push({ type: 'youtube', url: newStoryYoutube.trim() });
      }

      for (const f of newStoryFiles) {
        const url = await uploadToCloudflareR2(f);
        items.push({ type: 'image', url });
      }

      if (!thumbUrl && items[0] && items[0].type === 'youtube') {
        const videoId = extractYoutubeId(items[0].url);
        if (videoId) thumbUrl = `https://img.youtube.com/vi/${videoId}/hqdefault.jpg`;
      }

      const order = getNextStoryOrder(stories);
      await addDoc(collection(db, 'stories'), {
        title: newStoryTitle.trim(),
        thumbnailUrl: thumbUrl,
        thumbnailVariants,
        thumbnailObjectPosition: storyThumbnailObjectPosition,
        ...(storyThumbnailObjectPositionMobile !== undefined ? { thumbnailObjectPositionMobile: storyThumbnailObjectPositionMobile } : {}),
        items,
        order
      });

      setNewStoryTitle('');
      setNewStoryThumbnail(null);
      setNewStoryFiles([]);
      setNewStoryYoutube('');
      setStoryThumbnailObjectPosition('50% 50%');
      setStoryThumbnailObjectPositionMobile(undefined);
      const latestStories = await loadStories();
      const snapshotSynced = await syncHomepageStorySnapshot(latestStories);
      showAdminToast(snapshotSynced
        ? 'Hikaye eklendi!'
        : 'Hikaye eklendi, ancak anasayfa hikaye önbelleği güncellenemedi. Firestore rules yayında değilse rules deploy edilmelidir.');
    } catch (err: unknown) { showAdminToast('Hata: ' + getErrorMessage(err)); }
    finally { setStoryUploading(false); }
  };

  const handleUpdateStory = async () => {
    if (!editingStoryId) return;
    setStoryUploading(true);
    try {
      let thumbUrl = editingStoryThumbnailUrl;
      let thumbnailVariants = stories.find((story) => story.id === editingStoryId)?.thumbnailVariants || [];
      if (newStoryThumbnail) {
        const uploadedThumbnail = await uploadResponsiveImageToCloudflareR2(newStoryThumbnail, STORY_THUMBNAIL_VARIANTS);
        thumbUrl = uploadedThumbnail.url;
        thumbnailVariants = uploadedThumbnail.variants;
      }

      const itemsToSave = [...editingStoryItems];

      if (newStoryYoutube.trim()) {
        itemsToSave.push({ type: 'youtube', url: newStoryYoutube.trim() });
      }

      for (const f of newStoryFiles) {
        const url = await uploadToCloudflareR2(f);
        itemsToSave.push({ type: 'image', url });
      }

      if (!thumbUrl && itemsToSave[0] && itemsToSave[0].type === 'youtube') {
        const videoId = extractYoutubeId(itemsToSave[0].url);
        if (videoId) thumbUrl = `https://img.youtube.com/vi/${videoId}/hqdefault.jpg`;
      }

      await setDoc(doc(db, 'stories', editingStoryId), {
        title: newStoryTitle.trim(),
        thumbnailUrl: thumbUrl,
        thumbnailVariants,
        thumbnailObjectPosition: storyThumbnailObjectPosition,
        thumbnailObjectPositionMobile: storyThumbnailObjectPositionMobile ?? null,
        items: itemsToSave
      }, { merge: true });

      setEditingStoryId(null);
      setNewStoryTitle('');
      setNewStoryThumbnail(null);
      setNewStoryFiles([]);
      setNewStoryYoutube('');
      setStoryThumbnailObjectPosition('50% 50%');
      setStoryThumbnailObjectPositionMobile(undefined);
      const latestStories = await loadStories();
      const snapshotSynced = await syncHomepageStorySnapshot(latestStories);
      showAdminToast(snapshotSynced
        ? 'Hikaye güncellendi!'
        : 'Hikaye güncellendi, ancak anasayfa hikaye önbelleği güncellenemedi. Firestore rules yayında değilse rules deploy edilmelidir.');
    } catch (err: unknown) { showAdminToast('Hata: ' + getErrorMessage(err)); }
    finally { setStoryUploading(false); }
  };

  return (
    <div className="mb-6 overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-sm">
      <button
        onClick={() => toggleSection('stories')}
        className="flex w-full items-center justify-between gap-4 bg-white p-5 text-left transition-colors hover:bg-stone-50"
      >
        <div className="flex min-w-0 items-center gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#0A261D]/10 text-[#0A261D]">
            <Film className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <h2 className="text-lg font-bold text-stone-900">Ürün Hikayeleri</h2>
            <p className="mt-0.5 text-sm text-stone-500">Anasayfadaki hikaye medyalarını ekleyin, düzenleyin ve sıralayın.</p>
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-3">
          <span className="rounded-full bg-stone-100 px-3 py-1 text-xs font-bold text-stone-600">{stories.length} hikaye</span>
          {openSections.stories ? <ChevronUp className="h-5 w-5 text-stone-500" /> : <ChevronDown className="h-5 w-5 text-stone-500" />}
        </div>
      </button>

      {openSections.stories && (
        <div className="border-t border-stone-100 bg-[#F8F6F0] p-4 sm:p-5">
          <div className="mb-4 flex flex-col gap-3 rounded-2xl border border-stone-200 bg-white p-4 shadow-sm sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h3 className="text-sm font-bold text-stone-900">Anasayfa başlık görünümü</h3>
              <p className="mt-0.5 text-xs text-stone-500">Tüm ürün hikayelerinin başlıklarını anasayfada topluca açıp kapatın.</p>
            </div>
            <button
              type="button"
              onClick={() => handleStoryTitleVisibilityChange(!showStoryTitles)}
              disabled={storyTitlesSaving}
              className={`inline-flex w-full items-center justify-between gap-4 rounded-2xl border bg-white px-3.5 py-2.5 text-left shadow-sm transition-colors sm:w-auto sm:min-w-[210px] ${showStoryTitles ? 'border-[#0A261D]/20' : 'border-stone-200 hover:border-stone-300'} ${storyTitlesSaving ? 'cursor-wait opacity-70' : ''}`}
            >
              <span className="min-w-0">
                <span className="block text-sm font-bold text-stone-900">
                  {showStoryTitles ? 'Başlıklar açık' : 'Başlıklar kapalı'}
                </span>
                <span className="mt-0.5 block text-[11px] font-medium text-stone-500">
                  {storyTitlesSaving ? 'Kaydediliyor...' : 'Anasayfa görünümü'}
                </span>
              </span>
              <span className={`relative h-6 w-11 shrink-0 rounded-full p-0.5 transition-colors ${showStoryTitles ? 'bg-[#0A261D]' : 'bg-stone-300'}`}>
                <span className={`block h-5 w-5 rounded-full bg-white shadow-sm transition-transform ${showStoryTitles ? 'translate-x-5' : 'translate-x-0'}`} />
              </span>
            </button>
          </div>
          <div className="grid grid-cols-1 gap-4 xl:grid-cols-[400px_minmax(0,1fr)]">
            <div className="rounded-2xl border border-stone-200 bg-white p-4 shadow-sm">
              <div className="mb-4 flex items-center justify-between gap-3">
                <div>
                  <h3 className="text-sm font-bold text-stone-900">Yeni Hikaye</h3>
                  <p className="mt-0.5 text-xs text-stone-500">Görsel veya YouTube bağlantısıyla hikaye oluşturun.</p>
                </div>
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#D4AF37]/15 text-[#0A261D]">
                  <ImagePlus className="h-4 w-4" />
                </div>
              </div>

              <div className="space-y-3">
                <div>
                  <label className="mb-1 block text-xs font-bold uppercase tracking-[0.08em] text-stone-500">Başlık</label>
                  <input
                    type="text"
                    value={newStoryTitle}
                    onChange={e => setNewStoryTitle(e.target.value)}
                    className="h-10 w-full rounded-xl border border-stone-200 bg-stone-50 px-3 text-sm outline-none transition-colors focus:border-[#D4AF37] focus:bg-white"
                    placeholder="Başlık yazmadan da eklenebilir"
                  />
                </div>

                <div className="rounded-xl border border-stone-200 bg-stone-50 p-3">
                  <div className="mb-2 flex items-center gap-2 text-xs font-bold uppercase tracking-[0.08em] text-stone-500">
                    <ImagePlus className="h-3.5 w-3.5" />
                    Thumbnail
                  </div>
                  <input type="file" accept="image/*" className="block w-full text-xs text-stone-500 file:mr-3 file:rounded-lg file:border-0 file:bg-white file:px-3 file:py-2 file:text-xs file:font-bold file:text-stone-700"
                    onChange={e => { if (e.target.files?.[0]) setNewStoryThumbnail(e.target.files[0]); }}
                  />
                  <div className="mt-2 rounded-lg border border-amber-200 bg-amber-50/60 px-3 py-2 text-[11px] leading-relaxed text-stone-600">
                    <div className="mb-1 font-bold uppercase tracking-wider text-stone-700">Önerilen ölçüler</div>
                    <ul className="list-disc pl-4 space-y-0.5">
                      <li><span className="font-semibold">Oran:</span> 1:1 (kare) — dairesel hikaye balonu olarak gösterilir.</li>
                      <li><span className="font-semibold">Çözünürlük:</span> 400 × 400 px (min.), ideal 600 × 600 px.</li>
                      <li><span className="font-semibold">Format:</span> JPG / WebP, maks. 200 KB.</li>
                      <li><span className="font-semibold">İpucu:</span> yüz veya ürünü ortalayın; köşeler dairede kırpılır. Odak noktasını aşağıdaki seçiciden ayarlayın.</li>
                    </ul>
                  </div>
                  {newStoryThumbnail && <span className="mt-2 block truncate text-[11px] font-bold text-emerald-600">Seçildi: {newStoryThumbnail.name}</span>}
                  {newStoryThumbnailPreviewUrl && (
                    <div className="mt-3">
                      <ImageFocusPicker
                        imageUrl={newStoryThumbnailPreviewUrl}
                        value={storyThumbnailObjectPosition}
                        onChange={setStoryThumbnailObjectPosition}
                        valueMobile={storyThumbnailObjectPositionMobile}
                        onChangeMobile={setStoryThumbnailObjectPositionMobile}
                        aspectRatio="1 / 1"
                        label="Story thumbnail çerçevesi"
                      />
                    </div>
                  )}
                </div>

                <div className="rounded-xl border border-stone-200 bg-stone-50 p-3">
                  <div className="mb-2 flex items-center gap-2 text-xs font-bold uppercase tracking-[0.08em] text-stone-500">
                    <ImagePlus className="h-3.5 w-3.5" />
                    Hikaye görselleri
                  </div>
                  <input type="file" accept="image/*" multiple className="block w-full text-xs text-stone-500 file:mr-3 file:rounded-lg file:border-0 file:bg-white file:px-3 file:py-2 file:text-xs file:font-bold file:text-stone-700"
                    onChange={e => { if (e.target.files) setNewStoryFiles(Array.from(e.target.files)); }}
                  />
                  <div className="mt-2 rounded-lg border border-amber-200 bg-amber-50/60 px-3 py-2 text-[11px] leading-relaxed text-stone-600">
                    <div className="mb-1 font-bold uppercase tracking-wider text-stone-700">Önerilen ölçüler</div>
                    <ul className="list-disc pl-4 space-y-0.5">
                      <li><span className="font-semibold">Oran:</span> 9:16 (dikey, Instagram Story formatı).</li>
                      <li><span className="font-semibold">Çözünürlük:</span> 1080 × 1920 px (önerilir).</li>
                      <li><span className="font-semibold">Format:</span> JPG / WebP, dosya başı maks. 500 KB.</li>
                      <li><span className="font-semibold">İpucu:</span> görseller tam ekran modalda gösterilir; siyah kenar oluşmaması için 9:16 dikey çekin.</li>
                    </ul>
                  </div>
                  {newStoryFiles.length > 0 && <span className="mt-2 block text-[11px] font-bold text-emerald-600">{newStoryFiles.length} görsel seçildi</span>}
                </div>

                <div>
                  <label className="mb-1 flex items-center gap-2 text-xs font-bold uppercase tracking-[0.08em] text-stone-500">
                    <Link2 className="h-3.5 w-3.5" />
                    YouTube linki
                  </label>
                  <input
                    type="text"
                    value={newStoryYoutube}
                    onChange={e => setNewStoryYoutube(e.target.value)}
                    className="h-10 w-full rounded-xl border border-stone-200 bg-stone-50 px-3 text-sm outline-none transition-colors focus:border-[#D4AF37] focus:bg-white"
                    placeholder="https://www.youtube.com/watch?v=..."
                  />
                </div>

                <button
                  type="button"
                  disabled={storyUploading || (newStoryFiles.length === 0 && !newStoryYoutube.trim())}
                  onClick={handleAddStory}
                  className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-xl bg-[#0A261D] px-4 text-sm font-bold text-white transition-colors hover:bg-[#D4AF37] hover:text-[#0A261D] disabled:opacity-50"
                >
                  <Plus className="h-4 w-4" />
                  {storyUploading ? 'Yükleniyor...' : 'Hikaye Ekle'}
                </button>
              </div>
            </div>

            <div className="overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-sm">
              <div className="flex items-center justify-between gap-3 border-b border-stone-100 px-4 py-3">
                <div>
                  <h3 className="text-sm font-bold text-stone-900">Hikaye Galerisi</h3>
                  <p className="mt-0.5 text-xs text-stone-500">Kartları sürükleyerek yayın sırasını değiştirin.</p>
                </div>
                <span className="rounded-full bg-[#0A261D]/10 px-2.5 py-1 text-xs font-bold text-[#0A261D]">{stories.length}</span>
              </div>

              <div className="grid grid-cols-1 gap-4 p-3 sm:grid-cols-2 xl:grid-cols-4">
                {stories.length === 0 ? (
                  <div className="flex min-h-[120px] items-center justify-center rounded-2xl border border-dashed border-stone-300 bg-stone-50 px-4 text-center text-sm font-bold text-stone-400 lg:col-span-2 xl:col-span-3">
                    Henüz hikaye eklenmedi.
                  </div>
                ) : stories.map((story, idx) => {
                  const previewUrl = story.thumbnailUrl || story.imageUrl || (story.items && story.items[0]?.url);
                  const itemCount = story.items?.length || (story.imageUrl ? 1 : 0);
                  return (
                    <div
                      key={story.id}
                      draggable
                      onDragStart={(e) => handleDragStart(e, idx)}
                      onDragOver={handleDragOver}
                      onDrop={(e) => handleDropItem(e, idx)}
                      className={`group flex h-full flex-col overflow-hidden rounded-2xl border bg-white shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-md ${draggedStoryIdx === idx ? 'border-[#D4AF37] opacity-60' : 'border-stone-200 hover:border-stone-300'}`}
                    >
                      <div className="relative h-44 w-full shrink-0 overflow-hidden bg-stone-100">
                        <div className="absolute left-2 top-2 z-10 flex items-center rounded-full bg-black/55 px-2 py-1 text-white backdrop-blur-sm">
                          <GripVertical className="h-3 w-3 cursor-grab active:cursor-grabbing" />
                        </div>
                        {previewUrl ? (
                          story.items && story.items[0]?.type === 'video' ? (
                            <video src={previewUrl} className="h-full w-full object-cover pointer-events-none" />
                          ) : (
                            <img src={previewUrl} alt={story.title || 'Hikaye'} className="h-full w-full object-cover pointer-events-none" style={{ objectPosition: story.thumbnailObjectPosition || '50% 50%' }} />
                          )
                        ) : (
                          <div className="flex h-full w-full items-center justify-center bg-stone-100 text-stone-300">
                            <Film className="h-6 w-6" />
                          </div>
                        )}
                      </div>
                      <div className="flex min-w-0 items-start justify-between gap-3 px-3 pt-3">
                        <div className="min-w-0">
                          <h4 className="truncate text-sm font-bold text-stone-900">{story.title}</h4>
                          <p className="mt-1 text-[11px] font-bold uppercase tracking-[0.1em] text-stone-400">{itemCount} medya</p>
                        </div>
                        <span className="shrink-0 rounded-full bg-stone-100 px-2 py-1 text-[10px] font-bold text-stone-500">#{idx + 1}</span>
                      </div>
                      <div className="mt-auto grid w-full grid-cols-[2rem_2rem_minmax(0,1fr)_2rem] items-center gap-1.5 p-3 pt-4">
                        <button
                          type="button"
                          disabled={idx === 0}
                          onClick={() => handleStoryReorder(idx, 'up')}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-stone-200 text-stone-500 transition-colors hover:bg-stone-50 disabled:cursor-not-allowed disabled:opacity-30"
                          aria-label="Yukari tasi"
                        >
                          <ChevronUp className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={idx === stories.length - 1}
                          onClick={() => handleStoryReorder(idx, 'down')}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-stone-200 text-stone-500 transition-colors hover:bg-stone-50 disabled:cursor-not-allowed disabled:opacity-30"
                          aria-label="Asagi tasi"
                        >
                          <ChevronDown className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setEditingStoryId(story.id);
                            setNewStoryTitle(story.title || '');
                            setEditingStoryThumbnailUrl(story.thumbnailUrl || story.imageUrl || '');
                            setStoryThumbnailObjectPosition(story.thumbnailObjectPosition || '50% 50%');
                            setStoryThumbnailObjectPositionMobile(story.thumbnailObjectPositionMobile);

                            let prevItems = story.items || [];
                            if (prevItems.length === 0 && story.imageUrl) {
                              prevItems = [{ type: 'image', url: story.imageUrl }];
                            }

                            setEditingStoryItems(prevItems);
                            setNewStoryYoutube('');
                            setNewStoryThumbnail(null);
                            setNewStoryFiles([]);
                          }}
                          className="inline-flex h-8 min-w-0 items-center justify-center gap-1 overflow-hidden rounded-lg bg-stone-100 px-2 text-xs font-bold text-stone-700 transition-colors hover:bg-[#0A261D] hover:text-white"
                          title="Düzenle"
                        >
                          <Pencil className="h-3.5 w-3.5 shrink-0" />
                          <span className="truncate">Düzenle</span>
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            if (!confirm('Bu hikayeyi silmek istiyor musunuz?')) return;
                            await deleteDoc(doc(db, 'stories', story.id));
                            const latestStories = await loadStories();
                            const snapshotSynced = await syncHomepageStorySnapshot(latestStories);
                            if (!snapshotSynced) {
                              showAdminToast('Hikaye silindi, ancak anasayfa hikaye önbelleği güncellenemedi. Firestore rules yayında değilse rules deploy edilmelidir.');
                            }
                          }}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-red-50 text-red-600 transition-colors hover:bg-red-100"
                          title="Sil"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {editingStoryId && (
            <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
              <div className="max-h-[92vh] w-full max-w-3xl overflow-hidden rounded-2xl bg-white shadow-2xl">
                <div className="flex items-center justify-between border-b border-stone-100 bg-stone-50 px-5 py-4">
                  <div>
                    <h3 className="text-base font-bold text-stone-900">Hikayeyi Düzenle</h3>
                    <p className="mt-0.5 text-xs text-stone-500">Başlık, kapak ve medya içeriklerini güncelleyin.</p>
                  </div>
                  <button type="button" onClick={() => {
                    setEditingStoryId(null);
                    setNewStoryTitle('');
                    setNewStoryThumbnail(null);
                    setNewStoryFiles([]);
                    setNewStoryYoutube('');
                    setStoryThumbnailObjectPosition('50% 50%');
                    setStoryThumbnailObjectPositionMobile(undefined);
                  }} className="flex h-9 w-9 items-center justify-center rounded-lg text-stone-400 transition-colors hover:bg-white hover:text-stone-900">
                    <X className="h-5 w-5" />
                  </button>
                </div>
                <div className="max-h-[calc(92vh-80px)] space-y-4 overflow-y-auto p-5">
                  <div className="grid grid-cols-1 gap-4 md:grid-cols-[minmax(0,1fr)_220px]">
                    <div>
                      <label className="mb-1 block text-xs font-bold uppercase tracking-[0.08em] text-stone-500">Başlık</label>
                      <input
                        type="text"
                        value={newStoryTitle}
                        onChange={e => setNewStoryTitle(e.target.value)}
                        className="h-10 w-full rounded-xl border border-stone-200 bg-stone-50 px-3 text-sm outline-none focus:border-[#D4AF37] focus:bg-white"
                        placeholder="Başlık yazmadan da ekleyebilirsiniz"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-bold uppercase tracking-[0.08em] text-stone-500">Kapak resmi</label>
                      <div className="flex items-center gap-3">
                        {editingStoryThumbnailUrl && !newStoryThumbnail && (
                          <div className="h-12 w-12 shrink-0 overflow-hidden rounded-xl bg-stone-100">
                            <img src={editingStoryThumbnailUrl} className="h-full w-full object-cover" style={{ objectPosition: storyThumbnailObjectPosition }} />
                          </div>
                        )}
                        <input type="file" accept="image/*" className="min-w-0 flex-1 text-xs text-stone-500 file:mr-2 file:rounded-lg file:border-0 file:bg-stone-100 file:px-2 file:py-2 file:text-xs file:font-bold file:text-stone-700"
                          onChange={e => { if (e.target.files?.[0]) setNewStoryThumbnail(e.target.files[0]); }}
                        />
                      </div>
                      <div className="mt-2 rounded-lg border border-amber-200 bg-amber-50/60 px-3 py-2 text-[11px] leading-relaxed text-stone-600">
                        <div className="mb-1 font-bold uppercase tracking-wider text-stone-700">Kapak için öneri</div>
                        <ul className="list-disc pl-4 space-y-0.5">
                          <li><span className="font-semibold">Oran:</span> 1:1 (kare) — dairesel balonda kırpılır.</li>
                          <li><span className="font-semibold">Çözünürlük:</span> 400 × 400 px (min.), ideal 600 × 600 px.</li>
                          <li><span className="font-semibold">Format:</span> JPG / WebP, maks. 200 KB.</li>
                        </ul>
                      </div>
                      {newStoryThumbnail && <span className="mt-1 block truncate text-[11px] font-bold text-emerald-600">Yeni: {newStoryThumbnail.name}</span>}
                      {(newStoryThumbnailPreviewUrl || editingStoryThumbnailUrl) && (
                        <div className="mt-3">
                          <ImageFocusPicker
                            imageUrl={newStoryThumbnailPreviewUrl || editingStoryThumbnailUrl}
                            value={storyThumbnailObjectPosition}
                            onChange={setStoryThumbnailObjectPosition}
                            valueMobile={storyThumbnailObjectPositionMobile}
                            onChangeMobile={setStoryThumbnailObjectPositionMobile}
                            aspectRatio="1 / 1"
                            label="Story thumbnail çerçevesi"
                          />
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="rounded-2xl border border-stone-200 bg-stone-50 p-4">
                    <div className="mb-3 flex items-center justify-between gap-3">
                      <div>
                        <h4 className="text-sm font-bold text-stone-900">Mevcut Medyalar</h4>
                        <p className="mt-0.5 text-xs text-stone-500">Kaldırmak istediğiniz medyanın üzerine gelin.</p>
                      </div>
                      <span className="rounded-full bg-white px-2.5 py-1 text-xs font-bold text-stone-500">{editingStoryItems.length}</span>
                    </div>
                    {editingStoryItems.length === 0 ? (
                      <p className="rounded-xl border border-dashed border-stone-300 bg-white px-4 py-6 text-center text-xs font-bold text-stone-400">Mevcut medya yok.</p>
                    ) : (
                      <div className="grid grid-cols-3 gap-2 sm:grid-cols-5 md:grid-cols-6">
                        {editingStoryItems.map((item, idx) => (
                          <div key={idx} className="group relative aspect-square overflow-hidden rounded-xl border border-stone-200 bg-white">
                            {item.type === 'image' && <img src={item.url} className="h-full w-full object-cover" />}
                            {item.type === 'video' && <video src={item.url} className="h-full w-full object-cover" />}
                            {item.type === 'youtube' && <span className="flex h-full w-full items-center justify-center text-[10px] font-bold text-red-500">YouTube</span>}
                            <button
                              type="button"
                              onClick={() => {
                                const newItems = [...editingStoryItems];
                                newItems.splice(idx, 1);
                                setEditingStoryItems(newItems);
                              }}
                              className="absolute right-2 top-2 flex h-8 w-8 items-center justify-center rounded-full bg-red-500/90 text-white opacity-0 shadow-lg transition-opacity group-hover:opacity-100"
                              title="Medyayı sil"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                    <div className="rounded-xl border border-stone-200 bg-stone-50 p-3">
                      <label className="mb-2 block text-xs font-bold uppercase tracking-[0.08em] text-stone-500">Yeni görseller ekle</label>
                      <input type="file" accept="image/*" multiple className="block w-full text-xs text-stone-500 file:mr-3 file:rounded-lg file:border-0 file:bg-white file:px-3 file:py-2 file:text-xs file:font-bold file:text-stone-700"
                        onChange={e => { if (e.target.files) setNewStoryFiles(Array.from(e.target.files)); }}
                      />
                      <div className="mt-2 rounded-lg border border-amber-200 bg-amber-50/60 px-3 py-2 text-[11px] leading-relaxed text-stone-600">
                        <div className="mb-1 font-bold uppercase tracking-wider text-stone-700">Hikaye görselleri için öneri</div>
                        <ul className="list-disc pl-4 space-y-0.5">
                          <li><span className="font-semibold">Oran:</span> 9:16 (dikey).</li>
                          <li><span className="font-semibold">Çözünürlük:</span> 1080 × 1920 px.</li>
                          <li><span className="font-semibold">Format:</span> JPG / WebP, maks. 500 KB.</li>
                        </ul>
                      </div>
                      {newStoryFiles.length > 0 && <span className="mt-2 block text-[11px] font-bold text-emerald-600">+{newStoryFiles.length} yeni görsel eklenecek</span>}
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-bold uppercase tracking-[0.08em] text-stone-500">Yeni YouTube linki</label>
                      <input
                        type="text"
                        value={newStoryYoutube}
                        onChange={e => setNewStoryYoutube(e.target.value)}
                        className="h-10 w-full rounded-xl border border-stone-200 bg-stone-50 px-3 text-sm outline-none focus:border-[#D4AF37] focus:bg-white"
                        placeholder="https://www.youtube.com/watch?v=..."
                      />
                    </div>
                  </div>

                  <div className="flex flex-col gap-2 pt-2 sm:flex-row">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingStoryId(null);
                        setNewStoryTitle('');
                        setNewStoryThumbnail(null);
                        setNewStoryFiles([]);
                        setNewStoryYoutube('');
                        setStoryThumbnailObjectPosition('50% 50%');
                        setStoryThumbnailObjectPositionMobile(undefined);
                      }}
                      className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-stone-100 text-sm font-bold text-stone-700 transition-colors hover:bg-stone-200"
                    >
                      <X className="h-4 w-4" />
                      İptal
                    </button>
                    <button
                      type="button"
                      disabled={storyUploading}
                      onClick={handleUpdateStory}
                      className="inline-flex h-11 flex-[2] items-center justify-center gap-2 rounded-xl bg-[#0A261D] text-sm font-bold text-white transition-colors hover:bg-[#D4AF37] hover:text-[#0A261D] disabled:opacity-50"
                    >
                      <Save className="h-4 w-4" />
                      {storyUploading ? 'Güncelleniyor...' : 'Değişiklikleri Kaydet'}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
