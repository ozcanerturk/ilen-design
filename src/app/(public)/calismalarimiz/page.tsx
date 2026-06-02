import type { Metadata } from 'next';
import { canonicalUrl } from '@/src/utils/seo';
import { seoToMetadata } from '../../_lib/seoToMetadata';
import { getPortfolioItems } from '../../_lib/productSnapshot';
import PortfolioFirstRowSSR from '../../_lib/PortfolioFirstRowSSR';
import PortfolioClient from './PortfolioClient';
import {
  PortfolioInteractiveReadyProvider,
  StaticPortfolioGate,
} from './PortfolioInteractiveReadyContext';

const seoDescription = 'Müşterilerimizin alanlarına özel olarak ürettiğimiz ahşap saksı, bahçe çiti ve dekorasyon projelerimizden seçilmiş portfolyo örnekleri.';
const seoCanonicalUrl = canonicalUrl('/calismalarimiz');

export const metadata: Metadata = seoToMetadata({
  title: 'Çalışmalarımız',
  description: seoDescription,
  canonical: seoCanonicalUrl,
  ogTitle: 'Çalışmalarımız - İlen Design',
  ogDescription: seoDescription,
  ogUrl: seoCanonicalUrl,
});

// SSR: portfolyo ilk-ekrani (ilk 4 proje) build sirasinda bundle'a gomulu
// homepage-snapshot.json'dan senkron uretilir (getPortfolioItems). Eski akis
// ssr:false + client fetch idi -> bos HTML + spinner, cold cache'te yavas.
// urunler/page.tsx ile ayni kalip: statik ilk-ekran (gate) gosterilir,
// interaktif liste (PortfolioClient) mount olunca devralir (CLS'siz takas).
export default function PortfolioPage() {
  const portfolioItems = getPortfolioItems();

  return (
    <PortfolioInteractiveReadyProvider>
      {/* Statik ilk-ekran: interaktif liste JS inip mount olana kadar gercek
          ilk 4 projeyi (gorsel + ad + lokasyon/yil) gosterir. Mount sonrasi gizlenir. */}
      <StaticPortfolioGate>
        <PortfolioFirstRowSSR items={portfolioItems} />
      </StaticPortfolioGate>

      {/* Interaktif liste (modal, hover galeri). Mount olunca gate kapanir. */}
      <PortfolioClient />

      {/* SEO blogu: Googlebot JS calistirmadan da projeleri/ic icerigi HTML
          body'sinde gorsun diye. Gorsel olarak gizli (sr-only). */}
      <div className="sr-only">
        <h2>Portfolyo</h2>
        <p>{seoDescription}</p>
        {portfolioItems.length > 0 && (
          <ul>
            {portfolioItems.map((item) => (
              <li key={item.id}>
                {item.projectName && <span>{item.projectName}</span>}
                {item.category && <span>{item.category}</span>}
                {item.location && <span>{item.location}</span>}
                {item.year && <span>{item.year}</span>}
                {item.description && <span>{item.description}</span>}
              </li>
            ))}
          </ul>
        )}
      </div>
    </PortfolioInteractiveReadyProvider>
  );
}
