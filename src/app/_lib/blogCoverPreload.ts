// Blog kapak gorseli (LCP) icin server-side preload helper.
//
// PERF: Blog makale + blog index "one cikan" kapaklari eager + fetchpriority=high
// render ediliyordu ama <head>'de preload HINT'i yoktu; tarayici gorseli ancak
// HTML'i o noktaya kadar parse edince kesfediyordu. Bu helper, kapagin AVIF
// varyantlarindan responsive <link rel=preload as=image> uretir.
//
// NEDEN YALNIZCA AVIF: Kapak <picture> ile AVIF + WebP source iceriyor; AVIF
// destekleyen tarayici AVIF varyantini secer -> preload BIREBIR ayni URL'i
// indirir. type="image/avif" sayesinde AVIF desteklemeyen tarayici preload'u
// SESSIZCE atlar (cifte indirme riski yok); o tarayicilar picture'dan WebP'yi
// normal akista alir.
//
// KRITIK: imageSizes, ilgili <img>'in sizes'i ile TAM AYNI olmali; asagidaki
// sabitler hem burada hem BlogArticle/BlogIndex render'inda kullanilir.
import {
  buildImageSrcSet,
  getImageVariantFormat,
  type ResponsiveImageVariant,
} from '@/src/utils/imageVariants';

// Makale sayfasi kapagi: max-w-4xl kolon (~896px), 900px tavan guvenli.
export const BLOG_ARTICLE_COVER_SIZES = '(max-width: 1023px) 100vw, 900px';
// Blog index "one cikan" karti: hero bandinin uzerine tasan SPLIT kart
// (BlogIndex.tsx, md:grid-cols-5'in 3 kolonu gorsel). md-lg arasi ~%60
// genislik; lg+ icin 0.6 x (1152 - 64 padding) ~ 653px -> 660px tavan.
export const BLOG_FEATURED_COVER_SIZES =
  '(max-width: 767px) 100vw, (max-width: 1023px) 60vw, 660px';

interface BlogCoverLike {
  coverImageUrl?: string;
  coverImageVariants?: ResponsiveImageVariant[];
}

export interface BlogCoverPreload {
  href: string;
  imageSrcSet?: string;
  imageSizes?: string;
  type?: string;
}

export function getBlogCoverPreload(
  post: BlogCoverLike | null | undefined,
  sizes: string
): BlogCoverPreload | null {
  if (!post?.coverImageUrl) return null;

  const avifSrcSet = buildImageSrcSet(post.coverImageVariants, 'avif');
  if (avifSrcSet) {
    // href, srcset'in en kucuk uyesi ile ayni olmali ki tarayici preload'u
    // dogru srcset adayina eslestirsin.
    const smallest = [...(post.coverImageVariants || [])]
      .filter((v) => v.url && v.width > 0 && getImageVariantFormat(v) === 'avif')
      .sort((a, b) => a.width - b.width)[0];
    return {
      href: smallest?.url || post.coverImageUrl,
      imageSrcSet: avifSrcSet,
      imageSizes: sizes,
      type: 'image/avif',
    };
  }

  // AVIF varyanti yok (eski kapaklar): duz kapak URL'ini preload et.
  return { href: post.coverImageUrl };
}
