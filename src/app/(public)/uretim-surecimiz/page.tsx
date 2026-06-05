import type { Metadata } from 'next';
import { canonicalUrl } from '@/src/utils/seo';
import { seoToMetadata } from '../../_lib/seoToMetadata';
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
      <HeroImagePreload imageBase="/header-bg-1" />
      <ProductionProcessClient />
    </>
  );
}
