import type { Metadata } from 'next';
import { getAllProducts } from '../../_lib/productSnapshot';
import SearchClient from './SearchClient';

// SEO: Ic-arama sonuc sayfasi. Google ic-arama URL'lerinin (/arama?q=...)
// indekslenmesini ONERMEZ (sonsuz kombinasyon + ince/duplicate icerik). Bu yuzden
// robots=noindex; ama follow ile linkler taranabilir. SearchAction (Sitelinks
// Searchbox, seo.ts WEB_SITE_SCHEMA) hedefi yine bu sayfadir ve tam islevseldir.
export const metadata: Metadata = {
  title: 'Ürün Arama',
  description: 'İlen Design ahşap saksı, bahçe çiti ve dış mekan tasarımları arasında ürün arayın.',
  robots: { index: false, follow: true },
};

export default function SearchPage() {
  // Tum urunler build-time snapshot'tan (Firestore'a gitmeden). Client tarafi
  // ?q= ile filtreler. Snapshot zaten yalnizca aktif urunleri icerir.
  const products = getAllProducts();
  return <SearchClient products={products} />;
}
