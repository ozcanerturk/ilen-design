import { Link } from 'react-router-dom';
import Seo from '../components/Seo';
import { canonicalUrl } from '../utils/seo';

export default function NotFound() {
  return (
    <main className="min-h-[60vh] bg-stone-50 px-4 pb-24 pt-36 text-center transition-colors duration-300 dark:bg-stone-900 md:pt-44">
      <Seo
        title="Sayfa Bulunamadı | ilen Design"
        description="Aradığınız sayfa bulunamadı. ilen Design ürünlerini ve tasarımlarını keşfetmek için ana sayfaya dönebilirsiniz."
        canonical={canonicalUrl('/404')}
        robots="noindex,nofollow,noarchive"
      />
      <div className="mx-auto max-w-xl">
        <p className="mb-3 text-xs font-black uppercase tracking-[0.24em] text-[#c09d2f]">404</p>
        <h1 className="mb-4 font-serif text-3xl text-stone-950 dark:text-white md:text-5xl">
          Sayfa bulunamadı
        </h1>
        <p className="mb-8 text-sm leading-relaxed text-stone-500 dark:text-stone-400 md:text-base">
          Bu bağlantı taşınmış veya artık yayında olmayabilir.
        </p>
        <div className="flex flex-col justify-center gap-3 sm:flex-row">
          <Link
            to="/"
            className="inline-flex h-12 items-center justify-center rounded-xl bg-[#0a261d] px-5 text-xs font-black uppercase tracking-[0.14em] text-[#D4AF37] transition-colors hover:bg-[#123b2f]"
          >
            Ana Sayfa
          </Link>
          <Link
            to="/urunler"
            className="inline-flex h-12 items-center justify-center rounded-xl border border-stone-200 bg-white px-5 text-xs font-black uppercase tracking-[0.14em] text-stone-700 transition-colors hover:border-[#D4AF37] hover:text-[#0a261d] dark:border-stone-700 dark:bg-stone-800 dark:text-stone-200"
          >
            Ürünler
          </Link>
        </div>
      </div>
    </main>
  );
}
