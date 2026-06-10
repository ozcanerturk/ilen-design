import React, { useEffect, useState } from 'react';
import { useParams, Link, useLocation, useNavigate } from '@/src/lib/navigation';
import { Check, ShieldCheck, Shield, Truck, ShoppingCart, Ruler, ChevronRight, ChevronDown, Heart, Minus, Plus, Percent, FileText, Star, MessageCircle, Share2 } from '@/src/components/ui/InlineIcons';
import Seo from '@/src/components/Seo';
import LiteYouTube from '@/src/components/LiteYouTube';
import type { Product, ProductSystemBadgeKey, ProductSystemBadgeSettings } from '@/src/types';
import ProductDetailMediaGallery from '@/src/components/product-detail/ProductDetailMediaGallery';
import ProductDetailSimilarProducts from '@/src/components/product-detail/ProductDetailSimilarProducts';
import ProductReviewsSection from '@/src/components/product-detail/ProductReviewsSection';
import type { ProductDetailMedia } from '@/src/components/product-detail/types';
import { useProductDetailData } from '@/src/hooks/useProductDetailData';
import type {
  ProductReview,
  ProductReviewAggregate,
} from '@/src/services/reviewQueries';
import { extractYoutubeId } from '@/src/utils/youtube';
import {
  getCustomProductBadgeStyle,
  getCustomProductBadgeText,
  getProductSystemBadgeClassName,
  getProductSystemBadgeIconClassName,
  getProductSystemBadgeIconStyle,
  getProductSystemBadgeSettings,
  getProductSystemBadgeStyle,
  getProductSystemBadgeText,
} from '@/src/utils/productCustomBadges';
import {
  getProductCardMessageIcon,
  getProductCardMessageStyle,
  getVisibleProductCardMessages,
} from '@/src/utils/productCardMessages';
import { getProductPrimaryCategoryName } from '@/src/utils/productCategoryFields';
import {
  absoluteUrl,
  buildBreadcrumbSchema,
  buildProductStructuredData,
  buildWebPageSchema,
  canonicalUrl,
  getCategoryPath,
  getProductPath,
  truncateSeoDescription,
} from '@/src/utils/seo';
import { getWhatsAppHref, showWhatsAppUnavailableMessage } from '@/src/utils/whatsapp';
import { requestProductsScrollTop } from '@/src/utils/productsScroll';
import { RETURN_POLICY_DAYS } from '@/src/constants/contact';
import { useShopInteractionsState, useShopInteractionsApi } from '@/src/contexts/ShopInteractionsContext';
import { formatProductDimension, hasProductDimensionValue } from '@/src/utils/productDimensions';

type ProductDetailBadge = {
  key: ProductSystemBadgeKey;
  label: string;
  shortLabel?: string;
  icon: React.ComponentType<{ className?: string; style?: React.CSSProperties }>;
  settings: ProductSystemBadgeSettings;
};

const BULLET_PATTERN = /^\s*([-•*–]|\d+[.)])\s+(.*)$/;
const ProductDetailFullscreenModal = React.lazy(() => import('@/src/components/product-detail/ProductDetailFullscreenModal'));

const renderProductDescription = (text: string, className: string) => {
  const lines = text.replace(/\r\n/g, '\n').split('\n');
  const blocks: React.ReactNode[] = [];
  let listBuffer: string[] = [];
  let paragraphBuffer: string[] = [];

  const flushList = () => {
    if (listBuffer.length === 0) return;
    blocks.push(
      <ul key={`ul-${blocks.length}`} className="list-disc space-y-1 pl-5 marker:text-stone-400">
        {listBuffer.map((item, idx) => (
          <li key={idx}>{item}</li>
        ))}
      </ul>
    );
    listBuffer = [];
  };

  const flushParagraph = () => {
    if (paragraphBuffer.length === 0) return;
    blocks.push(
      <p key={`p-${blocks.length}`} className="whitespace-pre-line">
        {paragraphBuffer.join('\n')}
      </p>
    );
    paragraphBuffer = [];
  };

  for (const rawLine of lines) {
    const line = rawLine.trimEnd();
    const match = BULLET_PATTERN.exec(line);
    if (match) {
      flushParagraph();
      listBuffer.push(match[2]);
      continue;
    }
    if (line.trim() === '') {
      flushList();
      flushParagraph();
      continue;
    }
    flushList();
    paragraphBuffer.push(line);
  }
  flushList();
  flushParagraph();

  return <div className={`${className} space-y-2`}>{blocks}</div>;
};

type ProductDetailInfoPanelProps = {
  title: string;
  icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
  iconClassName: string;
  iconWrapClassName: string;
  isOpen: boolean;
  onToggle: () => void;
  children: React.ReactNode;
};

const ProductDetailInfoPanel = React.memo(function ProductDetailInfoPanel({
  title,
  icon: Icon,
  iconClassName,
  iconWrapClassName,
  isOpen,
  onToggle,
  children,
}: ProductDetailInfoPanelProps) {
  return (
    <section className="product-detail-info-panel overflow-hidden rounded-xl border border-stone-100 bg-white shadow-sm md:p-6 lg:p-7">
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={isOpen}
        className="flex w-full items-center gap-2.5 px-3.5 py-3 text-left transition-colors active:bg-stone-100/60 md:pointer-events-none md:cursor-default md:gap-3 md:px-0 md:py-0"
      >
        <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg md:h-11 md:w-11 ${iconWrapClassName}`}>
          <Icon className={`h-4 w-4 md:h-5 md:w-5 ${iconClassName}`} strokeWidth={2.2} />
        </span>
        <h3 className="min-w-0 flex-1 font-sans text-[15px] font-normal leading-snug text-stone-950 md:text-xl">{title}</h3>
        <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-stone-50 text-stone-500 transition-transform duration-300 md:hidden ${isOpen ? 'rotate-180' : ''}`}>
          <ChevronDown className="h-3.5 w-3.5" strokeWidth={2.4} />
        </span>
      </button>
      <div className={`grid transition-all duration-300 ease-out md:grid-rows-[1fr] md:opacity-100 ${isOpen ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'}`}>
        <div className="overflow-hidden">
          <div className="px-3.5 pb-3.5 pt-0 md:px-0 md:pb-0 md:pt-5">
            {children}
          </div>
        </div>
      </div>
    </section>
  );
});

interface ProductDetailProps {
  // Next.js hibrit mount'unda route param ismi `slug` oldugu icin (legacy
  // useParams().id beklerken Next [slug] verir) id buradan gecirilir.
  // Vite tarafinda prop verilmez -> useParams().id'ye dusulur.
  idOverride?: string;
  // Bundle'a gomulu snapshot'tan SENKRON hesaplanan benzer urunler; "Ilginizi
  // Cekebilecek Urunler" ilk paint'te ag istegi beklemeden dolu gelsin diye.
  initialSimilarProducts?: Product[];
  // Bundle snapshot'tan SENKRON gelen urunun kendisi; ilk paint'te spinner
  // yerine urun gosterilsin, Firestore tazelemesi arka planda yapilsin diye.
  initialProduct?: Product | null;
}

const ProductDetail = React.memo(function ProductDetail({ idOverride, initialSimilarProducts, initialProduct }: ProductDetailProps = {}) {
  const { addToCart, toggleFavorite } = useShopInteractionsApi();
  const { favorites } = useShopInteractionsState();
  const { id: routeId } = useParams<{ id: string; slug?: string }>();
  const id = idOverride ?? routeId;
  const location = useLocation();
  const navigate = useNavigate();
  const { isLoadingProduct, product, similarProducts, isLoadingSimilar } = useProductDetailData(id, initialSimilarProducts, initialProduct);
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const [quantity, setQuantity] = useState(1);
  const [quantityInput, setQuantityInput] = useState('1');
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [activeCardMessageIndex, setActiveCardMessageIndex] = useState(0);
  const [isQualityPanelOpen, setIsQualityPanelOpen] = useState(false);
  const [isDeliveryPanelOpen, setIsDeliveryPanelOpen] = useState(false);
  const [isReturnsPanelOpen, setIsReturnsPanelOpen] = useState(false);
  const [isReviewsPanelOpen, setIsReviewsPanelOpen] = useState(false);
  // Baslik altindaki yildizlara tiklayinca yorum formunu o puanla actirmak icin
  // istek tokeni: { value: secilen yildiz, token: her tiklamada artan sayac }.
  // Token degisimi ProductReviewsSection'da effect tetikler (ayni puana tekrar
  // tiklaninca da formu yeniden acabilmek icin deger degil token izlenir).
  const [reviewFormRequest, setReviewFormRequest] = useState<{ value: number; token: number } | null>(null);
  // Yildiz uzerinde hover'da kac yildizin dolacagini gosterir (0 = hover yok).
  const [titleRatingHover, setTitleRatingHover] = useState(0);
  // Paylas butonu geri bildirimi: native paylasim yoksa link panoya kopyalanir,
  // "Bağlantı kopyalandı" kisa sure gosterilir.
  const [shareCopied, setShareCopied] = useState(false);

  // Yorumlar artik CANLI Firestore'dan cekilmiyor; "Canliya Yayinla" snapshot'ina
  // GOMULU (urun basina en yeni 5 yorum + tam aggregate) veriden okunur. Boylece:
  //  - public tarayici Firestore'a HIC gitmez (read kotasi + App Check unknown-origin
  //    yuzeyi kapanir -> App Check enforce guvenli olur),
  //  - sayfa daha hafif (firebase/firestore/lite + app-check chunk'i inmez),
  //  - yorum kutusu yukleme/CLS olmadan ANINDA dolar.
  // Tazelik: yeni onaylanan yorum, bir sonraki "Canliya Yayinla" (build+deploy) ile
  // gorunur (urunlerle ayni yayin modeli). Gomulu yorum sekli (types.ts ProductReview:
  // authorName/rating/comment/title?/datePublished?) bolumun bekledigi reviewQueries
  // sekline burada uyarlanir (id/createdAt eslenir; verified/merchantReply snapshot'ta
  // tasinmaz, o alanlar gosterilmez).
  const productReviews = React.useMemo<ProductReview[]>(() => {
    const embedded = product?.reviews;
    if (!product?.id || !Array.isArray(embedded) || embedded.length === 0) return [];
    return embedded.map((review, index) => ({
      id: `${product.id}-review-${index}`,
      productId: product.id,
      authorName: review.authorName,
      title: review.title,
      comment: review.comment,
      rating: review.rating,
      source: 'other',
      // Gomulu sekilde tarih `datePublished` (yorumun yazildigi ISO). Bolum
      // createdAt || receivedAt okur; ikisine de ayni degeri veririz.
      createdAt: review.datePublished,
      receivedAt: review.datePublished,
      isPublished: true,
    }));
  }, [product?.id, product?.reviews]);

  const productReviewAggregate = React.useMemo<ProductReviewAggregate | null>(() => {
    const aggregate = product?.reviewAggregate;
    if (!product?.id || !aggregate || aggregate.ratingCount <= 0) return null;
    return {
      productId: product.id,
      ratingCount: aggregate.ratingCount,
      ratingAverage: aggregate.ratingAverage,
      latestReviewAt: aggregate.latestReviewAt,
    };
  }, [product?.id, product?.reviewAggregate]);

  // Snapshot'tan geldigi icin yorumlar ilk render'da hazirdir -> yukleme durumu yok.
  const isReviewsLoading = false;

  const visibleCardMessages = React.useMemo(
    () => getVisibleProductCardMessages(product?.cardMessages),
    [product?.cardMessages],
  );
  const activeCardMessage = visibleCardMessages.length > 0
    ? visibleCardMessages[activeCardMessageIndex % visibleCardMessages.length]
    : null;

  useEffect(() => {
    setActiveCardMessageIndex(0);
    if (visibleCardMessages.length <= 1) return undefined;
    const interval = window.setInterval(() => {
      setActiveCardMessageIndex((current) => (current + 1) % visibleCardMessages.length);
    }, 2800);
    return () => window.clearInterval(interval);
  }, [product?.id, visibleCardMessages.length]);

  const setQuantityValue = React.useCallback((nextQuantity: number) => {
    const clampedQuantity = Math.min(99, Math.max(1, nextQuantity));
    setQuantity(clampedQuantity);
    setQuantityInput(String(clampedQuantity));
    return clampedQuantity;
  }, []);

  const commitQuantityInput = React.useCallback(() => {
    const parsedQuantity = Number.parseInt(quantityInput, 10);
    return setQuantityValue(Number.isNaN(parsedQuantity) ? 1 : parsedQuantity);
  }, [quantityInput, setQuantityValue]);

  React.useEffect(() => {
    setCurrentImageIndex(0);
    setQuantityValue(1);
    setIsQualityPanelOpen(false);
    setIsDeliveryPanelOpen(false);
    setIsReturnsPanelOpen(false);
    setIsReviewsPanelOpen(false);
    setReviewFormRequest(null);
    setTitleRatingHover(0);
  }, [product?.id, setQuantityValue]);

  // Yorumlar bolumunu acip #reviews'a kaydirir. Ortak yardimci (hem yildizlar
  // hem "yorumlara git" metni kullanir).
  const scrollToReviews = React.useCallback(() => {
    setIsReviewsPanelOpen(true);
    requestAnimationFrame(() => {
      document.getElementById('reviews')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  }, []);

  // Baslik altindaki bir yildiza tiklayinca: yorumlar bolumunu ac, yorum formunu
  // secilen puanla actir (token ile) ve forma kaydir.
  const handleTitleRatingSelect = React.useCallback((value: number) => {
    setReviewFormRequest((prev) => ({ value, token: (prev?.token ?? 0) + 1 }));
    setTitleRatingHover(0);
    scrollToReviews();
  }, [scrollToReviews]);

  React.useEffect(() => {
    if (!product) return;
    if (id && product.id !== id) return;

    const canonicalProductPath = getProductPath(product);
    const currentPath = location.pathname.replace(/\/+$/, '') || '/';
    if (currentPath !== canonicalProductPath) {
      navigate(canonicalProductPath, { replace: true });
    }
  }, [id, location.pathname, navigate, product]);

  // Yeni bir urune gelince HER ZAMAN en uste kaydir. Urun kartlari / benzer
  // urunler / breadcrumb gibi linkler Next App Router scroll restorasyonuyla
  // bazen onceki pozisyonu (footer) geri yukluyordu -> "footer/en ust" ziplamasi.
  // id degisimine (yeni urun) bagli bu effect ile sayfa daima tepeden baslar.
  // rAF + kisa timeout: gorseller/benzer urunler mount olup yukseklik oturunca
  // tarayicinin konum geri yuklemesini guvenilir sekilde ezer.
  React.useEffect(() => {
    const scrollTop = () => window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
    scrollTop();
    const rafId = window.requestAnimationFrame(scrollTop);
    const timeoutId = window.setTimeout(scrollTop, 140);
    return () => {
      window.cancelAnimationFrame(rafId);
      window.clearTimeout(timeoutId);
    };
  }, [id]);

  const decreaseQuantity = React.useCallback(() => {
    setQuantityValue(quantity - 1);
  }, [quantity, setQuantityValue]);

  const increaseQuantity = React.useCallback(() => {
    setQuantityValue(quantity + 1);
  }, [quantity, setQuantityValue]);

  const allMedia = React.useMemo(
    (): ProductDetailMedia[] => {
      if (!product) return [];

      const media: ProductDetailMedia[] = [
        {
          type: 'image',
          url: product.imageUrl,
          variants: product.imageVariants,
          objectPosition: product.imageObjectPosition || '50% 50%',
          objectPositionMobile: product.imageObjectPositionMobile,
        },
      ];
      (product.gallery || []).forEach((img, index) => {
        media.push({
          type: 'image',
          url: img,
          // Galeri varyantlari URL-anahtarli map'te; varsa responsive (AVIF+WebP)
          // secim icin gecilir, yoksa (eski urunler) tam boy URL'e fallback olur.
          variants: product.galleryImageVariants?.[img],
          objectPosition: product.galleryObjectPositions?.[index] || '50% 50%',
          objectPositionMobile: product.galleryObjectPositionsMobile?.[index],
        });
      });
      if (product.youtubeUrl && product.youtubePosition === 'gallery' && extractYoutubeId(product.youtubeUrl)) {
        media.push({ type: 'youtube', url: product.youtubeUrl });
      }

      return media;
    },
    [product]
  );
  const productStructuredData = React.useMemo(() => {
    if (!product) return [];

    const productCanonicalPath = getProductPath(product);
    const productDescription = product.seoDescription || truncateSeoDescription(product.description);
    const productCategoryName = getProductPrimaryCategoryName(product);
    const reviewsForSchema = productReviews.slice(0, 8).map((review) => ({
      authorName: review.authorName,
      rating: review.rating,
      comment: review.comment,
      title: review.title,
      datePublished: review.receivedAt,
    }));
    // En son yayinlanan yorumun tarihi -> Product schema dateModified (yorum
    // tazeligi sinyali). Aggregate'te varsa onu, yoksa gorunen yorumlardan ilkini al.
    const latestReviewDate = productReviewAggregate?.latestReviewAt
      || productReviews[0]?.receivedAt
      || null;
    return [
      buildProductStructuredData(product, {
        aggregateRating: productReviewAggregate
          ? {
              ratingCount: productReviewAggregate.ratingCount,
              ratingAverage: productReviewAggregate.ratingAverage,
            }
          : null,
        reviews: reviewsForSchema,
        dateModified: latestReviewDate,
      }),
      buildWebPageSchema(
        product.seoTitle || `${product.name} | İlen Design`,
        productDescription,
        productCanonicalPath,
        'ItemPage',
        {
          mainEntity: {
            '@id': `${canonicalUrl(productCanonicalPath)}#product`,
          },
        }
      ),
      buildBreadcrumbSchema([
        { name: 'Ana Sayfa', path: '/' },
        { name: 'Ürünler', path: '/urunler' },
        ...(productCategoryName ? [{ name: productCategoryName, path: getCategoryPath(productCategoryName) }] : []),
        { name: product.name, path: productCanonicalPath },
      ]),
    ];
  }, [product, productReviewAggregate, productReviews]);
  const productId = product?.id;
  const isProductFavorite = React.useMemo(
    () => (productId ? favorites.has(productId) : false),
    [favorites, productId]
  );

  const nextImage = React.useCallback(() => {
    setCurrentImageIndex((prev) => (prev + 1) % allMedia.length);
  }, [allMedia.length]);

  const prevImage = React.useCallback(() => {
    setCurrentImageIndex((prev) => (prev === 0 ? allMedia.length - 1 : prev - 1));
  }, [allMedia.length]);

  if (isLoadingProduct) {
    return (
      <div className="pt-[calc(var(--app-header-height,6rem)+1rem)] sm:pt-[calc(var(--app-header-height,6rem)+1.5rem)] lg:pt-[calc(var(--app-header-height,6rem)+2.5rem)] pb-8 md:pb-10 lg:pb-12 min-h-screen bg-stone-50 transition-colors duration-300 flex flex-col items-center justify-center text-center px-4">
        <div className="w-10 h-10 border-4 border-[#D4AF37] border-t-transparent rounded-full animate-spin mb-4"></div>
        <p className="text-stone-500 font-medium">Ürün bilgileri yükleniyor...</p>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="pt-[calc(var(--app-header-height,6rem)+1rem)] sm:pt-[calc(var(--app-header-height,6rem)+1.5rem)] lg:pt-[calc(var(--app-header-height,6rem)+2.5rem)] pb-8 md:pb-10 lg:pb-12 min-h-screen bg-stone-50 transition-colors duration-300 flex flex-col items-center justify-center text-center px-4">
        <h2 className="mb-4 font-sans text-2xl font-normal text-stone-950 md:text-3xl">Ürün Bulunamadı</h2>
        <p className="text-stone-500 mb-8">Aradığınız ürün yayından kaldırılmış veya bağlantı hatalı olabilir.</p>
        <button onClick={() => navigate('/urunler')} className="px-6 py-3 bg-[#0a261d] text-white rounded-lg hover:bg-[#D4AF37] transition-colors">
          Tüm Ürünlere Dön
        </button>
      </div>
    );
  }

  const seoTitle = product.seoTitle || `${product.name} | İlen Design`;
  const seoDesc = product.seoDescription || truncateSeoDescription(product.description);
  const productCanonicalPath = getProductPath(product);
  const productCanonicalUrl = canonicalUrl(productCanonicalPath);
  const productImageAlt = product.seoImageAlt || `${product.name} - İlen Design`;
  const productCategoryName = getProductPrimaryCategoryName(product);
  const customMeasureWhatsAppHref = getWhatsAppHref(`Merhaba, "${product.name}" ürünü için özel ölçü talebi oluşturmak istiyorum. Ölçülerimi ve proje detaylarımı paylaşacağım.`);
  const productQuestionWhatsAppHref = getWhatsAppHref(`Merhaba, "${product.name}" ürünü hakkında bir sorum var.`);
  const returnRequestWhatsAppHref = getWhatsAppHref(`Merhaba, "${product.name}" ürünü için iade / değişim talebi oluşturmak istiyorum. Sipariş bilgilerimi ve talebimin nedenini paylaşacağım.`);

  // Paylas: mobilde native paylasim menusu (navigator.share), yoksa/masaustunde
  // link panoya kopyalanir + kisa "kopyalandi" geri bildirimi. Plain fonksiyon
  // (hook degil) cunku erken return guard'inin altinda tanimli.
  //
  // KRITIK (WhatsApp link onizlemesi): WhatsApp, mesajda URL'nin YANINDA serbest
  // metin (text) varsa onu "kullanicinin yazdigi mesaj" sayip link onizlemesini
  // (og:image dahil) BASTIRIR -> resim cikmaz. Mesajda SADECE URL varsa sayfayi
  // kazir ve resimli kart gosterir. Bu yuzden `text` alanini GONDERMIYORUZ;
  // yalnizca title + url paylasiriz. title cogu hedefte onizlemeyi bastirmaz
  // (yalnizca text bastirir) ve WhatsApp/Telegram/Facebook zaten og:title'dan
  // urun adini kendisi gosterir. Boylece paylas butonu da elle link yapistirmak
  // gibi resimli onizleme uretir.
  const handleShareProduct = async () => {
    const shareData = {
      title: `${product.name} - İlen Design`,
      url: productCanonicalUrl,
    };
    try {
      if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
        await navigator.share(shareData);
        return;
      }
      if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(productCanonicalUrl);
        setShareCopied(true);
        window.setTimeout(() => setShareCopied(false), 2000);
      }
    } catch {
      // Kullanici paylasimi iptal etti veya izin yok: sessizce gec.
    }
  };
  const descriptionVideoId = product.youtubeUrl && (!product.youtubePosition || product.youtubePosition === 'description')
    ? extractYoutubeId(product.youtubeUrl)
    : null;
  const discountValue = product.discount?.replace(/[^0-9]/g, '') ||
    (product.oldPrice && product.oldPrice > product.price
      ? String(Math.round(((product.oldPrice - product.price) / product.oldPrice) * 100))
      : '');
  const detailBadges = [
    discountValue && {
      key: 'discount',
      label: `-%${discountValue}`,
      shortLabel: `-%${discountValue}`,
      icon: Percent,
      settings: getProductSystemBadgeSettings(product, 'discount'),
    },
  ].filter(Boolean) as ProductDetailBadge[];
  const detailImageBadges = detailBadges.filter((badge) => badge.settings.detailPlacement === 'image-top-left');
  const detailSystemTitleAboveBadges = detailBadges.filter((badge) => badge.settings.detailPlacement === 'title-above');
  const detailSystemTitleUnderBadges = detailBadges.filter((badge) => badge.settings.detailPlacement === 'title-under');
  const detailSystemPriceUnderBadges = detailBadges.filter((badge) => badge.settings.detailPlacement === 'price-under');
  const detailSystemDescriptionAboveBadges = detailBadges.filter((badge) => badge.settings.detailPlacement === 'description-above');
  const customBadges: NonNullable<Product['customBadges']> = [];
  const detailImageCustomBadges = customBadges.filter((badge) => badge.detailPlacement === 'image-top-left');
  const detailTitleAboveBadges = customBadges.filter((badge) => badge.detailPlacement === 'title-above');
  const detailTitleUnderBadges = customBadges.filter((badge) => badge.detailPlacement === 'title-under');
  const detailPriceUnderBadges = customBadges.filter((badge) => badge.detailPlacement === 'price-under');
  const detailDescriptionAboveBadges = customBadges.filter((badge) => badge.detailPlacement === 'description-above');
  const renderCustomBadge = (
    badge: NonNullable<Product['customBadges']>[number],
    options: { compact?: boolean; floating?: boolean } = {}
  ) => (
    <span
      key={badge.id}
      className="product-badge inline-flex max-w-full shrink-0 items-center gap-1 whitespace-nowrap border leading-none"
      style={getCustomProductBadgeStyle(badge, options)}
      title={badge.label}
    >
      {badge.showDot && (
        <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-current opacity-70" aria-hidden="true" />
      )}
      <span className="min-w-0 truncate">
        {getCustomProductBadgeText(badge, options.compact)}
      </span>
    </span>
  );

  const renderSystemBadge = (
    badge: ProductDetailBadge,
    options: { compact?: boolean; floating?: boolean } = {}
  ) => {
    const BadgeIcon = badge.icon;
    const badgeText = getProductSystemBadgeText(badge.settings, badge.label, badge.shortLabel, options.compact);

    if (badge.key === 'discount') {
      const discountText = badge.shortLabel || badgeText;

      return (
        <span
          key={badge.key}
          className="product-badge product-discount-badge inline-flex max-w-full shrink-0 items-center justify-center overflow-hidden whitespace-nowrap border shadow-md shadow-stone-950/12"
          style={getProductSystemBadgeStyle(badge.key, badge.settings, options)}
          title={getProductSystemBadgeText(badge.settings, badge.label, badge.shortLabel)}
        >
          <span className="product-discount-badge-rate min-w-0 whitespace-nowrap text-[14px] font-semibold">{discountText}</span>
        </span>
      );
    }

    return (
      <span
        key={badge.key}
        className={`product-badge inline-flex max-w-full shrink-0 items-center whitespace-nowrap border leading-none ${getProductSystemBadgeClassName(badge.key)}`}
        style={getProductSystemBadgeStyle(badge.key, badge.settings, options)}
        title={getProductSystemBadgeText(badge.settings, badge.label, badge.shortLabel)}
      >
        {badge.settings.showDot && (
          <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-current opacity-70" aria-hidden="true" />
        )}
        {(badge.key === 'bestSeller' || badge.settings.showIcon !== false) && (
          <BadgeIcon
            className={getProductSystemBadgeIconClassName(badge.key)}
            style={getProductSystemBadgeIconStyle(badge.key)}
            aria-hidden="true"
          />
        )}
        <span className="min-w-0 truncate font-semibold tracking-[0.04em]">
          {badgeText}
        </span>
      </span>
    );
  };

  return (
    <div className="product-detail-page min-h-screen bg-stone-50 pb-8 pt-[var(--app-header-height,6rem)] transition-colors duration-300 md:pb-10 lg:pb-12">
      <Seo
        title={seoTitle}
        description={seoDesc}
        canonical={productCanonicalUrl}
        robots={product.seoNoIndex ? 'noindex,nofollow,noarchive' : 'index,follow'}
        ogTitle={seoTitle}
        ogDescription={seoDesc}
        ogImage={absoluteUrl(product.imageUrl)}
        ogImageAlt={productImageAlt}
        ogType="product"
        ogLocale="tr_TR"
        ogSiteName="İlen Design"
        ogUrl={productCanonicalUrl}
        twitterCard="summary_large_image"
        twitterImageAlt={productImageAlt}
        structuredData={productStructuredData}
      />

      {isFullscreen && (
        <React.Suspense fallback={null}>
          <ProductDetailFullscreenModal
            allMedia={allMedia}
            currentImageIndex={currentImageIndex}
            productImageAlt={productImageAlt}
            onClose={() => setIsFullscreen(false)}
            onNext={nextImage}
            onPrevious={prevImage}
            onSelect={setCurrentImageIndex}
          />
        </React.Suspense>
      )}

      <div className="mx-auto w-full max-w-7xl px-3 pt-3 sm:px-5 sm:pt-2 md:pt-2 lg:px-8 lg:pt-3 xl:px-0">

        {/* Breadcrumb + Paylas (tablet/masaustu: ayni satir, paylas en sagda) */}
        <div className="hidden md:mb-3 md:flex md:items-center md:justify-between md:gap-4 lg:mb-4">
          <nav className="hide-scrollbar min-w-0 flex-1 text-xs font-medium text-stone-500 md:text-sm">
            <ol className="flex flex-wrap items-center gap-y-1 space-x-1.5 pb-0.5 md:space-x-2">
              <li className="flex items-center">
                <Link to="/" className="hover:text-[#0a261d] transition-colors whitespace-nowrap">Ana Sayfa</Link>
              </li>
              <li className="flex items-center">
                <ChevronRight className="w-4 h-4 text-stone-400 mx-1" />
                <Link to="/urunler" scroll={false} onClick={() => requestProductsScrollTop('/urunler')} className="hover:text-[#0a261d] transition-colors whitespace-nowrap">Ürünler</Link>
              </li>
              {productCategoryName && (
                <li className="flex items-center">
                  <ChevronRight className="w-4 h-4 text-stone-400 mx-1" />
                  <Link to={getCategoryPath(productCategoryName)} scroll={false} onClick={() => requestProductsScrollTop(getCategoryPath(productCategoryName))} className="hover:text-[#0a261d] transition-colors whitespace-nowrap">
                    {productCategoryName}
                  </Link>
                </li>
              )}
              <li className="flex min-w-0 items-center">
                <ChevronRight className="mx-1 h-4 w-4 shrink-0 text-stone-400" />
                <span className="min-w-0 text-[#D4AF37]" title={product.name}>
                  {product.name}
                </span>
              </li>
            </ol>
          </nav>
          <button
            type="button"
            onClick={handleShareProduct}
            className={`inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-md border bg-white px-3 py-1.5 text-[13px] font-medium transition-colors ${
              shareCopied
                ? 'border-emerald-200 text-emerald-700'
                : 'border-stone-200 text-stone-600 hover:border-[#D4AF37]/60 hover:bg-[#faf7f0] hover:text-[#0a261d]'
            }`}
            title="Bu ürünü paylaş"
            aria-label="Bu ürünü paylaş"
          >
            {shareCopied ? (
              <>
                <Check className="h-3.5 w-3.5 shrink-0" strokeWidth={2.6} />
                <span>Bağlantı kopyalandı</span>
              </>
            ) : (
              <>
                <Share2 className="h-3.5 w-3.5 shrink-0" strokeWidth={2} />
                <span>Paylaş</span>
              </>
            )}
          </button>
        </div>

        {/* Product Top Section */}
        <div className="mx-auto mb-0 flex w-full flex-col gap-3 md:mx-0 md:mb-0 md:max-w-none md:flex-row md:items-start md:gap-8 lg:mb-10 lg:gap-12">

          <ProductDetailMediaGallery
            allMedia={allMedia}
            currentImageIndex={currentImageIndex}
            productName={product.name}
            imageBadges={(
              <>
                {detailImageBadges.map((badge) => renderSystemBadge(badge, { floating: true }))}
                {detailImageCustomBadges.map((badge) => renderCustomBadge(badge, { compact: false, floating: true }))}
              </>
            )}
            onNext={nextImage}
            onPrevious={prevImage}
            onSelect={setCurrentImageIndex}
            onOpenFullscreen={() => setIsFullscreen(true)}
          />

          {/* Info */}
          <div
            className="flex w-full flex-col px-0.5 md:w-[44%] md:px-0 lg:w-[42%]"
          >
            {(detailSystemTitleAboveBadges.length > 0 || detailTitleAboveBadges.length > 0) && (
              <div className="mb-2 flex flex-wrap gap-2 pointer-events-none md:mb-4">
                {detailSystemTitleAboveBadges.map((badge) => renderSystemBadge(badge))}
                {detailTitleAboveBadges.map((badge) => renderCustomBadge(badge))}
              </div>
            )}
            {/* Mobilde breadcrumb gizli oldugu icin paylas butonu basligin yaninda
                (sag ust); md+ icin breadcrumb satirindaki paylas butonu kullanilir. */}
            <div className="flex items-start justify-between gap-2 md:block">
              <h1 className="mb-1 font-sans text-[22px] font-medium leading-[1.25] tracking-tight text-stone-950 [font-variant-numeric:lining-nums] sm:text-[26px] sm:leading-[1.2] md:mb-1.5 md:text-[30px] md:leading-[1.2] lg:text-[34px] lg:leading-[1.15]">
                {product.name}
              </h1>
              <button
                type="button"
                onClick={handleShareProduct}
                className={`mt-0.5 inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-md border bg-white transition-colors active:scale-95 md:hidden ${
                  shareCopied
                    ? 'border-emerald-200 text-emerald-700'
                    : 'border-stone-200 text-stone-500 hover:border-[#D4AF37]/60 hover:bg-[#faf7f0] hover:text-[#0a261d]'
                }`}
                title="Bu ürünü paylaş"
                aria-label="Bu ürünü paylaş"
              >
                {shareCopied ? (
                  <Check className="h-4 w-4" strokeWidth={2.6} />
                ) : (
                  <Share2 className="h-4 w-4" strokeWidth={2} />
                )}
              </button>
            </div>
            {(() => {
              const reviewCount = productReviewAggregate?.ratingCount ?? 0;
              const averageRating = productReviewAggregate?.ratingAverage ?? 0;
              const hasReviews = reviewCount > 0;
              // Hover varsa o kadar yildiz dolu gosterilir (tiklayinca hangi puanin
              // secilecegini onizler); hover yokken mevcut ortalama gosterilir.
              const filledStars = titleRatingHover || (hasReviews ? Math.round(averageRating) : 0);
              return (
                <div className="mb-2 flex items-center gap-1.5 text-[12px] text-stone-600 md:mb-2.5 md:text-[13px]">
                  {/* Tiklanabilir yildizlar: hover'da dolar, tiklayinca o puanla
                      yorum formunu acar (puan forma onceden gecer) ve forma kaydirir. */}
                  <span
                    className="flex items-center"
                    onMouseLeave={() => setTitleRatingHover(0)}
                  >
                    {[1, 2, 3, 4, 5].map((value) => (
                      <button
                        key={value}
                        type="button"
                        onMouseEnter={() => setTitleRatingHover(value)}
                        onClick={() => handleTitleRatingSelect(value)}
                        className="flex h-6 w-[18px] cursor-pointer items-center justify-center transition-transform hover:scale-125 md:h-7 md:w-5"
                        aria-label={`${value} yıldız vererek yorum yaz`}
                      >
                        <Star
                          className={`h-3.5 w-3.5 transition-colors md:h-4 md:w-4 ${
                            value <= filledStars
                              ? 'fill-[#D4AF37] text-[#D4AF37]'
                              : 'text-stone-300'
                          }`}
                          strokeWidth={1.8}
                        />
                      </button>
                    ))}
                  </span>
                  <button
                    type="button"
                    onClick={scrollToReviews}
                    className="inline-flex cursor-pointer items-center gap-1.5 text-left transition-colors hover:text-[#0a261d]"
                    aria-label={
                      hasReviews
                        ? `${averageRating.toFixed(1)} yıldız, ${reviewCount} yorum — yorumlara git`
                        : 'Henüz yorum yok — ilk yorumu siz yazın'
                    }
                  >
                    {hasReviews ? (
                      <>
                        <span className="font-semibold text-stone-900">{averageRating.toFixed(1)}</span>
                        <span className="text-stone-400">·</span>
                        <span className="underline-offset-2 hover:underline">{reviewCount} yorum</span>
                      </>
                    ) : (
                      <span className="text-stone-500 underline-offset-2 hover:underline">
                        Henüz yorum yok
                      </span>
                    )}
                  </button>
                </div>
              );
            })()}
            {(detailSystemTitleUnderBadges.length > 0 || detailTitleUnderBadges.length > 0) && (
              <div className="pointer-events-none mb-2.5 flex flex-wrap gap-2 md:mb-4 lg:mb-5">
                {detailSystemTitleUnderBadges.map((badge) => renderSystemBadge(badge))}
                {detailTitleUnderBadges.map((badge) => renderCustomBadge(badge))}
              </div>
            )}

            {activeCardMessage && (() => {
              const CardMessageIcon = getProductCardMessageIcon(activeCardMessage.icon);
              return (
                <div className="mb-0.5 mt-0 md:mb-1">
                  <div
                    key={`${product.id}-${activeCardMessage.id}-${activeCardMessageIndex}`}
                    className="product-card-message inline-flex max-w-full items-center gap-1 text-[12px] font-semibold leading-[1.3] tracking-[0.01em] md:gap-1.5 md:text-[13px]"
                    style={getProductCardMessageStyle(activeCardMessage)}
                    title={activeCardMessage.text}
                  >
                    {CardMessageIcon && (
                      <span
                        className="product-card-message__icon inline-flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-full md:h-[20px] md:w-[20px]"
                        aria-hidden
                      >
                        <CardMessageIcon
                          className="h-[11px] w-[11px] md:h-[12px] md:w-[12px]"
                          strokeWidth={2.75}
                        />
                      </span>
                    )}
                    <span className="truncate">{activeCardMessage.text}</span>
                  </div>
                </div>
              );
            })()}

            <div className="relative mb-3.5 flex items-center justify-between gap-3 md:mb-5">
              <div className="flex min-w-0 flex-col gap-1.5">
                <div className="flex flex-wrap items-end gap-x-3 gap-y-1.5 md:gap-x-4">
                  <span className="inline-flex min-h-[34px] items-end justify-start text-left font-sans text-[22px] font-semibold leading-none text-stone-900 sm:min-h-[38px] sm:text-[26px] md:min-h-[42px] md:text-[30px] lg:text-[32px]">
                  {product.price.toLocaleString('tr-TR')} TL
                  </span>

                  {product.oldPrice && (
                  <div className="flex flex-col justify-end self-end leading-none">
                    <span       className="product-detail-savings-badge font-sans text-[10px] font-semibold leading-none text-green-600 md:text-[12px]">
                    {(product.oldPrice - product.price).toLocaleString('tr-TR')} TL kazanç
                    </span>

        <span className="mt-0.5 font-sans text-[14px] leading-none text-stone-400 line-through md:mt-1 md:text-lg">
        {product.oldPrice.toLocaleString('tr-TR')} TL
      </span>
    </div>
  )}
</div>
                {(detailSystemPriceUnderBadges.length > 0 || detailPriceUnderBadges.length > 0) && (
                  <div className="mt-2 flex flex-wrap gap-2 pointer-events-none">
                    {detailSystemPriceUnderBadges.map((badge) => renderSystemBadge(badge))}
                    {detailPriceUnderBadges.map((badge) => renderCustomBadge(badge))}
                  </div>
                )}
              </div>

              {/* "Soru Sor": fiyat satirinin en saginda, WhatsApp'a acilir.
                  Pill (rounded-full) koyu yesil buton: sitenin CTA dili
                  (yesil zemin -> altin hover) + soldaki yuvarlak ikon rozeti.
                  WhatsApp yoksa uyari gosterir. */}
              <a
                href={productQuestionWhatsAppHref ?? undefined}
                target={productQuestionWhatsAppHref ? '_blank' : undefined}
                rel="noopener noreferrer"
                aria-disabled={!productQuestionWhatsAppHref}
                onClick={(event) => {
                  if (productQuestionWhatsAppHref) return;
                  event.preventDefault();
                  showWhatsAppUnavailableMessage();
                }}
                className="group inline-flex shrink-0 cursor-pointer items-center gap-2 self-end rounded-full bg-[#0a261d] py-1.5 pl-1.5 pr-3.5 text-[11px] font-bold tracking-[0.01em] text-white shadow-md shadow-stone-900/15 transition-all duration-300 hover:bg-[#D4AF37] hover:text-[#0a261d] hover:shadow-lg active:scale-[0.97] sm:gap-2.5 sm:py-2 sm:pl-2 sm:pr-4 sm:text-[12.5px]"
              >
                <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#D4AF37]/20 text-[#D4AF37] transition-colors duration-300 group-hover:bg-[#0a261d]/15 group-hover:text-[#0a261d] sm:h-7 sm:w-7">
                  <MessageCircle className="h-3.5 w-3.5 sm:h-4 sm:w-4" strokeWidth={2.2} />
                </span>
                {/* Mobilde kisa metin (yatayda az yer); sm+ tam metin. */}
                <span className="sm:hidden">Soru Sor</span>
                <span className="hidden sm:inline">Ürün Hakkında Soru Sor</span>
              </a>
            </div>

            {product.description?.trim() && (
              <div className="product-detail-description-card mb-3 rounded-lg border border-stone-100 bg-white/70 p-3 md:mb-4 md:max-w-[520px] md:p-3.5 lg:max-w-none">
                <div className="mb-2 flex items-center gap-2">
                  <FileText className="product-detail-description-icon h-3.5 w-3.5 text-stone-400" strokeWidth={2.2} />
                  <h2 className="product-detail-description-title text-[11px] font-bold uppercase tracking-[0.12em] text-stone-500">Ürün Açıklaması</h2>
                </div>
                {(detailSystemDescriptionAboveBadges.length > 0 || detailDescriptionAboveBadges.length > 0) && (
                  <div className="mb-2 flex flex-wrap gap-1.5 pointer-events-none">
                    {detailSystemDescriptionAboveBadges.map((badge) => renderSystemBadge(badge, { compact: true }))}
                    {detailDescriptionAboveBadges.map((badge) => renderCustomBadge(badge, { compact: true }))}
                  </div>
                )}
                <div className="product-detail-description-body max-h-[128px] overflow-y-auto pr-1">
                  {renderProductDescription(
                    product.description,
                    'text-[12px] leading-[1.65] text-stone-600 md:text-[13px] md:leading-[1.7]'
                  )}
                </div>
              </div>
            )}

            {product.dimensions && (
              hasProductDimensionValue(product.dimensions.width) ||
              hasProductDimensionValue(product.dimensions.depth) ||
              hasProductDimensionValue(product.dimensions.height)
            ) && (
              <div className="mb-3 md:mb-4 md:max-w-[420px] lg:max-w-[440px]">
                <div className="flex flex-wrap gap-2">
                  {hasProductDimensionValue(product.dimensions.height) && (
                    <div className="product-detail-dimension-card flex w-[88px] flex-col items-center justify-center rounded-lg border border-stone-200 bg-stone-100 px-3 py-2 md:w-[96px] md:px-4">
                      <span className="product-detail-dimension-label mb-0.5 text-[9px] uppercase tracking-[0.14em] text-stone-500 md:text-[10px]">Yükseklik</span>
                      <span className="product-detail-dimension-value font-bold text-stone-900 text-[13px] md:text-sm">{formatProductDimension(product.dimensions.height)}</span>
                    </div>
                  )}
                  {hasProductDimensionValue(product.dimensions.width) && (
                    <div className="product-detail-dimension-card flex w-[88px] flex-col items-center justify-center rounded-lg border border-stone-200 bg-stone-100 px-3 py-2 md:w-[96px] md:px-4">
                      <span className="product-detail-dimension-label mb-0.5 text-[9px] uppercase tracking-[0.14em] text-stone-500 md:text-[10px]">En</span>
                      <span className="product-detail-dimension-value font-bold text-stone-900 text-[13px] md:text-sm">{formatProductDimension(product.dimensions.width)}</span>
                    </div>
                  )}
                  {hasProductDimensionValue(product.dimensions.depth) && (
                    <div className="product-detail-dimension-card flex w-[88px] flex-col items-center justify-center rounded-lg border border-stone-200 bg-stone-100 px-3 py-2 md:w-[96px] md:px-4">
                      <span className="product-detail-dimension-label mb-0.5 text-[9px] uppercase tracking-[0.14em] text-stone-500 md:text-[10px]">Uzunluk</span>
                      <span className="product-detail-dimension-value font-bold text-stone-900 text-[13px] md:text-sm">{formatProductDimension(product.dimensions.depth)}</span>
                    </div>
                  )}
                </div>
              </div>
            )}

            <div className="mb-5 flex flex-col gap-2 sm:mb-[1.375rem] md:mb-6 md:max-w-[520px] lg:mb-0 lg:max-w-none">
              <a
                href={customMeasureWhatsAppHref ?? undefined}
                target={customMeasureWhatsAppHref ? '_blank' : undefined}
                rel="noopener noreferrer"
                aria-disabled={!customMeasureWhatsAppHref}
                onClick={(event) => {
                  if (customMeasureWhatsAppHref) return;
                  event.preventDefault();
                  showWhatsAppUnavailableMessage();
                }}
                className={`product-detail-custom-measure-btn group flex min-h-[52px] w-full items-center gap-2.5 rounded-lg border px-3 py-2.5 text-left transition-colors duration-300 md:min-h-[50px] md:px-3.5 md:py-2 ${
                  customMeasureWhatsAppHref
                    ? 'cursor-pointer border-[#d8caa8] bg-[#faf7f0] text-[#0a261d] hover:border-[#D4AF37] hover:bg-[#f4eee4]'
                    : 'cursor-not-allowed border-stone-200 bg-stone-100 text-stone-500 opacity-70 shadow-none'
                }`}
              >
                <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-md transition-colors ${
                  customMeasureWhatsAppHref ? 'bg-white text-[#b9892f] group-hover:bg-[#D4AF37]/12' : 'bg-white text-stone-400'
                }`}>
                  <Ruler className="h-4 w-4" strokeWidth={2.4} />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="product-detail-custom-measure-title block text-[13px] font-bold leading-4 md:text-sm">Özel Ölçü veya Renk Talebi Oluştur</span>
                  <span className="product-detail-custom-measure-subtitle mt-0.5 block text-[12px] font-medium leading-4 text-stone-500 md:text-[13px]">
                    Ölçünü, rengini ve proje detayını WhatsApp'tan paylaş
                  </span>
                </span>
                <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full transition-colors ${
                  customMeasureWhatsAppHref ? 'bg-white text-stone-500 group-hover:text-[#0a261d]' : 'bg-white text-stone-400'
                }`}>
                  <ChevronRight className="h-3.5 w-3.5" />
                </span>
              </a>

              <div className="mt-3 grid grid-cols-[112px_minmax(0,1fr)_48px] items-stretch gap-2.5 sm:mt-3.5 sm:grid-cols-[128px_minmax(0,1fr)_52px] sm:gap-3 md:mt-4 md:grid-cols-[136px_minmax(0,1fr)_56px]">
                <div className="product-detail-quantity-control flex h-12 min-w-0 items-center overflow-hidden rounded-lg border border-stone-200 bg-white md:h-[52px]">
                  <button
                    type="button"
                    onClick={decreaseQuantity}
                    disabled={quantity <= 1}
                    className="product-detail-quantity-button flex h-full w-9 cursor-pointer items-center justify-center text-stone-500 transition-colors hover:bg-stone-100 hover:text-stone-900 disabled:cursor-not-allowed disabled:opacity-30 sm:w-10 md:w-11"
                  >
                    <Minus className="h-4 w-4" />
                  </button>
                  <input
                    type="number"
                    min={1}
                    max={99}
                    value={quantityInput}
                    onChange={(event) => {
                      const rawValue = event.target.value;
                      setQuantityInput(rawValue);
                      if (rawValue.trim() === '') return;
                      const parsedQuantity = Number.parseInt(rawValue, 10);
                      if (Number.isNaN(parsedQuantity)) return;
                      setQuantityValue(parsedQuantity);
                    }}
                    onBlur={() => commitQuantityInput()}
                    onKeyDown={(event) => {
                      if (event.key !== 'Enter') return;
                      event.preventDefault();
                      commitQuantityInput();
                      event.currentTarget.blur();
                    }}
                    className="product-detail-quantity-input h-full min-w-0 flex-1 border-x border-stone-100 bg-transparent text-center text-base font-bold text-stone-900 focus:outline-none focus:ring-0 [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                  />
                  <button
                    type="button"
                    onClick={increaseQuantity}
                    disabled={quantity >= 99}
                    className="product-detail-quantity-button flex h-full w-9 cursor-pointer items-center justify-center text-stone-500 transition-colors hover:bg-stone-100 hover:text-stone-900 disabled:cursor-not-allowed disabled:opacity-30 sm:w-10 md:w-11"
                  >
                    <Plus className="h-4 w-4" />
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    addToCart(product, commitQuantityInput());
                  }}
                  className="flex h-12 min-w-0 cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-[#0a261d] bg-[#0a261d] px-3 text-[12px] font-bold uppercase tracking-[0.03em] text-white shadow-lg shadow-[#0a261d]/15 transition-all duration-300 hover:border-[#D4AF37] hover:bg-[#D4AF37] hover:text-stone-950 active:scale-[0.98] sm:gap-2 sm:text-sm md:h-[52px] md:text-[13px] lg:text-sm"
                >
                  <ShoppingCart className="h-4 w-4 shrink-0 sm:h-5 sm:w-5" strokeWidth={2.2} />
                  <span className="truncate">Sepete Ekle</span>
                </button>
                <button
                  type="button"
                  onClick={() => toggleFavorite(product.id)}
                  className={`product-detail-favorite-button flex h-12 w-full cursor-pointer items-center justify-center rounded-lg border transition-all duration-300 active:scale-[0.96] md:h-[52px] ${
                    isProductFavorite
                      ? 'border-[#D4AF37] bg-[#D4AF37]/10 text-[#D4AF37]'
                      : 'border-stone-200 bg-white text-stone-400 hover:border-[#D4AF37]/50 hover:text-[#D4AF37]'
                  }`}
                  title={isProductFavorite ? 'Favorilerden Çıkar' : 'Favorilere Ekle'}
                >
                  <Heart className={`h-5 w-5 ${isProductFavorite ? 'fill-current' : ''}`} />
                </button>
              </div>

            </div>
          </div>
        </div>

        {descriptionVideoId && (
          <section className="mb-4 w-full md:mb-5 lg:mb-6">
            <div className="h-[220px] w-full overflow-hidden rounded-2xl border border-stone-100 bg-black shadow-xl md:h-[380px] lg:h-[460px]">
              <LiteYouTube
                videoId={descriptionVideoId}
                className="w-full h-full"
              />
            </div>
          </section>
        )}

        {/* Detailed Info */}
        <div className="mb-3 grid grid-cols-1 gap-3 md:mb-5 md:grid-cols-3 md:gap-5 lg:mb-6 lg:gap-6">
          {/* Kalite ve Dayanıklılık */}
          <ProductDetailInfoPanel
            title="Kalite ve Dayanıklılık"
            icon={ShieldCheck}
            iconClassName="text-[#D4AF37]"
            iconWrapClassName="bg-[#D4AF37]/10"
            isOpen={isQualityPanelOpen}
            onToggle={() => setIsQualityPanelOpen((current) => !current)}
          >
            <ul className="space-y-2.5 md:space-y-3.5">
              <li className="flex items-start gap-2.5">
                <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#D4AF37]/12">
                  <Check className="h-3 w-3 text-[#D4AF37]" strokeWidth={3} />
                </span>
                <span className="text-[13px] leading-[1.7] text-stone-600 md:text-sm"><strong className="font-semibold text-stone-900">2 kat boya</strong> uygulaması ile ahşabın nefes alması kesilmeden renklendirilir.</span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#D4AF37]/12">
                  <Check className="h-3 w-3 text-[#D4AF37]" strokeWidth={3} />
                </span>
                <span className="text-[13px] leading-[1.7] text-stone-600 md:text-sm">Dış etkenlere karşı <strong className="font-semibold text-stone-900">1 kat koruyucu vernik</strong> uygulanır.</span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#D4AF37]/12">
                  <Check className="h-3 w-3 text-[#D4AF37]" strokeWidth={3} />
                </span>
                <span className="text-[13px] leading-[1.7] text-stone-600 md:text-sm">İç yapısında toprağa ve neme karşı koruyan <strong className="font-semibold text-stone-900">membran destekli yapı</strong> kullanılır.</span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#D4AF37]/12">
                  <Check className="h-3 w-3 text-[#D4AF37]" strokeWidth={3} />
                </span>
                <span className="text-[13px] leading-[1.7] text-stone-600 md:text-sm">Dış mekan, <strong className="font-semibold text-stone-900">suya ve hava koşullarına (güneş/yağmur) dayanıklıdır.</strong></span>
              </li>
            </ul>
          </ProductDetailInfoPanel>

          {/* Teslimat ve Üretim */}
          <ProductDetailInfoPanel
            title="Teslimat ve Üretim"
            icon={Truck}
            iconClassName="text-[#0a261d]"
            iconWrapClassName="product-detail-delivery-icon-box bg-[#0a261d]/5"
            isOpen={isDeliveryPanelOpen}
            onToggle={() => setIsDeliveryPanelOpen((current) => !current)}
          >
            <ul className="space-y-2.5 md:space-y-3.5">
              <li className="flex items-start gap-2.5">
                <span className="product-detail-delivery-icon-box mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#0a261d]/8">
                  <Check className="h-3 w-3 text-[#0a261d]" strokeWidth={3} />
                </span>
                <span className="text-[13px] leading-[1.7] text-stone-600 md:text-sm"><strong className="font-semibold text-stone-900">Türkiye'nin her yerine kargo</strong> imkanı bulunmaktadır. Güvenli ambalajlama ile sorunsuz teslimat sağlanır.</span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="product-detail-delivery-icon-box mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#0a261d]/8">
                  <Check className="h-3 w-3 text-[#0a261d]" strokeWidth={3} />
                </span>
                <span className="text-[13px] leading-[1.7] text-stone-600 md:text-sm">Stoklu değil, tamamen size özel <strong className="font-semibold text-stone-900">sipariş üzerine el işçiliğiyle üretim</strong> yapılır.</span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="product-detail-delivery-icon-box mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#0a261d]/8">
                  <Check className="h-3 w-3 text-[#0a261d]" strokeWidth={3} />
                </span>
                <span className="text-[13px] leading-[1.7] text-stone-600 md:text-sm">Ortalama üretim ve <strong className="font-semibold text-stone-900">teslim süresi 3 ila 7 iş günüdür.</strong></span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="product-detail-delivery-icon-box mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#0a261d]/8">
                  <Check className="h-3 w-3 text-[#0a261d]" strokeWidth={3} />
                </span>
                <span className="text-[13px] leading-[1.7] text-stone-600 md:text-sm">Özel ölçü taleplerinde termin süresi değişiklik gösterebileceğinden müşteri ile önceden teyit edilir.</span>
              </li>
            </ul>
          </ProductDetailInfoPanel>

          {/* İade ve Değişim. Hem musteriye guven verir hem de Offer
              JSON-LD'sindeki hasMerchantReturnPolicy ile tutarli GORUNUR
              politikadir (Google: gorunur destek = schema'yi destekler).
              Iade talebi WhatsApp uzerinden alinir; firma kaynakli sorunlarda
              (hasarli/yanlis/ayipli urun) ucretsiz degisim vurgulanir. */}
          <ProductDetailInfoPanel
            title="İade ve Değişim"
            icon={Shield}
            iconClassName="text-[#0a261d]"
            iconWrapClassName="product-detail-delivery-icon-box bg-[#0a261d]/5"
            isOpen={isReturnsPanelOpen}
            onToggle={() => setIsReturnsPanelOpen((current) => !current)}
          >
            <ul className="space-y-2.5 md:space-y-3.5">
              <li className="flex items-start gap-2.5">
                <span className="product-detail-delivery-icon-box mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#0a261d]/8">
                  <Check className="h-3 w-3 text-[#0a261d]" strokeWidth={3} />
                </span>
                <span className="text-[13px] leading-[1.7] text-stone-600 md:text-sm">Teslim tarihinden itibaren <strong className="font-semibold text-stone-900">{RETURN_POLICY_DAYS} gün içinde</strong> iade ve değişim talebinde bulunabilirsiniz.</span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="product-detail-delivery-icon-box mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#0a261d]/8">
                  <Check className="h-3 w-3 text-[#0a261d]" strokeWidth={3} />
                </span>
                <span className="text-[13px] leading-[1.7] text-stone-600 md:text-sm">İletilen her talep <strong className="font-semibold text-stone-900">tarafımızca incelenir ve en kısa sürede size geri dönüş yapılır.</strong></span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="product-detail-delivery-icon-box mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#0a261d]/8">
                  <Check className="h-3 w-3 text-[#0a261d]" strokeWidth={3} />
                </span>
                <span className="text-[13px] leading-[1.7] text-stone-600 md:text-sm"><strong className="font-semibold text-stone-900">Firmamızdan kaynaklı bir sorunda</strong> (hasarlı, yanlış veya ayıplı ürün) <strong className="font-semibold text-stone-900">ücretsiz değişim</strong> yapılır ve çözüm için tüm yardım sağlanır.</span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="product-detail-delivery-icon-box mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#0a261d]/8">
                  <Check className="h-3 w-3 text-[#0a261d]" strokeWidth={3} />
                </span>
                <span className="text-[13px] leading-[1.7] text-stone-600 md:text-sm">Fikir değişikliğiyle yapılan iadelerde ürünün kullanılmamış ve sağlam olması gerekir; iade kargo ücreti alıcıya aittir.</span>
              </li>
            </ul>
            {/* İade formu: talebi WhatsApp destek hattina urun bilgisiyle iletir. */}
            <a
              href={returnRequestWhatsAppHref ?? undefined}
              target={returnRequestWhatsAppHref ? '_blank' : undefined}
              rel={returnRequestWhatsAppHref ? 'noopener noreferrer' : undefined}
              aria-disabled={!returnRequestWhatsAppHref}
              onClick={(event) => {
                if (returnRequestWhatsAppHref) return;
                event.preventDefault();
                showWhatsAppUnavailableMessage();
              }}
              className="mt-4 inline-flex items-center justify-center gap-2 rounded-lg bg-[#0a261d] px-4 py-2.5 text-[13px] font-semibold text-white transition-colors hover:bg-[#D4AF37] hover:text-[#0a261d] md:text-sm"
            >
              <MessageCircle className="h-4 w-4" strokeWidth={2.25} />
              İade / Değişim Talebi Oluştur
            </a>
          </ProductDetailInfoPanel>

        </div>

        <ProductReviewsSection
          reviews={productReviews}
          aggregate={productReviewAggregate}
          isLoading={isReviewsLoading}
          product={{ id: product.id, name: product.name }}
          isOpen={isReviewsPanelOpen}
          onToggle={() => setIsReviewsPanelOpen((current) => !current)}
          openFormRequest={reviewFormRequest}
        />

        <ProductDetailSimilarProducts
          products={similarProducts}
          currentProductId={product.id}
          addToCart={addToCart}
          favorites={favorites}
          toggleFavorite={toggleFavorite}
          isLoading={isLoadingSimilar}
        />

      </div>
    </div>
  );
});

export default ProductDetail;
