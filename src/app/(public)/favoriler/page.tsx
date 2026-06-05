import type { Metadata } from 'next';
import HeroImagePreload from '../../_lib/HeroImagePreload';
import FavoritesClient from './FavoritesClient';

export const metadata: Metadata = {
  title: 'Favorilerim',
  robots: { index: false, follow: false },
};

export default function FavoritesPage() {
  return (
    <>
      <HeroImagePreload imageBase="/header-bg-2" />
      <FavoritesClient />
    </>
  );
}
