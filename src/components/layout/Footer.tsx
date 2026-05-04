import { Link } from 'react-router-dom';
import { Mail, Phone } from 'lucide-react';
import { BrandLogo, InstagramIcon } from './BrandLogo';

export function Footer() {
  return (
    <footer className="bg-[#0a261d] text-stone-400 py-16 mt-auto border-t-[8px] border-[#D4AF37]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-12 lg:gap-8 mb-16">
          <div className="flex flex-col items-center md:items-start text-center md:text-left">
            <div className="flex flex-col items-center md:items-start mb-4">
              <div className="flex flex-col items-center w-full">
                <BrandLogo variant="footer" darkSurface className="w-full" />
              </div>
            </div>
            <p className="text-[#D4AF37] font-sans font-medium mb-4">"Doğal Dokunuş, Özgün Tasarım"</p>
            <p className="text-sm leading-relaxed text-stone-300/80 max-w-xs">
              Doğallığın ve tasarımın buluştuğu nokta. Yaşam alanlarınıza estetik, dayanıklılık ve doğallığı bir arada sunuyoruz.
            </p>
          </div>

          <div className="flex flex-col items-center md:items-start w-full">
            <h3 className="font-sans text-white font-bold tracking-widest text-xs mb-6">HIZLI MENÜ</h3>
            <div className="flex flex-col gap-3 font-medium text-sm text-center md:text-left w-full md:w-fit">
              <Link to="/" className="hover:text-[#D4AF37] transition-colors">Ana Sayfa</Link>
              <Link to="/calismalarimiz" className="hover:text-[#D4AF37] transition-colors">Önceki Çalışmalarımız</Link>
              <Link to="/hakkimizda" className="hover:text-[#D4AF37] transition-colors">Hakkımızda</Link>
              <Link to="/iletisim" className="hover:text-[#D4AF37] transition-colors">İletişim</Link>
            </div>
          </div>

          <div className="flex flex-col items-center md:items-start w-full">
            <h3 className="font-sans text-white font-bold tracking-widest text-xs mb-6">İLETİŞİM BİLGİLERİ</h3>
            <div className="flex flex-col gap-4 text-stone-300 w-fit mx-auto md:mx-0 mb-6">
              <a href="tel:+905373418190" className="flex items-center justify-start gap-4 hover:text-[#D4AF37] transition-colors group">
                <div className="w-10 h-10 rounded bg-white/5 flex items-center justify-center group-hover:bg-[#D4AF37]/10 transition-colors shrink-0">
                  <Phone className="w-4 h-4 text-[#D4AF37]" />
                </div>
                <span className="font-medium tracking-wide">0537 341 81 90</span>
              </a>
              <a href="https://www.instagram.com/ilen.designn/" target="_blank" rel="noopener noreferrer" className="flex items-center justify-start gap-4 hover:text-[#D4AF37] transition-colors group">
                <div className="w-10 h-10 rounded bg-white/5 flex items-center justify-center group-hover:bg-[#D4AF37]/10 transition-colors shrink-0">
                  <InstagramIcon className="w-4 h-4 text-[#D4AF37]" />
                </div>
                <span className="font-medium">@ilen.designn</span>
              </a>
              <a href="mailto:ilendesignn@gmail.com" className="flex items-center justify-start gap-4 hover:text-[#D4AF37] transition-colors group">
                <div className="w-10 h-10 rounded bg-white/5 flex items-center justify-center group-hover:bg-[#D4AF37]/10 transition-colors shrink-0">
                  <Mail className="w-4 h-4 text-[#D4AF37]" />
                </div>
                <span className="font-medium">ilendesignn@gmail.com</span>
              </a>
            </div>
          </div>
        </div>

        <div className="text-xs text-stone-500 flex flex-col md:flex-row items-center justify-between border-t border-white/10 pt-8 mt-8">
          <span className="mb-4 md:mb-0">&copy; 2026 ilen Design. Tüm hakları saklıdır.</span>
          <div className="flex gap-4">
            <Link to="/cerez-politikasi" className="hover:text-stone-300 transition-colors">Kullanım Şartları</Link>
            <Link to="/cerez-politikasi" className="hover:text-stone-300 transition-colors">Çerez Politikası</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
