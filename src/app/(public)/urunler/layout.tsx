import type { ReactNode } from 'react';
import PersistentProductsClient from './PersistentProductsClient';

// urunler bolumu ortak layout'u. KRITIK: interaktif urun listesi (legacy Products)
// burada TEK SEFER mount edilir; /urunler ve /urunler/[kategori] arasinda gezinirken
// Next.js layout'u child rotalar arasinda korur, bu yuzden bilesen REMOUNT OLMAZ.
// Kategori degistirince tam remount (spinner + bastan yukleme) yerine ayni instance
// URL'den kategoriyi okuyup yerinde filtreler.
//
// {children}: her page.tsx'in SADECE SEO blogu (sr-only urun listesi + JSON-LD).
// Rota degisince yalnizca bu SEO HTML degisir; interaktif liste korunur.
export default function UrunlerLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <PersistentProductsClient />
      {children}
    </>
  );
}
