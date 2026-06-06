import type { Metadata } from 'next';
import OdemeClient from './OdemeClient';

// Checkout sayfasi indekslenmemeli (kullaniciya ozel, gecici akis).
export const metadata: Metadata = {
  title: 'Ödeme',
  robots: { index: false, follow: false },
};

export default function OdemePage() {
  return <OdemeClient />;
}
