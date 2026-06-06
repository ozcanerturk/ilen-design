import type { Metadata } from 'next';
import OdemeMockClient from './OdemeMockClient';

// SADECE gelistirme/test icin (PAYMENT_PROVIDER=mock). Gercek saglayici secilince
// bu sayfaya hic yonlendirilmez. Indekslenmez.
export const metadata: Metadata = {
  title: 'Test Ödeme',
  robots: { index: false, follow: false },
};

export default function OdemeMockPage() {
  return <OdemeMockClient />;
}
