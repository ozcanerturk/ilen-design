import type { Metadata } from 'next';
import Link from 'next/link';
import { buildWebPageSchema, canonicalUrl } from '@/src/utils/seo';
import { seoToMetadata } from '../../_lib/seoToMetadata';
import StructuredData from '../../_lib/StructuredData';
import { getAllProducts, getProductFilterCategories } from '../../_lib/productSnapshot';
import ProductsFirstRowSSR from '../../_lib/ProductsFirstRowSSR';
import { ALL_PRODUCTS_CATEGORY } from '@/src/constants/productCategories';
import { StaticFirstRowGate } from './ProductsInteractiveReadyContext';

const seoDescription = 'El işçiliği dış mekan ahşap saksı modelleri, bahçe çiti, ahşap pervazlı saksı ve deck döşeme ürünlerini keşfedin. Dayanıklı ahşap tasarımları güncel fiyat seçenekleriyle inceleyin.';
const seoCanonicalUrl = canonicalUrl('/urunler');

// title'a ` - İlen Design` eki eklemiyoruz; root layout template'i (%s - İlen
// Design) zaten ekliyor. Aksi halde cift "İlen Design" olusur.
export const metadata: Metadata = seoToMetadata({
  title: 'Tüm Ürünler',
  description: seoDescription,
  canonical: seoCanonicalUrl,
  ogTitle: 'Tüm Ürünler - İlen Design',
  ogDescription: seoDescription,
  ogUrl: seoCanonicalUrl,
});

// SSG: tum aktif urunler HTML'de server-render edilir. Bu sayfa Google'in
// urunleri indeksleyebilmesi icin KRITIK - eski Vite versiyonunda /urunler
// HTML'inde tek bir urun linki yoktu, hepsi JS ile gelirdi.
export default function ProductsPage() {
  const products = getAllProducts();
  const filterCategories = getProductFilterCategories();

  // CollectionPage + ItemList JSON-LD: Google urun listesini yapilandirilmis
  // veri olarak gorsun (zengin sonuc / urun karuseli sansi).
  const collectionSchema = buildWebPageSchema(
    'Tüm Ürünler',
    seoDescription,
    '/urunler',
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
  );

  return (
    <>
      {/* Statik ilk-ekran kartlari: interaktif liste JS inip mount olana kadar
          gercek urunleri (gorsel + isim + fiyat) gosterir. Mount sonrasi gizlenir. */}
      <StaticFirstRowGate>
        <ProductsFirstRowSSR
          products={products}
          heading="Tüm Ürünler"
          categories={filterCategories}
          activeCategory={ALL_PRODUCTS_CATEGORY}
        />
      </StaticFirstRowGate>

      <StructuredData data={collectionSchema} />

      {/* Interaktif urun listesi urunler/layout.tsx'te TEK SEFER mount edilir
          (rota degisiminde remount olmasin diye). Burada sadece SEO blogu kalir.

          SEO blogu: Googlebot JS calistirmadan da urun listesini ve ic linkleri
          HTML body'sinde gorsun diye. Gorsel olarak gizli (sr-only).

          SEO: Bu blogun basligi <h2> — gorunur <h1>'i Products.tsx'teki baslik
          ("Tüm Ürünler") saglar. Burada da <h1> kullanmak SSR HTML'inde IKI <h1>
          olusturuyordu (canli denetimde tespit edildi; baslik sinyalini sulandirir).
          Kategori sayfasindaki cozumun aynisi: sayfa basina TEK <h1>. */}
      <div className="sr-only">
        <h2>Tüm Ürünler</h2>
        <p>{seoDescription}</p>
        <p>{products.length} ürün</p>
        {products.length > 0 && (
          <ul>
            {products.map((product) => {
              const slug = product.seoSlug || product.id;
              return (
                <li key={product.id}>
                  <Link href={`/urun/${slug}`}>
                    <span>{product.categoryName || product.category || 'Ürün'}</span>
                    <span>{product.name}</span>
                    {typeof product.price === 'number' && (
                      <span>{product.price.toLocaleString('tr-TR')} ₺</span>
                    )}
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </>
  );
}
