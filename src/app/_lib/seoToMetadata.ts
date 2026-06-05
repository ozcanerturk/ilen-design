import type { Metadata } from 'next';

// Eski <Seo> komponentinin prop arayuzunu Next.js Metadata API'sine cevirir.
// JSON-LD structured data Next metadata'sinda yok; ayri yardimci ile yaziriz.

export interface SeoMetadataInput {
  title: string;
  description?: string;
  canonical?: string;
  robots?: string;
  ogTitle?: string;
  ogDescription?: string;
  ogImage?: string;
  ogImageAlt?: string;
  // OG gorseli boyut/tip ipuclari. Kazima yapan platformlar (WhatsApp, Facebook,
  // iMessage) bu etiketler varken gorseli ONCE indirip olcmek zorunda kalmadan
  // onizler -> paylasim kartinda resim daha guvenilir/hizli cikar. Boyut kesin
  // bilinmiyorsa atlanir; type her zaman guvenli (gorsel uzantisindan).
  ogImageWidth?: number;
  ogImageHeight?: number;
  ogImageType?: string;
  ogType?: string;
  ogLocale?: string;
  ogSiteName?: string;
  ogUrl?: string;
  twitterCard?: 'summary' | 'summary_large_image' | 'app' | 'player';
  twitterTitle?: string;
  twitterDescription?: string;
  twitterImage?: string;
  twitterImageAlt?: string;
}

const parseRobots = (value?: string): Metadata['robots'] | undefined => {
  if (!value) return undefined;
  const tokens = value.split(',').map((t) => t.trim().toLowerCase());
  return {
    index: !tokens.includes('noindex'),
    follow: !tokens.includes('nofollow'),
  };
};

export function seoToMetadata(input: SeoMetadataInput): Metadata {
  const ogImageAbsolute = input.ogImage
    ? {
        url: input.ogImage,
        alt: input.ogImageAlt,
        ...(input.ogImageWidth ? { width: input.ogImageWidth } : {}),
        ...(input.ogImageHeight ? { height: input.ogImageHeight } : {}),
        ...(input.ogImageType ? { type: input.ogImageType } : {}),
      }
    : undefined;

  const twitterImageAbsolute = input.twitterImage
    ? { url: input.twitterImage, alt: input.twitterImageAlt }
    : undefined;

  return {
    title: input.title,
    description: input.description,
    alternates: input.canonical ? { canonical: input.canonical } : undefined,
    robots: parseRobots(input.robots),
    openGraph: {
      title: input.ogTitle ?? input.title,
      description: input.ogDescription ?? input.description,
      url: input.ogUrl ?? input.canonical,
      siteName: input.ogSiteName ?? 'İlen Design',
      locale: input.ogLocale ?? 'tr_TR',
      type: (input.ogType as 'website' | 'article' | undefined) ?? 'website',
      images: ogImageAbsolute ? [ogImageAbsolute] : undefined,
    },
    twitter: {
      card: input.twitterCard ?? 'summary_large_image',
      title: input.twitterTitle ?? input.ogTitle ?? input.title,
      description: input.twitterDescription ?? input.ogDescription ?? input.description,
      images: twitterImageAbsolute ? [twitterImageAbsolute] : undefined,
    },
  };
}

// JSON-LD structured data icin minimal render component:
// <StructuredData data={[schema1, schema2]} />
// Server component oldugu icin SSG icinde dogrudan kullanilabilir.
export type StructuredDataItem = Record<string, unknown>;
