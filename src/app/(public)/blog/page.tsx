import type { Metadata } from 'next';
import { canonicalUrl } from '@/src/utils/seo';
import { seoToMetadata } from '../../_lib/seoToMetadata';
import BlogClient from './BlogClient';

const seoDescription = 'Ahşap saksı seçimi, bahçe çiti bakımı, dış mekan ahşap tasarımları ve daha fazlası — İlen Design rehber yazıları.';
const seoCanonicalUrl = canonicalUrl('/blog');

export const metadata: Metadata = seoToMetadata({
  title: 'Blog | İlen Design',
  description: seoDescription,
  canonical: seoCanonicalUrl,
  ogTitle: 'Blog | İlen Design',
  ogDescription: seoDescription,
  ogUrl: seoCanonicalUrl,
});

export default function BlogPage() {
  return <BlogClient />;
}
