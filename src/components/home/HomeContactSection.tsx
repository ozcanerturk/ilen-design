'use client';

import React from 'react';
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

// Anasayfa iletisim bolumu (SSS'den sonra): solda atölye bilgileri, sagda
// Google Maps haritasi. Hook'suz, veri fetch'i olmayan saf statik bilesen.
// Stil dili sitenin geri kalaniyla ayni: altin kicker + serif baslik +
// uppercase kucuk grup basliklari + yesil CTA. Dark tema override'lari
// darkTheme.css'te .home-contact-atelier-* class'larina bagli; class adlari
// korunmali.
const HomeContactSection: React.FC = () => (
  <section
    className="home-section home-product-section home-product-section--light home-contact-atelier-section"
    aria-labelledby="home-contact-heading"
  >
    <div className="home-contact-atelier-container">
      <div className="home-contact-atelier-info">
        <div className="mb-3 inline-flex items-center justify-center gap-2 text-[11px] font-bold uppercase tracking-[0.18em] text-[#D4AF37]">
          <span className="h-px w-6 bg-[#D4AF37]" aria-hidden="true" />
          Ziyaret Edin
          <span className="h-px w-6 bg-[#D4AF37]" aria-hidden="true" />
        </div>

        <h2 id="home-contact-heading" className="home-contact-atelier-title">
          Atölyemiz
        </h2>

        <a
          href={CONTACT_MAPS_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="home-contact-atelier-address"
        >
          {CONTACT_ADDRESS_FULL}
        </a>

        <div className="home-contact-atelier-groups">
          <div className="home-contact-atelier-group">
            <h3>Çalışma Saatleri</h3>
            <div className="home-contact-atelier-lines">
              {CONTACT_WORKING_HOURS.map((entry) => (
                <div key={entry.days}>
                  <p>{entry.days}</p>
                  <p>{entry.hours}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="home-contact-atelier-group">
            <h3>İletişim</h3>
            <a href={CONTACT_PHONE_HREF}>{CONTACT_PHONE_DISPLAY}</a>
            <a href={CONTACT_EMAIL_HREF}>{CONTACT_EMAIL}</a>
          </div>
        </div>

        <a
          href={CONTACT_MAPS_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-7 inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-[#0a261d] px-6 text-[11px] font-bold uppercase tracking-[0.14em] text-white shadow-sm transition-colors duration-300 hover:bg-[#D4AF37] hover:text-[#0a261d]"
        >
          Yol Tarifi Al
          <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M7 17 17 7" />
            <path d="M8 7h9v9" />
          </svg>
        </a>
      </div>

      <div className="home-contact-atelier-map">
        <iframe
          src={CONTACT_MAPS_EMBED_URL}
          title="İlen Design atölye konumu — Google Haritalar"
          className="h-full w-full border-0"
          loading="lazy"
          allowFullScreen
          referrerPolicy="no-referrer-when-downgrade"
        />
      </div>
    </div>
  </section>
);

export default HomeContactSection;
