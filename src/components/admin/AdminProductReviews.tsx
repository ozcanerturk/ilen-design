import React, { useEffect, useMemo, useState } from 'react';
import { addDoc, collection, deleteDoc, doc, getDocs, setDoc } from 'firebase/firestore/lite';
import {
  AlertTriangle,
  CheckCircle,
  ChevronDown,
  ChevronUp,
  ClipboardList,
  ExternalLink,
  MessageSquare,
  Pencil,
  Plus,
  Save,
  Search,
  ShieldCheck,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import { db } from '../../services/firebaseDb';
import { showAdminToast } from '../ui/AdminToast';
import {
  invalidateProductReviewCache,
  normalizeProductReview,
  recomputeAndStoreAggregate,
  type ProductReview,
  type ProductReviewSource,
} from '../../services/reviewQueries';
import {
  loadCustomerRegistry,
  type CustomerRegistryEntry,
} from '../../services/customerRegistry';
import type { Product } from '../../types';

interface AdminProductReviewsProps {
  openSections: { [key: string]: boolean };
  toggleSection: (section: string) => void;
}

type ReviewFormState = {
  id: string;
  productId: string;
  authorName: string;
  title: string;
  comment: string;
  rating: number;
  source: ProductReviewSource;
  receivedAt: string;
  isPublished: boolean;
  verified: boolean;
  merchantReply: string;
};

type StatusFilter = 'pending' | 'published' | 'all';

const DEFAULT_FORM: ReviewFormState = {
  id: '',
  productId: '',
  authorName: '',
  title: '',
  comment: '',
  rating: 5,
  source: 'whatsapp',
  receivedAt: new Date().toISOString().slice(0, 10),
  isPublished: true,
  verified: true,
  merchantReply: '',
};

const REVIEWS_PER_PAGE = 10;
const SOURCE_LABELS: Record<ProductReviewSource, string> = {
  whatsapp: 'WhatsApp',
  email: 'E-posta',
  instagram: 'Instagram',
  'in-person': 'Yüz yüze',
  'site-form': 'Site formu',
  other: 'Diğer',
};

const REJECT_REASONS = [
  { value: 'no-order', label: 'Sipariş kaydı bulunamadı + şüpheli içerik' },
  { value: 'off-topic', label: 'Üründe olmayan özellikten bahsediyor (alakasız)' },
  { value: 'profanity', label: 'Küfür / hakaret' },
  { value: 'spam', label: 'Spam (link, reklam, kopyala-yapıştır)' },
  { value: 'competitor', label: 'Rakip markayı öven sahte yorum' },
  { value: 'duplicate-attack', label: 'Toplu sahte yorum saldırısı paterni' },
  { value: 'personal-info', label: 'Kişisel veri ifşası (telefon, adres vb.)' },
  { value: 'other', label: 'Diğer (gerekçeyi açıklamada belirtin)' },
];

const getErrorMessage = (error: unknown) =>
  error instanceof Error ? error.message : typeof error === 'string' ? error : 'Bilinmeyen hata';

const loadAllReviews = async (): Promise<ProductReview[]> => {
  const snapshot = await getDocs(collection(db, 'productReviews'));
  const reviews: ProductReview[] = [];
  snapshot.forEach((docSnap) => {
    const review = normalizeProductReview(docSnap.id, docSnap.data() as Record<string, unknown>);
    if (review) reviews.push(review);
  });
  return reviews.sort((a, b) => (b.createdAt || b.receivedAt || '').localeCompare(a.createdAt || a.receivedAt || ''));
};

const loadAllProducts = async (): Promise<Pick<Product, 'id' | 'name' | 'seoSlug'>[]> => {
  const snapshot = await getDocs(collection(db, 'products'));
  const products: Pick<Product, 'id' | 'name' | 'seoSlug'>[] = [];
  snapshot.forEach((docSnap) => {
    const data = docSnap.data() as Record<string, unknown>;
    if (typeof data.name === 'string') {
      products.push({
        id: docSnap.id,
        name: data.name,
        seoSlug: typeof data.seoSlug === 'string' ? data.seoSlug : undefined,
      });
    }
  });
  return products.sort((a, b) => a.name.localeCompare(b.name, 'tr'));
};

const matchRegistryEntry = (
  review: ProductReview,
  registry: CustomerRegistryEntry[],
): CustomerRegistryEntry | null => {
  const meta = review.submissionMetadata;
  const phoneSuffix = meta?.phoneSuffix?.replace(/\D/g, '') || '';
  const email = meta?.authorEmail?.toLowerCase() || '';
  const nameLower = review.authorName.toLocaleLowerCase('tr-TR');

  return (
    registry.find((entry) => {
      if (phoneSuffix && entry.phoneSuffix && entry.phoneSuffix === phoneSuffix) return true;
      if (email && entry.email && entry.email.toLowerCase() === email) return true;
      if (
        entry.customerName &&
        entry.customerName.toLocaleLowerCase('tr-TR').includes(nameLower)
      ) {
        return true;
      }
      return false;
    }) || null
  );
};

function AdminProductReviewsContent({ openSections, toggleSection }: AdminProductReviewsProps) {
  const [reviews, setReviews] = useState<ProductReview[]>([]);
  const [products, setProducts] = useState<Pick<Product, 'id' | 'name' | 'seoSlug'>[]>([]);
  const [registry, setRegistry] = useState<CustomerRegistryEntry[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formData, setFormData] = useState<ReviewFormState>(DEFAULT_FORM);
  const [page, setPage] = useState(1);
  const [productFilter, setProductFilter] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('pending');
  const [searchTerm, setSearchTerm] = useState('');
  const [replyingTo, setReplyingTo] = useState<{ id: string; current: string } | null>(null);
  const [rejectTarget, setRejectTarget] = useState<ProductReview | null>(null);
  const [rejectReason, setRejectReason] = useState<string>('no-order');
  const [rejectNote, setRejectNote] = useState<string>('');
  // Musterinin yorumla gonderdigi fotografi buyutme (moderasyon onizlemesi).
  const [previewImage, setPreviewImage] = useState<string | null>(null);

  const refresh = async () => {
    setIsLoading(true);
    try {
      const [nextReviews, nextProducts, nextRegistry] = await Promise.all([
        loadAllReviews(),
        loadAllProducts(),
        loadCustomerRegistry().catch(() => [] as CustomerRegistryEntry[]),
      ]);
      setReviews(nextReviews);
      setProducts(nextProducts);
      setRegistry(nextRegistry);
    } catch (err) {
      showAdminToast('Veriler yuklenemedi: ' + getErrorMessage(err));
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (openSections.productReviews) refresh();
  }, [openSections.productReviews]);

  const productsById = useMemo(() => {
    const map = new Map<string, Pick<Product, 'id' | 'name'>>();
    products.forEach((product) => map.set(product.id, product));
    return map;
  }, [products]);

  const pendingCount = useMemo(
    () => reviews.filter((review) => !review.isPublished).length,
    [reviews],
  );

  const filteredReviews = useMemo(() => {
    return reviews.filter((review) => {
      if (statusFilter === 'pending' && review.isPublished) return false;
      if (statusFilter === 'published' && !review.isPublished) return false;
      if (productFilter && review.productId !== productFilter) return false;
      if (!searchTerm) return true;
      const term = searchTerm.toLocaleLowerCase('tr');
      return (
        review.authorName.toLocaleLowerCase('tr').includes(term) ||
        review.comment.toLocaleLowerCase('tr').includes(term) ||
        (productsById.get(review.productId)?.name || '').toLocaleLowerCase('tr').includes(term)
      );
    });
  }, [reviews, productsById, productFilter, statusFilter, searchTerm]);

  const pageCount = Math.max(1, Math.ceil(filteredReviews.length / REVIEWS_PER_PAGE));
  const pageStart = (page - 1) * REVIEWS_PER_PAGE;
  const visibleReviews = filteredReviews.slice(pageStart, pageStart + REVIEWS_PER_PAGE);

  useEffect(() => {
    if (page > pageCount) setPage(pageCount);
  }, [page, pageCount]);

  const openNew = () => {
    setEditingId('new');
    setFormData({ ...DEFAULT_FORM, productId: productFilter || products[0]?.id || '' });
  };

  const openEdit = (review: ProductReview) => {
    setEditingId(review.id);
    setFormData({
      id: review.id,
      productId: review.productId,
      authorName: review.authorName,
      title: review.title || '',
      comment: review.comment,
      rating: review.rating,
      source: review.source,
      receivedAt: review.receivedAt ? review.receivedAt.slice(0, 10) : new Date().toISOString().slice(0, 10),
      isPublished: review.isPublished,
      verified: review.verified === true,
      merchantReply: review.merchantReply || '',
    });
  };

  const closeForm = () => {
    setEditingId(null);
    setFormData(DEFAULT_FORM);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.productId) {
      showAdminToast('Lutfen bir urun secin.');
      return;
    }
    if (!formData.authorName.trim() || !formData.comment.trim()) {
      showAdminToast('Musteri adi ve yorum gerekli.');
      return;
    }

    try {
      const receivedAtIso = formData.receivedAt
        ? new Date(`${formData.receivedAt}T00:00:00`).toISOString()
        : new Date().toISOString();

      const docData: Record<string, unknown> = {
        productId: formData.productId,
        authorName: formData.authorName.trim(),
        title: formData.title.trim() || undefined,
        comment: formData.comment.trim(),
        rating: Math.max(1, Math.min(5, Number(formData.rating) || 5)),
        source: formData.source,
        receivedAt: receivedAtIso,
        isPublished: formData.isPublished,
        verified: formData.verified === true,
        createdAt: new Date().toISOString(),
      };
      if (formData.merchantReply.trim()) {
        docData.merchantReply = formData.merchantReply.trim();
        docData.merchantRepliedAt = new Date().toISOString();
      }

      const cleanData = Object.fromEntries(
        Object.entries(docData).filter(([, value]) => value !== undefined),
      );

      if (editingId && editingId !== 'new') {
        await setDoc(doc(db, 'productReviews', editingId), cleanData, { merge: true });
      } else {
        await addDoc(collection(db, 'productReviews'), cleanData);
      }

      await recomputeAndStoreAggregate(formData.productId);
      invalidateProductReviewCache(formData.productId);
      closeForm();
      await refresh();
      showAdminToast('Yorum kaydedildi.');
    } catch (err) {
      showAdminToast('Kaydedilemedi: ' + getErrorMessage(err));
    }
  };

  const handleApprove = async (review: ProductReview, options: { markVerified: boolean }) => {
    try {
      await setDoc(
        doc(db, 'productReviews', review.id),
        {
          isPublished: true,
          verified: options.markVerified,
        },
        { merge: true },
      );
      await recomputeAndStoreAggregate(review.productId);
      invalidateProductReviewCache(review.productId);
      await refresh();
      showAdminToast(options.markVerified ? 'Doğrulanmış olarak yayınlandı.' : 'Yayınlandı.');
    } catch (err) {
      showAdminToast('Onaylanamadı: ' + getErrorMessage(err));
    }
  };

  const togglePublished = async (review: ProductReview) => {
    try {
      await setDoc(
        doc(db, 'productReviews', review.id),
        { isPublished: !review.isPublished },
        { merge: true },
      );
      await recomputeAndStoreAggregate(review.productId);
      invalidateProductReviewCache(review.productId);
      await refresh();
    } catch (err) {
      showAdminToast('Durum guncellenemedi: ' + getErrorMessage(err));
    }
  };

  const handleSendReply = async (reviewId: string, productId: string, reply: string) => {
    const trimmed = reply.trim();
    if (!trimmed) {
      showAdminToast('Yanıt boş olamaz.');
      return;
    }
    try {
      await setDoc(
        doc(db, 'productReviews', reviewId),
        {
          merchantReply: trimmed,
          merchantRepliedAt: new Date().toISOString(),
        },
        { merge: true },
      );
      invalidateProductReviewCache(productId);
      setReplyingTo(null);
      await refresh();
      showAdminToast('Yanıt kaydedildi.');
    } catch (err) {
      showAdminToast('Yanıt kaydedilemedi: ' + getErrorMessage(err));
    }
  };

  const openRejectDialog = (review: ProductReview) => {
    setRejectTarget(review);
    setRejectReason('no-order');
    setRejectNote('');
  };

  const performReject = async () => {
    if (!rejectTarget) return;
    const reasonLabel = REJECT_REASONS.find((r) => r.value === rejectReason)?.label || rejectReason;
    const noteTrimmed = rejectNote.trim();
    const fullReason = noteTrimmed
      ? `[${rejectReason}] ${reasonLabel} — ${noteTrimmed}`
      : `[${rejectReason}] ${reasonLabel}`;

    try {
      // 1) deletedReviews koleksiyonuna log
      await addDoc(collection(db, 'deletedReviews'), {
        productId: rejectTarget.productId,
        productName: productsById.get(rejectTarget.productId)?.name || '',
        authorName: rejectTarget.authorName,
        comment: rejectTarget.comment,
        rating: rejectTarget.rating,
        source: rejectTarget.source,
        rejectedAt: new Date().toISOString(),
        rejectedBy: 'admin-manual',
        reason: fullReason,
        originalReviewId: rejectTarget.id,
        ipHash: rejectTarget.submissionMetadata?.ipHash || '',
        emailHash: rejectTarget.submissionMetadata?.emailHash || '',
      });

      // 2) Asıl yorumu sil
      await deleteDoc(doc(db, 'productReviews', rejectTarget.id));

      // 3) Aggregate yeniden hesapla (zaten yayında değildi ama emniyet için)
      await recomputeAndStoreAggregate(rejectTarget.productId);
      invalidateProductReviewCache(rejectTarget.productId);
      setRejectTarget(null);
      await refresh();
      showAdminToast('Yorum reddedildi ve loglandı.');
    } catch (err) {
      showAdminToast('Reddedilemedi: ' + getErrorMessage(err));
    }
  };

  const handleHardDelete = async (review: ProductReview) => {
    if (!confirm(`"${review.authorName}" yorumunu kalıcı sil? Reddetme akışı yerine sadece teknik silme yapar.`)) return;
    try {
      await deleteDoc(doc(db, 'productReviews', review.id));
      await recomputeAndStoreAggregate(review.productId);
      invalidateProductReviewCache(review.productId);
      await refresh();
      showAdminToast('Yorum silindi.');
    } catch (err) {
      showAdminToast('Silinemedi: ' + getErrorMessage(err));
    }
  };

  return (
    <div className="mb-6 overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-sm">
      <button
        type="button"
        onClick={() => toggleSection('productReviews')}
        className="flex w-full items-center justify-between gap-4 bg-white p-5 text-left transition-colors hover:bg-stone-50"
      >
        <div className="flex min-w-0 items-center gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-700">
            <Star className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <h2 className="text-lg font-bold text-stone-900">Ürün Yorumları</h2>
            <p className="mt-0.5 text-sm text-stone-500">
              WhatsApp/e-posta/site formundan gelen yorumları yönetin, yanıtlayın, doğrulayın.
            </p>
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          {pendingCount > 0 && (
            <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-3 py-1 text-xs font-bold text-amber-700">
              <AlertTriangle className="h-3.5 w-3.5" />
              {pendingCount} bekliyor
            </span>
          )}
          <span className="rounded-full bg-stone-100 px-3 py-1 text-xs font-bold text-stone-600">
            {reviews.length} yorum
          </span>
          {openSections.productReviews ? <ChevronUp className="h-5 w-5 text-stone-500" /> : <ChevronDown className="h-5 w-5 text-stone-500" />}
        </div>
      </button>

      {openSections.productReviews && (
        <div className="border-t border-stone-100 bg-[#F8F6F0] p-4 sm:p-5">
          {editingId ? (
            <form onSubmit={handleSave} className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm">
              <div className="mb-4 flex items-center justify-between gap-3">
                <div>
                  <h3 className="text-base font-bold text-stone-900">
                    {editingId === 'new' ? 'Yeni Yorum Gir' : 'Yorumu Düzenle'}
                  </h3>
                  <p className="mt-0.5 text-xs text-stone-500">
                    Yalnızca gerçek müşterilerden gelen yorumları girin. Kaynak alanı zorunludur (denetim için).
                  </p>
                </div>
                <button
                  type="button"
                  onClick={closeForm}
                  className="flex h-9 w-9 items-center justify-center rounded-lg text-stone-400 hover:bg-stone-100 hover:text-stone-700"
                  aria-label="Formu kapat"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-bold uppercase tracking-[0.08em] text-stone-500">Ürün</label>
                  <select
                    value={formData.productId}
                    onChange={(e) => setFormData((prev) => ({ ...prev, productId: e.target.value }))}
                    className="h-11 w-full rounded-xl border border-stone-200 bg-stone-50 px-3 text-sm outline-none focus:border-[#D4AF37] focus:bg-white"
                    required
                  >
                    <option value="">Bir ürün seçin...</option>
                    {products.map((product) => (
                      <option key={product.id} value={product.id}>{product.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold uppercase tracking-[0.08em] text-stone-500">Müşteri Adı</label>
                  <input
                    type="text"
                    value={formData.authorName}
                    onChange={(e) => setFormData((prev) => ({ ...prev, authorName: e.target.value }))}
                    className="h-11 w-full rounded-xl border border-stone-200 bg-stone-50 px-3 text-sm outline-none focus:border-[#D4AF37] focus:bg-white"
                    placeholder="Ayşe Y."
                    required
                  />
                </div>
                <div className="md:col-span-2">
                  <label className="mb-1 block text-xs font-bold uppercase tracking-[0.08em] text-stone-500">Başlık (opsiyonel)</label>
                  <input
                    type="text"
                    value={formData.title}
                    onChange={(e) => setFormData((prev) => ({ ...prev, title: e.target.value }))}
                    className="h-11 w-full rounded-xl border border-stone-200 bg-stone-50 px-3 text-sm outline-none focus:border-[#D4AF37] focus:bg-white"
                    placeholder="Çok memnun kaldık"
                  />
                </div>
                <div className="md:col-span-2">
                  <label className="mb-1 block text-xs font-bold uppercase tracking-[0.08em] text-stone-500">Yorum</label>
                  <textarea
                    value={formData.comment}
                    onChange={(e) => setFormData((prev) => ({ ...prev, comment: e.target.value }))}
                    className="min-h-[140px] w-full resize-y rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-sm outline-none focus:border-[#D4AF37] focus:bg-white"
                    placeholder="Müşteriden alınan yorum metnini olduğu gibi girin."
                    required
                  />
                </div>
                <div className="md:col-span-2">
                  <label className="mb-1 block text-xs font-bold uppercase tracking-[0.08em] text-stone-500">
                    Mağaza Yanıtı (opsiyonel)
                  </label>
                  <textarea
                    value={formData.merchantReply}
                    onChange={(e) => setFormData((prev) => ({ ...prev, merchantReply: e.target.value }))}
                    className="min-h-[80px] w-full resize-y rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-sm outline-none focus:border-[#D4AF37] focus:bg-white"
                    placeholder="Müşteriye yayında görünecek yanıtınız. Kötü yorumlara mutlaka yanıt verin."
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold uppercase tracking-[0.08em] text-stone-500">Puan</label>
                  <select
                    value={formData.rating}
                    onChange={(e) => setFormData((prev) => ({ ...prev, rating: Number(e.target.value) }))}
                    className="h-11 w-full rounded-xl border border-stone-200 bg-stone-50 px-3 text-sm outline-none focus:border-[#D4AF37] focus:bg-white"
                  >
                    {[5, 4, 3, 2, 1].map((n) => (
                      <option key={n} value={n}>{n} Yıldız</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold uppercase tracking-[0.08em] text-stone-500">Kaynak</label>
                  <select
                    value={formData.source}
                    onChange={(e) => setFormData((prev) => ({ ...prev, source: e.target.value as ProductReviewSource }))}
                    className="h-11 w-full rounded-xl border border-stone-200 bg-stone-50 px-3 text-sm outline-none focus:border-[#D4AF37] focus:bg-white"
                  >
                    {(Object.keys(SOURCE_LABELS) as ProductReviewSource[]).map((source) => (
                      <option key={source} value={source}>{SOURCE_LABELS[source]}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold uppercase tracking-[0.08em] text-stone-500">Alındığı Tarih</label>
                  <input
                    type="date"
                    value={formData.receivedAt}
                    onChange={(e) => setFormData((prev) => ({ ...prev, receivedAt: e.target.value }))}
                    className="h-11 w-full rounded-xl border border-stone-200 bg-stone-50 px-3 text-sm outline-none focus:border-[#D4AF37] focus:bg-white"
                  />
                </div>
                <div className="flex items-center gap-4">
                  <label className="flex items-center gap-2 text-sm text-stone-700">
                    <input
                      type="checkbox"
                      checked={formData.isPublished}
                      onChange={(e) => setFormData((prev) => ({ ...prev, isPublished: e.target.checked }))}
                      className="h-4 w-4 rounded border-stone-300 text-[#0A261D] focus:ring-[#D4AF37]"
                    />
                    Yayında
                  </label>
                  <label className="flex items-center gap-2 text-sm text-stone-700">
                    <input
                      type="checkbox"
                      checked={formData.verified}
                      onChange={(e) => setFormData((prev) => ({ ...prev, verified: e.target.checked }))}
                      className="h-4 w-4 rounded border-stone-300 text-[#0A261D] focus:ring-[#D4AF37]"
                    />
                    Doğrulanmış müşteri
                  </label>
                </div>
              </div>

              <div className="mt-5 flex flex-col gap-2 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  onClick={closeForm}
                  className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-stone-100 px-5 text-sm font-bold text-stone-700 transition-colors hover:bg-stone-200"
                >
                  <X className="h-4 w-4" /> İptal
                </button>
                <button
                  type="submit"
                  className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-[#0A261D] px-5 text-sm font-bold text-white transition-colors hover:bg-[#D4AF37] hover:text-[#0A261D]"
                >
                  <Save className="h-4 w-4" /> Kaydet
                </button>
              </div>
            </form>
          ) : (
            <>
              <div className="mb-3 flex flex-wrap items-center gap-2">
                {(['pending', 'published', 'all'] as const).map((value) => (
                  <button
                    key={value}
                    type="button"
                    onClick={() => {
                      setStatusFilter(value);
                      setPage(1);
                    }}
                    className={`inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-xs font-bold uppercase tracking-[0.08em] transition-colors ${
                      statusFilter === value
                        ? value === 'pending'
                          ? 'bg-amber-500 text-white'
                          : 'bg-[#0A261D] text-white'
                        : 'bg-white text-stone-600 hover:bg-stone-100'
                    }`}
                  >
                    {value === 'pending' && <AlertTriangle className="h-3.5 w-3.5" />}
                    {value === 'pending' ? `Bekleyen (${pendingCount})` : value === 'published' ? 'Yayında' : 'Tümü'}
                  </button>
                ))}
              </div>

              <div className="mb-4 flex flex-wrap items-center gap-3">
                <div className="flex flex-1 items-center gap-2">
                  <div className="flex h-10 flex-1 items-center gap-2 rounded-xl border border-stone-200 bg-white px-3 text-sm">
                    <Search className="h-4 w-4 text-stone-400" />
                    <input
                      type="text"
                      value={searchTerm}
                      onChange={(e) => { setSearchTerm(e.target.value); setPage(1); }}
                      className="flex-1 bg-transparent outline-none"
                      placeholder="Müşteri adı, ürün veya yorumda ara..."
                    />
                  </div>
                  <select
                    value={productFilter}
                    onChange={(e) => { setProductFilter(e.target.value); setPage(1); }}
                    className="h-10 rounded-xl border border-stone-200 bg-white px-3 text-sm outline-none"
                  >
                    <option value="">Tüm ürünler</option>
                    {products.map((product) => (
                      <option key={product.id} value={product.id}>{product.name}</option>
                    ))}
                  </select>
                </div>
                <button
                  type="button"
                  onClick={openNew}
                  className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-[#0A261D] px-4 text-sm font-bold text-white transition-colors hover:bg-[#D4AF37] hover:text-[#0A261D]"
                >
                  <Plus className="h-4 w-4" /> Manuel Ekle
                </button>
              </div>

              <div className="overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-sm">
                {isLoading ? (
                  <div className="px-4 py-16 text-center text-sm text-stone-500">Yorumlar yükleniyor...</div>
                ) : visibleReviews.length === 0 ? (
                  <div className="px-4 py-16 text-center text-sm font-bold text-stone-400">
                    {statusFilter === 'pending' ? 'Bekleyen yorum yok.' : 'Yorum bulunamadı.'}
                  </div>
                ) : (
                  <ul className="divide-y divide-stone-100">
                    {visibleReviews.map((review) => {
                      const product = productsById.get(review.productId);
                      const registryMatch = matchRegistryEntry(review, registry);
                      const isFromSiteForm = review.source === 'site-form';
                      const metadata = review.submissionMetadata;
                      const isPending = !review.isPublished;

                      return (
                        <li key={review.id} className={`px-4 py-4 ${isPending ? 'bg-amber-50/40' : ''}`}>
                          <div className="flex flex-wrap items-start gap-4">
                            <div className="min-w-0 flex-1">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="text-sm font-bold text-stone-900">{review.authorName}</span>
                                <span className="text-xs font-mono text-stone-500">
                                  {product?.name || review.productId}
                                </span>
                                <span className="rounded-full bg-stone-100 px-2 py-0.5 text-[10px] font-bold uppercase text-stone-600">
                                  {SOURCE_LABELS[review.source]}
                                </span>
                                {review.verified && (
                                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold uppercase text-emerald-700">
                                    <ShieldCheck className="h-3 w-3" /> Doğrulanmış
                                  </span>
                                )}
                                <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${review.isPublished ? 'bg-emerald-50 text-emerald-600' : 'bg-amber-100 text-amber-700'}`}>
                                  {review.isPublished ? 'Yayında' : 'Bekliyor'}
                                </span>
                              </div>

                              <div className="mt-1 flex items-center gap-0.5">
                                {Array.from({ length: 5 }).map((_, i) => (
                                  <Star
                                    key={i}
                                    className={`h-4 w-4 ${i < review.rating ? 'fill-[#D4AF37] text-[#D4AF37]' : 'text-stone-300'}`}
                                  />
                                ))}
                              </div>

                              {review.title && (
                                <p className="mt-1 text-sm font-bold text-stone-800">{review.title}</p>
                              )}
                              <p className="mt-1 text-sm leading-6 text-stone-700">{review.comment}</p>

                              {review.images && review.images.length > 0 && (
                                <div className="mt-2 flex flex-wrap gap-1.5">
                                  {review.images.map((image, imageIndex) => (
                                    <button
                                      key={imageIndex}
                                      type="button"
                                      onClick={() => setPreviewImage(image)}
                                      className="cursor-zoom-in overflow-hidden rounded-lg border border-stone-200 transition-transform hover:scale-[1.03]"
                                      title="Fotoğrafı büyüt"
                                    >
                                      <img
                                        src={image}
                                        alt={`Müşteri fotoğrafı ${imageIndex + 1}`}
                                        loading="lazy"
                                        className="h-16 w-16 object-cover"
                                      />
                                    </button>
                                  ))}
                                </div>
                              )}

                              {review.merchantReply && (
                                <div className="mt-2 rounded-lg border border-[#D4AF37]/30 bg-[#0a261d]/[0.04] p-2.5">
                                  <p className="text-[10px] font-bold uppercase tracking-[0.08em] text-[#0a261d]">
                                    Mağaza yanıtı
                                  </p>
                                  <p className="mt-0.5 text-xs leading-relaxed text-stone-700">{review.merchantReply}</p>
                                </div>
                              )}

                              {/* Site formundan gelen yorumların moderasyon metadata'sı */}
                              {isFromSiteForm && metadata && (
                                <div className="mt-3 rounded-lg border border-stone-200 bg-stone-50 p-3 text-xs">
                                  <div className="mb-1.5 flex items-center gap-1.5 font-bold text-stone-700">
                                    <ClipboardList className="h-3.5 w-3.5" />
                                    Moderasyon Bilgileri
                                  </div>
                                  <div className="grid grid-cols-1 gap-x-4 gap-y-1 sm:grid-cols-2">
                                    {metadata.authorEmail && (
                                      <div>
                                        <span className="text-stone-500">E-posta: </span>
                                        <span className="font-mono">{metadata.authorEmail}</span>
                                      </div>
                                    )}
                                    {metadata.phoneSuffix && (
                                      <div>
                                        <span className="text-stone-500">Tel son 4: </span>
                                        <span className="font-mono">****{metadata.phoneSuffix}</span>
                                      </div>
                                    )}
                                    {metadata.orderApproxDate && (
                                      <div>
                                        <span className="text-stone-500">Sip. tarihi: </span>
                                        <span>{metadata.orderApproxDate}</span>
                                      </div>
                                    )}
                                    {metadata.productVariant && (
                                      <div>
                                        <span className="text-stone-500">Varyant: </span>
                                        <span>{metadata.productVariant}</span>
                                      </div>
                                    )}
                                    {typeof metadata.recaptchaScore === 'number' && (
                                      <div>
                                        <span className="text-stone-500">reCAPTCHA: </span>
                                        <span className={`font-bold ${metadata.recaptchaScore >= 0.7 ? 'text-emerald-600' : metadata.recaptchaScore >= 0.5 ? 'text-amber-600' : 'text-red-600'}`}>
                                          {metadata.recaptchaScore.toFixed(2)}
                                        </span>
                                      </div>
                                    )}
                                  </div>
                                  {metadata.anomalyFlags && metadata.anomalyFlags.length > 0 && (
                                    <div className="mt-2 flex flex-wrap items-center gap-1.5">
                                      <span className="text-stone-500">Anomali:</span>
                                      {metadata.anomalyFlags.map((flag) => (
                                        <span
                                          key={flag}
                                          className="inline-flex items-center gap-1 rounded-full bg-red-100 px-2 py-0.5 text-[10px] font-bold uppercase text-red-700"
                                        >
                                          <AlertTriangle className="h-2.5 w-2.5" />
                                          {flag}
                                        </span>
                                      ))}
                                    </div>
                                  )}
                                  <div className="mt-2 flex flex-wrap gap-2">
                                    <div className={`flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${registryMatch ? 'bg-emerald-100 text-emerald-700' : 'bg-stone-200 text-stone-600'}`}>
                                      {registryMatch ? (
                                        <>
                                          <ShieldCheck className="h-2.5 w-2.5" />
                                          Müşteri defterinde kayıtlı: {registryMatch.customerName}
                                        </>
                                      ) : (
                                        <>
                                          <AlertTriangle className="h-2.5 w-2.5" />
                                          Müşteri defterinde kayıt yok
                                        </>
                                      )}
                                    </div>
                                    {metadata.phoneSuffix && (
                                      <a
                                        href={`https://web.whatsapp.com/`}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="inline-flex items-center gap-1 rounded-full bg-stone-200 px-2 py-0.5 text-[10px] font-bold uppercase text-stone-700 hover:bg-stone-300"
                                      >
                                        <ExternalLink className="h-2.5 w-2.5" />
                                        WhatsApp'ta ara: ****{metadata.phoneSuffix}
                                      </a>
                                    )}
                                  </div>
                                </div>
                              )}

                              {review.receivedAt && (
                                <p className="mt-2 text-xs text-stone-400">
                                  {isFromSiteForm ? 'Gönderim tarihi' : 'Alındığı tarih'}:{' '}
                                  {new Date(review.createdAt || review.receivedAt).toLocaleString('tr-TR')}
                                </p>
                              )}

                              {/* Reply form */}
                              {replyingTo?.id === review.id && (
                                <div className="mt-3 rounded-lg border border-[#D4AF37]/40 bg-[#0a261d]/[0.04] p-3">
                                  <p className="mb-2 text-xs font-bold uppercase text-[#0a261d]">Müşteriye yanıt</p>
                                  <textarea
                                    value={replyingTo.current}
                                    onChange={(e) => setReplyingTo({ id: review.id, current: e.target.value })}
                                    className="min-h-[80px] w-full resize-y rounded-lg border border-stone-200 bg-white px-3 py-2 text-sm outline-none focus:border-[#D4AF37]"
                                    placeholder="Bu yanıt yorum altında herkese görünecek."
                                  />
                                  <div className="mt-2 flex gap-2">
                                    <button
                                      type="button"
                                      onClick={() => setReplyingTo(null)}
                                      className="rounded-lg bg-stone-100 px-3 py-1.5 text-xs font-bold text-stone-700 hover:bg-stone-200"
                                    >
                                      İptal
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => handleSendReply(review.id, review.productId, replyingTo.current)}
                                      className="rounded-lg bg-[#0a261d] px-3 py-1.5 text-xs font-bold text-white hover:bg-[#D4AF37] hover:text-[#0a261d]"
                                    >
                                      Yanıtı Yayınla
                                    </button>
                                  </div>
                                </div>
                              )}
                            </div>

                            {/* Action buttons */}
                            <div className="flex shrink-0 flex-col items-stretch gap-1.5 sm:items-end">
                              {isPending ? (
                                <>
                                  <button
                                    type="button"
                                    onClick={() => handleApprove(review, { markVerified: true })}
                                    className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-700"
                                  >
                                    <CheckCircle className="h-3.5 w-3.5" />
                                    Doğrulanmış olarak yayınla
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleApprove(review, { markVerified: false })}
                                    className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-stone-100 px-3 py-1.5 text-xs font-bold text-stone-700 hover:bg-stone-200"
                                  >
                                    Doğrulanmamış olarak yayınla
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => openRejectDialog(review)}
                                    className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-red-50 px-3 py-1.5 text-xs font-bold text-red-700 hover:bg-red-100"
                                  >
                                    <AlertTriangle className="h-3.5 w-3.5" />
                                    Reddet & Logla
                                  </button>
                                </>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => togglePublished(review)}
                                  className="rounded-lg px-3 py-1.5 text-xs font-bold text-stone-600 hover:bg-stone-100"
                                >
                                  Gizle
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => setReplyingTo({ id: review.id, current: review.merchantReply || '' })}
                                className="flex h-9 items-center justify-center gap-1.5 rounded-lg px-3 text-xs font-bold text-stone-600 hover:bg-stone-100"
                                title="Yanıtla"
                              >
                                <MessageSquare className="h-3.5 w-3.5" />
                                {review.merchantReply ? 'Yanıtı düzenle' : 'Yanıtla'}
                              </button>
                              <button
                                type="button"
                                onClick={() => openEdit(review)}
                                className="flex h-9 w-9 items-center justify-center self-end rounded-lg text-stone-400 hover:bg-[#D4AF37]/15 hover:text-[#0A261D]"
                                title="Düzenle"
                              >
                                <Pencil className="h-4 w-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleHardDelete(review)}
                                className="flex h-9 w-9 items-center justify-center self-end rounded-lg text-stone-400 hover:bg-red-50 hover:text-red-600"
                                title="Kalıcı sil (loglamaz)"
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
                            </div>
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                )}

                {filteredReviews.length > REVIEWS_PER_PAGE && (
                  <div className="flex items-center justify-between gap-3 border-t border-stone-100 px-4 py-3">
                    <p className="text-xs font-bold text-stone-500">
                      {pageStart + 1}-{Math.min(pageStart + REVIEWS_PER_PAGE, filteredReviews.length)} / {filteredReviews.length}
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

      {/* Musteri fotografi onizleme */}
      {previewImage && (
        <div
          className="fixed inset-0 z-[95] flex items-center justify-center bg-stone-950/80 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          onClick={() => setPreviewImage(null)}
        >
          <button
            type="button"
            onClick={() => setPreviewImage(null)}
            className="absolute right-4 top-4 flex h-10 w-10 items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/25"
            aria-label="Kapat"
          >
            <X className="h-5 w-5" />
          </button>
          <img
            src={previewImage}
            alt="Müşteri yorumu fotoğrafı"
            className="max-h-[85vh] max-w-full rounded-xl object-contain shadow-2xl"
            onClick={(event) => event.stopPropagation()}
          />
        </div>
      )}

      {/* Reject dialog */}
      {rejectTarget && (
        <div
          className="fixed inset-0 z-[90] flex items-center justify-center bg-stone-950/45 px-4 py-6 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl">
            <div className="mb-4 flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-red-100 text-red-700">
                  <AlertTriangle className="h-5 w-5" />
                </span>
                <div>
                  <h2 className="text-lg font-bold text-stone-900">Yorumu Reddet</h2>
                  <p className="mt-0.5 text-xs text-stone-500">
                    Bu işlem yorumu siler ve <code className="text-stone-700">deletedReviews</code> koleksiyonuna log atar.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setRejectTarget(null)}
                className="flex h-9 w-9 items-center justify-center rounded-lg text-stone-400 hover:bg-stone-100"
                aria-label="Kapat"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mb-4 rounded-lg border border-stone-200 bg-stone-50 p-3 text-sm">
              <p className="text-xs text-stone-500">Reddedilecek yorum:</p>
              <p className="mt-1 font-bold text-stone-900">{rejectTarget.authorName} · {rejectTarget.rating} yıldız</p>
              <p className="mt-1 line-clamp-2 text-stone-700">{rejectTarget.comment}</p>
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold uppercase tracking-[0.08em] text-stone-500">
                Reddetme Sebebi (zorunlu, Google audit için)
              </label>
              <select
                value={rejectReason}
                onChange={(e) => setRejectReason(e.target.value)}
                className="h-11 w-full rounded-xl border border-stone-200 bg-stone-50 px-3 text-sm outline-none focus:border-[#D4AF37] focus:bg-white"
              >
                {REJECT_REASONS.map((reason) => (
                  <option key={reason.value} value={reason.value}>{reason.label}</option>
                ))}
              </select>
            </div>

            <div className="mt-3">
              <label className="mb-1 block text-xs font-bold uppercase tracking-[0.08em] text-stone-500">
                Açıklama (opsiyonel)
              </label>
              <textarea
                value={rejectNote}
                onChange={(e) => setRejectNote(e.target.value)}
                className="min-h-[80px] w-full resize-y rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-sm outline-none focus:border-[#D4AF37] focus:bg-white"
                placeholder="Örn: Üründe olmayan 'pil ömrü' özelliğinden bahsediyor — ahşap saksıda pil yok"
                maxLength={500}
              />
            </div>

            <div className="mt-3 rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800">
              <p className="font-bold">⚠️ Google politikası uyarısı</p>
              <p className="mt-1 leading-relaxed">
                "Düşük puan / kötü yorum" tek başına reddetme sebebi değildir. Sahte olduğuna dair kanıt
                (sipariş yok, üründe olmayan özellik, vb.) gerekir. Şüphede kalırsan{' '}
                <strong>"Doğrulanmamış olarak yayınla + yanıtla"</strong> seçeneğini kullan.
              </p>
            </div>

            <div className="mt-5 flex flex-col gap-2 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={() => setRejectTarget(null)}
                className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-stone-100 px-5 text-sm font-bold text-stone-700 hover:bg-stone-200"
              >
                Vazgeç
              </button>
              <button
                type="button"
                onClick={performReject}
                className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-red-600 px-5 text-sm font-bold text-white hover:bg-red-700"
              >
                <Trash2 className="h-4 w-4" />
                Reddet & Logla
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default AdminProductReviewsContent;
