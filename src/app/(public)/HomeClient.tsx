'use client';

import dynamic from 'next/dynamic';
import type { HomeProps } from '@/src/legacy-pages/Home';

// Loading fallback, mount sonrasi Home'un urun bolumleriyle AYNI dikey alani ayirir
// (home-product-section-reserve). HERO ARTIK BURADA DEGIL: hero page.tsx'te
// SERVER-render ediliyor (LCP gorseli ham HTML'de) ve bu dynamic ssr:false
// sınırının USTUNDE duruyor. Bu yuzden skeleton sadece urun bolumleri icin yer
// ayirir; aksi halde hero yukseligi iki kez ayrilip buyuk bosluk olusurdu.
// Spinner ilk urun bolumu alaninda gosterilir.
const Home = dynamic<HomeProps>(() => import('@/src/legacy-pages/Home'), {
  ssr: false,
  loading: () => (
    <div className="home-page-surface" aria-hidden="true">
      <div className="home-product-section-reserve flex items-center justify-center">
        <span
          className="inline-block h-10 w-10 rounded-full border-4 border-[#D4AF37] border-t-transparent animate-spin"
          aria-hidden="true"
        />
      </div>
    </div>
  ),
});

export default function HomeClient({
  skipDealsSection = false,
  skipBestSellersSection = false,
}: HomeProps) {
  return (
    <Home
      skipDealsSection={skipDealsSection}
      skipBestSellersSection={skipBestSellersSection}
    />
  );
}
