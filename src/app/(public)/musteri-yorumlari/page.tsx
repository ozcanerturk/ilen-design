import type { Metadata } from 'next';
import { canonicalUrl } from '@/src/utils/seo';
import { seoToMetadata } from '../../_lib/seoToMetadata';
import TestimonialsClient from './TestimonialsClient';

const seoDescription = 'İlen Design müşterilerinin ahşap saksı, bahçe çiti ve özel dış mekan tasarımları hakkındaki yorumlarını inceleyin.';
const seoCanonicalUrl = canonicalUrl('/musteri-yorumlari');

export const metadata: Metadata = seoToMetadata({
  title: 'Müşteri Yorumları | İlen Design',
  description: seoDescription,
  canonical: seoCanonicalUrl,
  ogTitle: 'Müşteri Yorumları | İlen Design',
  ogDescription: seoDescription,
  ogUrl: seoCanonicalUrl,
});

export default function TestimonialsPage() {
  return <TestimonialsClient />;
}
