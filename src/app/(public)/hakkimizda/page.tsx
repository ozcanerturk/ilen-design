import type { Metadata } from 'next';
import { canonicalUrl } from '@/src/utils/seo';
import { seoToMetadata } from '../../_lib/seoToMetadata';
import HeroImagePreload from '../../_lib/HeroImagePreload';
import { getAboutImages } from '../../_lib/productSnapshot';
import type { PublicAboutImage } from '@/src/services/publicContentQueries';
import AboutClient from './AboutClient';

const seoDescription = 'İlen Design, el işçiliği ahşap saksı, bahçe çiti ve dış mekan tasarımlarında doğal malzeme, dayanıklılık ve özel ölçü üretimi bir araya getirir.';
const seoCanonicalUrl = canonicalUrl('/hakkimizda');

export const metadata: Metadata = seoToMetadata({
  title: 'Hakkımızda',
  description: seoDescription,
  canonical: seoCanonicalUrl,
  ogTitle: 'Hakkımızda - İlen Design',
  ogDescription: seoDescription,
  ogUrl: seoCanonicalUrl,
});

export default function AboutPage() {
  // About gorselleri SERVER'da snapshot'tan okunur ve prop gecirilir; katalog
  // JSON'u client bundle'ina girmez (bkz. About.tsx).
  const initialImages = getAboutImages() as PublicAboutImage[];
  return (
    <>
      <HeroImagePreload imageBase="/header-bg-1" />
      <AboutClient initialImages={initialImages} />
    </>
  );
}
