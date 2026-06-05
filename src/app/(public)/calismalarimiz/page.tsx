import type { Metadata } from 'next';
import { buildPortfolioCollectionSchema, canonicalUrl } from '@/src/utils/seo';
import StructuredData from '../../_lib/StructuredData';
import { seoToMetadata } from '../../_lib/seoToMetadata';
import { getPortfolioItems } from '../../_lib/productSnapshot';
import PortfolioFirstRowSSR from '../../_lib/PortfolioFirstRowSSR';
import HeroImagePreload from '../../_lib/HeroImagePreload';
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
  // Her portfolyo ogesi GERCEK tamamlanmis bir proje (ad + konum + yil). Bunu
  // CollectionPage + CreativeWork JSON-LD ile Google'a "deneyim" (E-E-A-T)
  // sinyali olarak bildiririz; konum+yil yerel sinyalleri de besler.
  const portfolioSchema = buildPortfolioCollectionSchema(portfolioItems);

  return (
    <PortfolioInteractiveReadyProvider>
      <HeroImagePreload imageBase="/header-bg-1" />
      <StructuredData data={portfolioSchema} />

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

      {/* GORUNUR SEO icerik blogu: portfolyo sayfasi onceden cok ince icerikliydi
          (~289 gorunur kelime). Bu blok hem kullaniciya guven verir (gercek,
          tamamlanmis projeler) hem de hedef anahtar kelime icin metin derinligi
          saglar. GERCEK projelerin oldugu bir sayfada bu, Google'a guclu bir
          E-E-A-T "deneyim" sinyalidir. */}
      <section
        className="mx-auto max-w-4xl px-4 pb-16 pt-4 sm:px-6 lg:px-8"
        aria-label="Çalışmalarımız hakkında"
      >
        <div className="rounded-2xl border border-stone-200/80 bg-white p-5 shadow-sm sm:p-7 lg:p-9">
          <h2 className="mb-4 text-lg font-semibold tracking-tight text-stone-950 sm:text-xl">
            Gerçek Projelerle Dış Mekan Ahşap Saksı Uygulamaları
          </h2>
          <div className="space-y-3 text-[14px] leading-relaxed text-stone-600 sm:text-[15px]">
            <p>
              Bu sayfadaki çalışmaların tamamı, İlen Design olarak gerçek
              müşterilerimizin mekânlarına özel olarak ürettiğimiz ve sahada
              uyguladığımız projelerdir. Kafe, restoran, dondurmacı ve işletme
              girişlerinden açık hava oturma alanlarına kadar farklı mekânlar için
              tasarladığımız dış mekan ahşap saksı, seperatörlü saksı ve özel
              ölçü çözümlerini bu portfolyoda bir araya getirdik.
            </p>
            <p>
              İstanbul’un farklı semtlerinde (Kadıköy, Kartal, Bostancı,
              Küçükyalı ve daha fazlası) hayata geçirdiğimiz her proje; ham
              ahşabın doğal dokusunu, dayanıklı kaplama ve boya uygulamalarını ve
              mekâna özel ölçü tasarımını bir araya getirir. Amacımız yalnızca bir
              ürün satmak değil, mekânın konseptine ve kullanım ihtiyacına uygun
              kalıcı bir çözüm sunmaktır.
            </p>
            <p>
              Benzer bir uygulamayı kendi işletmeniz, bahçeniz, terasınız veya
              balkonunuz için değerlendiriyorsanız, dış mekan ahşap saksı
              modellerimizi inceleyebilir; özel ölçü ve renk talepleriniz için
              bizimle iletişime geçebilirsiniz.
            </p>
          </div>
        </div>
      </section>
    </PortfolioInteractiveReadyProvider>
  );
}
