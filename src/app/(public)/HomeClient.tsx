'use client';

import dynamic from 'next/dynamic';

// Loading fallback, mount sonrasi gercek Home layout'unun ust kismiyla AYNI dikey
// alani ayirir: hero alani (home-hero-section, sabit 320/520/560 per-cihaz yukseklik)
// + ilk urun bolumu reserve'u (home-product-section-reserve). ssr:false oldugu icin
// sunucu HTML'inde sadece bu iskelet vardir; Home chunk'i inip mount olunca hero ve
// bolumler ayni yuksekligi bulur — spinner -> mount gecisinde "yukari/asagi ziplama"
// (CLS) olmaz. Spinner hero alaninin ortasinda gosterilir.
const Home = dynamic(() => import('@/src/legacy-pages/Home'), {
  ssr: false,
  loading: () => (
    <div className="home-page-surface" aria-hidden="true">
      <section className="home-hero-section flex items-center justify-center">
        <span
          className="inline-block h-10 w-10 rounded-full border-4 border-[#D4AF37] border-t-transparent animate-spin"
          aria-hidden="true"
        />
      </section>
      <div className="home-product-section-reserve" />
    </div>
  ),
});

export default function HomeClient() {
  return <Home />;
}
