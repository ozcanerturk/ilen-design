import { Link } from '@/src/lib/navigation';
import { Mail, MapPin, Phone } from '../ui/InlineIcons';
import {
  CONTACT_ADDRESS_FULL,
  CONTACT_ADDRESS_SHORT,
  CONTACT_EMAIL,
  CONTACT_EMAIL_HREF,
  CONTACT_INSTAGRAM_HANDLE,
  CONTACT_INSTAGRAM_URL,
  CONTACT_MAPS_URL,
  CONTACT_YOUTUBE_URL,
  CONTACT_PHONE_DISPLAY,
  CONTACT_PHONE_HREF,
} from '../../constants/contact';
import { BrandLogo, InstagramIcon, YoutubeIcon } from './BrandLogo';

const footerAddressPrefix = CONTACT_ADDRESS_FULL.replace(`, ${CONTACT_ADDRESS_SHORT}`, '');

const exploreLinks = [
  { to: '/', label: 'Ana Sayfa' },
  { to: '/urunler', label: 'Ürünler' },
  { to: '/calismalarimiz', label: 'Portfolyo' },
  { to: '/hakkimizda', label: 'Hakkımızda' },
  { to: '/uretim-surecimiz', label: 'Üretim Sürecimiz' },
];

// SEO ic-link: en degerli kategori sayfalarina her sayfadan (footer global)
// site-ici link verir. Ozellikle ana hedef anahtar kelime sayfasi
// /urunler/dis-mekan-ahsap-saksi onceden YETIM idi (ne urun ne ana sayfa ne
// footer'dan link aliyordu; sadece kendi self-link'i vardi) -> Google'in PageRank
// akisini ve indeksleme onceligini bu sayfaya tasiyamiyorduk. Footer global
// oldugu icin tum site bu sayfalara link verir; anchor metni de hedef anahtar
// kelimeyle birebir (Google'a guclu konu sinyali).
const categoryLinks = [
  { to: '/urunler/dis-mekan-ahsap-saksi', label: 'Dış Mekan Ahşap Saksı' },
  { to: '/urunler/35-lik-ahsap-saksi', label: "35'lik Ahşap Saksı" },
  { to: '/urunler/50-lik-ahsap-saksi', label: "50'lik Ahşap Saksı" },
  { to: '/urunler/60-lik-ahsap-saksi', label: "60'lık Ahşap Saksı" },
  { to: '/urunler/70-lik-ahsap-saksi', label: "70'lik Ahşap Saksı" },
  { to: '/ozel-olcu-ahsap-saksi', label: 'Özel Ölçü Ahşap Saksı' },
];

const supportLinks = [
  { to: '/sikca-sorulan-sorular', label: 'S.S.S.' },
  { to: '/musteri-yorumlari', label: 'Müşteri Yorumları' },
  { to: '/blog', label: 'Blog' },
  { to: '/iletisim', label: 'İletişim' },
];

function SectionHeading({ children }: { children: React.ReactNode }) {
  return (
    <div className="mb-3 flex items-center gap-2">
      <span className="h-px w-5 bg-[#D4AF37]" aria-hidden="true" />
      <h3 className="font-sans text-[10px] font-bold uppercase tracking-[0.28em] text-[#D4AF37]">
        {children}
      </h3>
    </div>
  );
}

export function Footer() {
  return (
    <footer className="relative mt-auto shrink-0 overflow-hidden border-t-[5px] border-[#D4AF37] bg-[#0a261d] text-stone-300">
      <div className="relative mx-auto w-full max-w-7xl px-4 pb-6 pt-10 md:pt-12 md:px-8 lg:px-8 xl:px-0">
        {/* Columns */}
        <div className="grid grid-cols-1 gap-8 md:grid-cols-12 md:gap-x-8 md:gap-y-10 lg:gap-10">
          {/* Brand */}
          <div className="flex flex-col items-center text-center md:col-span-12 lg:col-span-4 lg:items-start lg:text-left">
            <div className="w-[7.6rem] self-center lg:self-start">
              <BrandLogo variant="footer" darkSurface className="w-full" />
            </div>
            <p className="mt-3 font-serif text-lg leading-snug text-[#D4AF37]">
              Doğal ve Özgün Ahşap Saksılar
            </p>
            <p className="mt-3 max-w-sm text-[14px] leading-relaxed text-stone-300/75">
              El işçiliği dış mekan ahşap saksı, bahçe çiti ve ahşap dekorasyon
              ürünleriyle bahçe, balkon, teras, işletme ve dükkan girişlerine
              dayanıklılık ve doğal bir görünüm kazandıran tasarım atölyesi.
            </p>
          </div>

          {/* Explore */}
          <nav
            aria-label="Keşfet"
            className="flex flex-col items-center text-center md:col-span-3 md:items-start md:text-left lg:col-span-2"
          >
            <SectionHeading>Keşfet</SectionHeading>
            <ul className="flex flex-col gap-2.5 text-[14px] font-medium">
              {exploreLinks.map((link) => (
                <li key={link.to}>
                  <Link
                    to={link.to}
                    className="group relative inline-flex items-center text-stone-200 transition-colors hover:text-[#D4AF37]"
                  >
                    <span className="absolute -left-4 h-1.5 w-1.5 -translate-x-1 rotate-45 bg-[#D4AF37] opacity-0 transition-all duration-300 group-hover:translate-x-0 group-hover:opacity-100" aria-hidden="true" />
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          {/* SEO ic-link: kategori sayfalarina her sayfadan link. Anchor metni
              hedef anahtar kelimelerle birebir; ozellikle "Dış Mekan Ahşap Saksı"
              onceden yetim olan ana hedef sayfaya site-ici otorite tasir. */}
          <nav
            aria-label="Kategoriler"
            className="flex flex-col items-center text-center md:col-span-3 md:items-start md:text-left lg:col-span-2"
          >
            <SectionHeading>Kategoriler</SectionHeading>
            <ul className="flex flex-col gap-2.5 text-[14px] font-medium">
              {categoryLinks.map((link) => (
                <li key={link.to}>
                  <Link
                    to={link.to}
                    className="group relative inline-flex items-center text-stone-200 transition-colors hover:text-[#D4AF37]"
                  >
                    <span className="absolute -left-4 h-1.5 w-1.5 -translate-x-1 rotate-45 bg-[#D4AF37] opacity-0 transition-all duration-300 group-hover:translate-x-0 group-hover:opacity-100" aria-hidden="true" />
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          {/* Support */}
          <nav
            aria-label="Destek"
            className="flex flex-col items-center text-center md:col-span-3 md:items-start md:text-left lg:col-span-2"
          >
            <SectionHeading>Destek</SectionHeading>
            <ul className="flex flex-col gap-2.5 text-[14px] font-medium">
              {supportLinks.map((link) => (
                <li key={link.to}>
                  <Link
                    to={link.to}
                    className="group relative inline-flex items-center text-stone-200 transition-colors hover:text-[#D4AF37]"
                  >
                    <span className="absolute -left-4 h-1.5 w-1.5 -translate-x-1 rotate-45 bg-[#D4AF37] opacity-0 transition-all duration-300 group-hover:translate-x-0 group-hover:opacity-100" aria-hidden="true" />
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          {/* Contact */}
          <div className="flex flex-col items-center text-center md:col-span-3 md:items-start md:text-left lg:col-span-2">
            <SectionHeading>İletişim</SectionHeading>
            <ul className="flex flex-col gap-2.5 text-[14px]">
              <li>
                <a
                  href={CONTACT_PHONE_HREF}
                  className="group inline-flex items-center gap-2.5 text-stone-200 transition-colors hover:text-[#D4AF37]"
                >
                  <Phone className="h-4 w-4 text-[#D4AF37]" />
                  <span className="font-medium tracking-wide">{CONTACT_PHONE_DISPLAY}</span>
                </a>
              </li>
              <li>
                <a
                  href={CONTACT_EMAIL_HREF}
                  className="group inline-flex items-center gap-2.5 text-stone-200 transition-colors hover:text-[#D4AF37]"
                >
                  <Mail className="h-4 w-4 text-[#D4AF37]" />
                  <span className="truncate font-medium">{CONTACT_EMAIL}</span>
                </a>
              </li>
              <li>
                <a
                  href={CONTACT_MAPS_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`Konumu Google Haritalar'da aç: ${CONTACT_ADDRESS_FULL}`}
                  className="group inline-flex max-w-[19rem] items-start gap-2.5 text-left text-stone-200 transition-colors hover:text-[#D4AF37] sm:max-w-none"
                >
                  <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#D4AF37]" />
                  <span className="block font-medium leading-snug">
                    <span>{footerAddressPrefix},</span>
                    <span className="block text-center md:inline md:text-left"> {CONTACT_ADDRESS_SHORT}</span>
                  </span>
                </a>
              </li>
            </ul>

            <div className="mt-5 flex items-center gap-2">
              <a
                href={CONTACT_INSTAGRAM_URL}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`Instagram — ${CONTACT_INSTAGRAM_HANDLE}`}
                className="flex h-9 w-9 items-center justify-center rounded-full border border-[#D4AF37]/25 bg-white/[0.04] text-[#D4AF37] transition-all hover:-translate-y-0.5 hover:border-[#D4AF37] hover:bg-[#D4AF37] hover:text-[#0a261d]"
              >
                <InstagramIcon className="h-[16px] w-[16px]" />
              </a>
              <a
                href={CONTACT_YOUTUBE_URL}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="YouTube — İlen Design"
                className="flex h-9 w-9 items-center justify-center rounded-full border border-[#D4AF37]/25 bg-white/[0.04] text-[#D4AF37] transition-all hover:-translate-y-0.5 hover:border-[#D4AF37] hover:bg-[#D4AF37] hover:text-[#0a261d]"
              >
                <YoutubeIcon className="h-[16px] w-[16px]" />
              </a>
            </div>
          </div>
        </div>

        {/* Bottom bar */}
        <div className="mt-6 flex flex-col items-center justify-between gap-2 border-t border-white/5 pt-4 text-center text-[11px] text-stone-400 md:flex-row md:gap-6 md:text-left">
          <span className="tracking-wide">
            &copy; 2026 <span className="font-semibold text-stone-300">İlen Design</span>. Tüm hakları saklıdır.
          </span>
          <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1 md:justify-end">
            <Link to="/kullanim-sartlari" className="transition-colors hover:text-[#D4AF37]">
              Kullanım Şartları
            </Link>
            <span className="h-1 w-1 rounded-full bg-stone-700" aria-hidden="true" />
            <Link to="/cerez-politikasi" className="transition-colors hover:text-[#D4AF37]">
              Çerez Politikası
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
