import type { CSSProperties } from 'react';
import { resizeImageUrl } from './imageResizing';

export interface VariantConfig {
  width: number;
  suffix: string;
  quality?: number;
}

export type ImageVariantFormat = 'avif' | 'webp';

export interface ResponsiveImageVariant {
  width: number;
  url: string;
  format?: ImageVariantFormat;
}

// Urun detay ANA gorseli icin sizes. Hem galeri <img>/<source> (sizesOverride)
// hem de SSG <head> preload (imagesizes) TAM AYNI degeri kullanmali; aksi halde
// tarayici preload edilen varyantla gercekte secilen varyanti FARKLI hesaplar ve
// preload ya bosa gider ya da yanlis (cogu zaman daha buyuk) dosyayi indirir.
//
// PERF (mobil LCP): Onceki mobil deger `min(440px, 100vw-32px)` (~358px) retina'da
// ~716px isteyip 600w (~146KB, eski kalite) varyanti SECTIRIYORDU -> yavas 4G'de
// LCP gorseli gec geliyordu. Mobil hedef 300px'e cekildi: 1x'te 300w (~48KB), retina'da
// en fazla 600w (yeni dusuk kalite ile ~50-70KB). Gozle fark cok az, indirme cok daha
// hizli. Tablet/masaustu degerleri korundu (orada bant genisligi sorun degil).
export const PRODUCT_DETAIL_MAIN_IMAGE_SIZES =
  '(max-width: 640px) 300px, (max-width: 768px) 520px, (max-width: 1280px) 46vw, 560px';

export const SPLIT_BANNER_IMAGE_SIZES = '(max-width: 768px) 100vw, (max-width: 1280px) 50vw, 624px';
export const THIRD_BANNER_IMAGE_SIZES = '(max-width: 768px) 100vw, (max-width: 1280px) 33vw, 416px';
export const TWO_THIRDS_BANNER_IMAGE_SIZES = '(max-width: 768px) 100vw, (max-width: 1280px) 67vw, 840px';
// PERF (mobil hero LCP): mobil slot onceden 400px idi; DPR carpani ile tarayici
// 400x2.6 ~= 1050px hesaplayip 1200w varyanti (128KB) seciyordu. 260px slot ile
// DPR 2-3 arasi TUM yaygin telefonlar 800w'ye (75KB, -%41) duser; 412 CSS px'te
// 800px kaynak ~2x yogunluk = fotograf hero'da gozle fark edilmez (urun detayinda
// ayni yaklasim: PRODUCT_DETAIL_MAIN_IMAGE_SIZES mobil 300px). Preload imagesizes
// ve <img> sizes AYNI sabitten okur -> ikisi senkron kalir.
export const FULL_BANNER_IMAGE_SIZES = '(max-width: 768px) 260px, (max-width: 1280px) 800px, 1200px';
export const DEFAULT_BANNER_IMAGE_SIZES = '(max-width: 768px) 100vw, (max-width: 1280px) 67vw, 1200px';

export const getBannerImageSizes = (width?: string) => {
  if (width === '1/2') {
    return SPLIT_BANNER_IMAGE_SIZES;
  }
  if (width === '1/3') {
    return THIRD_BANNER_IMAGE_SIZES;
  }
  if (width === '2/3') {
    return TWO_THIRDS_BANNER_IMAGE_SIZES;
  }
  if (width === 'full') {
    return FULL_BANNER_IMAGE_SIZES;
  }
  return DEFAULT_BANNER_IMAGE_SIZES;
};

// KALITE NOTU (kullanici istegi: ORTA deger): Banner/hero/icerik WebP
// kaliteleri 0.84-0.88 idi — gozle secilemeyecek kadar yuksek ve dosyalar
// gereksiz buyuktu (depolama + yavas baglantida LCP). 0.78-0.80 bandina
// cekildi: fotografik icerikte gorsel fark pratikte yok, dosya ~%25-35 kuculur.
// (AVIF varyantlari zaten imageUpload.ts'teki AVIF_QUALITY_CAP=0.65 ile ayri
// sinirlanir; bu degerler WebP encode'una uygulanir. Yalnizca YENI upload'lari
// etkiler; mevcut gorseller Cloudflare resize katmaninda kuculur.)
export const BANNER_VARIANTS: VariantConfig[] = [
  { width: 400, suffix: '400w', quality: 0.78 },
  { width: 800, suffix: '800w', quality: 0.78 },
  { width: 1200, suffix: '1200w', quality: 0.8 },
  { width: 1600, suffix: '1600w', quality: 0.8 },
];

export const HERO_BANNER_VARIANTS: VariantConfig[] = [
  { width: 400, suffix: '400w', quality: 0.78 },
  { width: 800, suffix: '800w', quality: 0.78 },
  { width: 1200, suffix: '1200w', quality: 0.8 },
  { width: 1600, suffix: '1600w', quality: 0.8 },
];

export const CONTENT_IMAGE_VARIANTS: VariantConfig[] = [
  { width: 400, suffix: '400w', quality: 0.78 },
  { width: 800, suffix: '800w', quality: 0.8 },
  { width: 1200, suffix: '1200w', quality: 0.8 },
  { width: 1600, suffix: '1600w', quality: 0.8 },
];

// Urun gorselleri: kart (kucuk genislikler) + detay sayfasi (orta) + fullscreen/zoom
// (en buyuk) icin varyantlar. Kaynak gorsel daha kucukse o genislik atlanir
// (upload akisi kaynak genislikten buyuk varyanti atlar) - gereksiz upsample yok.
//
// PERF (gorsel boyutu): Onceki set kalite 0.88-0.90 ile cok agir dosyalar
// uretiyordu (600w AVIF ~146KB) -> mobil/yavas baglantida LCP gorseli gec
// geliyordu. AVIF, WebP'den cok daha verimli oldugu icin bu kaliteler gereksiz
// yuksekti. Kaliteler dengeli seviyeye cekildi (AVIF tavani AVIF_QUALITY_CAP ile
// ayrica sinirli) -> ~600w AVIF ~50-70KB'a iner, gozle fark edilmez. Ayrica mobil
// LCP icin 400w varyanti eklendi (300w ile 600w arasi bosluk; mobilde ideal hedef).
// NOT: Bu degerler UPLOAD aninda kullanilir -> yalnizca YENI yuklenen/yeniden
// kaydedilen urunlere uygulanir; mevcut gorseller eski boyutta kalir.
// ORTA bant: kucuk boylar 0.68-0.7 (kart/listede zaten kucuk gorunur), buyuk
// boylar 0.65-0.66'ya YUKSELTILDI (eski 0.6-0.62, fullscreen/zoom'da detayli
// ahsap dokusunda yumusama riski tasiyordu). Dosya buyumesi marjinal.
export const PRODUCT_VARIANTS: VariantConfig[] = [
  { width: 300, suffix: '300w', quality: 0.7 },
  { width: 400, suffix: '400w', quality: 0.68 },
  { width: 600, suffix: '600w', quality: 0.68 },
  { width: 900, suffix: '900w', quality: 0.66 },
  { width: 1200, suffix: '1200w', quality: 0.65 },
  { width: 1600, suffix: '1600w', quality: 0.65 },
];

export const getResponsiveImageProps = (
  url: string,
  type: 'banner' | 'product',
  className?: string,
  style?: CSSProperties,
  variants?: ResponsiveImageVariant[],
  sizesOverride?: string,
  resize?: boolean
) => {
  if (!url) return {};

  const srcSet = buildImageSrcSet(variants, undefined, resize);
  const smallestWebp = getSmallestImageVariantUrl(variants);
  const fallbackSrc = resize && smallestWebp
    ? resizeImageUrl(smallestWebp, { format: 'auto' })
    : (smallestWebp || url);

  return {
    src: fallbackSrc,
    ...(srcSet ? {
      srcSet,
      sizes: sizesOverride || (type === 'banner' ? getBannerImageSizes() : '(max-width: 768px) 45vw, 250px'),
    } : {}),
    loading: 'lazy' as const,
    decoding: 'async' as const,
    style: { aspectRatio: type === 'banner' ? '16/9' : '1/1', ...style },
    className,
  };
};

export const getImageVariantFormat = (variant: ResponsiveImageVariant): ImageVariantFormat | undefined => {
  if (variant.format === 'avif' || variant.format === 'webp') return variant.format;
  const url = variant.url.split(/[?#]/, 1)[0]?.toLowerCase() || '';
  if (url.endsWith('.avif')) return 'avif';
  if (url.endsWith('.webp')) return 'webp';
  return undefined;
};

export const getSmallestImageVariantUrl = (variants?: ResponsiveImageVariant[]) => {
  if (!variants?.length) return undefined;
  return variants
    .filter((variant) => variant.url && variant.width > 0 && getImageVariantFormat(variant) !== 'avif')
    .sort((a, b) => a.width - b.width)[0]?.url;
};

export const buildImageSrcSet = (
  variants?: ResponsiveImageVariant[],
  format?: ImageVariantFormat,
  // Cloudflare Image Resizing ile sarmala (mevcut buyuk AVIF/WebP'leri on-the-fly
  // kucult). Kaynak DAIMA WebP varyanttir (AVIF input desteklenmez); cikti format
  // tarayiciya gore (auto) -> AVIF destekli tarayici yine AVIF alir ama ~%75 kucuk.
  resize?: boolean
) => {
  if (!variants?.length) return undefined;
  // resize modunda kaynak HER ZAMAN WebP olmali (AVIF input -> Cloudflare HTTP 415).
  const sourceFormatFilter: ImageVariantFormat | undefined = resize ? 'webp' : format;
  const uniqueVariants = variants
    .filter((variant) => {
      if (!variant.url || variant.width <= 0) return false;
      const variantFormat = getImageVariantFormat(variant);
      return sourceFormatFilter ? variantFormat === sourceFormatFilter : variantFormat !== 'avif';
    })
    .sort((a, b) => a.width - b.width)
    .filter((variant, index, all) => all.findIndex(item => (
      item.width === variant.width && getImageVariantFormat(item) === getImageVariantFormat(variant)
    )) === index);

  if (uniqueVariants.length === 0) return undefined;
  return uniqueVariants
    .map((variant) => {
      const url = resize
        ? resizeImageUrl(variant.url, { width: variant.width, format: 'auto' })
        : variant.url;
      return `${url} ${variant.width}w`;
    })
    .join(', ');
};

export const getResponsiveImageSourceProps = (
  variants: ResponsiveImageVariant[] | undefined,
  sizes: string | undefined,
  format: ImageVariantFormat,
  // resize modunda: WebP kaynaktan Cloudflare Image Resizing ile sarmalanmis srcset
  // uret. Cikti `format=auto` (tarayiciya gore AVIF/WebP). `type` attribute'u VERILMEZ
  // cunku gercek cikti tipi Cloudflare'in Accept-bazli karari (avif veya webp); sabit
  // type yazmak yaniltici olur ve <picture> secimini bozabilir.
  resize?: boolean
) => {
  if (resize) {
    // Tek source: WebP varyantlardan resize edilmis (auto cikti). AVIF/WebP ayrimi
    // Cloudflare tarafinda Accept header'i ile yapilir -> ayri AVIF source gereksiz.
    const srcSet = buildImageSrcSet(variants, 'webp', true);
    return srcSet ? { srcSet, sizes } : null;
  }
  const srcSet = buildImageSrcSet(variants, format);
  return srcSet ? { type: `image/${format}`, srcSet, sizes } : null;
};
