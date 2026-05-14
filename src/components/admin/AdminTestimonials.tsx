import React, { useState, useEffect } from 'react';
import { db } from '../../services/firebaseDb';
import { collection, getDocs, deleteDoc, doc, addDoc, updateDoc, writeBatch } from 'firebase/firestore/lite';
import { Plus, Trash2, Star, Pencil, X, ChevronDown, ChevronUp, ChevronLeft, ChevronRight, GripVertical, MessageSquareQuote, Quote, Save } from 'lucide-react';
import { writeHomepageTestimonialSnapshot } from '../../services/homepageSnapshotAdmin';
import { showAdminToast } from '../ui/AdminToast';

interface Testimonial {
  id: string;
  name: string;
  role: string;
  comment: string;
  rating: number;
  order: number;
  date?: string;
}

type TestimonialFormData = Omit<Testimonial, 'id' | 'order'>;
type EditingTestimonial = TestimonialFormData & Pick<Testimonial, 'id'>;

interface AdminTestimonialsProps {
  openSections: { [key: string]: boolean };
  toggleSection: (section: string) => void;
}

const TESTIMONIALS_PER_PAGE = 6;
const DEFAULT_TESTIMONIAL_FORM: TestimonialFormData = { name: '', role: '', comment: '', rating: 5, date: '' };

const normalizeTestimonialOrder = (value: unknown, fallback: number) =>
  typeof value === 'number' && Number.isFinite(value) ? value : fallback;

const getErrorMessage = (error: unknown) =>
  error instanceof Error ? error.message : typeof error === 'string' ? error : 'Bilinmeyen hata';

const sortTestimonialsByOrder = (items: Testimonial[]) => [...items].sort((a, b) => a.order - b.order);

const syncHomepageTestimonialSnapshot = async (items: Testimonial[]) => {
  try {
    await writeHomepageTestimonialSnapshot(sortTestimonialsByOrder(items));
  } catch (err) {
    console.warn('Yorum snapshot guncellenemedi:', err);
    showAdminToast('Yorum kaydedildi ancak ana sayfa snapshot guncellenemedi. Gerekirse Snapshot Yenile butonunu kullanin.');
  }
};

export default function AdminTestimonials({
  openSections,
  toggleSection,
}: AdminTestimonialsProps) {
  const [draggedTestimonialIdx, setDraggedTestimonialIdx] = useState<number | null>(null);

  const handleDragStart = (e: React.DragEvent, idx: number) => {
    e.dataTransfer.setData('text/plain', idx.toString());
    setDraggedTestimonialIdx(idx);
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
      setDraggedTestimonialIdx(null);
      return;
    }

    setDraggedTestimonialIdx(null);
    const newList = [...testimonials];
    const item = newList.splice(draggedIdx, 1)[0];
    newList.splice(dropIdx, 0, item);
    const updatedList = newList.map((b, i) => ({ ...b, order: i }));
    const previousTestimonials = testimonials;
    setTestimonials(updatedList);
    try {
      const batch = writeBatch(db);
      updatedList.forEach((testimonial, index) => {
        batch.set(doc(db, 'testimonials', testimonial.id), { order: index }, { merge: true });
      });
      await batch.commit();
      await syncHomepageTestimonialSnapshot(updatedList);
    } catch (err: unknown) {
      setTestimonials(previousTestimonials);
      showAdminToast('Sıralama güncellenemedi: ' + getErrorMessage(err));
    }
  };
  const [testimonials, setTestimonials] = useState<Testimonial[]>([]);
  const [newTestimonial, setNewTestimonial] = useState<TestimonialFormData>(DEFAULT_TESTIMONIAL_FORM);
  const [editingTestimonial, setEditingTestimonial] = useState<EditingTestimonial | null>(null);
  const [testimonialPage, setTestimonialPage] = useState(1);

  const loadTestimonials = async () => {
    try {
      const snapshot = await getDocs(collection(db, 'testimonials'));
      const items: Testimonial[] = [];
      let fallbackOrder = 0;
      snapshot.forEach((docSnap) => {
        const data = docSnap.data();
        items.push({
          id: docSnap.id,
          name: typeof data.name === 'string' ? data.name : '',
          role: typeof data.role === 'string' ? data.role : '',
          comment: typeof data.comment === 'string' ? data.comment : '',
          rating: typeof data.rating === 'number' ? data.rating : 5,
          order: normalizeTestimonialOrder(data.order, fallbackOrder),
          date: typeof data.date === 'string' ? data.date : '',
        });
        fallbackOrder += 1;
      });
      setTestimonials(sortTestimonialsByOrder(items));
    } catch (err) { console.error("Yorumlar yüklenirken hata:", err); }
  };

  useEffect(() => { loadTestimonials(); }, []);

  const testimonialPageCount = Math.max(1, Math.ceil(testimonials.length / TESTIMONIALS_PER_PAGE));
  const testimonialStartIndex = (testimonialPage - 1) * TESTIMONIALS_PER_PAGE;
  const visibleTestimonials = testimonials.slice(testimonialStartIndex, testimonialStartIndex + TESTIMONIALS_PER_PAGE);

  useEffect(() => {
    if (testimonialPage > testimonialPageCount) setTestimonialPage(testimonialPageCount);
  }, [testimonialPage, testimonialPageCount]);

  const handleAddTestimonial = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTestimonial.name.trim() || !newTestimonial.comment.trim()) return;
    try {
      const order = testimonials.length > 0 ? Math.max(...testimonials.map(t => t.order || 0)) + 1 : 0;
      const docRef = await addDoc(collection(db, 'testimonials'), { ...newTestimonial, order });
      const nextTestimonials = sortTestimonialsByOrder([...testimonials, { id: docRef.id, ...newTestimonial, order }]);
      setTestimonials(nextTestimonials);
      setNewTestimonial(DEFAULT_TESTIMONIAL_FORM);
      await syncHomepageTestimonialSnapshot(nextTestimonials);
      showAdminToast('Yorum başarıyla eklendi!');
    } catch (err: unknown) { showAdminToast('Hata: ' + getErrorMessage(err)); }
  };

  const handleUpdateTestimonial = async () => {
    if (!editingTestimonial) return;
    if (!editingTestimonial.name.trim() || !editingTestimonial.comment.trim()) return;
    try {
      const { id, ...data } = editingTestimonial;
      await updateDoc(doc(db, 'testimonials', id), data);
      const nextTestimonials = testimonials.map((item) => item.id === id ? { ...item, ...data } : item);
      setTestimonials(nextTestimonials);
      setEditingTestimonial(null);
      await syncHomepageTestimonialSnapshot(nextTestimonials);
      showAdminToast('Yorum güncellendi!');
    } catch (err: unknown) { showAdminToast('Hata: ' + getErrorMessage(err)); }
  };

  const handleDeleteTestimonial = async (id: string) => {
    if (!confirm("Bu yorumu silmek istediğinize emin misiniz?")) return;
    try {
      await deleteDoc(doc(db, 'testimonials', id));
      const nextTestimonials = testimonials.filter((item) => item.id !== id);
      setTestimonials(nextTestimonials);
      await syncHomepageTestimonialSnapshot(nextTestimonials);
    } catch (err: unknown) { showAdminToast('Hata: ' + getErrorMessage(err)); }
  };

  return (
    <div className="mb-6 overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-sm">
      <button
        onClick={() => toggleSection('testimonials')}
        className="flex w-full items-center justify-between gap-4 bg-white p-5 text-left transition-colors hover:bg-stone-50"
      >
        <div className="flex min-w-0 items-center gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#0A261D]/10 text-[#0A261D]">
            <MessageSquareQuote className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <h2 className="text-lg font-bold text-stone-900">Müşteri Yorumları</h2>
            <p className="mt-0.5 text-sm text-stone-500">Anasayfadaki yorum kartlarını yayınlayın, düzenleyin ve sıralayın.</p>
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-3">
          <span className="rounded-full bg-stone-100 px-3 py-1 text-xs font-bold text-stone-600">{testimonials.length} yorum</span>
          {openSections.testimonials ? <ChevronUp className="h-5 w-5 text-stone-500" /> : <ChevronDown className="h-5 w-5 text-stone-500" />}
        </div>
      </button>

      {openSections.testimonials && (
        <div className="border-t border-stone-100 bg-[#F8F6F0] p-4 sm:p-5">
          <div className="grid grid-cols-1 gap-4 xl:grid-cols-[380px_minmax(0,1fr)]">
            <form onSubmit={handleAddTestimonial} className="rounded-2xl border border-stone-200 bg-white p-4 shadow-sm">
              <div className="mb-4 flex items-center justify-between gap-3">
                <div>
                  <h3 className="text-sm font-bold text-stone-900">Yeni Yorum</h3>
                  <p className="mt-0.5 text-xs text-stone-500">Müşteri adı, puan ve yorumu girin.</p>
                </div>
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#D4AF37]/15 text-[#0A261D]">
                  <Plus className="h-4 w-4" />
                </div>
              </div>
              <div className="space-y-3">
                <div>
                  <label className="mb-1 block text-xs font-bold uppercase tracking-[0.08em] text-stone-500">İsim Soyisim</label>
                  <input
                    type="text"
                    value={newTestimonial.name}
                    onChange={e => setNewTestimonial({ ...newTestimonial, name: e.target.value })}
                    className="h-10 w-full rounded-xl border border-stone-200 bg-stone-50 px-3 text-sm outline-none transition-colors focus:border-[#D4AF37] focus:bg-white"
                    placeholder="Ayşe Yılmaz"
                    required
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold uppercase tracking-[0.08em] text-stone-500">Rol / Meslek</label>
                  <input
                    type="text"
                    value={newTestimonial.role}
                    onChange={e => setNewTestimonial({ ...newTestimonial, role: e.target.value })}
                    className="h-10 w-full rounded-xl border border-stone-200 bg-stone-50 px-3 text-sm outline-none transition-colors focus:border-[#D4AF37] focus:bg-white"
                    placeholder="İç Mimar"
                  />
                </div>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-bold uppercase tracking-[0.08em] text-stone-500">Puan</label>
                    <select
                      value={newTestimonial.rating}
                      onChange={e => setNewTestimonial({ ...newTestimonial, rating: Number(e.target.value) })}
                      className="h-10 w-full rounded-xl border border-stone-200 bg-stone-50 px-3 text-sm outline-none transition-colors focus:border-[#D4AF37] focus:bg-white"
                    >
                      {[5, 4, 3, 2, 1].map(n => <option key={n} value={n}>{n} Yıldız</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-bold uppercase tracking-[0.08em] text-stone-500">Tarih</label>
                    <input
                      type="date"
                      value={newTestimonial.date || ''}
                      onChange={e => setNewTestimonial({ ...newTestimonial, date: e.target.value })}
                      className="h-10 w-full rounded-xl border border-stone-200 bg-stone-50 px-3 text-sm outline-none transition-colors focus:border-[#D4AF37] focus:bg-white"
                    />
                  </div>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold uppercase tracking-[0.08em] text-stone-500">Yorum</label>
                  <textarea
                    value={newTestimonial.comment}
                    onChange={e => setNewTestimonial({ ...newTestimonial, comment: e.target.value })}
                    className="min-h-[128px] w-full resize-y rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-sm outline-none transition-colors focus:border-[#D4AF37] focus:bg-white"
                    placeholder="Ürünlerden çok memnun kaldım..."
                    required
                  />
                </div>
                <button type="submit" className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-xl bg-[#0A261D] px-4 text-sm font-bold text-white transition-colors hover:bg-[#D4AF37] hover:text-[#0A261D]">
                  <Plus className="h-4 w-4" />
                  Yorumu Yayınla
                </button>
              </div>
            </form>

            <div className="overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-sm">
              <div className="flex items-center justify-between gap-3 border-b border-stone-100 px-4 py-3">
                <div>
                  <h3 className="text-sm font-bold text-stone-900">Yorum Panosu</h3>
                  <p className="mt-0.5 text-xs text-stone-500">Kartları sürükleyerek yayındaki sırayı değiştirin.</p>
                </div>
                <span className="rounded-full bg-[#0A261D]/10 px-2.5 py-1 text-xs font-bold text-[#0A261D]">
                  Sayfa {testimonialPage}/{testimonialPageCount}
                </span>
              </div>

              <div className="grid min-h-[640px] grid-cols-1 gap-4 p-3 lg:grid-cols-2 2xl:grid-cols-3">
                {testimonials.length === 0 ? (
                  <div className="col-span-full flex min-h-[180px] items-center justify-center rounded-xl border border-dashed border-stone-300 bg-stone-50 px-4 text-center text-sm font-bold text-stone-400">
                    Henüz yorum bulunmuyor.
                  </div>
                ) : (
                  visibleTestimonials.map((t, pageIndex) => {
                    const idx = testimonialStartIndex + pageIndex;
                    return (
                    <div
                      key={t.id}
                      draggable
                      onDragStart={(e) => handleDragStart(e, idx)}
                      onDragOver={handleDragOver}
                      onDrop={(e) => handleDropItem(e, idx)}
                      className={`group relative flex min-h-[260px] flex-col rounded-3xl border bg-white p-5 shadow-sm transition-all hover:shadow-xl ${draggedTestimonialIdx === idx ? 'border-[#D4AF37] opacity-60' : 'border-stone-100 hover:border-[#D4AF37]/60'}`}
                    >
                      <div className="absolute right-5 top-5 text-stone-100 transition-colors group-hover:text-[#D4AF37]/20">
                        <Quote className="h-10 w-10" />
                      </div>
                      <div className="mb-4 flex items-center justify-between gap-3">
                        <div className="flex items-center gap-2">
                          <GripVertical className="h-4 w-4 cursor-grab text-stone-300 active:cursor-grabbing" />
                          <span className="rounded-full bg-stone-100 px-2 py-0.5 text-[10px] font-bold text-stone-500">#{idx + 1}</span>
                        </div>
                        <div className="relative z-10 flex shrink-0 gap-1">
                          <button
                            type="button"
                            onClick={() => setEditingTestimonial({ id: t.id, name: t.name, role: t.role || '', comment: t.comment, rating: t.rating, date: t.date || '' })}
                            className="flex h-8 w-8 items-center justify-center rounded-lg text-stone-400 transition-colors hover:bg-[#D4AF37]/15 hover:text-[#0A261D]"
                            title="Düzenle"
                          >
                            <Pencil className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteTestimonial(t.id)}
                            className="flex h-8 w-8 items-center justify-center rounded-lg text-stone-400 transition-colors hover:bg-red-50 hover:text-red-500"
                            title="Sil"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </div>
                      <div className="relative z-10 mb-4 flex gap-1">
                        {[...Array(Math.max(0, Math.min(5, t.rating || 0)))].map((_, i) => (
                          <Star key={i} className="h-4 w-4 fill-[#D4AF37] text-[#D4AF37]" />
                        ))}
                      </div>
                      <p className="relative z-10 line-clamp-6 flex-1 text-sm italic leading-7 text-stone-600">"{t.comment}"</p>
                      <div className="relative z-10 mt-4 border-t border-stone-50 pt-4">
                        <h4 className="truncate text-sm font-bold text-stone-900">{t.name}</h4>
                        <p className="mt-0.5 truncate text-[11px] font-bold uppercase tracking-[0.14em] text-stone-400">{t.role || 'Müşteri'}</p>
                      </div>
                    </div>
                    );
                  })
                )}
              </div>

              {testimonials.length > TESTIMONIALS_PER_PAGE && (
                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-stone-100 px-4 py-3">
                  <p className="text-xs font-bold text-stone-500">
                    {testimonialStartIndex + 1}-{Math.min(testimonialStartIndex + TESTIMONIALS_PER_PAGE, testimonials.length)} / {testimonials.length} yorum
                  </p>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setTestimonialPage(prev => Math.max(1, prev - 1))}
                      disabled={testimonialPage === 1}
                      className="flex h-8 w-8 items-center justify-center rounded-lg border border-stone-200 text-stone-500 transition-colors hover:bg-stone-50 disabled:opacity-40"
                      title="Önceki sayfa"
                    >
                      <ChevronLeft className="h-4 w-4" />
                    </button>
                    {Array.from({ length: testimonialPageCount }).map((_, i) => (
                      <button
                        key={i}
                        type="button"
                        onClick={() => setTestimonialPage(i + 1)}
                        className={`flex h-8 min-w-8 items-center justify-center rounded-lg px-2 text-xs font-bold transition-colors ${testimonialPage === i + 1 ? 'bg-[#0A261D] text-white' : 'border border-stone-200 text-stone-500 hover:bg-stone-50'}`}
                      >
                        {i + 1}
                      </button>
                    ))}
                    <button
                      type="button"
                      onClick={() => setTestimonialPage(prev => Math.min(testimonialPageCount, prev + 1))}
                      disabled={testimonialPage === testimonialPageCount}
                      className="flex h-8 w-8 items-center justify-center rounded-lg border border-stone-200 text-stone-500 transition-colors hover:bg-stone-50 disabled:opacity-40"
                      title="Sonraki sayfa"
                    >
                      <ChevronRight className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>

          {editingTestimonial && (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm" onClick={() => setEditingTestimonial(null)}>
              <div className="w-full max-w-xl overflow-hidden rounded-2xl bg-white shadow-2xl" onClick={e => e.stopPropagation()}>
                <div className="flex items-center justify-between border-b border-stone-100 bg-stone-50 px-5 py-4">
                  <div>
                    <h3 className="text-base font-bold text-stone-900">Yorumu Düzenle</h3>
                    <p className="mt-0.5 text-xs text-stone-500">Kart içeriğini ve puanını güncelleyin.</p>
                  </div>
                  <button type="button" onClick={() => setEditingTestimonial(null)} className="flex h-9 w-9 items-center justify-center rounded-lg text-stone-400 transition-colors hover:bg-white hover:text-stone-900">
                    <X className="h-5 w-5" />
                  </button>
                </div>
                <div className="space-y-3 p-5">
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div>
                      <label className="mb-1 block text-xs font-bold uppercase tracking-[0.08em] text-stone-500">İsim Soyisim</label>
                      <input type="text" value={editingTestimonial.name} onChange={e => setEditingTestimonial({ ...editingTestimonial, name: e.target.value })} className="h-10 w-full rounded-xl border border-stone-200 bg-stone-50 px-3 text-sm outline-none focus:border-[#D4AF37] focus:bg-white" required />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-bold uppercase tracking-[0.08em] text-stone-500">Rol / Meslek</label>
                      <input type="text" value={editingTestimonial.role} onChange={e => setEditingTestimonial({ ...editingTestimonial, role: e.target.value })} className="h-10 w-full rounded-xl border border-stone-200 bg-stone-50 px-3 text-sm outline-none focus:border-[#D4AF37] focus:bg-white" />
                    </div>
                  </div>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div>
                      <label className="mb-1 block text-xs font-bold uppercase tracking-[0.08em] text-stone-500">Puan</label>
                      <select value={editingTestimonial.rating} onChange={e => setEditingTestimonial({ ...editingTestimonial, rating: Number(e.target.value) })} className="h-10 w-full rounded-xl border border-stone-200 bg-stone-50 px-3 text-sm outline-none focus:border-[#D4AF37] focus:bg-white">
                        {[5, 4, 3, 2, 1].map(n => <option key={n} value={n}>{n} Yıldız</option>)}
                      </select>
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-bold uppercase tracking-[0.08em] text-stone-500">Tarih</label>
                      <input type="date" value={editingTestimonial.date || ''} onChange={e => setEditingTestimonial({ ...editingTestimonial, date: e.target.value })} className="h-10 w-full rounded-xl border border-stone-200 bg-stone-50 px-3 text-sm outline-none focus:border-[#D4AF37] focus:bg-white" />
                    </div>
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-bold uppercase tracking-[0.08em] text-stone-500">Yorum</label>
                    <textarea value={editingTestimonial.comment} onChange={e => setEditingTestimonial({ ...editingTestimonial, comment: e.target.value })} className="min-h-[130px] w-full resize-y rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-sm outline-none focus:border-[#D4AF37] focus:bg-white" required />
                  </div>
                  <div className="flex flex-col gap-2 pt-2 sm:flex-row">
                    <button type="button" onClick={() => setEditingTestimonial(null)} className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-stone-100 text-sm font-bold text-stone-700 transition-colors hover:bg-stone-200">
                      <X className="h-4 w-4" />
                      İptal
                    </button>
                    <button type="button" onClick={handleUpdateTestimonial} className="inline-flex h-11 flex-[2] items-center justify-center gap-2 rounded-xl bg-[#0A261D] text-sm font-bold text-white transition-colors hover:bg-[#D4AF37] hover:text-[#0A261D]">
                      <Save className="h-4 w-4" />
                      Kaydet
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
