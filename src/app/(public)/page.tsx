import type { Metadata } from 'next';
import { canonicalUrl } from '@/src/utils/seo';
import { seoToMetadata } from '../_lib/seoToMetadata';
import HomeClient from './HomeClient';

const seoDescription = 'Doğallığın ve tasarımın buluştuğu nokta. Yaşam alanlarınıza estetik, dayanıklılık ve doğallığı bir arada sunuyoruz. %100 el işçiliği saksı ve çit modelleri.';
const seoCanonicalUrl = canonicalUrl('/');

export const metadata: Metadata = seoToMetadata({
  title: 'Doğal ve Özgün Tasarımlı Ahşap Saksılar',
  description: seoDescription,
  canonical: seoCanonicalUrl,
  ogTitle: 'Doğal ve Özgün Tasarımlı Ahşap Saksılar',
  ogDescription: seoDescription,
  ogUrl: seoCanonicalUrl,
});

export default function HomePage() {
  return <HomeClient />;
}
