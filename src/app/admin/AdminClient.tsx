'use client';

import { useEffect } from 'react';
import dynamic from 'next/dynamic';

// Admin paneli tamamen client-side. Firebase Auth, Firestore CRUD, drag-drop
// uploader vs. - hicbirisi server'da calismaz. ssr: false ile direkt
// hydrate'sa kadar bekleyen bir loading state goster.
//
// Mevcut src/legacy-pages/AdminPanel.tsx kendi icinde sekme state'i tutuyor,
// React Router'a bagimli degil - oldugu gibi mount ediliyor.
const AdminPanel = dynamic(() => import('@/src/legacy-pages/AdminPanel'), {
  ssr: false,
  loading: () => (
    <div className="admin-panel min-h-screen bg-stone-50 p-10 text-center font-sans text-sm font-semibold text-stone-500" role="status" aria-live="polite">
      Yonetici paneli yukleniyor...
    </div>
  ),
});

export default function AdminClient() {
  // Admin paneli HER ZAMAN acik tema. Kullanici public tarafta dark tema
  // secmisse <html>'de 'public-dark-theme' class'i (layout.tsx inline script
  // veya public shell tarafindan) eklenmis olabilir; bu durumda darkTheme.css
  // admin zeminini karartip yazilari beyaza ceviriyor. Admin mount oldugunda
  // class'i kaldiririz; unmount'ta (public'e donerken) kullanici tercihi dark
  // ise geri ekleriz ki public taraf eski davranisini korusun.
  useEffect(() => {
    const root = document.documentElement;
    const wasDark = root.classList.contains('public-dark-theme');
    root.classList.remove('public-dark-theme');

    return () => {
      let stillDark = false;
      try {
        stillDark = localStorage.getItem('homeDarkTheme') === 'true';
      } catch {
        stillDark = wasDark;
      }
      if (stillDark) root.classList.add('public-dark-theme');
    };
  }, []);

  return <AdminPanel />;
}
