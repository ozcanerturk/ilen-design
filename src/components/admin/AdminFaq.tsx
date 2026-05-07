import React, { useState, useEffect } from 'react';
import { db } from '../../services/firebaseDb';
import { collection, getDocs, deleteDoc, doc, setDoc, addDoc, writeBatch } from 'firebase/firestore/lite';
import { ArrowUp, ArrowDown, Edit2, Trash2, ChevronDown, ChevronUp, ChevronLeft, ChevronRight, GripVertical, HelpCircle, Plus, Save, X } from 'lucide-react';
import { writeHomepageFaqSnapshot } from '../../services/homepageSnapshotAdmin';
import { showAdminToast } from '../ui/AdminToast';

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

const FAQS_PER_PAGE = 6;

const normalizeFaqOrder = (value: unknown, fallback: number) =>
  typeof value === 'number' && Number.isFinite(value) ? value : fallback;

const sortFaqsByOrder = (items: Faq[]) => [...items].sort((a, b) => a.order - b.order);

const getNextFaqOrder = (items: Faq[]) =>
  items.reduce((maxOrder, faq) => Math.max(maxOrder, normalizeFaqOrder(faq.order, -1)), -1) + 1;

const getErrorMessage = (error: unknown) =>
  error instanceof Error ? error.message : typeof error === 'string' ? error : 'Bilinmeyen hata';

const moveFaqToIndex = (items: Faq[], fromIndex: number, toIndex: number) => {
  const nextItems = [...items];
  const [item] = nextItems.splice(fromIndex, 1);
  nextItems.splice(toIndex, 0, item);
  return nextItems.map((faq, order) => ({ ...faq, order }));
};

const syncHomepageFaqSnapshot = async (items: Faq[]) => {
  try {
    await writeHomepageFaqSnapshot(sortFaqsByOrder(items));
  } catch (err) {
    console.warn('SSS snapshot guncellenemedi:', err);
    showAdminToast('SSS kaydedildi ancak ana sayfa snapshot guncellenemedi. Gerekirse Snapshot Yenile butonunu kullanin.');
  }
};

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
    const previousFaqs = faqs;
    const updatedList = moveFaqToIndex(faqs, draggedIdx, dropIdx);
    setFaqs(updatedList);
    try {
      const batch = writeBatch(db);
      updatedList.forEach((faq, index) => {
        batch.set(doc(db, 'faqs', faq.id), { order: index }, { merge: true });
      });
      await batch.commit();
      await syncHomepageFaqSnapshot(updatedList);
    } catch (err: unknown) {
      setFaqs(previousFaqs);
      showAdminToast('Sıralama güncellenemedi: ' + getErrorMessage(err));
    }
  };
  const [faqs, setFaqs] = useState<Faq[]>([]);
  const [newFaqQuestion, setNewFaqQuestion] = useState('');
  const [newFaqAnswer, setNewFaqAnswer] = useState('');
  const [editingFaqId, setEditingFaqId] = useState<string | null>(null);
  const [editFaqQuestion, setEditFaqQuestion] = useState('');
  const [editFaqAnswer, setEditFaqAnswer] = useState('');
  const [faqPage, setFaqPage] = useState(1);

  const loadFaqs = async () => {
    try {
      const snapshot = await getDocs(collection(db, 'faqs'));
      const items: Faq[] = [];
      let fallbackOrder = 0;
      snapshot.forEach((docSnap) => {
        const data = docSnap.data();
        items.push({
          id: docSnap.id,
          question: typeof data.question === 'string' ? data.question : '',
          answer: typeof data.answer === 'string' ? data.answer : '',
          order: normalizeFaqOrder(data.order, fallbackOrder),
        });
        fallbackOrder += 1;
      });
      setFaqs(sortFaqsByOrder(items));
    } catch (err) { console.error("SSS yüklenirken hata:", err); }
  };

  useEffect(() => { loadFaqs(); }, []);

  const faqPageCount = Math.max(1, Math.ceil(faqs.length / FAQS_PER_PAGE));
  const faqStartIndex = (faqPage - 1) * FAQS_PER_PAGE;
  const visibleFaqs = faqs.slice(faqStartIndex, faqStartIndex + FAQS_PER_PAGE);

  useEffect(() => {
    if (faqPage > faqPageCount) setFaqPage(faqPageCount);
  }, [faqPage, faqPageCount]);

  const handleAddFaq = async (e: React.FormEvent) => {
    e.preventDefault();
    const question = newFaqQuestion.trim();
    const answer = newFaqAnswer.trim();
    if (!question || !answer) return;
    try {
      const order = getNextFaqOrder(faqs);
      const docRef = await addDoc(collection(db, 'faqs'), { question, answer, order });
      const nextFaqs = sortFaqsByOrder([...faqs, { id: docRef.id, question, answer, order }]);
      setFaqs(nextFaqs);
      setNewFaqQuestion('');
      setNewFaqAnswer('');
      await syncHomepageFaqSnapshot(nextFaqs);
    } catch (err: unknown) { showAdminToast('Hata: ' + getErrorMessage(err)); }
  };

  const handleDeleteFaq = async (id: string) => {
    if (!window.confirm("Bu soruyu silmek istediğinize emin misiniz?")) return;
    try {
      await deleteDoc(doc(db, 'faqs', id));
      const nextFaqs = faqs.filter((faq) => faq.id !== id);
      setFaqs(nextFaqs);
      await syncHomepageFaqSnapshot(nextFaqs);
    } catch (err: unknown) { showAdminToast('Hata: ' + getErrorMessage(err)); }
  };

  const handleSaveEditFaq = async (id: string) => {
    if (!editFaqQuestion.trim() || !editFaqAnswer.trim()) return;
    try {
      const question = editFaqQuestion.trim();
      const answer = editFaqAnswer.trim();
      await setDoc(doc(db, 'faqs', id), { question, answer }, { merge: true });
      setEditingFaqId(null);
      const nextFaqs = faqs.map((faq) => faq.id === id ? { ...faq, question, answer } : faq);
      setFaqs(nextFaqs);
      await syncHomepageFaqSnapshot(nextFaqs);
    } catch (err: unknown) { showAdminToast('Hata: ' + getErrorMessage(err)); }
  };

  const handleMoveFaq = async (index: number, direction: 'up' | 'down') => {
    if ((direction === 'up' && index === 0) || (direction === 'down' && index === faqs.length - 1)) return;
    const swapIndex = direction === 'up' ? index - 1 : index + 1;
    const previousFaqs = faqs;
    const updatedFaqs = moveFaqToIndex(faqs, index, swapIndex);
    setFaqs(updatedFaqs);
    try {
      const batch = writeBatch(db);
      updatedFaqs.forEach((faq) => {
        batch.set(doc(db, 'faqs', faq.id), { order: faq.order }, { merge: true });
      });
      await batch.commit();
      await syncHomepageFaqSnapshot(updatedFaqs);
    } catch (err: unknown) {
      setFaqs(previousFaqs);
      showAdminToast('Hata: ' + getErrorMessage(err));
    }
  };

  return (
    <div className="mb-6 overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-sm">
      <button
        onClick={() => toggleSection('faq')}
        className="flex w-full items-center justify-between gap-4 bg-white p-5 text-left transition-colors hover:bg-stone-50"
      >
        <div className="flex min-w-0 items-center gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#0A261D]/10 text-[#0A261D]">
            <HelpCircle className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <h2 className="text-lg font-bold text-stone-900">Sıkça Sorulan Sorular</h2>
            <p className="mt-0.5 text-sm text-stone-500">Anasayfa SSS içeriklerini ekleyin, düzenleyin ve sıralayın.</p>
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-3">
          <span className="rounded-full bg-stone-100 px-3 py-1 text-xs font-bold text-stone-600">{faqs.length} soru</span>
          {openSections.faq ? <ChevronUp className="h-5 w-5 text-stone-500" /> : <ChevronDown className="h-5 w-5 text-stone-500" />}
        </div>
      </button>

      {openSections.faq && (
        <div className="border-t border-stone-100 bg-[#F8F6F0] p-4 sm:p-5">
          <div className="grid grid-cols-1 gap-4 xl:grid-cols-[380px_minmax(0,1fr)]">
            <form onSubmit={handleAddFaq} className="rounded-2xl border border-stone-200 bg-white p-4 shadow-sm">
              <div className="mb-4 flex items-center justify-between gap-3">
                <div>
                  <h3 className="text-sm font-bold text-stone-900">Yeni Soru</h3>
                  <p className="mt-0.5 text-xs text-stone-500">Soruyu ve cevabı tek seferde yayınlayın.</p>
                </div>
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#D4AF37]/15 text-[#0A261D]">
                  <Plus className="h-4 w-4" />
                </div>
              </div>
              <div className="space-y-3">
                <div>
                  <label className="mb-1 block text-xs font-bold uppercase tracking-[0.08em] text-stone-500">Soru</label>
                  <input
                    type="text"
                    placeholder="Ürünlerinizin garantisi var mı?"
                    value={newFaqQuestion}
                    onChange={e => setNewFaqQuestion(e.target.value)}
                    className="h-10 w-full rounded-xl border border-stone-200 bg-stone-50 px-3 text-sm outline-none transition-colors focus:border-[#D4AF37] focus:bg-white"
                    required
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold uppercase tracking-[0.08em] text-stone-500">Cevap</label>
                  <textarea
                    placeholder="Kısa ve net bir cevap yazın."
                    value={newFaqAnswer}
                    onChange={e => setNewFaqAnswer(e.target.value)}
                    className="min-h-[126px] w-full resize-y rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-sm outline-none transition-colors focus:border-[#D4AF37] focus:bg-white"
                    required
                  />
                </div>
                <button type="submit" className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-xl bg-[#0A261D] px-4 text-sm font-bold text-white transition-colors hover:bg-[#D4AF37] hover:text-[#0A261D]">
                  <Plus className="h-4 w-4" />
                  Soru Ekle
                </button>
              </div>
            </form>

            <div className="overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-sm">
              <div className="flex items-center justify-between gap-3 border-b border-stone-100 px-4 py-3">
                <div>
                  <h3 className="text-sm font-bold text-stone-900">Soru Akışı</h3>
                  <p className="mt-0.5 text-xs text-stone-500">Sürükleyerek veya oklarla sıralayın.</p>
                </div>
                <span className="rounded-full bg-[#0A261D]/10 px-2.5 py-1 text-xs font-bold text-[#0A261D]">
                  Sayfa {faqPage}/{faqPageCount}
                </span>
              </div>

              <div className="min-h-[560px] space-y-2 p-3">
                {faqs.length === 0 ? (
                  <div className="flex min-h-[180px] items-center justify-center rounded-xl border border-dashed border-stone-300 bg-stone-50 px-4 text-center text-sm font-bold text-stone-400">
                    Sistemde hiç SSS bulunmuyor.
                  </div>
                ) : (
                  visibleFaqs.map((faq, pageIndex) => {
                    const index = faqStartIndex + pageIndex;
                    return (
                    <div
                      key={faq.id}
                      draggable
                      onDragStart={(e) => handleDragStart(e, index)}
                      onDragOver={handleDragOver}
                      onDrop={(e) => handleDropItem(e, index)}
                      className={`group rounded-xl border bg-white p-3 transition-all ${draggedFaqIdx === index ? 'border-[#D4AF37] opacity-60 shadow-sm' : 'border-stone-200 hover:border-[#D4AF37]/60 hover:shadow-sm'}`}
                    >
                      <div className="flex items-start gap-3">
                        <div className="flex shrink-0 items-center gap-1 pt-0.5 text-stone-300">
                          <GripVertical className="h-4 w-4 cursor-grab active:cursor-grabbing" />
                          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-stone-100 text-xs font-bold text-stone-600">{index + 1}</span>
                        </div>

                        <div className="min-w-0 flex-1">
                          {editingFaqId === faq.id ? (
                            <div className="space-y-2 rounded-xl border border-[#D4AF37]/40 bg-[#FFF8DC] p-3">
                              <input
                                type="text"
                                value={editFaqQuestion}
                                onChange={e => setEditFaqQuestion(e.target.value)}
                                className="h-10 w-full rounded-lg border border-stone-200 bg-white px-3 text-sm font-bold outline-none focus:border-[#D4AF37]"
                              />
                              <textarea
                                value={editFaqAnswer}
                                onChange={e => setEditFaqAnswer(e.target.value)}
                                className="min-h-[92px] w-full resize-y rounded-lg border border-stone-200 bg-white px-3 py-2 text-sm outline-none focus:border-[#D4AF37]"
                              />
                              <div className="flex flex-wrap justify-end gap-2">
                                <button type="button" onClick={() => setEditingFaqId(null)} className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-white px-3 text-xs font-bold text-stone-600 transition-colors hover:bg-stone-100">
                                  <X className="h-3.5 w-3.5" />
                                  İptal
                                </button>
                                <button type="button" onClick={() => handleSaveEditFaq(faq.id)} className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-[#0A261D] px-3 text-xs font-bold text-white transition-colors hover:bg-[#D4AF37] hover:text-[#0A261D]">
                                  <Save className="h-3.5 w-3.5" />
                                  Kaydet
                                </button>
                              </div>
                            </div>
                          ) : (
                            <div>
                              <h4 className="line-clamp-2 text-sm font-bold text-stone-900">{faq.question}</h4>
                              <p className="mt-1 line-clamp-3 text-sm leading-6 text-stone-600">{faq.answer}</p>
                            </div>
                          )}
                        </div>

                        {editingFaqId !== faq.id && (
                          <div className="flex shrink-0 flex-col gap-1">
                            <button
                              type="button"
                              onClick={() => handleMoveFaq(index, 'up')}
                              disabled={index === 0}
                              className={`flex h-7 w-7 items-center justify-center rounded-lg transition-colors ${index === 0 ? 'text-stone-300' : 'text-stone-500 hover:bg-stone-100 hover:text-stone-900'}`}
                              title="Yukarı taşı"
                            >
                              <ArrowUp className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleMoveFaq(index, 'down')}
                              disabled={index === faqs.length - 1}
                              className={`flex h-7 w-7 items-center justify-center rounded-lg transition-colors ${index === faqs.length - 1 ? 'text-stone-300' : 'text-stone-500 hover:bg-stone-100 hover:text-stone-900'}`}
                              title="Aşağı taşı"
                            >
                              <ArrowDown className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        )}

                        {editingFaqId !== faq.id && (
                          <div className="flex shrink-0 gap-1">
                            <button
                              type="button"
                              onClick={() => {
                                setEditingFaqId(faq.id);
                                setEditFaqQuestion(faq.question);
                                setEditFaqAnswer(faq.answer);
                              }}
                              className="flex h-8 w-8 items-center justify-center rounded-lg text-stone-400 transition-colors hover:bg-[#D4AF37]/15 hover:text-[#0A261D]"
                              title="Düzenle"
                            >
                              <Edit2 className="h-4 w-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteFaq(faq.id)}
                              className="flex h-8 w-8 items-center justify-center rounded-lg text-stone-400 transition-colors hover:bg-red-50 hover:text-red-500"
                              title="Sil"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                    );
                  })
                )}
              </div>

              {faqs.length > FAQS_PER_PAGE && (
                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-stone-100 px-4 py-3">
                  <p className="text-xs font-bold text-stone-500">
                    {faqStartIndex + 1}-{Math.min(faqStartIndex + FAQS_PER_PAGE, faqs.length)} / {faqs.length} soru
                  </p>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setFaqPage(prev => Math.max(1, prev - 1))}
                      disabled={faqPage === 1}
                      className="flex h-8 w-8 items-center justify-center rounded-lg border border-stone-200 text-stone-500 transition-colors hover:bg-stone-50 disabled:opacity-40"
                      title="Önceki sayfa"
                    >
                      <ChevronLeft className="h-4 w-4" />
                    </button>
                    {Array.from({ length: faqPageCount }).map((_, i) => (
                      <button
                        key={i}
                        type="button"
                        onClick={() => setFaqPage(i + 1)}
                        className={`flex h-8 min-w-8 items-center justify-center rounded-lg px-2 text-xs font-bold transition-colors ${faqPage === i + 1 ? 'bg-[#0A261D] text-white' : 'border border-stone-200 text-stone-500 hover:bg-stone-50'}`}
                      >
                        {i + 1}
                      </button>
                    ))}
                    <button
                      type="button"
                      onClick={() => setFaqPage(prev => Math.min(faqPageCount, prev + 1))}
                      disabled={faqPage === faqPageCount}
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
        </div>
      )}
    </div>
  );
}
