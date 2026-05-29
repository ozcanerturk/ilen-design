'use client';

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
  return <AdminPanel />;
}
