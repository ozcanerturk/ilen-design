import React, { useState, useEffect } from 'react';
import { db } from '../../services/firebaseDb';
import { collection, getDocs, deleteDoc, doc, addDoc, updateDoc, setDoc } from 'firebase/firestore';
import { Plus, Trash2, Star, Pencil, X, ChevronDown, ChevronUp } from 'lucide-react';

interface Testimonial {
  id: string;
  name: string;
  role: string;
  comment: string;
  rating: number;
  order: number;
}

interface AdminTestimonialsProps {
  openSections: { [key: string]: boolean };
  toggleSection: (section: string) => void;
}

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
    setTestimonials(updatedList);
    try {
      for (let i = 0; i < updatedList.length; i++) {
        await setDoc(doc(db, 'testimonials', updatedList[i].id), { order: i }, { merge: true });
      }
    } catch (err: any) { alert('Sıralama güncellenemedi: ' + err.message); }
  };
  const [testimonials, setTestimonials] = useState<Testimonial[]>([]);
  const [newTestimonial, setNewTestimonial] = useState({ name: '', role: '', comment: '', rating: 5 });
  const [editingTestimonial, setEditingTestimonial] = useState<{ id: string, name: string, role: string, comment: string, rating: number } | null>(null);

  const loadTestimonials = async () => {
    try {
      const snapshot = await getDocs(collection(db, 'testimonials'));
      const items: any[] = [];
      snapshot.forEach(d => items.push({ id: d.id, ...d.data() }));
      setTestimonials(items.sort((a, b) => (a.order || 0) - (b.order || 0)));
    } catch (err) { console.error("Yorumlar yüklenirken hata:", err); }
  };

  useEffect(() => { loadTestimonials(); }, []);

  const handleAddTestimonial = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTestimonial.name.trim() || !newTestimonial.comment.trim()) return;
    try {
      const order = testimonials.length > 0 ? Math.max(...testimonials.map(t => t.order || 0)) + 1 : 0;
      await addDoc(collection(db, 'testimonials'), { ...newTestimonial, order });
      setNewTestimonial({ name: '', role: '', comment: '', rating: 5 });
      loadTestimonials();
      alert('Yorum başarıyla eklendi!');
    } catch (err: any) { alert('Hata: ' + err.message); }
  };

  const handleUpdateTestimonial = async () => {
    if (!editingTestimonial) return;
    if (!editingTestimonial.name.trim() || !editingTestimonial.comment.trim()) return;
    try {
      const { id, ...data } = editingTestimonial;
      await updateDoc(doc(db, 'testimonials', id), data);
      setEditingTestimonial(null);
      loadTestimonials();
      alert('Yorum güncellendi!');
    } catch (err: any) { alert('Hata: ' + err.message); }
  };

  const handleDeleteTestimonial = async (id: string) => {
    if (!confirm("Bu yorumu silmek istediğinize emin misiniz?")) return;
    try {
      await deleteDoc(doc(db, 'testimonials', id));
      loadTestimonials();
    } catch (err: any) { alert('Hata: ' + err.message); }
  };

  return (
    <div className="mb-6 bg-white rounded-xl shadow-sm border border-stone-100 overflow-hidden">
      <button
        onClick={() => toggleSection('testimonials')}
        className="w-full flex items-center justify-between p-6 bg-stone-50 hover:bg-stone-100 transition-colors"
      >
        <h2 className="text-xl font-bold text-stone-900">Müşteri Yorumları Yönetimi</h2>
        {openSections.testimonials ? <ChevronUp className="w-5 h-5 text-stone-500" /> : <ChevronDown className="w-5 h-5 text-stone-500" />}
      </button>

      {openSections.testimonials && (
        <div className="p-6 border-t border-stone-100">
          <p className="text-sm text-stone-500 mb-6">Anasayfadaki "Müşterilerimiz Ne Diyor?" bölümünü buradan yönetebilirsiniz.</p>

          <form onSubmit={handleAddTestimonial} className="bg-stone-50 p-6 rounded-xl border border-stone-200 mb-8 space-y-4">
            <div className="flex justify-between items-center">
              <h3 className="font-bold text-stone-800 text-sm uppercase tracking-wider">Yeni Yorum Ekle</h3>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-bold text-stone-500 mb-1">İsim Soyisim</label>
                <input
                  type="text"
                  value={newTestimonial.name}
                  onChange={e => setNewTestimonial({ ...newTestimonial, name: e.target.value })}
                  className="w-full border p-2 rounded text-sm"
                  placeholder="Ayşe Yılmaz"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-stone-500 mb-1">Rol / Meslek <span className="font-normal text-stone-400">(isteğe bağlı)</span></label>
                <input
                  type="text"
                  value={newTestimonial.role}
                  onChange={e => setNewTestimonial({ ...newTestimonial, role: e.target.value })}
                  className="w-full border p-2 rounded text-sm"
                  placeholder="İç Mimar (boş bırakılabilir)"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-stone-500 mb-1">Puan (1-5)</label>
                <select
                  value={newTestimonial.rating}
                  onChange={e => setNewTestimonial({ ...newTestimonial, rating: Number(e.target.value) })}
                  className="w-full border p-2 rounded text-sm bg-white"
                >
                  {[5, 4, 3, 2, 1].map(n => <option key={n} value={n}>{n} Yıldız</option>)}
                </select>
              </div>
            </div>
            <div>
              <label className="block text-xs font-bold text-stone-500 mb-1">Yorum</label>
              <textarea
                value={newTestimonial.comment}
                onChange={e => setNewTestimonial({ ...newTestimonial, comment: e.target.value })}
                className="w-full border p-2 rounded text-sm h-24"
                placeholder="Ürünlerden çok memnun kaldım..."
                required
              />
            </div>
            <button type="submit" className="bg-[#0a261d] text-white px-6 py-2.5 rounded-lg text-sm hover:bg-[#D4AF37] hover:text-[#0a261d] transition-colors font-bold flex items-center gap-2">
              <Plus className="w-4 h-4" /> Yorumu Yayınla
            </button>
          </form>

          {/* Düzenleme Modal */}
          {editingTestimonial && (
            <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4" onClick={() => setEditingTestimonial(null)}>
              <div className="bg-white rounded-2xl p-6 w-full max-w-lg shadow-2xl space-y-4" onClick={e => e.stopPropagation()}>
                <div className="flex justify-between items-center">
                  <h3 className="font-bold text-stone-800">Yorumu Düzenle</h3>
                  <button onClick={() => setEditingTestimonial(null)} className="text-stone-400 hover:text-stone-800"><X className="w-5 h-5" /></button>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-stone-500 mb-1">İsim Soyisim</label>
                    <input type="text" value={editingTestimonial.name} onChange={e => setEditingTestimonial({ ...editingTestimonial, name: e.target.value })} className="w-full border p-2 rounded text-sm" required />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-stone-500 mb-1">Rol / Meslek <span className="font-normal text-stone-400">(isteğe bağlı)</span></label>
                    <input type="text" value={editingTestimonial.role} onChange={e => setEditingTestimonial({ ...editingTestimonial, role: e.target.value })} className="w-full border p-2 rounded text-sm" placeholder="boş bırakılabilir" />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-bold text-stone-500 mb-1">Puan</label>
                  <select value={editingTestimonial.rating} onChange={e => setEditingTestimonial({ ...editingTestimonial, rating: Number(e.target.value) })} className="w-full border p-2 rounded text-sm bg-white">
                    {[5, 4, 3, 2, 1].map(n => <option key={n} value={n}>{n} Yıldız</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-stone-500 mb-1">Yorum</label>
                  <textarea value={editingTestimonial.comment} onChange={e => setEditingTestimonial({ ...editingTestimonial, comment: e.target.value })} className="w-full border p-2 rounded text-sm h-24" required />
                </div>
                <div className="flex gap-2 pt-2">
                  <button onClick={handleUpdateTestimonial} className="flex-1 bg-[#0a261d] text-white py-2.5 rounded-lg text-sm font-bold hover:bg-[#D4AF37] hover:text-[#0a261d] transition-colors">Kaydet</button>
                  <button onClick={() => setEditingTestimonial(null)} className="flex-1 bg-stone-100 text-stone-700 py-2.5 rounded-lg text-sm font-bold hover:bg-stone-200 transition-colors">İptal</button>
                </div>
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {testimonials.length === 0 ? (
              <p className="col-span-full text-stone-400 text-center py-8">Henüz yorum bulunmuyor.</p>
            ) : (
              testimonials.map((t, idx) => (
                <div
                  key={t.id}
                  draggable
                  onDragStart={(e) => handleDragStart(e, idx)}
                  onDragOver={handleDragOver}
                  onDrop={(e) => handleDropItem(e, idx)}
                  className={`border border-stone-200 rounded-xl p-5 bg-white shadow-sm flex flex-col group cursor-grab active:cursor-grabbing ${draggedTestimonialIdx === idx ? 'opacity-50' : ''}`}
                >
                  <div className="flex justify-between items-start mb-3">
                    <div className="flex gap-0.5">
                      {[...Array(t.rating)].map((_, i) => (
                        <Star key={i} className="w-3 h-3 fill-amber-400 text-amber-400" />
                      ))}
                    </div>
                    <div className="flex gap-1">
                      <button
                        onClick={() => setEditingTestimonial({ id: t.id, name: t.name, role: t.role || '', comment: t.comment, rating: t.rating })}
                        className="text-stone-300 hover:text-[#c09d2f] transition-colors p-1"
                        title="Düzenle"
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleDeleteTestimonial(t.id)}
                        className="text-stone-300 hover:text-red-500 transition-colors p-1"
                        title="Sil"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                  <p className="text-sm text-stone-600 italic mb-4 flex-1">"{t.comment}"</p>
                  <div className="pt-3 border-t border-stone-100">
                    <h4 className="font-bold text-stone-900 text-sm">{t.name}</h4>
                    {t.role && <p className="text-[10px] text-stone-400 uppercase tracking-widest">{t.role}</p>}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
