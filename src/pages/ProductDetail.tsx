import React, { useEffect, useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { Check, ShieldCheck, Truck, ShoppingCart, Ruler, ChevronRight, ChevronDown, ChevronUp, Heart, Minus, Plus, Percent } from '../components/ui/InlineIcons';
import Seo from '../components/Seo';
import LiteYouTube from '../components/LiteYouTube';
import type { Product, ProductSystemBadgeKey, ProductSystemBadgeSettings } from '../types';
import ProductDetailMediaGallery from '../components/product-detail/ProductDetailMediaGallery';
import ProductDetailSimilarProducts from '../components/product-detail/ProductDetailSimilarProducts';
import type { ProductDetailMedia } from '../components/product-detail/types';
import { useProductDetailData } from '../hooks/useProductDetailData';
import { extractYoutubeId } from '../utils/youtube';
import {
  getCustomProductBadgeStyle,
  getCustomProductBadgeText,
  getProductSystemBadgeClassName,
  getProductSystemBadgeIconClassName,
  getProductSystemBadgeIconStyle,
  getProductSystemBadgeSettings,
  getProductSystemBadgeStyle,
  getProductSystemBadgeText,
  getVisibleCustomProductBadges,
} from '../utils/productCustomBadges';
import {
  getProductCardMessageIcon,
  getProductCardMessageStyle,
  getVisibleProductCardMessages,
} from '../utils/productCardMessages';
import {
  absoluteUrl,
  buildBreadcrumbSchema,
  buildProductStructuredData,
  buildWebPageSchema,
  canonicalUrl,
  getCategoryPath,
  getProductPath,
  truncateSeoDescription,
} from '../utils/seo';
import { getWhatsAppHref, showWhatsAppUnavailableMessage } from '../utils/whatsapp';
import { useShopInteractionsState, useShopInteractionsApi } from '../contexts/ShopInteractionsContext';
import { formatProductDimension, hasProductDimensionValue } from '../utils/productDimensions';

type ProductDetailBadge = {
  key: ProductSystemBadgeKey;
  label: string;
  shortLabel?: string;
  icon: React.ComponentType<{ className?: string; style?: React.CSSProperties }>;
  settings: ProductSystemBadgeSettings;
};

const BULLET_PATTERN = /^\s*([-•*–]|\d+[.)])\s+(.*)$/;
const ProductDetailFullscreenModal = React.lazy(() => import('../components/product-detail/ProductDetailFullscreenModal'));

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

const ProductDetail = React.memo(function ProductDetail() {
  const { addToCart, toggleFavorite } = useShopInteractionsApi();
  const { favorites } = useShopInteractionsState();
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { isLoadingProduct, product, similarProducts } = useProductDetailData(id);
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const [quantity, setQuantity] = useState(1);
  const [quantityInput, setQuantityInput] = useState('1');
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showFullDescription, setShowFullDescription] = useState(false);
  const [activeCardMessageIndex, setActiveCardMessageIndex] = useState(0);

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
  }, [product?.id, setQuantityValue]);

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
    return [
      buildProductStructuredData(product),
      buildWebPageSchema(
        product.seoTitle || `${product.name} | ilen Design`,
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
        ...(product.category ? [{ name: product.category, path: getCategoryPath(product.category) }] : []),
        { name: product.name, path: productCanonicalPath },
      ]),
    ];
  }, [product]);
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
      <div className="pt-[calc(var(--app-header-height,6rem)+0.75rem)] sm:pt-[calc(var(--app-header-height,6rem)+1.25rem)] lg:pt-[calc(var(--app-header-height,6rem)+2rem)] pb-6 md:pb-8 min-h-[60vh] bg-stone-50 transition-colors duration-300 flex flex-col items-center justify-center text-center px-4">
        <div className="w-10 h-10 border-4 border-[#D4AF37] border-t-transparent rounded-full animate-spin mb-4"></div>
        <p className="text-stone-500 font-medium">Ürün bilgileri yükleniyor...</p>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="pt-[calc(var(--app-header-height,6rem)+0.75rem)] sm:pt-[calc(var(--app-header-height,6rem)+1.25rem)] lg:pt-[calc(var(--app-header-height,6rem)+2rem)] pb-6 md:pb-8 min-h-[60vh] bg-stone-50 transition-colors duration-300 flex flex-col items-center justify-center text-center px-4">
        <h2 className="mb-4 font-sans text-2xl font-normal text-stone-950 md:text-3xl">Ürün Bulunamadı</h2>
        <p className="text-stone-500 mb-8">Aradığınız ürün yayından kaldırılmış veya bağlantı hatalı olabilir.</p>
        <button onClick={() => navigate('/urunler')} className="px-6 py-3 bg-[#0a261d] text-white rounded-lg hover:bg-[#D4AF37] transition-colors">
          Tüm Ürünlere Dön
        </button>
      </div>
    );
  }

  const seoTitle = product.seoTitle || `${product.name} | ilen Design`;
  const seoDesc = product.seoDescription || truncateSeoDescription(product.description);
  const productCanonicalPath = getProductPath(product);
  const productCanonicalUrl = canonicalUrl(productCanonicalPath);
  const productImageAlt = product.seoImageAlt || `${product.name} - ilen Design`;
  const productWhatsAppHref = getWhatsAppHref(`Merhaba, "${product.name}" ürünü hakkında bilgi almak istiyorum.`);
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
    <div className="min-h-screen bg-stone-50 pb-6 pt-[var(--app-header-height,6rem)] lg:pt-[calc(var(--app-header-height,6rem)+1.5rem)] transition-colors duration-300 md:pb-8 lg:pb-6">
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
        ogSiteName="ilen Design"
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

      <div className="mx-auto w-full max-w-7xl px-3 pt-3 sm:px-5 sm:pt-5 lg:px-8 lg:pt-0 xl:px-0">

        {/* Breadcrumb */}
        <nav className="hide-scrollbar hidden overflow-x-auto text-xs font-medium text-stone-500 md:mb-4 md:flex md:text-sm">
          <ol className="flex min-w-max items-center gap-y-1 space-x-1.5 border-b border-[#D4AF37]/60 pb-1.5 md:flex-wrap md:space-x-2">
            <li className="flex items-center">
              <Link to="/" className="hover:text-[#0a261d] transition-colors whitespace-nowrap">Ana Sayfa</Link>
            </li>
            <li className="flex items-center">
              <ChevronRight className="w-4 h-4 text-stone-400 mx-1" />
              <Link to="/urunler" className="hover:text-[#0a261d] transition-colors whitespace-nowrap">Ürünler</Link>
            </li>
            {(product.categoryName || product.category) && (
              <li className="flex items-center">
                <ChevronRight className="w-4 h-4 text-stone-400 mx-1" />
                <Link to={getCategoryPath(product.category)} className="hover:text-[#0a261d] transition-colors whitespace-nowrap">
                  {product.categoryName || product.category}
                </Link>
              </li>
            )}
            <li className="flex items-center">
              <ChevronRight className="w-4 h-4 text-stone-400 mx-1" />
              <span className="max-w-[130px] truncate text-[#D4AF37] sm:max-w-[300px]" title={product.name}>
                {product.name}
              </span>
            </li>
          </ol>
        </nav>

        {/* Product Top Section */}
        <div className="mx-auto mb-8 flex w-full flex-col gap-5 md:mx-0 md:mb-8 md:max-w-none md:flex-row md:gap-6 lg:mb-8 lg:gap-8">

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
            className="flex w-full flex-col md:w-7/12 md:justify-center lg:w-7/12"
          >
            <span className="mb-2 block font-sans text-xs font-medium tracking-normal text-[#D4AF37] md:text-sm">
              {product.categoryName || product.category}
            </span>
            {(detailSystemTitleAboveBadges.length > 0 || detailTitleAboveBadges.length > 0) && (
              <div className="mb-3 flex flex-wrap gap-2 pointer-events-none">
                {detailSystemTitleAboveBadges.map((badge) => renderSystemBadge(badge))}
                {detailTitleAboveBadges.map((badge) => renderCustomBadge(badge))}
              </div>
            )}
            <h1 className="mb-2 font-serif text-[24px] font-medium leading-[1.2] tracking-tight text-stone-950 [font-variant-numeric:lining-nums] sm:text-[26px] md:text-[40px] md:leading-snug">
              {product.name}
            </h1>
            {(detailSystemTitleUnderBadges.length > 0 || detailTitleUnderBadges.length > 0) && (
              <div className="pointer-events-none mb-3.5 flex flex-wrap gap-2 md:mb-5">
                {detailSystemTitleUnderBadges.map((badge) => renderSystemBadge(badge))}
                {detailTitleUnderBadges.map((badge) => renderCustomBadge(badge))}
              </div>
            )}

            {activeCardMessage && (() => {
              const CardMessageIcon = getProductCardMessageIcon(activeCardMessage.icon);
              return (
                <div className="mb-2 mt-1 h-[18px] md:h-[20px]">
                  <div
                    key={`${product.id}-${activeCardMessage.id}-${activeCardMessageIndex}`}
                    className="product-card-message inline-flex max-w-full items-center gap-1.5 text-[12px] leading-tight md:text-[13px]"
                    style={getProductCardMessageStyle(activeCardMessage)}
                    title={activeCardMessage.text}
                  >
                    {CardMessageIcon && (
                      <CardMessageIcon
                        className="h-3.5 w-3.5 shrink-0 md:h-4 md:w-4"
                        strokeWidth={2.75}
                        aria-hidden
                      />
                    )}
                    <span className="truncate">{activeCardMessage.text}</span>
                  </div>
                </div>
              );
            })()}

            <div className="relative mb-3.5 flex items-center justify-between gap-3 border-b border-stone-200 pb-3.5 md:mb-5 md:pb-5">
              <div className="flex min-w-0 flex-col gap-1">
                <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                  <span className="font-sans text-[26px] font-semibold leading-none text-stone-900 md:text-3xl">
                    {product.price.toLocaleString('tr-TR')} TL
                  </span>
                  {product.oldPrice && (
                    <div className="flex flex-wrap items-center gap-2 md:gap-3">
                      <span className="font-sans text-base text-stone-400 line-through md:text-lg">
                        {product.oldPrice.toLocaleString('tr-TR')} TL
                      </span>
                      <span className="whitespace-nowrap rounded-full border border-emerald-100 bg-emerald-50 px-2.5 py-1 text-[11px] font-medium text-emerald-700 md:px-3 md:text-sm">
                        {(product.oldPrice - product.price).toLocaleString('tr-TR')} TL kazanç
                      </span>
                    </div>
                  )}
                </div>
                {(detailSystemPriceUnderBadges.length > 0 || detailPriceUnderBadges.length > 0) && (
                  <div className="mt-3 flex flex-wrap gap-2 pointer-events-none">
                    {detailSystemPriceUnderBadges.map((badge) => renderSystemBadge(badge))}
                    {detailPriceUnderBadges.map((badge) => renderCustomBadge(badge))}
                  </div>
                )}
              </div>
              <button
                type="button"
                onClick={() => toggleFavorite(product.id)}
                className={`flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-full border transition-all duration-300 active:scale-[0.96] sm:hidden ${
                  isProductFavorite
                    ? 'border-[#D4AF37] bg-[#D4AF37]/10 text-[#D4AF37]'
                    : 'border-stone-200 bg-white text-stone-400 hover:border-[#D4AF37]/50 hover:text-[#D4AF37]'
                }`}
                title={isProductFavorite ? 'Favorilerden Çıkar' : 'Favorilere Ekle'}
                aria-label={isProductFavorite ? 'Favorilerden Çıkar' : 'Favorilere Ekle'}
              >
                <Heart className={`h-5 w-5 ${isProductFavorite ? 'fill-current' : ''}`} />
              </button>
            </div>

            {product.dimensions && (
              hasProductDimensionValue(product.dimensions.width) ||
              hasProductDimensionValue(product.dimensions.depth) ||
              hasProductDimensionValue(product.dimensions.height)
            ) && (
              <div className="mb-4 flex flex-wrap gap-2 md:mb-5 md:gap-3">
                {hasProductDimensionValue(product.dimensions.height) && (
                  <div className="flex min-w-[88px] flex-1 flex-col items-center rounded-xl border border-stone-200 bg-stone-100 px-3 py-2 md:min-w-[80px] md:flex-none md:px-4">
                    <span className="mb-0.5 text-[9px] uppercase tracking-[0.14em] text-stone-500 md:text-[10px] md:tracking-widest">Yükseklik</span>
                    <span className="font-bold text-stone-900 text-sm">{formatProductDimension(product.dimensions.height)}</span>
                  </div>
                )}
                {hasProductDimensionValue(product.dimensions.width) && (
                  <div className="flex min-w-[88px] flex-1 flex-col items-center rounded-xl border border-stone-200 bg-stone-100 px-3 py-2 md:min-w-[80px] md:flex-none md:px-4">
                    <span className="mb-0.5 text-[9px] uppercase tracking-[0.14em] text-stone-500 md:text-[10px] md:tracking-widest">En</span>
                    <span className="font-bold text-stone-900 text-sm">{formatProductDimension(product.dimensions.width)}</span>
                  </div>
                )}
                {hasProductDimensionValue(product.dimensions.depth) && (
                  <div className="flex min-w-[88px] flex-1 flex-col items-center rounded-xl border border-stone-200 bg-stone-100 px-3 py-2 md:min-w-[80px] md:flex-none md:px-4">
                    <span className="mb-0.5 text-[9px] uppercase tracking-[0.14em] text-stone-500 md:text-[10px] md:tracking-widest">Uzunluk</span>
                    <span className="font-bold text-stone-900 text-sm">{formatProductDimension(product.dimensions.depth)}</span>
                  </div>
                )}
              </div>
            )}

            <div className="mb-3.5">
              {(detailSystemDescriptionAboveBadges.length > 0 || detailDescriptionAboveBadges.length > 0) && (
                <div className="mb-3 flex flex-wrap gap-2 pointer-events-none">
                  {detailSystemDescriptionAboveBadges.map((badge) => renderSystemBadge(badge))}
                  {detailDescriptionAboveBadges.map((badge) => renderCustomBadge(badge))}
                </div>
              )}
              {(!showFullDescription && product.description.length > 200) ? (
                <p className="line-clamp-3 whitespace-pre-line text-[13px] leading-6 text-stone-600 md:text-[15px]">
                  {product.description}
                </p>
              ) : (
                renderProductDescription(
                  product.description,
                  'text-[13px] leading-6 text-stone-600 md:text-[15px]'
                )
              )}
              {product.description.length > 200 && (
                <button
                  onClick={() => setShowFullDescription(!showFullDescription)}
                  className="mt-1.5 flex cursor-pointer items-center gap-1 text-xs font-semibold text-[#0a261d] transition-opacity hover:opacity-80 focus:outline-none"
                >
                  {showFullDescription ? (
                    <>Daha Az Göster <ChevronUp className="w-4 h-4" /></>
                  ) : (
                    <>Daha Fazla Göster <ChevronDown className="w-4 h-4" /></>
                  )}
                </button>
              )}
            </div>

            {/* Adet Seçici (sm+: ayrı satır) */}
            <div className="mb-3 hidden items-center gap-3 sm:mb-5 sm:flex">
              <span className="text-xs font-bold text-stone-500 uppercase tracking-[0.16em]">Adet</span>
              <div className="flex h-12 items-center border border-stone-200 rounded-xl overflow-hidden bg-white shadow-sm">
                <button
                  type="button"
                  onClick={decreaseQuantity}
                  disabled={quantity <= 1}
                  className="w-12 h-12 flex items-center justify-center text-stone-500 hover:text-stone-900 hover:bg-stone-100 cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
                >
                  <Minus className="w-4 h-4" />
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
                  onBlur={() => {
                    commitQuantityInput();
                  }}
                  onKeyDown={(event) => {
                    if (event.key !== 'Enter') return;
                    event.preventDefault();
                    commitQuantityInput();
                    event.currentTarget.blur();
                  }}
                  className="product-detail-quantity-input w-14 text-center text-base font-bold text-stone-900 bg-transparent border-x border-stone-100 focus:outline-none focus:ring-0 [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                />
                <button
                  type="button"
                  onClick={increaseQuantity}
                  disabled={quantity >= 99}
                  className="w-12 h-12 flex items-center justify-center text-stone-500 hover:text-stone-900 hover:bg-stone-100 cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="mt-auto flex flex-col">
              {quantity > 1 && (
                <div className="text-xs text-stone-500 font-medium mb-2 pl-1">
                  Toplam Tutar: <span className="text-stone-900 font-bold ml-1">{(product.price * quantity).toLocaleString('tr-TR')} TL</span>
                </div>
              )}

              {/* Mobile: Adet + Sepete Ekle + Özel Ölçü tek satır */}
              <div className="flex items-stretch gap-2 sm:hidden">
                <div className="flex h-12 shrink-0 items-center overflow-hidden rounded-xl border border-stone-200 bg-white shadow-sm">
                  <button
                    type="button"
                    onClick={decreaseQuantity}
                    disabled={quantity <= 1}
                    className="flex h-12 w-8 cursor-pointer items-center justify-center text-stone-500 transition-colors hover:bg-stone-100 hover:text-stone-900 disabled:cursor-not-allowed disabled:opacity-30"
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
                    className="product-detail-quantity-input w-8 border-x border-stone-100 bg-transparent text-center text-base font-bold text-stone-900 focus:outline-none focus:ring-0 [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                  />
                  <button
                    type="button"
                    onClick={increaseQuantity}
                    disabled={quantity >= 99}
                    className="flex h-12 w-8 cursor-pointer items-center justify-center text-stone-500 transition-colors hover:bg-stone-100 hover:text-stone-900 disabled:cursor-not-allowed disabled:opacity-30"
                  >
                    <Plus className="h-4 w-4" />
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    addToCart(product, commitQuantityInput());
                  }}
                  className="flex h-12 flex-[1.4] min-w-0 cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-[#0a261d] bg-[#0a261d] px-2 text-[11px] font-bold uppercase tracking-[0.04em] text-white shadow-lg shadow-[#0a261d]/15 transition-all duration-300 hover:border-[#D4AF37] hover:bg-[#D4AF37] hover:text-stone-950 active:scale-[0.98]"
                >
                  <ShoppingCart className="h-4 w-4 shrink-0" strokeWidth={2.2} />
                  <span className="truncate">Sepete Ekle</span>
                </button>
                <a
                  href={productWhatsAppHref ?? undefined}
                  target={productWhatsAppHref ? '_blank' : undefined}
                  rel="noopener noreferrer"
                  aria-disabled={!productWhatsAppHref}
                  onClick={(event) => {
                    if (productWhatsAppHref) return;
                    event.preventDefault();
                    showWhatsAppUnavailableMessage();
                  }}
                  className={`flex h-12 flex-1 min-w-0 items-center justify-center gap-1.5 rounded-xl border px-2 text-[11px] font-bold uppercase tracking-[0.04em] transition-all duration-300 active:scale-[0.98] ${
                    productWhatsAppHref
                      ? 'cursor-pointer border-[#0a261d] bg-transparent text-[#0a261d] hover:bg-[#D4AF37] hover:border-[#D4AF37] hover:text-[#0a261d]'
                      : 'cursor-not-allowed border-stone-200 bg-stone-100 text-stone-400'
                  }`}
                >
                  <Ruler className="h-4 w-4 shrink-0" strokeWidth={2.2} />
                  <span className="truncate">Özel Ölçü</span>
                </a>
              </div>

              {/* sm+: Sepete Ekle + Özel Ölçü kompakt, Favori kare */}
              <div className="hidden grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)_auto] gap-3 sm:grid md:max-w-[480px]">
                <button
                  type="button"
                  onClick={() => {
                    addToCart(product, commitQuantityInput());
                  }}
                  className="flex h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-[#0a261d] bg-[#0a261d] px-3 text-sm font-bold uppercase tracking-[0.06em] text-white shadow-lg shadow-[#0a261d]/15 transition-all duration-300 hover:-translate-y-0.5 hover:border-[#D4AF37] hover:bg-[#D4AF37] hover:text-stone-950 hover:shadow-[#D4AF37]/25 active:scale-[0.98]"
                >
                  <ShoppingCart className="h-5 w-5 shrink-0" strokeWidth={2.2} />
                  <span>Sepete Ekle</span>
                </button>
                <a
                  href={productWhatsAppHref ?? undefined}
                  target={productWhatsAppHref ? '_blank' : undefined}
                  rel="noopener noreferrer"
                  aria-disabled={!productWhatsAppHref}
                  onClick={(event) => {
                    if (productWhatsAppHref) return;
                    event.preventDefault();
                    showWhatsAppUnavailableMessage();
                  }}
                  className={`flex h-12 w-full items-center justify-center gap-2 rounded-xl border px-3 text-sm font-bold uppercase tracking-[0.06em] transition-all duration-300 active:scale-[0.98] ${
                    productWhatsAppHref
                      ? 'cursor-pointer border-[#0a261d] bg-transparent text-[#0a261d] hover:-translate-y-0.5 hover:border-[#D4AF37] hover:bg-[#D4AF37] hover:text-[#0a261d] hover:shadow-lg hover:shadow-[#D4AF37]/25'
                      : 'cursor-not-allowed border-stone-200 bg-stone-100 text-stone-500'
                  }`}
                >
                  <Ruler className="h-5 w-5 shrink-0" strokeWidth={2.2} />
                  <span>Özel Ölçü</span>
                </a>
                <button
                  type="button"
                  onClick={() => toggleFavorite(product.id)}
                  className={`flex h-12 w-12 shrink-0 cursor-pointer items-center justify-center rounded-xl border transition-all duration-300 active:scale-[0.96] ${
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

            <p className="mt-3 text-center text-[11px] leading-5 text-stone-400 sm:text-left md:mt-4 md:text-xs">
              Farklı ebat ve ağaç türü talepleriniz için WhatsApp'tan iletişime geçebilirsiniz.
            </p>
          </div>
        </div>

        {/* Video Section - Tam Genişlik (Container İçi) */}
        {product.youtubeUrl && (!product.youtubePosition || product.youtubePosition === 'description') && extractYoutubeId(product.youtubeUrl) && (
          <section className="mb-8 w-full md:mb-8 lg:mb-8">
            <div className="h-[220px] w-full overflow-hidden rounded-2xl border border-stone-100 bg-black shadow-xl md:h-[350px] md:rounded-3xl lg:h-[400px]">
              <LiteYouTube
                videoId={extractYoutubeId(product.youtubeUrl)!}
                className="w-full h-full"
              />
            </div>
          </section>
        )}

        {/* Detailed Info Sections */}
        <div className="grid grid-cols-1 gap-3 border-t border-stone-200 pt-5 md:grid-cols-2 md:gap-4 md:pt-6 lg:gap-4 lg:pt-6">
          
          {/* Features */}
          <div
            className="rounded-2xl border border-stone-100 bg-white p-4 shadow-sm md:p-5"
          >
            <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-[#D4AF37]/10">
              <ShieldCheck className="h-5 w-5 text-[#D4AF37]" />
            </div>
            <h3 className="mb-3 font-sans text-lg font-normal text-stone-950 md:text-xl">Kalite ve Dayanıklılık</h3>
            <ul className="space-y-2.5">
              <li className="flex items-start gap-3">
                <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#D4AF37]" />
                <span className="text-sm leading-6 text-stone-600"><strong>2 kat boya</strong> uygulaması ile ahşabın nefes alması kesilmeden renklendirilir.</span>
              </li>
              <li className="flex items-start gap-3">
                <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#D4AF37]" />
                <span className="text-sm leading-6 text-stone-600">Dış etkenlere karşı <strong>1 kat koruyucu vernik</strong> uygulanır.</span>
              </li>
              <li className="flex items-start gap-3">
                <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#D4AF37]" />
                <span className="text-sm leading-6 text-stone-600">İç yapısında toprağa ve neme karşı koruyan <strong>membran destekli yapı</strong> kullanılır.</span>
              </li>
              <li className="flex items-start gap-3">
                <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#D4AF37]" />
                <span className="text-sm leading-6 text-stone-600">Dış mekan, <strong>suya ve hava koşullarına (güneş/yağmur) dayanıklıdır.</strong></span>
              </li>
            </ul>
          </div>

          {/* Delivery & Process */}
          <div
            className="rounded-2xl border border-stone-100 bg-white p-4 shadow-sm md:p-5"
          >
            <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-[#0a261d]/5">
              <Truck className="h-5 w-5 text-[#0a261d]" />
            </div>
            <h3 className="mb-3 font-sans text-lg font-normal text-stone-950 md:text-xl">Teslimat ve Üretim Süreci</h3>
            <ul className="space-y-2.5">
              <li className="flex items-start gap-3">
                <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#0a261d]" />
                <span className="text-sm leading-6 text-stone-600"><strong>Türkiye'nin her yerine kargo</strong> imkanı bulunmaktadır. Güvenli ambalajlama ile sorunsuz teslimat sağlanır.</span>
              </li>
              <li className="flex items-start gap-3">
                <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#0a261d]" />
                <span className="text-sm leading-6 text-stone-600">Stoklu değil, tamamen size özel <strong>sipariş üzerine el işçiliğiyle üretim</strong> yapılır.</span>
              </li>
              <li className="flex items-start gap-3">
                <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#0a261d]" />
                <span className="text-sm leading-6 text-stone-600">Ortalama üretim ve <strong>teslim süresi 3 ila 7 iş günüdür.</strong></span>
              </li>
              <li className="flex items-start gap-3">
                <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#0a261d]" />
                <span className="text-sm leading-6 text-stone-600">Özel ölçü taleplerinde termin süresi değişiklik gösterebileceğinden müşteri ile önceden teyit edilir.</span>
              </li>
            </ul>
          </div>

        </div>
        
        <ProductDetailSimilarProducts
          products={similarProducts}
          currentProductId={product.id}
          addToCart={addToCart}
          favorites={favorites}
          toggleFavorite={toggleFavorite}
        />

      </div>
    </div>
  );
});

export default ProductDetail;

