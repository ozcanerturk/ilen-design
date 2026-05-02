import React, { useState, useEffect } from 'react';
import { db } from '../../services/firebaseDb';
import { collection, getDocs, deleteDoc, doc, setDoc, addDoc } from 'firebase/firestore';
import { Pencil, Trash2, X, ChevronDown, ChevronUp } from 'lucide-react';
import { uploadToCloudflareR2 } from '../../utils/imageUpload';
import { writeHomepageStorySnapshot } from '../../services/homepageSnapshotAdmin';

interface StoryItem {
  type: 'image' | 'video' | 'youtube';
  url: string;
}

interface Story {
  id: string;
  imageUrl?: string;
  thumbnailUrl?: string;
  title?: string;
  items?: StoryItem[];
  order: number;
}

interface AdminStoriesProps {
  openSections: { [key: string]: boolean };
  toggleSection: (section: string) => void;
}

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
      for (let i = 0; i < updatedList.length; i++) {
        await setDoc(doc(db, 'stories', updatedList[i].id), { order: i }, { merge: true });
      }
      await writeHomepageStorySnapshot(updatedList);
    } catch (err: any) { alert('Sıralama güncellenemedi: ' + err.message); }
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

  const loadStories = async () => {
    try {
      const snapshot = await getDocs(collection(db, 'stories'));
      const items: any[] = [];
      snapshot.forEach(d => items.push({ id: d.id, ...d.data() }));
      const sortedStories = items.sort((a, b) => (a.order || 0) - (b.order || 0));
      setStories(sortedStories);
      return sortedStories as Story[];
    } catch (err) {
      console.error("Hikayeler yüklenirken hata:", err);
      throw err;
    }
  };

  useEffect(() => { void loadStories().catch(() => undefined); }, []);

  const handleAddStory = async () => {
    if (newStoryFiles.length === 0 && !newStoryYoutube.trim()) return;
    setStoryUploading(true);
    try {
      let thumbUrl = '';
      if (newStoryThumbnail) {
        thumbUrl = await uploadToCloudflareR2(newStoryThumbnail);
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
        const videoId = items[0].url.match(/(?:youtu\.be\/|youtube\.com\/(?:embed\/|v\/|watch\?v=|watch\?.+&v=))([^&?]+)/)?.[1];
        if (videoId) thumbUrl = `https://img.youtube.com/vi/${videoId}/hqdefault.jpg`;
      }

      const order = stories.length > 0 ? Math.max(...stories.map(s => s.order || 0)) + 1 : 0;
      await addDoc(collection(db, 'stories'), {
        title: newStoryTitle.trim(),
        thumbnailUrl: thumbUrl,
        items,
        order
      });

      setNewStoryTitle('');
      setNewStoryThumbnail(null);
      setNewStoryFiles([]);
      setNewStoryYoutube('');
      const latestStories = await loadStories();
      await writeHomepageStorySnapshot(latestStories);
      alert('Hikaye eklendi!');
    } catch (err: any) { alert('Hata: ' + err.message); }
    finally { setStoryUploading(false); }
  };

  const handleUpdateStory = async () => {
    if (!editingStoryId) return;
    setStoryUploading(true);
    try {
      let thumbUrl = editingStoryThumbnailUrl;
      if (newStoryThumbnail) {
        thumbUrl = await uploadToCloudflareR2(newStoryThumbnail);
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
        const videoId = itemsToSave[0].url.match(/(?:youtu\.be\/|youtube\.com\/(?:embed\/|v\/|watch\?v=|watch\?.+&v=))([^&?]+)/)?.[1];
        if (videoId) thumbUrl = `https://img.youtube.com/vi/${videoId}/hqdefault.jpg`;
      }

      await setDoc(doc(db, 'stories', editingStoryId), {
        title: newStoryTitle.trim(),
        thumbnailUrl: thumbUrl,
        items: itemsToSave
      }, { merge: true });

      setEditingStoryId(null);
      setNewStoryTitle('');
      setNewStoryThumbnail(null);
      setNewStoryFiles([]);
      setNewStoryYoutube('');
      const latestStories = await loadStories();
      await writeHomepageStorySnapshot(latestStories);
      alert('Hikaye güncellendi!');
    } catch (err: any) { alert('Hata: ' + err.message); }
    finally { setStoryUploading(false); }
  };

  return (
    <div className="mb-6 bg-white rounded-xl shadow-sm border border-stone-100 overflow-hidden">
      <button
        onClick={() => toggleSection('stories')}
        className="w-full flex items-center justify-between p-6 bg-stone-50 hover:bg-stone-100 transition-colors"
      >
        <h2 className="text-xl font-bold text-stone-900">Ürün Hikayeleri (Stories) Yönetimi</h2>
        {openSections.stories ? <ChevronUp className="w-5 h-5 text-stone-500" /> : <ChevronDown className="w-5 h-5 text-stone-500" />}
      </button>

      {openSections.stories && (
        <div className="p-6 border-t border-stone-100">
          <p className="text-sm text-stone-500 mb-6">Ana sayfadaki Instagram tarzı hikaye dairelerini buradan yönetin.</p>

          <div className="bg-stone-50 p-5 rounded-xl border border-stone-200 mb-6">
            <h3 className="font-bold text-stone-800 text-sm uppercase tracking-wider mb-4">Yeni Hikaye Ekle</h3>
            <div className="flex flex-col gap-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-stone-500 mb-1">Başlık (Opsiyonel)</label>
                  <input
                    type="text"
                    value={newStoryTitle}
                    onChange={e => setNewStoryTitle(e.target.value)}
                    className="w-full border p-2 rounded text-sm"
                    placeholder="Başlık yazmadan da ekleyebilirsiniz"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-stone-500 mb-1">Önizleme Thumbnail Resmi (Opsiyonel)</label>
                  <input type="file" accept="image/*" className="w-full border p-2 rounded text-sm"
                    onChange={e => { if (e.target.files?.[0]) setNewStoryThumbnail(e.target.files[0]); }}
                  />
                  {newStoryThumbnail && <span className="text-[10px] text-green-600 mt-1">Seçildi: {newStoryThumbnail.name}</span>}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-stone-500 mb-1">Hikaye Görselleri (Çoklu Seçilebilir)</label>
                  <input type="file" accept="image/*" multiple className="w-full border p-2 rounded text-sm"
                    onChange={e => { if (e.target.files) setNewStoryFiles(Array.from(e.target.files)); }}
                  />
                  {newStoryFiles.length > 0 && <span className="text-[10px] text-green-600 mt-1 block">{newStoryFiles.length} görsel seçildi</span>}
                </div>
                <div>
                  <label className="block text-xs font-bold text-stone-500 mb-1">YouTube Video Linki (Opsiyonel)</label>
                  <input
                    type="text"
                    value={newStoryYoutube}
                    onChange={e => setNewStoryYoutube(e.target.value)}
                    className="w-full border p-2 rounded text-sm"
                    placeholder="https://www.youtube.com/watch?v=..."
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2">
                <button
                  disabled={storyUploading || (newStoryFiles.length === 0 && !newStoryYoutube.trim())}
                  onClick={handleAddStory}
                  className="px-6 py-2.5 bg-[#0a261d] text-white rounded-lg text-sm font-bold hover:bg-[#D4AF37] hover:text-stone-900 transition-colors disabled:opacity-50 whitespace-nowrap"
                >
                  {storyUploading ? 'Yükleniyor...' : '+ Ekle'}
                </button>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-3 sm:grid-cols-5 md:grid-cols-8 gap-4 mt-6">
            {stories.length === 0 ? (
              <p className="col-span-full text-stone-400 text-sm">Henüz hikaye eklenmedi.</p>
            ) : stories.map((story, idx) => (
              <div
                key={story.id}
                draggable
                onDragStart={(e) => handleDragStart(e, idx)}
                onDragOver={handleDragOver}
                onDrop={(e) => handleDropItem(e, idx)}
                className={`flex flex-col items-center gap-1 group cursor-grab active:cursor-grabbing ${draggedStoryIdx === idx ? 'opacity-50' : ''}`}
              >
                <div className="relative w-16 h-16 rounded-full overflow-hidden border-4 border-[#D4AF37] shadow flex items-center justify-center bg-stone-100">
                  {story.thumbnailUrl || story.imageUrl || (story.items && story.items.length > 0 && story.items[0].type === 'image' && story.items[0].url) ? (
                    <img src={story.thumbnailUrl || story.imageUrl || (story.items && story.items[0].url)} alt={story.title || 'Hikaye'} className="w-full h-full object-cover pointer-events-none" />
                  ) : (story.items && story.items.length > 0 && story.items[0].type === 'video' ? (
                    <video src={story.items[0].url} className="w-full h-full object-cover pointer-events-none" />
                  ) : (
                    <div className="w-full h-full bg-stone-200"></div>
                  ))}
                  <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-1.5">
                    <button
                      onClick={() => {
                        setEditingStoryId(story.id);
                        setNewStoryTitle(story.title || '');
                        setEditingStoryThumbnailUrl(story.thumbnailUrl || story.imageUrl || '');

                        let prevItems = story.items || [];
                        if (prevItems.length === 0 && story.imageUrl) {
                          prevItems = [{ type: 'image', url: story.imageUrl }];
                        }

                        setEditingStoryItems(prevItems);
                        setNewStoryYoutube('');
                        setNewStoryThumbnail(null);
                        setNewStoryFiles([]);
                      }}
                      className="p-1.5 bg-[#D4AF37] text-white rounded-full hover:bg-yellow-600 shadow-sm transition-colors"
                      title="Düzenle"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={async () => {
                        if (!confirm('Bu hikayeyi silmek istiyor musunuz?')) return;
                        await deleteDoc(doc(db, 'stories', story.id));
                        const latestStories = await loadStories();
                        await writeHomepageStorySnapshot(latestStories);
                      }}
                      className="p-1.5 bg-red-500 text-white rounded-full hover:bg-red-600 shadow-sm transition-colors"
                      title="Sil"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
                <span className="text-[10px] text-stone-600 text-center truncate w-full">{story.title || 'İsimsiz'}</span>
              </div>
            ))}
          </div>

          {/* Story Düzenleme Modal */}
          {editingStoryId && (
            <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[100] flex items-center justify-center p-4">
              <div className="bg-white rounded-2xl w-full max-w-2xl overflow-hidden shadow-2xl">
                <div className="px-6 py-4 border-b border-stone-100 flex justify-between items-center bg-stone-50">
                  <h3 className="font-bold text-stone-900">Hikayeyi Düzenle</h3>
                  <button onClick={() => {
                    setEditingStoryId(null);
                    setNewStoryTitle('');
                    setNewStoryThumbnail(null);
                    setNewStoryFiles([]);
                    setNewStoryYoutube('');
                  }} className="text-stone-400 hover:text-stone-900"><X className="w-6 h-6" /></button>
                </div>
                <div className="p-6 space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-stone-500 mb-1">Başlık (Opsiyonel)</label>
                      <input
                        type="text"
                        value={newStoryTitle}
                        onChange={e => setNewStoryTitle(e.target.value)}
                        className="w-full border p-2 rounded text-sm"
                        placeholder="Başlık yazmadan da ekleyebilirsiniz"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-stone-500 mb-1">Önizleme Thumbnail Resmi Değiştir</label>
                      {editingStoryThumbnailUrl && !newStoryThumbnail && (
                        <div className="relative w-12 h-12 rounded overflow-hidden mb-2">
                          <img src={editingStoryThumbnailUrl} className="w-full h-full object-cover" />
                        </div>
                      )}
                      <input type="file" accept="image/*" className="w-full border p-2 rounded text-sm"
                        onChange={e => { if (e.target.files?.[0]) setNewStoryThumbnail(e.target.files[0]); }}
                      />
                      {newStoryThumbnail && <span className="text-[10px] text-green-600 mt-1">Yeni: {newStoryThumbnail.name}</span>}
                    </div>
                  </div>

                  <div className="border-t border-stone-200 pt-4">
                    <label className="block text-xs font-bold text-stone-500 mb-2">Mevcut Medyalar</label>
                    {editingStoryItems.length === 0 ? (
                      <p className="text-stone-400 text-xs">Mevcut medya yok.</p>
                    ) : (
                      <div className="flex flex-wrap gap-2 mb-4">
                        {editingStoryItems.map((item, idx) => (
                          <div key={idx} className="relative group w-16 h-16 rounded border border-stone-200 overflow-hidden bg-stone-100 flex items-center justify-center">
                            {item.type === 'image' && <img src={item.url} className="w-full h-full object-cover" />}
                            {item.type === 'video' && <video src={item.url} className="w-full h-full object-cover" />}
                            {item.type === 'youtube' && <span className="text-[10px] font-bold text-red-500">YouTube</span>}
                            <button
                              onClick={() => {
                                const newItems = [...editingStoryItems];
                                newItems.splice(idx, 1);
                                setEditingStoryItems(newItems);
                              }}
                              className="absolute inset-0 bg-red-500/80 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                            >
                              <Trash2 className="w-4 h-4 text-white" />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-bold text-stone-500 mb-1">Yeni Görseller Ekle (Opsiyonel)</label>
                        <input type="file" accept="image/*" multiple className="w-full border p-2 rounded text-sm"
                          onChange={e => { if (e.target.files) setNewStoryFiles(Array.from(e.target.files)); }}
                        />
                        {newStoryFiles.length > 0 && <span className="text-[10px] text-green-600 mt-1 block">+{newStoryFiles.length} yeni görsel eklenecek</span>}
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-stone-500 mb-1">Yeni YouTube Video Linki Ekle</label>
                        <input
                          type="text"
                          value={newStoryYoutube}
                          onChange={e => setNewStoryYoutube(e.target.value)}
                          className="w-full border p-2 rounded text-sm"
                          placeholder="https://www.youtube.com/watch?v=..."
                        />
                      </div>
                    </div>
                  </div>

                  <div className="flex gap-3 pt-4">
                    <button
                      onClick={() => {
                        setEditingStoryId(null);
                        setNewStoryTitle('');
                        setNewStoryThumbnail(null);
                        setNewStoryFiles([]);
                        setNewStoryYoutube('');
                      }}
                      className="flex-1 py-3 border border-stone-200 rounded-xl font-bold text-stone-600 hover:bg-stone-50 transition-colors"
                    >
                      İptal
                    </button>
                    <button
                      disabled={storyUploading}
                      onClick={handleUpdateStory}
                      className="flex-[2] py-3 bg-[#0a261d] text-white rounded-xl font-bold hover:bg-[#D4AF37] hover:text-[#0a261d] transition-all disabled:opacity-50"
                    >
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
