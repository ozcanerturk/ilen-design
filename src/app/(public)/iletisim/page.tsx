import type { Metadata } from 'next';
import { canonicalUrl } from '@/src/utils/seo';
import { seoToMetadata } from '../../_lib/seoToMetadata';
import ContactClient from './ContactClient';

const seoDescription = 'İlen Design ile ahşap saksı, bahçe çiti, özel ölçü dış mekan tasarımları ve sipariş süreçleri için telefon, WhatsApp, e-posta veya iletişim formu üzerinden bağlantı kurun.';
const seoCanonicalUrl = canonicalUrl('/iletisim');

export const metadata: Metadata = seoToMetadata({
  title: 'İletişim | İlen Design',
  description: seoDescription,
  canonical: seoCanonicalUrl,
  ogTitle: 'İletişim | İlen Design',
  ogDescription: seoDescription,
  ogUrl: seoCanonicalUrl,
});

export default function ContactPage() {
  return <ContactClient />;
}
