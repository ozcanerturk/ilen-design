import type { Metadata } from 'next';
import { buildTestimonialsCollectionSchema, canonicalUrl } from '@/src/utils/seo';
import { seoToMetadata } from '../../_lib/seoToMetadata';
import StructuredData from '../../_lib/StructuredData';
import { getSnapshotTestimonials } from '../../_lib/contentSnapshot';
import TestimonialsClient from './TestimonialsClient';

const seoDescription = 'İlen Design müşterilerinin ahşap saksı, bahçe çiti ve özel dış mekan tasarımları hakkındaki yorumlarını inceleyin.';
const seoCanonicalUrl = canonicalUrl('/musteri-yorumlari');

export const metadata: Metadata = seoToMetadata({
  title: 'Müşteri Yorumları',
  description: seoDescription,
  canonical: seoCanonicalUrl,
  ogTitle: 'Müşteri Yorumları - İlen Design',
  ogDescription: seoDescription,
  ogUrl: seoCanonicalUrl,
});

// SSR: yorumlar build snapshot'tan server'da okunur, TestimonialsClient'a
// initialTestimonials ile gecilir (interaktif bilesen SSR ediliyor -> yorum
// kartlari ham HTML'de). Review/AggregateRating JSON-LD'yi de server'da basariz
// (legacy <Seo> Next altinda no-op).
export default function TestimonialsPage() {
  const testimonials = getSnapshotTestimonials();
  const reviewSchema = testimonials && testimonials.length > 0
    ? buildTestimonialsCollectionSchema('Müşteri Yorumları - İlen Design', seoDescription, '/musteri-yorumlari', testimonials)
    : null;

  return (
    <>
      {reviewSchema && <StructuredData data={reviewSchema} />}
      <TestimonialsClient initialTestimonials={testimonials} />
    </>
  );
}
