import React, { useEffect, useState } from 'react';
import { ChevronDown, MessageSquare, Quote, ShieldCheck, Star, X } from '../ui/InlineIcons';
import type { ProductReview, ProductReviewAggregate } from '../../services/reviewQueries';
import type { Product } from '../../types';

// Yorum formu (reCAPTCHA script yukleyen + firebase yazma iceren ~531 satirlik
// agir bilesen) yalnizca kullanici "Yorum Yaz"a tiklayinca acilir. Statik import
// edildiginde tum bu kod URUN SAYFASININ ILK JS chunk'ina giriyor ve LCP gorseliyle
// bant genisligi icin yarisiyordu. React.lazy ile ayri chunk'a alindi: ilk paint'te
// inmez, form acilinca (Suspense fallback ile) yuklenir -> LCP gorseli daha erken gelir.
const ProductReviewForm = React.lazy(() => import('./ProductReviewForm'));

type ProductReviewsSectionProps = {
  reviews: ProductReview[];
  aggregate: ProductReviewAggregate | null;
  isLoading: boolean;
  product: Pick<Product, 'id' | 'name'>;
  isOpen: boolean;
  onToggle: () => void;
  // Baslik altindaki yildizlardan gelen "formu su puanla ac" istegi. token her
  // tiklamada degisir; ayni puana tekrar tiklaninca da formu yeniden acabilmek
  // icin deger degil token izlenir.
  openFormRequest?: { value: number; token: number } | null;
};

const formatReviewDate = (value: string | undefined): string => {
  if (!value) return '';
  const ms = Date.parse(value);
  if (!Number.isFinite(ms)) return '';
  return new Date(ms).toLocaleDateString('tr-TR', { year: 'numeric', month: 'short', day: 'numeric' });
};

const getInitials = (name: string): string => {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '·';
  if (parts.length === 1) return parts[0][0]?.toUpperCase() ?? '·';
  return `${parts[0][0] ?? ''}${parts[parts.length - 1][0] ?? ''}`.toUpperCase();
};

const StarRow = ({ rating, size = 'sm' }: { rating: number; size?: 'xs' | 'sm' | 'md' | 'lg' }) => {
  const sizeClass =
    size === 'lg' ? 'h-5 w-5' : size === 'md' ? 'h-4 w-4' : size === 'xs' ? 'h-3 w-3' : 'h-3.5 w-3.5';
  return (
    <div className="flex items-center gap-0.5" aria-label={`${rating} yıldız üzerinden 5`}>
      {Array.from({ length: 5 }).map((_, i) => (
        <Star
          key={i}
          className={`${sizeClass} ${i < Math.round(rating) ? 'fill-[#D4AF37] text-[#D4AF37]' : 'text-stone-300'}`}
          strokeWidth={1.8}
        />
      ))}
    </div>
  );
};

export default function ProductReviewsSection({
  reviews,
  aggregate,
  isLoading,
  product,
  isOpen,
  onToggle,
  openFormRequest,
}: ProductReviewsSectionProps) {
  const [isFormOpen, setIsFormOpen] = useState(false);
  // "İlk yorumu sen yaz" satirindaki tiklanabilir yildizlar icin: kullanici bir
  // yildiza tiklayinca form acilir ve secilen puan forma onceden gecer.
  const [pendingRating, setPendingRating] = useState(5);
  const [hoverRating, setHoverRating] = useState(0);
  // Yorum fotografi buyutme (lightbox). Escape veya tiklama ile kapanir.
  const [lightboxImage, setLightboxImage] = useState<string | null>(null);

  useEffect(() => {
    if (!lightboxImage) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setLightboxImage(null);
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [lightboxImage]);

  const openFormWithRating = (value: number) => {
    setPendingRating(value);
    setIsFormOpen(true);
  };

  // Baslik altindaki yildizdan gelen istek: secilen puanla formu ac. token
  // degisimini izleriz (ayni puana tekrar tiklaninca da yeniden tetiklenir).
  const requestToken = openFormRequest?.token;
  useEffect(() => {
    if (!openFormRequest) return;
    const clamped = Math.min(5, Math.max(1, Math.round(openFormRequest.value)));
    openFormWithRating(clamped);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [requestToken]);

  const showLoadingSkeleton = isLoading && reviews.length === 0 && !aggregate;
  const reviewCount = aggregate?.ratingCount ?? 0;
  const averageRating = aggregate?.ratingAverage ?? 0;
  const hasReviews = reviewCount > 0;
  const promptRatingValue = hoverRating || pendingRating;

  return (
    <section
      id="reviews"
      style={{ scrollMarginTop: 'var(--app-header-height, 6rem)' }}
      className="product-detail-info-panel overflow-hidden rounded-xl border border-stone-100 bg-white shadow-sm md:p-6 lg:p-7"
    >
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={isOpen}
        className="flex w-full items-center gap-2.5 px-3.5 py-3 text-left transition-colors active:bg-stone-100/60 md:pointer-events-none md:cursor-default md:gap-3 md:px-0 md:py-0"
      >
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#D4AF37]/10 md:h-11 md:w-11">
          <MessageSquare className="h-4 w-4 text-[#D4AF37] md:h-5 md:w-5" strokeWidth={2.2} />
        </span>
        <h3 className="min-w-0 flex-1 font-sans text-[15px] font-normal leading-snug text-stone-950 md:text-xl">
          Müşteri Yorumları ({reviewCount})
        </h3>
        <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-stone-50 text-stone-500 transition-transform duration-300 md:hidden ${isOpen ? 'rotate-180' : ''}`}>
          <ChevronDown className="h-3.5 w-3.5" strokeWidth={2.4} />
        </span>
      </button>
      <div className={`grid transition-all duration-300 ease-out md:grid-rows-[1fr] md:opacity-100 ${isOpen ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'}`}>
        <div className="overflow-hidden">
          <div className="px-3.5 pb-3.5 pt-0 md:px-0 md:pb-0 md:pt-5">
            {!isFormOpen && (
              <div className="review-summary-bar flex flex-wrap items-center justify-between gap-x-4 gap-y-2.5 rounded-lg border border-stone-100 px-3.5 py-2.5 md:px-4 md:py-3">
                {hasReviews ? (
                  <div className="flex items-center gap-3">
                    <div className="flex items-baseline gap-1 leading-none">
                      <span className="font-sans text-2xl font-semibold tracking-tight text-stone-950 md:text-[28px]">
                        {averageRating.toFixed(1)}
                      </span>
                      <span className="text-[11px] font-medium text-stone-400">/ 5</span>
                    </div>
                    <div className="flex flex-col gap-0.5">
                      <StarRow rating={averageRating} size="sm" />
                      <span className="text-[11px] text-stone-500">{reviewCount} müşteri yorumu</span>
                    </div>
                  </div>
                ) : (
                  <div className="flex items-center gap-2.5">
                    {/* Tiklanabilir yildizlar: hover'da dolar, tiklayinca o puanla
                        formu acar (puan forma onceden gecer). */}
                    <div
                      className="flex items-center"
                      onMouseLeave={() => setHoverRating(0)}
                    >
                      {[1, 2, 3, 4, 5].map((value) => (
                        <button
                          key={value}
                          type="button"
                          onMouseEnter={() => setHoverRating(value)}
                          onClick={() => openFormWithRating(value)}
                          className="flex h-7 w-5 cursor-pointer items-center justify-center transition-transform hover:scale-110"
                          aria-label={`${value} yıldız vererek yorum yaz`}
                        >
                          <Star
                            className={`h-4 w-4 ${value <= promptRatingValue ? 'fill-[#D4AF37] text-[#D4AF37]' : 'text-stone-300'}`}
                            strokeWidth={1.8}
                          />
                        </button>
                      ))}
                    </div>
                    <span className="text-[12px] text-stone-500">İlk yorumu sen yaz.</span>
                  </div>
                )}
                <button
                  type="button"
                  onClick={() => openFormWithRating(pendingRating)}
                  className="inline-flex h-9 cursor-pointer items-center justify-center gap-1.5 rounded-lg bg-[#0a261d] px-3.5 text-[12px] font-semibold text-white transition-colors hover:bg-[#D4AF37] hover:text-[#0a261d]"
                >
                  <MessageSquare className="h-3.5 w-3.5" />
                  Yorum Yaz
                </button>
              </div>
            )}

            {isFormOpen && (
              <div className="mb-3">
                <React.Suspense
                  fallback={
                    <div className="flex items-center gap-2 rounded-lg border border-stone-100 bg-white p-4 text-[12px] text-stone-400">
                      <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-stone-200 border-t-[#D4AF37]" aria-hidden="true" />
                      Form yükleniyor…
                    </div>
                  }
                >
                  <ProductReviewForm
                    product={product}
                    initialRating={pendingRating}
                    onClose={() => setIsFormOpen(false)}
                    onSubmitSuccess={() => {}}
                  />
                </React.Suspense>
              </div>
            )}

            {showLoadingSkeleton ? (
              // CLS FIX: Onceden 2 adet h-20 iskelet kutu (~10rem) yer ayiriyordu;
              // urunun yorumu yoksa (cogu urun) yukleme bitince bu yukseklik COKUP
              // "kutu once fazla acik/bos, sonra duzeliyor" sicramasi yaratiyordu.
              // Yorum sayisini onceden bilmedigimiz icin yer ayirmak yanlis; tek
              // satirlik kucuk bir yukleme gostergesi ile yukseklik sabit kalir,
              // gercek yorumlar gelince altina dogal akisla eklenir (asagi buyur,
              // ust icerik kaymaz).
              <div className="mt-3 flex items-center gap-2 text-[12px] text-stone-400" aria-live="polite">
                <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-stone-200 border-t-[#D4AF37]" aria-hidden="true" />
                Yorumlar yükleniyor…
              </div>
            ) : reviews.length > 0 ? (
              <ul className="mt-3 space-y-2">
                {reviews.map((review) => {
                  const initials = getInitials(review.authorName);
                  return (
                    <li
                      key={review.id}
                      className="rounded-lg border border-stone-100 bg-white px-3 py-2.5 transition-colors hover:border-stone-200 md:px-3.5 md:py-3"
                    >
                      <div className="flex items-start gap-2.5">
                        <span
                          className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#0a261d] text-[11px] font-semibold tracking-wide text-[#D4AF37]"
                          aria-hidden="true"
                        >
                          {initials}
                        </span>
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                            <span className="text-[13px] font-semibold leading-tight text-stone-900">
                              {review.authorName}
                            </span>
                            {review.verified && (
                              <span className="inline-flex items-center gap-1 text-[10.5px] font-medium text-emerald-700">
                                <ShieldCheck className="h-3 w-3" />
                                Doğrulanmış
                              </span>
                            )}
                            <span className="ml-auto flex items-center gap-1.5">
                              <StarRow rating={review.rating} size="xs" />
                            </span>
                          </div>
                          {(review.createdAt || review.receivedAt) && (
                            <div className="mt-0.5 text-[11px] text-stone-400">
                              {formatReviewDate(review.createdAt || review.receivedAt)}
                            </div>
                          )}
                          {review.title && (
                            <p className="mt-1.5 text-[13px] font-semibold leading-snug text-stone-900">
                              {review.title}
                            </p>
                          )}
                          <p className="mt-1 text-[13px] leading-[1.55] text-stone-700">{review.comment}</p>

                          {review.images && review.images.length > 0 && (
                            <div className="mt-2 flex flex-wrap gap-1.5">
                              {review.images.map((image, imageIndex) => (
                                <button
                                  key={imageIndex}
                                  type="button"
                                  onClick={() => setLightboxImage(image)}
                                  className="cursor-zoom-in overflow-hidden rounded-lg border border-stone-200 transition-transform hover:scale-[1.03] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#D4AF37]/70"
                                  aria-label={`Yorum fotoğrafını büyüt (${imageIndex + 1})`}
                                >
                                  <img
                                    src={image}
                                    alt={`${review.authorName} tarafından eklenen ürün fotoğrafı ${imageIndex + 1}`}
                                    loading="lazy"
                                    decoding="async"
                                    className="h-16 w-16 object-cover md:h-20 md:w-20"
                                  />
                                </button>
                              ))}
                            </div>
                          )}

                          {review.merchantReply && (
                            <div className="mt-2.5 flex gap-2 rounded-md bg-[#0a261d]/[0.04] px-2.5 py-2">
                              <Quote className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#D4AF37]" strokeWidth={2} />
                              <div className="min-w-0 flex-1">
                                <div className="mb-0.5 flex flex-wrap items-baseline gap-x-1.5 text-[10px] font-semibold uppercase tracking-[0.06em] text-[#0a261d]">
                                  İlen Design yanıtı
                                  {review.merchantRepliedAt && (
                                    <span className="font-normal normal-case tracking-normal text-stone-400">
                                      {formatReviewDate(review.merchantRepliedAt)}
                                    </span>
                                  )}
                                </div>
                                <p className="text-[12.5px] leading-[1.55] text-stone-600">
                                  {review.merchantReply}
                                </p>
                              </div>
                            </div>
                          )}
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>
            ) : null}
          </div>
        </div>
      </div>

      {lightboxImage && (
        <div
          className="fixed inset-0 z-[95] flex items-center justify-center bg-stone-950/80 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-label="Yorum fotoğrafı"
          onClick={() => setLightboxImage(null)}
        >
          <button
            type="button"
            onClick={() => setLightboxImage(null)}
            className="absolute right-4 top-4 flex h-10 w-10 cursor-pointer items-center justify-center rounded-full bg-white/10 text-white transition-colors hover:bg-white/25"
            aria-label="Kapat"
          >
            <X className="h-5 w-5" />
          </button>
          <img
            src={lightboxImage}
            alt="Müşteri yorumu fotoğrafı"
            className="max-h-[85vh] max-w-full rounded-xl object-contain shadow-2xl"
            onClick={(event) => event.stopPropagation()}
          />
        </div>
      )}
    </section>
  );
}
