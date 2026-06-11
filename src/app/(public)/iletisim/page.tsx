import type { Metadata } from 'next';
import {
  buildLocalBusinessSchema,
  buildOrganizationSchema,
  buildWebPageSchema,
  canonicalUrl,
} from '@/src/utils/seo';
import {
  CONTACT_ADDRESS_FULL,
  CONTACT_EMAIL,
  CONTACT_EMAIL_HREF,
  CONTACT_INSTAGRAM_HANDLE,
  CONTACT_INSTAGRAM_URL,
  CONTACT_MAPS_URL,
  CONTACT_PHONE_DISPLAY,
  CONTACT_PHONE_HREF,
} from '@/src/constants/contact';
import { seoToMetadata } from '../../_lib/seoToMetadata';
import StructuredData from '../../_lib/StructuredData';
import HeroImagePreload from '../../_lib/HeroImagePreload';
import ContactClient from './ContactClient';

const seoDescription = 'İlen Design ile ahşap saksı, bahçe çiti, özel ölçü dış mekan tasarımları ve sipariş süreçleri için telefon, WhatsApp, e-posta veya iletişim formu üzerinden bağlantı kurun.';
const seoCanonicalUrl = canonicalUrl('/iletisim');

export const metadata: Metadata = seoToMetadata({
  title: 'İletişim',
  description: seoDescription,
  canonical: seoCanonicalUrl,
  ogTitle: 'İletişim - İlen Design',
  ogDescription: seoDescription,
  ogUrl: seoCanonicalUrl,
});

export default function ContactPage() {
  return (
    <>
      <HeroImagePreload imageBase="/header-bg-2" />
      {/* JSON-LD: dogru telefon/e-posta/adres yapisal veride. Asil ContactClient
          ssr:false oldugu icin Googlebot interaktif sayfayi goremez; bu sema +
          asagidaki sr-only blok ham HTML'de dogru iletisim bilgilerini sunar
          (Google eski/otomatik snippet yerine bunlari indekslesin). */}
      <StructuredData
        data={[
          buildOrganizationSchema(),
          buildLocalBusinessSchema(),
          buildWebPageSchema('İletişim - İlen Design', seoDescription, '/iletisim', 'ContactPage'),
        ]}
      />

      {/* SEO: Googlebot JS calistirmadan da dogru iletisim bilgilerini gorsun.

          Baslik <h2> — gorunur <h1>'i Contact.tsx'teki "İletişim Bilgileri" saglar.
          Burada da <h1> kullanmak SSR HTML'inde IKI <h1> olusturuyordu (canli
          denetimde tespit edildi). Sayfa basina TEK <h1> kurali. */}
      <div className="sr-only">
        <h2>İletişim - İlen Design</h2>
        <p>{seoDescription}</p>
        <dl>
          <dt>Telefon / WhatsApp</dt>
          <dd>
            <a href={CONTACT_PHONE_HREF}>{CONTACT_PHONE_DISPLAY}</a>
          </dd>
          <dt>E-Posta</dt>
          <dd>
            <a href={CONTACT_EMAIL_HREF}>{CONTACT_EMAIL}</a>
          </dd>
          <dt>Atölye Adresi</dt>
          <dd>
            <a href={CONTACT_MAPS_URL} rel="noopener noreferrer">
              {CONTACT_ADDRESS_FULL}
            </a>
          </dd>
          <dt>Instagram</dt>
          <dd>
            <a href={CONTACT_INSTAGRAM_URL} rel="noopener noreferrer">
              {CONTACT_INSTAGRAM_HANDLE}
            </a>
          </dd>
        </dl>
      </div>

      <ContactClient />
    </>
  );
}
