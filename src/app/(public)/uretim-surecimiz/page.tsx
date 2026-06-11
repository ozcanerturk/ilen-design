import type { Metadata } from 'next';
import { buildBreadcrumbSchema, buildWebPageSchema, canonicalUrl } from '@/src/utils/seo';
import { seoToMetadata } from '../../_lib/seoToMetadata';
import StructuredData from '../../_lib/StructuredData';
import HeroImagePreload from '../../_lib/HeroImagePreload';
import ProductionProcessClient from './ProductionProcessClient';

const seoDescription = 'İlen Design atolyesinde el iscligiyle uretilen ahsap saksi ve bahce citi tasarimlarinin uretim surecini, atolye fotograflari ve videosuyla yakindan kesfedin.';
const seoCanonicalUrl = canonicalUrl('/uretim-surecimiz');

export const metadata: Metadata = seoToMetadata({
  title: 'Üretim Sürecimiz',
  description: seoDescription,
  canonical: seoCanonicalUrl,
  ogTitle: 'Üretim Sürecimiz - İlen Design',
  ogDescription: seoDescription,
  ogUrl: seoCanonicalUrl,
});

export default function ProductionProcessPage() {
  return (
    <>
      {/* WebPage + Breadcrumb JSON-LD: canli denetimde bu sayfada HIC schema
          yoktu. "Gercek uretici" (E-E-A-T) sayfasi oldugu icin en azindan
          temel sayfa isaretlemesi tasimali. */}
      <StructuredData
        data={[
          buildWebPageSchema('Üretim Sürecimiz - İlen Design', seoDescription, '/uretim-surecimiz'),
          buildBreadcrumbSchema([
            { name: 'Ana Sayfa', path: '/' },
            { name: 'Üretim Sürecimiz', path: '/uretim-surecimiz' },
          ]),
        ]}
      />
      <HeroImagePreload imageBase="/header-bg-1" />
      <ProductionProcessClient />
    </>
  );
}
