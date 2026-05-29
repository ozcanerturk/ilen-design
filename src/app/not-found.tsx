import type { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = {
  title: 'Sayfa Bulunamadı | İlen Design',
  description: 'Aradığınız sayfa bulunamadı. İlen Design ürünlerini ve tasarımlarını keşfetmek için ana sayfaya dönebilirsiniz.',
  robots: { index: false, follow: false },
};

export default function NotFound() {
  return (
    <main className="min-h-[60vh] bg-stone-50 px-4 pb-24 pt-[calc(var(--app-header-height,6rem)+0.75rem)] sm:pt-[calc(var(--app-header-height,6rem)+1.25rem)] lg:pt-[calc(var(--app-header-height,6rem)+2rem)] text-center transition-colors duration-300">
      <div className="mx-auto max-w-xl">
        <p className="mb-3 text-xs font-normal uppercase tracking-[0.24em] text-[#D4AF37]">404</p>
        <h1 className="mb-4 font-sans text-3xl font-normal tracking-tight text-stone-950 md:text-5xl">
          Sayfa bulunamadı
        </h1>
        <p className="mb-8 text-sm leading-relaxed text-stone-500 md:text-base">
          Bu bağlantı taşınmış veya artık yayında olmayabilir.
        </p>
        <div className="flex flex-col justify-center gap-3 sm:flex-row">
          <Link
            href="/"
            className="inline-flex h-12 items-center justify-center rounded-xl bg-[#0a261d] px-5 text-xs font-bold uppercase tracking-[0.14em] text-[#D4AF37] transition-colors hover:bg-[#123b2f]"
          >
            Ana Sayfa
          </Link>
          <Link
            href="/urunler"
            className="inline-flex h-12 items-center justify-center rounded-xl border border-stone-200 bg-white px-5 text-xs font-bold uppercase tracking-[0.14em] text-stone-700 transition-colors hover:border-[#D4AF37] hover:text-[#0a261d]"
          >
            Ürünler
          </Link>
        </div>
      </div>
    </main>
  );
}
