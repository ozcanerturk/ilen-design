import React, { useEffect, useMemo, useState } from 'react';
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDocs,
  setDoc,
} from 'firebase/firestore/lite';
import {
  BookUser,
  ChevronDown,
  ChevronUp,
  Pencil,
  Plus,
  Save,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { db } from '../../services/firebaseDb';
import { showAdminToast } from '../ui/AdminToast';
import {
  normalizeCustomerRegistryEntry,
  type CustomerRegistryEntry,
} from '../../services/customerRegistry';
import type { Product } from '../../types';

interface AdminCustomerRegistryProps {
  openSections: { [key: string]: boolean };
  toggleSection: (section: string) => void;
}

type EntryFormState = {
  id: string;
  customerName: string;
  phoneSuffix: string;
  phoneFull: string;
  email: string;
  productId: string;
  productName: string;
  orderDate: string;
  notes: string;
};

const DEFAULT_FORM: EntryFormState = {
  id: '',
  customerName: '',
  phoneSuffix: '',
  phoneFull: '',
  email: '',
  productId: '',
  productName: '',
  orderDate: new Date().toISOString().slice(0, 10),
  notes: '',
};

const ENTRIES_PER_PAGE = 12;

const getErrorMessage = (error: unknown) =>
  error instanceof Error ? error.message : typeof error === 'string' ? error : 'Bilinmeyen hata';

const loadEntries = async (): Promise<CustomerRegistryEntry[]> => {
  const snapshot = await getDocs(collection(db, 'customerRegistry'));
  const entries: CustomerRegistryEntry[] = [];
  snapshot.forEach((docSnap) => {
    const entry = normalizeCustomerRegistryEntry(docSnap.id, docSnap.data() as Record<string, unknown>);
    if (entry) entries.push(entry);
  });
  return entries.sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
};

const loadAllProducts = async (): Promise<Pick<Product, 'id' | 'name'>[]> => {
  const snapshot = await getDocs(collection(db, 'products'));
  const products: Pick<Product, 'id' | 'name'>[] = [];
  snapshot.forEach((docSnap) => {
    const data = docSnap.data() as Record<string, unknown>;
    if (typeof data.name === 'string') {
      products.push({ id: docSnap.id, name: data.name });
    }
  });
  return products.sort((a, b) => a.name.localeCompare(b.name, 'tr'));
};

export default function AdminCustomerRegistry({
  openSections,
  toggleSection,
}: AdminCustomerRegistryProps) {
  const [entries, setEntries] = useState<CustomerRegistryEntry[]>([]);
  const [products, setProducts] = useState<Pick<Product, 'id' | 'name'>[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formData, setFormData] = useState<EntryFormState>(DEFAULT_FORM);
  const [searchTerm, setSearchTerm] = useState('');
  const [page, setPage] = useState(1);

  const refresh = async () => {
    setIsLoading(true);
    try {
      const [nextEntries, nextProducts] = await Promise.all([loadEntries(), loadAllProducts()]);
      setEntries(nextEntries);
      setProducts(nextProducts);
    } catch (err) {
      showAdminToast('Müşteri defteri yüklenemedi: ' + getErrorMessage(err));
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (openSections.customerRegistry) refresh();
  }, [openSections.customerRegistry]);

  const filteredEntries = useMemo(() => {
    if (!searchTerm) return entries;
    const term = searchTerm.toLocaleLowerCase('tr');
    const termDigits = searchTerm.replace(/\D/g, '');
    return entries.filter((entry) => {
      if (entry.customerName.toLocaleLowerCase('tr').includes(term)) return true;
      if (termDigits && entry.phoneSuffix.includes(termDigits)) return true;
      if (termDigits && entry.phoneFull?.replace(/\D/g, '').includes(termDigits)) return true;
      if (entry.email?.includes(term)) return true;
      if (entry.productName?.toLocaleLowerCase('tr').includes(term)) return true;
      return false;
    });
  }, [entries, searchTerm]);

  const pageCount = Math.max(1, Math.ceil(filteredEntries.length / ENTRIES_PER_PAGE));
  const pageStart = (page - 1) * ENTRIES_PER_PAGE;
  const visibleEntries = filteredEntries.slice(pageStart, pageStart + ENTRIES_PER_PAGE);

  useEffect(() => {
    if (page > pageCount) setPage(pageCount);
  }, [page, pageCount]);

  const openNew = () => {
    setEditingId('new');
    setFormData(DEFAULT_FORM);
  };

  const openEdit = (entry: CustomerRegistryEntry) => {
    setEditingId(entry.id);
    setFormData({
      id: entry.id,
      customerName: entry.customerName,
      phoneSuffix: entry.phoneSuffix,
      phoneFull: entry.phoneFull || '',
      email: entry.email || '',
      productId: entry.productId || '',
      productName: entry.productName || '',
      orderDate: entry.orderDate ? entry.orderDate.slice(0, 10) : new Date().toISOString().slice(0, 10),
      notes: entry.notes || '',
    });
  };

  const closeForm = () => {
    setEditingId(null);
    setFormData(DEFAULT_FORM);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.customerName.trim()) {
      showAdminToast('Müşteri adı zorunlu.');
      return;
    }

    const phoneFullDigits = formData.phoneFull.replace(/\D/g, '');
    const phoneSuffix = formData.phoneSuffix.replace(/\D/g, '').slice(-4)
      || phoneFullDigits.slice(-4);

    try {
      const orderDateIso = formData.orderDate
        ? new Date(`${formData.orderDate}T00:00:00`).toISOString()
        : new Date().toISOString();

      const docData: Record<string, unknown> = {
        customerName: formData.customerName.trim(),
        phoneSuffix,
        phoneFull: formData.phoneFull.trim() || undefined,
        email: formData.email.trim().toLowerCase() || undefined,
        productId: formData.productId.trim() || undefined,
        productName: formData.productName.trim() || undefined,
        orderDate: orderDateIso,
        notes: formData.notes.trim() || undefined,
        createdAt: editingId === 'new' ? new Date().toISOString() : undefined,
      };

      const cleanData = Object.fromEntries(
        Object.entries(docData).filter(([, value]) => value !== undefined),
      );

      if (editingId && editingId !== 'new') {
        await setDoc(doc(db, 'customerRegistry', editingId), cleanData, { merge: true });
      } else {
        await addDoc(collection(db, 'customerRegistry'), { ...cleanData, createdAt: new Date().toISOString() });
      }

      closeForm();
      await refresh();
      showAdminToast('Müşteri defterine kaydedildi.');
    } catch (err) {
      showAdminToast('Kaydedilemedi: ' + getErrorMessage(err));
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Bu kaydı silmek istediğinize emin misiniz?')) return;
    try {
      await deleteDoc(doc(db, 'customerRegistry', id));
      await refresh();
      showAdminToast('Kayıt silindi.');
    } catch (err) {
      showAdminToast('Silinemedi: ' + getErrorMessage(err));
    }
  };

  return (
    <div className="mb-6 overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-sm">
      <button
        type="button"
        onClick={() => toggleSection('customerRegistry')}
        className="flex w-full items-center justify-between gap-4 bg-white p-5 text-left transition-colors hover:bg-stone-50"
      >
        <div className="flex min-w-0 items-center gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-sky-100 text-sky-700">
            <BookUser className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <h2 className="text-lg font-bold text-stone-900">Müşteri Defteri</h2>
            <p className="mt-0.5 text-sm text-stone-500">
              WhatsApp/e-posta üzerinden gelen siparişleri buraya kaydedin. Site formundan gelen yorumlar
              otomatik bu defter ile eşleştirilip "Doğrulanmış" rozet alabilir.
            </p>
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-3">
          <span className="rounded-full bg-stone-100 px-3 py-1 text-xs font-bold text-stone-600">
            {entries.length} müşteri
          </span>
          {openSections.customerRegistry ? <ChevronUp className="h-5 w-5 text-stone-500" /> : <ChevronDown className="h-5 w-5 text-stone-500" />}
        </div>
      </button>

      {openSections.customerRegistry && (
        <div className="border-t border-stone-100 bg-[#F8F6F0] p-4 sm:p-5">
          {editingId ? (
            <form onSubmit={handleSave} className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm">
              <div className="mb-4 flex items-center justify-between gap-3">
                <div>
                  <h3 className="text-base font-bold text-stone-900">
                    {editingId === 'new' ? 'Yeni Müşteri Ekle' : 'Müşteriyi Düzenle'}
                  </h3>
                  <p className="mt-0.5 text-xs text-stone-500">
                    Yorum doğrulaması için anahtar alanlar: müşteri adı + telefon son 4 hane.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={closeForm}
                  className="flex h-9 w-9 items-center justify-center rounded-lg text-stone-400 hover:bg-stone-100"
                  aria-label="Kapat"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-bold uppercase tracking-[0.08em] text-stone-500">Ad Soyad *</label>
                  <input
                    type="text"
                    value={formData.customerName}
                    onChange={(e) => setFormData((prev) => ({ ...prev, customerName: e.target.value }))}
                    className="h-11 w-full rounded-xl border border-stone-200 bg-stone-50 px-3 text-sm outline-none focus:border-[#D4AF37] focus:bg-white"
                    placeholder="Ayşe Yılmaz"
                    required
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold uppercase tracking-[0.08em] text-stone-500">Telefon (tam)</label>
                  <input
                    type="tel"
                    value={formData.phoneFull}
                    onChange={(e) => {
                      const val = e.target.value;
                      setFormData((prev) => ({
                        ...prev,
                        phoneFull: val,
                        phoneSuffix: val.replace(/\D/g, '').slice(-4),
                      }));
                    }}
                    className="h-11 w-full rounded-xl border border-stone-200 bg-stone-50 px-3 text-sm outline-none focus:border-[#D4AF37] focus:bg-white"
                    placeholder="+90 555 123 4567"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold uppercase tracking-[0.08em] text-stone-500">Telefon son 4 hane</label>
                  <input
                    type="text"
                    value={formData.phoneSuffix}
                    onChange={(e) => setFormData((prev) => ({ ...prev, phoneSuffix: e.target.value.replace(/\D/g, '').slice(0, 4) }))}
                    className="h-11 w-full rounded-xl border border-stone-200 bg-stone-50 px-3 font-mono text-sm outline-none focus:border-[#D4AF37] focus:bg-white"
                    placeholder="4567"
                    maxLength={4}
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold uppercase tracking-[0.08em] text-stone-500">E-posta</label>
                  <input
                    type="email"
                    value={formData.email}
                    onChange={(e) => setFormData((prev) => ({ ...prev, email: e.target.value }))}
                    className="h-11 w-full rounded-xl border border-stone-200 bg-stone-50 px-3 text-sm outline-none focus:border-[#D4AF37] focus:bg-white"
                    placeholder="ayse@ornek.com"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold uppercase tracking-[0.08em] text-stone-500">Ürün</label>
                  <select
                    value={formData.productId}
                    onChange={(e) => {
                      const selected = products.find((product) => product.id === e.target.value);
                      setFormData((prev) => ({
                        ...prev,
                        productId: e.target.value,
                        productName: selected?.name || '',
                      }));
                    }}
                    className="h-11 w-full rounded-xl border border-stone-200 bg-stone-50 px-3 text-sm outline-none focus:border-[#D4AF37] focus:bg-white"
                  >
                    <option value="">Ürün seçin (opsiyonel)</option>
                    {products.map((product) => (
                      <option key={product.id} value={product.id}>{product.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold uppercase tracking-[0.08em] text-stone-500">Sipariş Tarihi</label>
                  <input
                    type="date"
                    value={formData.orderDate}
                    onChange={(e) => setFormData((prev) => ({ ...prev, orderDate: e.target.value }))}
                    className="h-11 w-full rounded-xl border border-stone-200 bg-stone-50 px-3 text-sm outline-none focus:border-[#D4AF37] focus:bg-white"
                  />
                </div>
                <div className="md:col-span-2">
                  <label className="mb-1 block text-xs font-bold uppercase tracking-[0.08em] text-stone-500">Notlar (opsiyonel)</label>
                  <textarea
                    value={formData.notes}
                    onChange={(e) => setFormData((prev) => ({ ...prev, notes: e.target.value }))}
                    className="min-h-[80px] w-full resize-y rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-sm outline-none focus:border-[#D4AF37] focus:bg-white"
                    placeholder="Örn: 2 adet 70-lik aldı, 12 Nisan'da teslim edildi."
                  />
                </div>
              </div>

              <div className="mt-5 flex flex-col gap-2 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  onClick={closeForm}
                  className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-stone-100 px-5 text-sm font-bold text-stone-700 hover:bg-stone-200"
                >
                  <X className="h-4 w-4" /> İptal
                </button>
                <button
                  type="submit"
                  className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-[#0A261D] px-5 text-sm font-bold text-white hover:bg-[#D4AF37] hover:text-[#0A261D]"
                >
                  <Save className="h-4 w-4" /> Kaydet
                </button>
              </div>
            </form>
          ) : (
            <>
              <div className="mb-4 flex flex-wrap items-center gap-3">
                <div className="flex h-10 flex-1 items-center gap-2 rounded-xl border border-stone-200 bg-white px-3 text-sm">
                  <Search className="h-4 w-4 text-stone-400" />
                  <input
                    type="text"
                    value={searchTerm}
                    onChange={(e) => { setSearchTerm(e.target.value); setPage(1); }}
                    className="flex-1 bg-transparent outline-none"
                    placeholder="İsim, telefon son 4 hane, e-posta veya üründe ara..."
                  />
                </div>
                <button
                  type="button"
                  onClick={openNew}
                  className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-[#0A261D] px-4 text-sm font-bold text-white hover:bg-[#D4AF37] hover:text-[#0A261D]"
                >
                  <Plus className="h-4 w-4" /> Yeni Müşteri
                </button>
              </div>

              <div className="overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-sm">
                {isLoading ? (
                  <div className="px-4 py-16 text-center text-sm text-stone-500">Yükleniyor...</div>
                ) : visibleEntries.length === 0 ? (
                  <div className="px-4 py-16 text-center text-sm font-bold text-stone-400">
                    Henüz müşteri kaydı yok.
                  </div>
                ) : (
                  <ul className="divide-y divide-stone-100">
                    {visibleEntries.map((entry) => (
                      <li key={entry.id} className="px-4 py-3.5">
                        <div className="flex flex-wrap items-start gap-3">
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="text-sm font-bold text-stone-900">{entry.customerName}</span>
                              {entry.phoneSuffix && (
                                <span className="rounded-full bg-stone-100 px-2 py-0.5 font-mono text-[10px] font-bold text-stone-600">
                                  ****{entry.phoneSuffix}
                                </span>
                              )}
                              {entry.productName && (
                                <span className="rounded-full bg-sky-50 px-2 py-0.5 text-[10px] font-bold text-sky-700">
                                  {entry.productName}
                                </span>
                              )}
                              {entry.orderDate && (
                                <span className="text-[11px] text-stone-500">
                                  {new Date(entry.orderDate).toLocaleDateString('tr-TR')}
                                </span>
                              )}
                            </div>
                            <p className="mt-0.5 text-xs text-stone-500">
                              {entry.phoneFull && <span className="font-mono">{entry.phoneFull}</span>}
                              {entry.phoneFull && entry.email && <span className="mx-1.5">·</span>}
                              {entry.email && <span>{entry.email}</span>}
                            </p>
                            {entry.notes && (
                              <p className="mt-1 text-xs leading-relaxed text-stone-600">{entry.notes}</p>
                            )}
                          </div>
                          <div className="flex shrink-0 items-center gap-1">
                            <button
                              type="button"
                              onClick={() => openEdit(entry)}
                              className="flex h-9 w-9 items-center justify-center rounded-lg text-stone-400 hover:bg-[#D4AF37]/15 hover:text-[#0A261D]"
                              title="Düzenle"
                            >
                              <Pencil className="h-4 w-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDelete(entry.id)}
                              className="flex h-9 w-9 items-center justify-center rounded-lg text-stone-400 hover:bg-red-50 hover:text-red-600"
                              title="Sil"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}

                {filteredEntries.length > ENTRIES_PER_PAGE && (
                  <div className="flex items-center justify-between gap-3 border-t border-stone-100 px-4 py-3">
                    <p className="text-xs font-bold text-stone-500">
                      {pageStart + 1}-{Math.min(pageStart + ENTRIES_PER_PAGE, filteredEntries.length)} / {filteredEntries.length}
                    </p>
                    <div className="flex items-center gap-1.5">
                      {Array.from({ length: pageCount }).map((_, i) => (
                        <button
                          key={i}
                          type="button"
                          onClick={() => setPage(i + 1)}
                          className={`flex h-8 min-w-8 items-center justify-center rounded-lg px-2 text-xs font-bold transition-colors ${
                            page === i + 1
                              ? 'bg-[#0A261D] text-white'
                              : 'border border-stone-200 text-stone-500 hover:bg-stone-50'
                          }`}
                        >
                          {i + 1}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}
