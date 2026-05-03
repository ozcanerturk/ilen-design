import React, { useEffect, useState } from 'react';
import { FirebaseProvider, useAuth } from '../components/FirebaseProvider';
import { signInWithPopup, GoogleAuthProvider, signOut } from 'firebase/auth';
import { collection, getDocs } from 'firebase/firestore';
import { auth } from '../services/firebaseAuth';
import { db } from '../services/firebaseDb';
import { useTheme } from '../contexts/ThemeContext';
import { CheckCircle, LogOut, RefreshCw, UploadCloud } from 'lucide-react';
import type { Product } from '../types';
import type { HeroBanner } from '../components/admin/AdminHeroBanners';
import { writeHomepageHeroSnapshot, writeHomepageProductSnapshot, writeHomepageStorySnapshot } from '../services/homepageSnapshotAdmin';
import type { HomepageStory } from '../services/homepageSnapshot';
import { requestSeoDeploy } from '../services/seoDeploy';

import AdminSettings from '../components/admin/AdminSettings';
import AdminAnnouncements from '../components/admin/AdminAnnouncements';
import AdminHeroBanners from '../components/admin/AdminHeroBanners';
import AdminProducts from '../components/admin/AdminProducts';
import AdminPortfolio from '../components/admin/AdminPortfolio';
import AdminFaq from '../components/admin/AdminFaq';
import AdminTestimonials from '../components/admin/AdminTestimonials';
import AdminStories from '../components/admin/AdminStories';
import Seo from '../components/Seo';

function AdminPanelContent() {
  const { user, loading, isAdmin } = useAuth();
  const { forceTheme } = useTheme();
  const [isRefreshingSnapshot, setIsRefreshingSnapshot] = useState(false);
  const [isPublishingSeo, setIsPublishingSeo] = useState(false);
  const [snapshotMessage, setSnapshotMessage] = useState('');
  const [seoDeployMessage, setSeoDeployMessage] = useState('');

  // Admin panelinde her zaman light tema zorla
  useEffect(() => {
    forceTheme('light');

    return () => {
      // Bileşenden çıkıldığında mevcut temayı geri yükle
      forceTheme(null);
    };
  }, [forceTheme]);

  const [errorMsg, setErrorMsg] = useState("");

  const [openSections, setOpenSections] = useState<{ [key: string]: boolean }>({
    products: true,
  });

  const toggleSection = (section: string) => {
    setOpenSections(prev => ({ ...prev, [section]: !prev[section] }));
  };

  useEffect(() => {
    if (user && !isAdmin && !loading) {
      setErrorMsg("Bu hesaba admin paneli erişim yetkisi verilmemiş.");
    }
  }, [user, isAdmin, loading]);

  const handleLogin = async () => {
    const provider = new GoogleAuthProvider();
    try {
      await signInWithPopup(auth, provider);
    } catch (err: any) {
      setErrorMsg("Giriş başarısız: " + err.message);
    }
  };

  const refreshHomepageSnapshot = async () => {
    setIsRefreshingSnapshot(true);
    setSnapshotMessage('');

    try {
      const [heroSnapshot, productsSnapshot, storiesSnapshot] = await Promise.all([
        getDocs(collection(db, 'heroBanners')),
        getDocs(collection(db, 'products')),
        getDocs(collection(db, 'stories')),
      ]);

      const heroBanners = heroSnapshot.docs
        .map((docSnap) => ({ id: docSnap.id, ...docSnap.data() } as HeroBanner))
        .sort((a, b) => (a.order || 0) - (b.order || 0));
      const products = productsSnapshot.docs.map((docSnap) => ({ id: docSnap.id, ...docSnap.data() } as Product));
      const stories = storiesSnapshot.docs
        .map((docSnap) => ({ id: docSnap.id, ...docSnap.data() } as HomepageStory))
        .sort((a, b) => (a.order || 0) - (b.order || 0));

      await Promise.all([
        writeHomepageHeroSnapshot(heroBanners),
        writeHomepageProductSnapshot(products),
        writeHomepageStorySnapshot(stories),
      ]);

      setSnapshotMessage('Ana sayfa snapshot yenilendi.');
    } catch (err: any) {
      setSnapshotMessage(`Snapshot yenilenemedi: ${err.message}`);
    } finally {
      setIsRefreshingSnapshot(false);
    }
  };

  const publishSeoDeploy = async () => {
    setIsPublishingSeo(true);
    setSeoDeployMessage('');

    try {
      const result = await requestSeoDeploy({
        source: 'admin:manual-seo-publish',
        reason: 'Admin panel manuel SEO yayin istegi',
        force: true,
      });

      if (result.triggered) {
        setSeoDeployMessage('SEO yayını tetiklendi. Sitemap ve prerender HTML Cloudflare build sonunda yenilenecek.');
      } else if (result.throttled) {
        setSeoDeployMessage(`SEO yayını zaten sırada. Yaklaşık ${result.retryAfterSeconds || 120} sn içinde tekrar istenebilir.`);
      } else {
        setSeoDeployMessage(result.message || 'SEO yayını isteği alındı.');
      }
    } catch (err: any) {
      setSeoDeployMessage(`SEO yayını tetiklenemedi: ${err.message || 'Bilinmeyen hata'}`);
    } finally {
      setIsPublishingSeo(false);
    }
  };

  if (loading) return <div className="p-10 text-center">Yükleniyor...</div>;

  if (!user) {
    return (
      <div className="min-h-screen pt-36 pb-12 flex items-center justify-center bg-stone-50">
        <div className="bg-white p-8 rounded-xl shadow-lg max-w-sm w-full text-center">
          <h2 className="text-2xl font-serif text-stone-900 mb-6">Yönetici Paneli</h2>
          {errorMsg && <p className="text-red-600 text-sm mb-4">{errorMsg}</p>}
          <button onClick={handleLogin} className="w-full py-3 bg-[#0a261d] text-[#D4AF37] font-bold rounded hover:bg-[#D4AF37] hover:text-[#0a261d] transition-colors">
            Google İle Giriş Yap
          </button>
        </div>
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="min-h-screen pt-36 pb-12 flex items-center justify-center bg-stone-50">
        <div className="bg-white p-8 rounded-xl shadow-lg max-w-sm w-full text-center border border-red-200">
          <div className="w-14 h-14 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <span className="text-red-600 text-2xl">✕</span>
          </div>
          <h2 className="text-xl font-bold text-stone-900 mb-2">Yetkisiz Erişim</h2>
          <p className="text-stone-500 text-sm mb-6">
            <strong>{user.email}</strong> adresi yönetici olarak tanımlı değil.
          </p>
          <button
            onClick={() => signOut(auth)}
            className="w-full py-3 bg-red-600 text-white font-bold rounded hover:bg-red-700 transition-colors"
          >
            Çıkış Yap
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen pt-36 pb-12 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">
      <div className="flex justify-between items-center mb-8 flex-wrap gap-4">
        <h1 className="text-3xl font-serif text-stone-900">Yönetim Paneli</h1>
        <div className="flex items-center gap-4">
          <button
            type="button"
            onClick={refreshHomepageSnapshot}
            disabled={isRefreshingSnapshot}
            className="inline-flex items-center gap-2 rounded-lg border border-stone-200 bg-white px-4 py-2 text-sm font-bold text-stone-700 shadow-sm transition-colors hover:border-[#D4AF37] hover:text-[#0a261d] disabled:opacity-60"
            title="Ana sayfa hero ve ürün özetlerini LCP için yenile"
          >
            {isRefreshingSnapshot ? (
              <RefreshCw className="h-4 w-4 animate-spin" />
            ) : (
              <CheckCircle className="h-4 w-4 text-[#D4AF37]" />
            )}
            Snapshot Yenile
          </button>
          <button
            type="button"
            onClick={publishSeoDeploy}
            disabled={isPublishingSeo}
            className="inline-flex items-center gap-2 rounded-lg border border-[#D4AF37]/35 bg-[#0a261d] px-4 py-2 text-sm font-bold text-[#D4AF37] shadow-sm transition-colors hover:bg-[#D4AF37] hover:text-[#0a261d] disabled:opacity-60"
            title="Cloudflare deploy hook ile sitemap ve prerender SEO çıktısını yenile"
          >
            {isPublishingSeo ? (
              <RefreshCw className="h-4 w-4 animate-spin" />
            ) : (
              <UploadCloud className="h-4 w-4" />
            )}
            SEO Yayınla
          </button>
          <div className="flex items-center gap-3 bg-white px-4 py-2 rounded-lg border border-stone-200 shadow-sm">
            <div className="w-8 h-8 bg-[#0a261d] rounded-full flex items-center justify-center text-[#D4AF37] font-bold text-sm">
              {user.email?.charAt(0).toUpperCase()}
            </div>
            <span className="text-sm font-medium text-stone-700 truncate max-w-[150px]">{user.email}</span>
            <button
              onClick={() => signOut(auth)}
              className="ml-2 text-stone-400 hover:text-red-600 transition-colors p-1"
              title="Çıkış Yap"
            >
              <LogOut className="w-5 h-5" />
            </button>
          </div>
        </div>
      </div>

      {snapshotMessage && (
        <div className={`mb-6 rounded-lg border px-4 py-3 text-sm font-medium ${
          snapshotMessage.startsWith('Snapshot yenilenemedi')
            ? 'border-red-200 bg-red-50 text-red-700'
            : 'border-emerald-200 bg-emerald-50 text-emerald-700'
        }`}>
          {snapshotMessage}
        </div>
      )}

      {seoDeployMessage && (
        <div className={`mb-6 rounded-lg border px-4 py-3 text-sm font-medium ${
          seoDeployMessage.startsWith('SEO yayını tetiklenemedi')
            ? 'border-red-200 bg-red-50 text-red-700'
            : 'border-emerald-200 bg-emerald-50 text-emerald-700'
        }`}>
          {seoDeployMessage}
        </div>
      )}

      <AdminSettings />

      <AdminProducts openSections={openSections} toggleSection={toggleSection} />

      <AdminAnnouncements openSections={openSections} toggleSection={toggleSection} />
      
      <AdminHeroBanners openSections={openSections} toggleSection={toggleSection} />

      <AdminPortfolio openSections={openSections} toggleSection={toggleSection} />

      <AdminFaq openSections={openSections} toggleSection={toggleSection} />

      <AdminTestimonials openSections={openSections} toggleSection={toggleSection} />

      <AdminStories openSections={openSections} toggleSection={toggleSection} />

    </div>
  );
}

export default function AdminPanel() {
  return (
    <>
      <Seo title="Yönetici Paneli | ilen Design" robots="noindex,nofollow,noarchive" />
      <FirebaseProvider>
        <AdminPanelContent />
      </FirebaseProvider>
    </>
  );
}
