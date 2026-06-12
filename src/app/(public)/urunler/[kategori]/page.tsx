import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import {
  buildBreadcrumbSchema,
  buildFaqPageSchema,
  buildWebPageSchema,
  canonicalUrl,
  truncateSeoDescription,
} from '@/src/utils/seo';
import StructuredData from '../../../_lib/StructuredData';
import { getCategorySeoContent, getCategoryLead } from './categorySeoContent';
import { seoToMetadata } from '../../../_lib/seoToMetadata';
import {
  getAllProducts,
  getCategoryDescription,
  getCategoryDisplayName,
  getCategoryFaqs,
  getCategorySeoTitle,
  getCategorySlugs,
  getProductFilterCategories,
  getProductsByCategory,
  type SnapshotProduct,
} from '../../../_lib/productSnapshot';
import ProductsFirstRowSSR from '../../../_lib/ProductsFirstRowSSR';
import {
  ALL_PRODUCTS_CATEGORY,
  DISCOUNTED_CATEGORY,
} from '@/src/constants/productCategories';
import { StaticFirstRowGate } from '../ProductsInteractiveReadyContext';

interface CategoryPageProps {
  params: Promise<{ kategori: string }>;
}

// Ozel filtreler: gercek urun kategorisi degil, legacy Products'in client'ta
// uyguladigi filtreler. URL slug'lari legacy navigasyonla esit olmali
// (bkz. src/app/(public)/urunler/Products.tsx handleCategoryChange).
//   - İndirimli Ürünler -> /urunler/indirimli
//   - Çok Satanlar       -> /urunler/cok-satanlar
const SPECIAL_FILTERS: Record<string, { title: string; match: (p: SnapshotProduct) => boolean }> = {
  indirimli: {
    title: 'İndirimli Ürünler',
    match: (p) =>
      Boolean(
        (p as { isPriceDropped?: boolean }).isPriceDropped ||
          (typeof p.oldPrice === 'number' && typeof p.price === 'number' && p.oldPrice > p.price)
      ),
  },
  'cok-satanlar': {
    title: 'Çok Satanlar',
    match: (p) => Boolean((p as { isBestSeller?: boolean }).isBestSeller),
  },
};

// SSG: tum bilinen kategoriler + ozel filtreler build-time'da uretilir.
export function generateStaticParams() {
  const categorySlugs = getCategorySlugs().map((kategori) => ({ kategori }));
  const specialSlugs = Object.keys(SPECIAL_FILTERS).map((kategori) => ({ kategori }));
  return [...categorySlugs, ...specialSlugs];
}

export async function generateMetadata({ params }: CategoryPageProps): Promise<Metadata> {
  const { kategori } = await params;
  const special = SPECIAL_FILTERS[kategori];
  // KRITIK: products[0].categoryName DEGIL. Bir urun birden fazla kategoride
  // olabildigi icin ilk urunun categoryName'i (orn. "35'lik Saksı") bu sayfanin
  // slug'iyla (orn. "dis-mekan-ahsap-saksi") eslesmeyebilir. Slug'a gercekten
  // uyan kategori adini cozeriz.
  const categoryDisplayName =
    special?.title || getCategoryDisplayName(kategori) || kategori;
  // Admin'de bu kategori icin ozel SEO basligi girilmisse onu kullan; yoksa
  // kategori adina dus. title'a ` - İlen Design` EKLEMIYORUZ; root layout
  // template'i (%s - İlen Design) ekliyor. Ozel filtrelerde (cok-satanlar)
  // admin basligi yok -> her zaman filtre adi.
  const seoTitle =
    (!special && getCategorySeoTitle(kategori)) || categoryDisplayName;
  // Admin'de bu kategori icin ozel meta description girilmisse onu kullan;
  // yoksa otomatik sablona dus (getCategoryDescription, productCategoryMeta'dan
  // okur -> aciklama girilmemisse null doner). bkz src/app/_lib/productSnapshot.ts
  // truncateSeoDescription(155): admin verisi sinirsiz uzunlukta gelebiliyor
  // (canli denetimde 209-210 krk olculdu; Google ~155-160'ta keser, kirpilan
  // kisim CTR'a calismaz). Koddaki varsayim yerine savunmaci kisaltma.
  const description = truncateSeoDescription(
    getCategoryDescription(kategori) ||
      `${categoryDisplayName} kategorisindeki el işçiliği ahşap saksı, bahçe çiti ve dekoratif dış mekan tasarımlarını keşfedin.`
  );
  const url = canonicalUrl(`/urunler/${kategori}`);
  return seoToMetadata({
    title: seoTitle,
    description,
    canonical: url,
    ogTitle: `${seoTitle} - İlen Design`,
    ogDescription: description,
    ogUrl: url,
  });
}

export default async function CategoryPage({ params }: CategoryPageProps) {
  const { kategori } = await params;
  const special = SPECIAL_FILTERS[kategori];
  const products = special
    ? getAllProducts().filter(special.match)
    : getProductsByCategory(kategori);

  // 404 SADECE slug ne bilinen bir kategori ne de ozel filtre ise (gercekten
  // gecersiz URL). Bilinen bir kategori SLUG'i o an hic urun icermese bile
  // (admin urunu kaldirmis ya da snapshot henuz tazelenmemis olabilir) sayfa
  // GOSTERILIR: gorunur urun listesi client'ta (legacy Products) Firestore/
  // snapshot canli veriyle doldurur; "bos kategori" 404 yerine bos liste +
  // "urun yok" mesaji gostermek dogru davranis. Onceki kosul (products.length
  // === 0 -> notFound) gecerli ama bos kategorileri de 404'e dusuruyordu.
  const isKnownCategory = getCategorySlugs().includes(kategori);
  if (!special && !isKnownCategory && products.length === 0) {
    notFound();
  }
  const categoryDisplayName =
    special?.title || getCategoryDisplayName(kategori) || kategori;
  const filterCategories = getProductFilterCategories();
  // Kategori panelinde isaretlenecek aktif pill (interaktif Products.tsx
  // resolveNamedCategory ile ayni): indirimli -> "İndirimli Ürünler";
  // cok-satanlar bir SIRALAMA oldugu icin aktif kategori "Tüm Ürünler"e duser;
  // gercek kategori -> slug'a uyan gorunen ad.
  const activeCategory =
    kategori === 'indirimli'
      ? DISCOUNTED_CATEGORY
      : kategori === 'cok-satanlar'
        ? ALL_PRODUCTS_CATEGORY
        : (getCategoryDisplayName(kategori) || ALL_PRODUCTS_CATEGORY);

  // Gorunur SEO icerik blogu (acıklama + SSS).
  //
  // Kaynak onceligi (paragraf ve SSS icin FARKLI):
  //   - PARAGRAFLAR: categorySeoContent.ts'teki zengin editoryal icerik varsa o;
  //     yoksa admin description tek paragraf olarak. (Admin description aslen
  //     META description'dir; ~155-210 krk tek paragraf gorunur blok icin "thin".)
  //   - SSS: admin panelinden girilen seoFaqs varsa ADMIN onceliklidir (editor
  //     "Canliya Yayinla" ile yonetir); yoksa categorySeoContent fallback'i.
  //
  // FAQ schema yalnizca GERCEK gorunur SSS'lerden uretilir (Google gorunmez FAQ
  // schema'ya manuel ceza verir).
  const adminDescription = getCategoryDescription(kategori);
  const adminFaqs = getCategoryFaqs(kategori);
  const fallbackContent = getCategorySeoContent(kategori);

  // GORUNUR paragraflar: zengin editoryal icerik (categorySeoContent, cok
  // paragraf + es anlamli/fiyat/kargo terimleri) varsa ONU tercih et. Admin
  // description ~155-210 karakterlik META metnidir; tek basina gorunur blok
  // olarak "thin" kalir (canli denetim: boy kategorileri 339 kelime). Admin
  // description meta description olarak kullanilmaya devam eder (generateMetadata).
  // SSS'te ise admin onceligi KORUNUR: SSS'ler admin panelinden yonetilen
  // gercek bir ozelliktir (Firestore -> snapshot -> gorunur blok + FAQ schema).
  const visibleParagraphs = fallbackContent?.paragraphs?.length
    ? fallbackContent.paragraphs
    : adminDescription
      ? [adminDescription]
      : [];
  const seoContent =
    visibleParagraphs.length > 0 || adminFaqs.length > 0 || fallbackContent
      ? {
          heading: fallbackContent?.heading ?? `${categoryDisplayName} Hakkında`,
          paragraphs: visibleParagraphs,
          faqs: adminFaqs.length > 0 ? adminFaqs : (fallbackContent?.faqs ?? []),
        }
      : null;

  const faqSchema =
    seoContent && seoContent.faqs.length > 0
      ? buildFaqPageSchema(
          `${categoryDisplayName} - İlen Design`,
          seoContent.paragraphs[0] ?? categoryDisplayName,
          `/urunler/${kategori}`,
          seoContent.faqs
        )
      : null;

  // BreadcrumbList schema: "Ana Sayfa > Ürünler > [kategori]". Google arama
  // sonucunda gezinme yolu gosterir (CTR + site yapisi sinyali). Gorunur
  // breadcrumb (sr-only nav) ile AYNI hiyerarsi.
  const breadcrumbSchema = buildBreadcrumbSchema([
    { name: 'Ana Sayfa', path: '/' },
    { name: 'Ürünler', path: '/urunler' },
    { name: categoryDisplayName, path: `/urunler/${kategori}` },
  ]);

  // CollectionPage + ItemList JSON-LD (/urunler ile ayni kalip): Google bu
  // sayfayi "urun listeleme sayfasi" olarak anlasin, listedeki urunleri
  // yapilandirilmis veri olarak gorsun (kesif + zengin sonuc sansi). Canli
  // denetimde kategori sayfalarinda ItemList YOKTU (/urunler'de vardi).
  //
  // KRITIK — @id cakismasi: buildWebPageSchema her dugume `${url}#webpage`
  // @id'si verir. Bu sayfada FAQPage dugumu de (buildFaqPageSchema -> ayni
  // builder) AYNI @id'yi aliyordu; Google ayni @id'li iki dugumu BIRLESTIRIP
  // FAQPage'in mainEntity'sinde ItemList goruyor ve GSC'de "mainEntity alani
  // icin gecersiz nesne turu" uyarisi uretiyordu (12 Haz 2026, 5 kategori
  // sayfasi). CollectionPage'e kendi @id'sini (#collection) veriyoruz.
  const collectionSchema = {
    ...buildWebPageSchema(
      categoryDisplayName,
      truncateSeoDescription(
        adminDescription ||
          `${categoryDisplayName} kategorisindeki el işçiliği ahşap saksı, bahçe çiti ve dekoratif dış mekan tasarımlarını keşfedin.`
      ),
      `/urunler/${kategori}`,
      'CollectionPage',
      {
        mainEntity: {
          '@type': 'ItemList',
          numberOfItems: products.length,
          itemListElement: products.map((product, index) => ({
            '@type': 'ListItem',
            position: index + 1,
            url: canonicalUrl(`/urun/${product.seoSlug || product.id}`),
            name: product.name,
          })),
        },
      }
    ),
    '@id': `${canonicalUrl(`/urunler/${kategori}`)}#collection`,
  };

  return (
    <>
      <StructuredData data={[breadcrumbSchema, collectionSchema]} />
      {/* Statik ilk-ekran kartlari: bu KATEGORIYE ait dogru urunleri (gorsel +
          isim + fiyat) interaktif liste mount olana kadar gosterir. Boylece
          kategori sayfasinda once genel urunler gozukup sonra degisme sorunu
          olmaz; mount sonrasi gizlenir (CLS'siz takas). */}
      <StaticFirstRowGate>
        <ProductsFirstRowSSR
          products={products}
          heading={categoryDisplayName}
          categories={filterCategories}
          activeCategory={activeCategory}
          categorySlug={kategori}
        />
      </StaticFirstRowGate>

      {/* Interaktif urun listesi urunler/layout.tsx'te TEK SEFER mount edilir
          (kategori degisiminde remount olmasin diye). Burada sadece SEO blogu kalir.

          SEO blogu: Googlebot bu kategorinin urunlerini ve ic linkleri HTML
          body'sinde gorsun diye. Gorsel olarak gizli (sr-only).

          SEO: Bu blogun basligi <h2> -- gorunur <h1>'i ProductsFirstRowSSR'daki
          baslik (heading) saglar. Burada da <h1> kullanmak SSR HTML'inde IKI <h1>
          olusturuyordu (Googlebot statik HTML'i gordugu icin gercek bir cift-h1
          sinyali). Sayfa basina TEK <h1> kurali icin bunu <h2>'ye dusurduk. */}
      <div className="sr-only">
        <nav>
          <Link href="/">Ana Sayfa</Link>
          {' / '}
          <Link href="/urunler">Ürünler</Link>
          {' / '}
          <span>{categoryDisplayName}</span>
        </nav>
        <h2>{categoryDisplayName}</h2>
        {/* Eski "{n} ürün" (SEO degeri yok) yerine hedef anahtar kelimeli lead. */}
        <p>{getCategoryLead(categoryDisplayName, kategori)}</p>
        <ul>
          {products.map((product) => {
            const slug = product.seoSlug || product.id;
            return (
              <li key={product.id}>
                <Link href={`/urun/${slug}`}>
                  <span>{product.name}</span>
                  {typeof product.price === 'number' && (
                    <span>{product.price.toLocaleString('tr-TR')} ₺</span>
                  )}
                </Link>
              </li>
            );
          })}
        </ul>
      </div>

      {/* GORUNUR SEO icerik blogu: kategori sayfasinin altinda hedef anahtar
          kelime icin derinlik saglayan acıklama + SSS. Yalnizca icerik tanimli
          kategorilerde gosterilir (categorySeoContent.ts). FAQ schema da AYNI
          gorunur SSS'lerden uretilir (Google: gorunmeyen FAQ schema = ceza). */}
      {seoContent && (
        <section
          className="mx-auto max-w-7xl px-3 pb-12 sm:px-5 lg:px-8 xl:px-0"
          aria-label={seoContent.heading}
        >
          <div className="rounded-2xl border border-stone-200/80 bg-white p-5 shadow-sm sm:p-7 lg:p-9">
            {faqSchema && <StructuredData data={faqSchema} />}
            <h2 className="mb-4 text-lg font-semibold tracking-tight text-stone-950 sm:text-xl">
              {seoContent.heading}
            </h2>
            <div className="space-y-3 text-[14px] leading-relaxed text-stone-600 sm:text-[15px]">
              {seoContent.paragraphs.map((paragraph, index) => (
                <p key={index}>{paragraph}</p>
              ))}
            </div>

            {seoContent.faqs.length > 0 && (
              <div className="mt-7">
                <h3 className="mb-3 text-base font-semibold tracking-tight text-stone-950 sm:text-lg">
                  Sıkça Sorulan Sorular
                </h3>
                <dl className="divide-y divide-stone-100">
                  {seoContent.faqs.map((faq) => (
                    <div key={faq.question} className="py-3">
                      <dt className="text-[14px] font-semibold text-stone-900 sm:text-[15px]">
                        {faq.question}
                      </dt>
                      <dd className="mt-1.5 text-[14px] leading-relaxed text-stone-600 sm:text-[15px]">
                        {faq.answer}
                      </dd>
                    </div>
                  ))}
                </dl>
              </div>
            )}
          </div>
        </section>
      )}
    </>
  );
}
