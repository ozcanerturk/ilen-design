import type { Metadata } from 'next';
import OdemeSonucClient from './OdemeSonucClient';

export const metadata: Metadata = {
  title: 'Ödeme Sonucu',
  robots: { index: false, follow: false },
};

export default function OdemeSonucPage() {
  return <OdemeSonucClient />;
}
