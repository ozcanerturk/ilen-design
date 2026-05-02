import React, { useState, useEffect } from 'react';
import { db } from '../../services/firebaseDb';
import { collection, getDocs, deleteDoc, doc, setDoc, addDoc } from 'firebase/firestore';
import { ArrowUp, ArrowDown, Edit2, Trash2, ChevronDown, ChevronUp } from 'lucide-react';

interface Faq {
  id: string;
  question: string;
  answer: string;
  order: number;
}

interface AdminFaqProps {
  openSections: { [key: string]: boolean };
  toggleSection: (section: string) => void;
}

export default function AdminFaq({
  openSections,
  toggleSection,
}: AdminFaqProps) {
  const [draggedFaqIdx, setDraggedFaqIdx] = useState<number | null>(null);

  const handleDragStart = (e: React.DragEvent, idx: number) => {
    e.dataTransfer.setData('text/plain', idx.toString());
    setDraggedFaqIdx(idx);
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
      setDraggedFaqIdx(null);
      return;
    }

    setDraggedFaqIdx(null);
    const newList = [...faqs];
    const item = newList.splice(draggedIdx, 1)[0];
    newList.splice(dropIdx, 0, item);
    const updatedList = newList.map((b, i) => ({ ...b, order: i }));
    setFaqs(updatedList);
    try {
      for (let i = 0; i < updatedList.length; i++) {
        await setDoc(doc(db, 'faqs', updatedList[i].id), { order: i }, { merge: true });
      }
    } catch (err: any) { alert('Sıralama güncellenemedi: ' + err.message); }
  };
  const [faqs, setFaqs] = useState<Faq[]>([]);
  const [newFaqQuestion, setNewFaqQuestion] = useState('');
  const [newFaqAnswer, setNewFaqAnswer] = useState('');
  const [editingFaqId, setEditingFaqId] = useState<string | null>(null);
  const [editFaqQuestion, setEditFaqQuestion] = useState('');
  const [editFaqAnswer, setEditFaqAnswer] = useState('');

  const loadFaqs = async () => {
    try {
      const snapshot = await getDocs(collection(db, 'faqs'));
      const items: Faq[] = [];
      snapshot.forEach(d => items.push({ id: d.id, ...d.data() } as Faq));
      items.sort((a, b) => a.order - b.order);
      setFaqs(items);
    } catch (err) { console.error("SSS yüklenirken hata:", err); }
  };

  useEffect(() => { loadFaqs(); }, []);

  const handleAddFaq = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newFaqQuestion.trim() || !newFaqAnswer.trim()) return;
    try {
      const order = faqs.length > 0 ? Math.max(...faqs.map(f => f.order)) + 1 : 0;
      await addDoc(collection(db, 'faqs'), { question: newFaqQuestion, answer: newFaqAnswer, order });
      setNewFaqQuestion('');
      setNewFaqAnswer('');
      loadFaqs();
      alert('Soru başarıyla eklendi!');
    } catch (err: any) { alert('Hata: ' + err.message); }
  };

  const handleDeleteFaq = async (id: string) => {
    if (!window.confirm("Bu soruyu silmek istediğinize emin misiniz?")) return;
    try {
      await deleteDoc(doc(db, 'faqs', id));
      loadFaqs();
    } catch (err: any) { alert('Hata: ' + err.message); }
  };

  const handleSaveEditFaq = async (id: string) => {
    if (!editFaqQuestion.trim() || !editFaqAnswer.trim()) return;
    try {
      await setDoc(doc(db, 'faqs', id), { question: editFaqQuestion, answer: editFaqAnswer }, { merge: true });
      setEditingFaqId(null);
      loadFaqs();
    } catch (err: any) { alert('Hata: ' + err.message); }
  };

  const handleMoveFaq = async (index: number, direction: 'up' | 'down') => {
    if ((direction === 'up' && index === 0) || (direction === 'down' && index === faqs.length - 1)) return;
    const newFaqs = [...faqs];
    const swapIndex = direction === 'up' ? index - 1 : index + 1;
    const tempOrder = newFaqs[index].order;
    newFaqs[index].order = newFaqs[swapIndex].order;
    newFaqs[swapIndex].order = tempOrder;
    try {
      await setDoc(doc(db, 'faqs', newFaqs[index].id), { order: newFaqs[index].order }, { merge: true });
      await setDoc(doc(db, 'faqs', newFaqs[swapIndex].id), { order: newFaqs[swapIndex].order }, { merge: true });
      loadFaqs();
    } catch (err: any) { alert('Hata: ' + err.message); }
  };

  return (
    <div className="mb-6 bg-white rounded-xl shadow-sm border border-stone-100 overflow-hidden">
      <button
        onClick={() => toggleSection('faq')}
        className="w-full flex items-center justify-between p-6 bg-stone-50 hover:bg-stone-100 transition-colors"
      >
        <h2 className="text-xl font-bold text-stone-900">Sıkça Sorulan Sorular (S.S.S.) Yönetimi</h2>
        {openSections.faq ? <ChevronUp className="w-5 h-5 text-stone-500" /> : <ChevronDown className="w-5 h-5 text-stone-500" />}
      </button>

      {openSections.faq && (
        <div className="p-6 border-t border-stone-100">
          <p className="text-sm text-stone-500 mb-4">Anasayfadaki SSS bölümünü buradan yönetebilirsiniz.</p>

          {/* Yeni SSS Ekleme Formu */}
          <form onSubmit={handleAddFaq} className="bg-stone-50 p-4 rounded-lg border border-stone-200 mb-6 space-y-3">
            <div className="flex justify-between items-center mb-2">
              <h3 className="font-semibold text-stone-700 text-sm">Yeni Soru Ekle</h3>
            </div>
            <input
              type="text"
              placeholder="Soru (Örn: Ürünlerinizin garantisi var mı?)"
              value={newFaqQuestion}
              onChange={e => setNewFaqQuestion(e.target.value)}
              className="w-full border p-2 rounded text-sm"
              required
            />
            <textarea
              placeholder="Cevap"
              value={newFaqAnswer}
              onChange={e => setNewFaqAnswer(e.target.value)}
              className="w-full border p-2 rounded text-sm h-20"
              required
            />
            <button type="submit" className="bg-[#0a261d] text-white px-4 py-2 rounded text-sm hover:bg-[#D4AF37] hover:text-[#0a261d] transition-colors font-bold w-full md:w-auto">
              + Ekle
            </button>
          </form>

          {/* SSS Listesi */}
          <div className="space-y-3">
            {faqs.length === 0 ? (
              <p className="text-stone-400 text-sm">Sistemde hiç SSS bulunmuyor.</p>
            ) : (
              faqs.map((faq, index) => (
                <div
                  key={faq.id}
                  draggable
                  onDragStart={(e) => handleDragStart(e, index)}
                  onDragOver={handleDragOver}
                  onDrop={(e) => handleDropItem(e, index)}
                  className={`border border-stone-200 rounded-lg p-4 bg-white flex flex-col md:flex-row gap-4 items-start md:items-center cursor-grab active:cursor-grabbing ${draggedFaqIdx === index ? 'opacity-50 bg-stone-100' : ''}`}
                >
                  {/* Sıralama Okları */}
                  <div className="flex flex-row md:flex-col gap-1 shrink-0">
                    <button
                      onClick={() => handleMoveFaq(index, 'up')}
                      disabled={index === 0}
                      className={`p-1 rounded ${index === 0 ? 'text-stone-300' : 'text-stone-500 hover:bg-stone-100 hover:text-stone-800'}`}
                    >
                      <ArrowUp className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => handleMoveFaq(index, 'down')}
                      disabled={index === faqs.length - 1}
                      className={`p-1 rounded ${index === faqs.length - 1 ? 'text-stone-300' : 'text-stone-500 hover:bg-stone-100 hover:text-stone-800'}`}
                    >
                      <ArrowDown className="w-4 h-4" />
                    </button>
                  </div>

                  {/* İçerik / Düzenleme Modu */}
                  <div className="flex-1 w-full">
                    {editingFaqId === faq.id ? (
                      <div className="space-y-2 w-full">
                        <input
                          type="text"
                          value={editFaqQuestion}
                          onChange={e => setEditFaqQuestion(e.target.value)}
                          className="w-full border p-2 rounded text-sm"
                        />
                        <textarea
                          value={editFaqAnswer}
                          onChange={e => setEditFaqAnswer(e.target.value)}
                          className="w-full border p-2 rounded text-sm h-20"
                        />
                        <div className="flex gap-2">
                          <button onClick={() => handleSaveEditFaq(faq.id)} className="bg-green-600 text-white px-3 py-1 rounded text-xs">Kaydet</button>
                          <button onClick={() => setEditingFaqId(null)} className="bg-stone-300 text-stone-800 px-3 py-1 rounded text-xs">İptal</button>
                        </div>
                      </div>
                    ) : (
                      <>
                        <h4 className="font-bold text-stone-800 mb-1">{faq.question}</h4>
                        <p className="text-sm text-stone-600">{faq.answer}</p>
                      </>
                    )}
                  </div>

                  {/* Aksiyon Butonları */}
                  {!editingFaqId || editingFaqId !== faq.id ? (
                    <div className="flex gap-2 shrink-0 self-end md:self-center">
                      <button
                        onClick={() => {
                          setEditingFaqId(faq.id);
                          setEditFaqQuestion(faq.question);
                          setEditFaqAnswer(faq.answer);
                        }}
                        className="p-2 text-stone-400 hover:text-[#D4AF37] hover:bg-stone-50 rounded transition-colors"
                      >
                        <Edit2 className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleDeleteFaq(faq.id)}
                        className="p-2 text-stone-400 hover:text-red-500 hover:bg-red-50 rounded transition-colors"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ) : null}
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
