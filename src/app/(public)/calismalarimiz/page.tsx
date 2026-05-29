import type { Metadata } from 'next';
import { canonicalUrl } from '@/src/utils/seo';
import { seoToMetadata } from '../../_lib/seoToMetadata';
import PortfolioClient from './PortfolioClient';

const seoDescription = 'Müşterilerimizin alanlarına özel olarak ürettiğimiz ahşap saksı, bahçe çiti ve dekorasyon projelerimizden seçilmiş portfolyo örnekleri.';
const seoCanonicalUrl = canonicalUrl('/calismalarimiz');

export const metadata: Metadata = seoToMetadata({
  title: 'Çalışmalarımız | İlen Design',
  description: seoDescription,
  canonical: seoCanonicalUrl,
  ogTitle: 'Çalışmalarımız | İlen Design',
  ogDescription: seoDescription,
  ogUrl: seoCanonicalUrl,
});

export default function PortfolioPage() {
  return <PortfolioClient />;
}
