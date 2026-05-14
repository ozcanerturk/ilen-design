import { Link } from 'react-router-dom';
import { Mail, Phone, Youtube } from 'lucide-react';
import {
  CONTACT_EMAIL,
  CONTACT_EMAIL_HREF,
  CONTACT_INSTAGRAM_HANDLE,
  CONTACT_INSTAGRAM_URL,
  CONTACT_YOUTUBE_URL,
  CONTACT_PHONE_DISPLAY,
  CONTACT_PHONE_HREF,
} from '../../constants/contact';
import { BrandLogo, InstagramIcon } from './BrandLogo';

export function Footer() {
  return (
    <footer className="mt-auto shrink-0 border-t-[8px] border-[#D4AF37] bg-[#0a261d] py-7 text-stone-400 md:py-10 lg:py-11">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 xl:px-0">
        <div className="grid grid-cols-1 gap-9 md:grid-cols-2 md:gap-x-10 md:gap-y-11 lg:grid-cols-[1.25fr_0.75fr_0.8fr_1.25fr] lg:items-start lg:gap-10">
          <div className="flex flex-col items-center text-center md:items-start md:text-left">
            <div className="mb-4 flex flex-col items-center md:items-start">
              <div className="flex w-full max-w-[180px] flex-col items-center md:max-w-[150px] lg:max-w-[190px]">
                <BrandLogo variant="footer" darkSurface className="w-full" />
              </div>
            </div>
            <p className="mb-4 font-sans text-sm font-medium text-[#D4AF37] lg:text-base">"Doğal Dokunuş, Özgün Tasarım"</p>
            <p className="max-w-xs text-sm leading-relaxed text-stone-300/80 md:max-w-[16rem] lg:max-w-xs">
              Doğallığın ve tasarımın buluştuğu nokta. Yaşam alanlarınıza estetik, dayanıklılık ve doğallığı bir arada sunuyoruz.
            </p>
          </div>

          <div className="flex w-full flex-col items-center md:items-start">
            <h3 className="mb-5 font-sans text-xs font-bold tracking-widest text-white lg:mb-6">HIZLI MENÜ</h3>
            <div className="flex w-full flex-col gap-2.5 text-center text-sm font-medium md:w-fit md:text-left lg:gap-3">
              <Link to="/" className="transition-colors hover:text-[#D4AF37]">Ana Sayfa</Link>
              <Link to="/urunler" className="transition-colors hover:text-[#D4AF37]">Ürünler</Link>
              <Link to="/calismalarimiz" className="transition-colors hover:text-[#D4AF37]">Portfolyo</Link>
              <Link to="/hakkimizda" className="transition-colors hover:text-[#D4AF37]">Hakkımızda</Link>
            </div>
          </div>

          <div className="flex w-full flex-col items-center md:items-start">
            <h3 className="mb-5 font-sans text-xs font-bold tracking-widest text-white lg:mb-6">MÜŞTERİ HİZMETLERİ</h3>
            <div className="flex w-full flex-col gap-2.5 text-center text-sm font-medium md:w-fit md:text-left lg:gap-3">
              <Link to="/sikca-sorulan-sorular" className="transition-colors hover:text-[#D4AF37]">S.S.S.</Link>
              <Link to="/musteri-yorumlari" className="transition-colors hover:text-[#D4AF37]">Müşteri Yorumları</Link>
              <Link to="/iletisim" className="transition-colors hover:text-[#D4AF37]">İletişim</Link>
            </div>
          </div>

          <div className="flex w-full flex-col items-center md:items-start">
            <h3 className="mb-5 font-sans text-xs font-bold tracking-widest text-white lg:mb-6">İLETİŞİM BİLGİLERİ</h3>
            <div className="flex w-full max-w-sm flex-col gap-3 text-stone-300 md:max-w-none">
              <a href={CONTACT_PHONE_HREF} className="group flex min-w-0 items-center gap-3 rounded-lg border border-white/10 bg-white/[0.03] px-3 py-2.5 transition-colors hover:border-[#D4AF37]/35 hover:bg-[#D4AF37]/10">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-[#D4AF37]/10">
                  <Phone className="h-4 w-4 text-[#D4AF37]" />
                </span>
                <span className="min-w-0 text-left">
                  <span className="block text-[10px] font-bold uppercase tracking-[0.16em] text-stone-500">Telefon</span>
                  <span className="block font-medium tracking-wide text-stone-200 transition-colors group-hover:text-[#D4AF37]">{CONTACT_PHONE_DISPLAY}</span>
                </span>
              </a>

              <a href={CONTACT_EMAIL_HREF} className="group flex min-w-0 items-center gap-3 rounded-lg border border-white/10 bg-white/[0.03] px-3 py-2.5 transition-colors hover:border-[#D4AF37]/35 hover:bg-[#D4AF37]/10">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-[#D4AF37]/10">
                  <Mail className="h-4 w-4 text-[#D4AF37]" />
                </span>
                <span className="min-w-0 text-left">
                  <span className="block text-[10px] font-bold uppercase tracking-[0.16em] text-stone-500">E-posta</span>
                  <span className="block break-all font-medium text-stone-200 transition-colors group-hover:text-[#D4AF37]">{CONTACT_EMAIL}</span>
                </span>
              </a>

              <div className="flex items-center justify-center gap-2 pt-1 md:justify-start">
                <a
                  href={CONTACT_INSTAGRAM_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex h-10 w-10 items-center justify-center rounded-lg border border-white/10 bg-white/[0.03] transition-colors hover:border-[#D4AF37]/35 hover:bg-[#D4AF37]/10"
                  aria-label="Instagram hesabını aç"
                >
                  <InstagramIcon className="h-4 w-4 text-[#D4AF37]" />
                </a>
                <a
                  href={CONTACT_YOUTUBE_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex h-10 w-10 items-center justify-center rounded-lg border border-white/10 bg-white/[0.03] transition-colors hover:border-[#D4AF37]/35 hover:bg-[#D4AF37]/10"
                  aria-label="YouTube hesabını aç"
                >
                  <Youtube className="h-4 w-4 text-[#D4AF37]" />
                </a>
                <a href={CONTACT_INSTAGRAM_URL} target="_blank" rel="noopener noreferrer" className="ml-1 text-sm font-medium text-stone-300 transition-colors hover:text-[#D4AF37]">
                  {CONTACT_INSTAGRAM_HANDLE}
                </a>
              </div>
            </div>
          </div>
        </div>

        <div className="mt-9 flex flex-col items-center justify-between gap-4 border-t border-white/10 pt-6 text-center text-xs text-stone-500 md:mt-10 md:flex-row md:gap-6 md:pt-7 md:text-left lg:mt-11">
          <span>&copy; 2026 ilen Design. Tüm hakları saklıdır.</span>
          <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2 md:justify-end">
            <Link to="/kullanim-sartlari" className="transition-colors hover:text-stone-300">Kullanım Şartları</Link>
            <Link to="/cerez-politikasi" className="transition-colors hover:text-stone-300">Çerez Politikası</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
