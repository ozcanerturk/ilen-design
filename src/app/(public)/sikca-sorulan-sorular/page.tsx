import type { Metadata } from 'next';
import { buildFaqPageSchema, canonicalUrl } from '@/src/utils/seo';
import { seoToMetadata } from '../../_lib/seoToMetadata';
import StructuredData from '../../_lib/StructuredData';
import { getSnapshotFaqs } from '../../_lib/contentSnapshot';
import HeroImagePreload from '../../_lib/HeroImagePreload';
import FaqsClient from './FaqsClient';

const seoDescription = 'İlen Design ürünleri, özel ölçü üretim, teslimat ve bakım süreci hakkında sıkça sorulan soruların yanıtlarını inceleyin.';
const seoCanonicalUrl = canonicalUrl('/sikca-sorulan-sorular');

export const metadata: Metadata = seoToMetadata({
  title: 'Sıkça Sorulan Sorular',
  description: seoDescription,
  canonical: seoCanonicalUrl,
  ogTitle: 'Sıkça Sorulan Sorular - İlen Design',
  ogDescription: seoDescription,
  ogUrl: seoCanonicalUrl,
});

// SSR: SSS'ler build snapshot'tan server'da okunur; FaqsClient'a initialFaqs
// ile gecilir (interaktif bilesen artik SSR ediliyor -> sorular/cevaplar ham
// HTML'de). FAQPage JSON-LD'yi de server'da basariz: legacy Faqs icindeki
// <Seo> Next altinda (data-next) no-op oldugu icin yapisal veriyi buradan
// vermezsek HTML'de hic olmazdi.
export default function FaqsPage() {
  const faqs = getSnapshotFaqs();
  const faqSchema = faqs && faqs.length > 0
    ? buildFaqPageSchema('Sıkça Sorulan Sorular - İlen Design', seoDescription, '/sikca-sorulan-sorular', faqs)
    : null;

  return (
    <>
      <HeroImagePreload imageBase="/header-bg-2" />
      {faqSchema && <StructuredData data={faqSchema} />}
      <FaqsClient initialFaqs={faqs} />
    </>
  );
}
