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

// PERF (mobil): Google Maps embed iframe'i ~300KB+ harici JS yukler. iframe
// loading=lazy olsa bile Chrome'un lazy mesafe esigi genis oldugu icin sayfa
// acilisinda (LCP penceresinde) inmeye basliyordu. iframe artik SSR HTML'inde
// YOK; kullanici bolume yaklasinca (IntersectionObserver, 600px marj) mount
// edilir. JS yoksa/IO yoksa da "Yol Tarifi Al" linki zaten calisir.
const useMountWhenNear = (rootMargin = '600px 0px') => {
  const targetRef = React.useRef<HTMLDivElement | null>(null);
  const [isNear, setIsNear] = React.useState(false);

  React.useEffect(() => {
    const target = targetRef.current;
    if (!target) return undefined;
    if (typeof IntersectionObserver === 'undefined') {
      setIsNear(true);
      return undefined;
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting || entry.intersectionRatio > 0) {
          setIsNear(true);
          observer.disconnect();
        }
      },
      { rootMargin }
    );
    observer.observe(target);
    return () => observer.disconnect();
  }, [rootMargin]);

  return { targetRef, isNear };
};

// Anasayfa iletisim bolumu (SSS'den sonra): solda atölye bilgileri, sagda
// Google Maps haritasi. Stil dili sitenin geri kalaniyla ayni: altin kicker +
// serif baslik + uppercase kucuk grup basliklari + yesil CTA. Dark tema
// override'lari darkTheme.css'te .home-contact-atelier-* class'larina bagli;
// class adlari korunmali.
const HomeContactSection: React.FC = () => {
  const { targetRef: mapRef, isNear: shouldLoadMap } = useMountWhenNear();

  return (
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

      <div className="home-contact-atelier-map" ref={mapRef}>
        {shouldLoadMap ? (
          <iframe
            src={CONTACT_MAPS_EMBED_URL}
            title="İlen Design atölye konumu — Google Haritalar"
            className="h-full w-full border-0"
            loading="lazy"
            allowFullScreen
            referrerPolicy="no-referrer-when-downgrade"
          />
        ) : (
          /* Harita mount edilene kadar ayni alani kaplayan placeholder (zero CLS).
             JS calismayan ortamda da adres linki yukarida zaten mevcut. */
          <a
            href={CONTACT_MAPS_URL}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="İlen Design atölye konumunu Google Haritalar'da aç"
            className="flex h-full w-full items-center justify-center bg-[#eef1ee] text-[11px] font-bold uppercase tracking-[0.14em] text-[#0a261d]"
          >
            Haritayı Görüntüle
          </a>
        )}
      </div>
    </div>
  </section>
  );
};

export default HomeContactSection;
