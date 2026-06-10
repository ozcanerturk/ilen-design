'use client';

// 'use client': InlineIcons forwardRef kullandigi icin saf RSC'de calismaz;
// diger anasayfa SSR bolumleriyle ayni desende client bileseni olarak
// isaretlenir (yine de server'da HTML'e render edilir, hook/fetch yok).
import React from 'react';
import { Clock, Mail, MapPin, Phone } from '../ui/InlineIcons';
import {
  CONTACT_ADDRESS_FULL,
  CONTACT_EMAIL,
  CONTACT_EMAIL_HREF,
  CONTACT_MAPS_EMBED_URL,
  CONTACT_MAPS_URL,
  CONTACT_PHONE_DISPLAY,
  CONTACT_PHONE_HREF,
  CONTACT_WORKING_HOURS,
} from '../../constants/contact';

// Anasayfa iletisim bolumu (SSS'den sonra): solda iletisim bilgileri + calisma
// saatleri, sagda Google Maps haritasi. Hook'suz, veri fetch'i olmayan saf statik
// bilesen — hem server-render (page.tsx) hem legacy client akisinda (Home.tsx)
// ayni ciktiyi verir, hydration riski yok. Harita iframe'i loading="lazy" ile
// viewport'a yaklasinca yuklenir; LCP/ana is parcacigini etkilemez.
const HomeContactSection: React.FC = () => (
  <section className="home-section home-product-section home-product-section--light" aria-labelledby="home-contact-heading">
    <div className="home-section-container">
      <div className="home-section-intro home-info-section-header">
        <span className="home-section-kicker">Atölyemiz</span>
        <h2 id="home-contact-heading" className="home-section-heading text-stone-900">
          İletişim &amp; Ziyaret
        </h2>
        <div className="home-section-intro-divider" />
      </div>

      <div className="mx-auto grid max-w-6xl gap-4 overflow-hidden rounded-[1.35rem] border border-stone-100 bg-white shadow-xl shadow-stone-900/[0.06] sm:rounded-3xl md:gap-0 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
        {/* Sol: iletisim bilgileri + calisma saatleri */}
        <div className="relative overflow-hidden bg-[#0a261d] px-5 py-7 text-white sm:px-7 sm:py-8 lg:px-9 lg:py-10">
          <div className="pointer-events-none absolute right-0 top-0 h-56 w-56 -translate-y-1/2 translate-x-1/2 rounded-full bg-white opacity-5 blur-3xl" aria-hidden="true" />

          <div className="relative z-10 flex flex-col gap-5 md:gap-6">
            <a
              href={CONTACT_MAPS_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="group flex items-start gap-3.5 transition-transform hover:translate-x-1"
              aria-label="Atölye adresini Google Haritalar'da aç"
            >
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-white/10 bg-white/5 transition-colors group-hover:border-[#D4AF37]/50 group-hover:bg-[#D4AF37]/20 md:h-11 md:w-11">
                <MapPin className="h-4 w-4 text-[#D4AF37] md:h-5 md:w-5" />
              </span>
              <span className="min-w-0">
                <span className="mb-1 block text-[10px] font-bold uppercase tracking-[0.18em] text-stone-400 md:text-[11px]">Atölye Adresimiz</span>
                <span className="block text-sm font-medium leading-snug text-white/90 transition-colors group-hover:text-[#D4AF37] md:text-[15px]">
                  {CONTACT_ADDRESS_FULL}
                </span>
                <span className="mt-1 inline-block text-[11px] font-semibold text-[#D4AF37]/80 underline-offset-2 group-hover:underline">
                  Haritada görüntüle →
                </span>
              </span>
            </a>

            <a
              href={CONTACT_PHONE_HREF}
              className="group flex items-center gap-3.5 transition-transform hover:translate-x-1"
            >
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-white/10 bg-white/5 transition-colors group-hover:border-[#D4AF37]/50 group-hover:bg-[#D4AF37]/20 md:h-11 md:w-11">
                <Phone className="h-4 w-4 text-[#D4AF37] md:h-5 md:w-5" />
              </span>
              <span className="min-w-0">
                <span className="mb-1 block text-[10px] font-bold uppercase tracking-[0.18em] text-stone-400 md:text-[11px]">Telefon / WhatsApp</span>
                <span className="block text-sm font-medium tracking-wide text-white/90 transition-colors group-hover:text-[#D4AF37] md:text-[15px]">
                  {CONTACT_PHONE_DISPLAY}
                </span>
              </span>
            </a>

            <a
              href={CONTACT_EMAIL_HREF}
              className="group flex items-center gap-3.5 transition-transform hover:translate-x-1"
            >
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-white/10 bg-white/5 transition-colors group-hover:border-[#D4AF37]/50 group-hover:bg-[#D4AF37]/20 md:h-11 md:w-11">
                <Mail className="h-4 w-4 text-[#D4AF37] md:h-5 md:w-5" />
              </span>
              <span className="min-w-0">
                <span className="mb-1 block text-[10px] font-bold uppercase tracking-[0.18em] text-stone-400 md:text-[11px]">E-Posta Adresi</span>
                <span className="block truncate text-sm font-medium text-white/90 transition-colors group-hover:text-[#D4AF37] md:text-[15px]">
                  {CONTACT_EMAIL}
                </span>
              </span>
            </a>

            <div className="border-t border-white/10 pt-5 md:pt-6">
              <div className="mb-3 flex items-center gap-2.5">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-white/10 bg-white/5">
                  <Clock className="h-3.5 w-3.5 text-[#D4AF37]" />
                </span>
                <h3 className="text-[13px] font-bold uppercase tracking-[0.14em] text-white md:text-sm">
                  Çalışma Saatleri
                </h3>
              </div>
              <dl className="space-y-2">
                {CONTACT_WORKING_HOURS.map((entry) => (
                  <div
                    key={entry.days}
                    className="flex items-center justify-between gap-4 rounded-lg bg-white/[0.04] px-3.5 py-2.5"
                  >
                    <dt className="text-[13px] font-medium text-stone-300">{entry.days}</dt>
                    <dd className={`text-[13px] font-semibold ${entry.isClosed ? 'text-stone-400' : 'text-[#D4AF37]'}`}>
                      {entry.hours}
                    </dd>
                  </div>
                ))}
              </dl>
            </div>
          </div>
        </div>

        {/* Sag: Google Maps haritasi */}
        <div className="relative min-h-[280px] sm:min-h-[340px] lg:min-h-[460px]">
          <iframe
            src={CONTACT_MAPS_EMBED_URL}
            title="İlen Design atölye konumu — Google Haritalar"
            className="absolute inset-0 h-full w-full border-0"
            loading="lazy"
            allowFullScreen
            referrerPolicy="no-referrer-when-downgrade"
          />
          <a
            href={CONTACT_MAPS_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="absolute bottom-3 right-3 inline-flex h-10 items-center gap-1.5 rounded-xl bg-[#0a261d] px-4 text-[11px] font-bold uppercase tracking-[0.08em] text-white shadow-lg shadow-stone-900/20 transition-colors hover:bg-[#D4AF37] hover:text-[#0a261d] sm:bottom-4 sm:right-4"
          >
            <MapPin className="h-3.5 w-3.5" />
            Yol Tarifi Al
          </a>
        </div>
      </div>
    </div>
  </section>
);

export default HomeContactSection;
