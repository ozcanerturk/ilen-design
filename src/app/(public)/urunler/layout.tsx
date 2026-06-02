import type { ReactNode } from 'react';
import PersistentProductsClient from './PersistentProductsClient';
import { ProductsInteractiveReadyProvider } from './ProductsInteractiveReadyContext';

// urunler bolumu ortak layout'u. KRITIK: interaktif urun listesi (legacy Products)
// burada TEK SEFER mount edilir; /urunler ve /urunler/[kategori] arasinda gezinirken
// Next.js layout'u child rotalar arasinda korur, bu yuzden bilesen REMOUNT OLMAZ.
// Kategori degistirince tam remount (spinner + bastan yukleme) yerine ayni instance
// URL'den kategoriyi okuyup yerinde filtreler.
//
// SSR ILK-EKRAN: statik kartlar artik PAGE seviyesinde uretilir (page.tsx +
// [kategori]/page.tsx icindeki ProductsFirstRowSSR) cunku kategori bilgisi page'de.
// Boylece kategori sayfasi DOGRU urunleri gosterir. Interaktif liste burada (layout)
// kalici durur; mount olunca context flag'i (ProductsInteractiveReadyProvider) ile
// tum statik bloklar gizlenir (CLS'siz takas).
//
// {children}: her page.tsx'in statik ilk-ekran blogu + SEO blogu (sr-only liste +
// JSON-LD). Rota degisince yalnizca bunlar degisir; interaktif liste korunur.
export default function UrunlerLayout({ children }: { children: ReactNode }) {
  return (
    <ProductsInteractiveReadyProvider>
      <PersistentProductsClient />
      {children}
    </ProductsInteractiveReadyProvider>
  );
}
