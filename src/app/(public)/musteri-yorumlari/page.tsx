import type { Metadata } from 'next';
import { canonicalUrl } from '@/src/utils/seo';
import { seoToMetadata } from '../../_lib/seoToMetadata';
import { getSnapshotTestimonials } from '../../_lib/contentSnapshot';
import HeroImagePreload from '../../_lib/HeroImagePreload';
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
// kartlari ham HTML'de). NOT: Review/AggregateRating JSON-LD bilerek
// basilmiyor; sayfa normal bir icerik sayfasi olarak kaliyor, Google'a review
// rich-result sinyali verilmiyor (itemReviewed gecersizlik hatasini onler).
export default function TestimonialsPage() {
  const testimonials = getSnapshotTestimonials();

  return (
    <>
      <HeroImagePreload imageBase="/header-bg-2" />
      <TestimonialsClient initialTestimonials={testimonials} />
    </>
  );
}
