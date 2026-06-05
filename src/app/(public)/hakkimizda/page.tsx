import type { Metadata } from 'next';
import { canonicalUrl } from '@/src/utils/seo';
import { seoToMetadata } from '../../_lib/seoToMetadata';
import HeroImagePreload from '../../_lib/HeroImagePreload';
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
  return (
    <>
      <HeroImagePreload imageBase="/header-bg-1" />
      <AboutClient />
    </>
  );
}
