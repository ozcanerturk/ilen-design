import { Link } from 'react-router-dom';
import { Mail, Phone } from 'lucide-react';
import {
  CONTACT_EMAIL,
  CONTACT_EMAIL_HREF,
  CONTACT_INSTAGRAM_HANDLE,
  CONTACT_INSTAGRAM_URL,
  CONTACT_PHONE_DISPLAY,
  CONTACT_PHONE_HREF,
} from '../../constants/contact';
import { BrandLogo, InstagramIcon } from './BrandLogo';

export function Footer() {
  return (
    <footer className="mt-auto min-h-[680px] shrink-0 border-t-[8px] border-[#D4AF37] bg-[#0a261d] py-12 text-stone-400 md:min-h-[440px] md:py-14 lg:py-16">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 xl:px-0">
        <div className="mb-12 grid grid-cols-1 gap-10 md:mb-14 md:grid-cols-[1.05fr_0.8fr_1.15fr] md:gap-6 lg:mb-16 lg:grid-cols-3 lg:gap-8">
          <div className="flex flex-col items-center text-center md:items-start md:text-left">
            <div className="mb-4 flex flex-col items-center md:items-start">
              <div className="flex w-full max-w-[180px] flex-col items-center md:max-w-[150px] lg:max-w-[190px]">
                <BrandLogo variant="drawer" darkSurface className="w-full" />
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
              <Link to="/calismalarimiz" className="transition-colors hover:text-[#D4AF37]">Önceki Çalışmalarımız</Link>
              <Link to="/hakkimizda" className="transition-colors hover:text-[#D4AF37]">Hakkımızda</Link>
              <Link to="/sikca-sorulan-sorular" className="transition-colors hover:text-[#D4AF37]">S.S.S.</Link>
              <Link to="/musteri-yorumlari" className="transition-colors hover:text-[#D4AF37]">Müşteri Yorumları</Link>
              <Link to="/iletisim" className="transition-colors hover:text-[#D4AF37]">İletişim</Link>
            </div>
          </div>

          <div className="flex w-full flex-col items-center md:items-start">
            <h3 className="mb-5 font-sans text-xs font-bold tracking-widest text-white lg:mb-6">İLETİŞİM BİLGİLERİ</h3>
            <div className="mx-auto mb-6 flex w-fit flex-col gap-3 text-stone-300 md:mx-0 lg:gap-4">
              <a href={CONTACT_PHONE_HREF} className="group flex items-center justify-start gap-3 transition-colors hover:text-[#D4AF37] lg:gap-4">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded bg-white/5 transition-colors group-hover:bg-[#D4AF37]/10 lg:h-10 lg:w-10">
                  <Phone className="h-4 w-4 text-[#D4AF37]" />
                </div>
                <span className="font-medium tracking-wide">{CONTACT_PHONE_DISPLAY}</span>
              </a>
              <a href={CONTACT_INSTAGRAM_URL} target="_blank" rel="noopener noreferrer" className="group flex items-center justify-start gap-3 transition-colors hover:text-[#D4AF37] lg:gap-4">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded bg-white/5 transition-colors group-hover:bg-[#D4AF37]/10 lg:h-10 lg:w-10">
                  <InstagramIcon className="h-4 w-4 text-[#D4AF37]" />
                </div>
                <span className="font-medium">{CONTACT_INSTAGRAM_HANDLE}</span>
              </a>
              <a href={CONTACT_EMAIL_HREF} className="group flex min-w-0 items-center justify-start gap-3 transition-colors hover:text-[#D4AF37] lg:gap-4">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded bg-white/5 transition-colors group-hover:bg-[#D4AF37]/10 lg:h-10 lg:w-10">
                  <Mail className="h-4 w-4 text-[#D4AF37]" />
                </div>
                <span className="min-w-0 break-all font-medium">{CONTACT_EMAIL}</span>
              </a>
            </div>
          </div>
        </div>

        <div className="mt-8 flex flex-col items-center justify-between border-t border-white/10 pt-7 text-xs text-stone-500 md:flex-row md:gap-6 md:pt-8">
          <span className="mb-4 md:mb-0">&copy; 2026 ilen Design. Tüm hakları saklıdır.</span>
          <div className="flex gap-4">
            <Link to="/kullanim-sartlari" className="transition-colors hover:text-stone-300">Kullanım Şartları</Link>
            <Link to="/cerez-politikasi" className="transition-colors hover:text-stone-300">Çerez Politikası</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
