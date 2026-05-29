import type { Metadata } from 'next';
import { canonicalUrl } from '@/src/utils/seo';
import { seoToMetadata } from '../../_lib/seoToMetadata';
import FaqsClient from './FaqsClient';

const seoDescription = 'İlen Design ürünleri, özel ölçü üretim, teslimat ve bakım süreci hakkında sıkça sorulan soruların yanıtlarını inceleyin.';
const seoCanonicalUrl = canonicalUrl('/sikca-sorulan-sorular');

export const metadata: Metadata = seoToMetadata({
  title: 'Sıkça Sorulan Sorular | İlen Design',
  description: seoDescription,
  canonical: seoCanonicalUrl,
  ogTitle: 'Sıkça Sorulan Sorular | İlen Design',
  ogDescription: seoDescription,
  ogUrl: seoCanonicalUrl,
});

export default function FaqsPage() {
  return <FaqsClient />;
}
