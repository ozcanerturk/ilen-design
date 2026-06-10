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
const HomeContactSection: React.FC = () => (
  <section
    className="home-section home-product-section home-product-section--light home-contact-atelier-section"
    aria-labelledby="home-contact-heading"
  >
    <div className="home-contact-atelier-container">
      <div className="home-contact-atelier-info">
        <h2 id="home-contact-heading" className="home-contact-atelier-title">
          Atölye
        </h2>

        <a
          href={CONTACT_MAPS_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="home-contact-atelier-address"
        >
          {CONTACT_ADDRESS_FULL}
        </a>

        <div className="home-contact-atelier-group">
          <h3>Saatler</h3>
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
