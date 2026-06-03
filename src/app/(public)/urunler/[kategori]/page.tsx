import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { canonicalUrl } from '@/src/utils/seo';
import { seoToMetadata } from '../../../_lib/seoToMetadata';
import {
  getAllProducts,
  getCategoryDescription,
  getCategoryDisplayName,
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
// (bkz. src/legacy-pages/Products.tsx handleCategoryChange).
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
  const description =
    getCategoryDescription(kategori) ||
    `${categoryDisplayName} kategorisindeki el işçiliği ahşap saksı, bahçe çiti ve dekoratif dış mekan tasarımlarını keşfedin.`;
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

  return (
    <>
      {/* Statik ilk-ekran kartlari: bu KATEGORIYE ait dogru urunleri (gorsel +
          isim + fiyat) interaktif liste mount olana kadar gosterir. Boylece
          kategori sayfasinda once genel urunler gozukup sonra degisme sorunu
          olmaz; mount sonrasi gizlenir (CLS'siz takas). */}
      <StaticFirstRowGate>
        <ProductsFirstRowSSR
          products={products}
          heading={categoryDisplayName}
          totalCount={products.length}
          categories={filterCategories}
          activeCategory={activeCategory}
        />
      </StaticFirstRowGate>

      {/* Interaktif urun listesi urunler/layout.tsx'te TEK SEFER mount edilir
          (kategori degisiminde remount olmasin diye). Burada sadece SEO blogu kalir.

          SEO blogu: Googlebot bu kategorinin urunlerini ve ic linkleri HTML
          body'sinde gorsun diye. Gorsel olarak gizli (sr-only). */}
      <div className="sr-only">
        <nav>
          <Link href="/">Ana Sayfa</Link>
          {' / '}
          <Link href="/urunler">Ürünler</Link>
          {' / '}
          <span>{categoryDisplayName}</span>
        </nav>
        <h1>{categoryDisplayName}</h1>
        <p>{products.length} ürün</p>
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
    </>
  );
}
