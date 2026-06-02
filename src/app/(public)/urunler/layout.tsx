import type { ReactNode } from 'react';
import ProductsHydrationBoundary from './ProductsHydrationBoundary';
import ProductsFirstRowSSR from '../../_lib/ProductsFirstRowSSR';

// urunler bolumu ortak layout'u. KRITIK: interaktif urun listesi (legacy Products)
// burada TEK SEFER mount edilir; /urunler ve /urunler/[kategori] arasinda gezinirken
// Next.js layout'u child rotalar arasinda korur, bu yuzden bilesen REMOUNT OLMAZ.
// Kategori degistirince tam remount (spinner + bastan yukleme) yerine ayni instance
// URL'den kategoriyi okuyup yerinde filtreler.
//
// SSR ILK-EKRAN: ProductsFirstRowSSR server component'i, build-time bundle'a gomulu
// urun verisinden statik ilk-ekran kartlarini uretir (gorsel + isim + fiyat + link).
// ProductsHydrationBoundary bunlari interaktif liste JS inip mount olana kadar
// gosterir; boylece cold cache'te 437KB snapshot agdan inene kadar BOS EKRAN/spinner
// yerine gercek urunler gorunur. Mount sonrasi statik blok gizlenir, interaktif liste
// devralir (CLS'siz takas).
//
// {children}: her page.tsx'in SADECE SEO blogu (sr-only urun listesi + JSON-LD).
// Rota degisince yalnizca bu SEO HTML degisir; interaktif liste korunur.
export default function UrunlerLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <ProductsHydrationBoundary staticFirstRow={<ProductsFirstRowSSR />} />
      {children}
    </>
  );
}
