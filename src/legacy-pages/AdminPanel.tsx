import React, { useState } from 'react';
import '../admin.css';
import { FirebaseProvider, useAuth } from '../components/FirebaseProvider';
import { signInWithPopup, GoogleAuthProvider, signOut } from 'firebase/auth';
import { auth } from '../services/firebaseAuth';
import { AlertTriangle, ChevronDown, LogOut, RefreshCw, UploadCloud, X } from 'lucide-react';
import { requestSeoDeploy } from '../services/seoDeploy';
import Seo from '../components/Seo';
import { AdminToastViewport } from '../components/ui/AdminToast';
import { getAdminAccessState } from '../utils/adminAccessState';

type AdminSectionKey =
  | 'productCardMessages'
  | 'products'
  | 'productReviews'
  | 'customerRegistry'
  | 'blog'
  | 'announcement'
  | 'about'
  | 'productionProcess'
  | 'hero'
  | 'portfolio'
  | 'faq'
  | 'testimonials';

type AdminSectionProps = {
  openSections: Record<string, boolean>;
  toggleSection: (section: string) => void;
};

type AdminSectionConfig = {
  key: AdminSectionKey;
  title: string;
  description: string;
  accentClassName: string;
  component: React.LazyExoticComponent<React.ComponentType<AdminSectionProps>>;
};

const getSettledErrorMessage = (reason: unknown) =>
  reason instanceof Error ? reason.message : 'Bilinmeyen hata';

const AdminSettings = React.lazy(() => import('../components/admin/AdminSettings'));
const AdminProductCardMessages = React.lazy(() => import('../components/admin/AdminProductCardMessages'));
const AdminProducts = React.lazy(() => import('../components/admin/AdminProducts'));
const AdminProductReviews = React.lazy(() => import('../components/admin/AdminProductReviews'));
const AdminCustomerRegistry = React.lazy(() => import('../components/admin/AdminCustomerRegistry'));
const AdminBlog = React.lazy(() => import('../components/admin/AdminBlog'));
const AdminAnnouncements = React.lazy(() => import('../components/admin/AdminAnnouncements'));
const AdminAbout = React.lazy(() => import('../components/admin/AdminAbout'));
const AdminProductionProcess = React.lazy(() => import('../components/admin/AdminProductionProcess'));
const AdminHeroBanners = React.lazy(() => import('../components/admin/AdminHeroBanners'));
const AdminPortfolio = React.lazy(() => import('../components/admin/AdminPortfolio'));
const AdminFaq = React.lazy(() => import('../components/admin/AdminFaq'));
const AdminTestimonials = React.lazy(() => import('../components/admin/AdminTestimonials'));

const ADMIN_SECTIONS: AdminSectionConfig[] = [
  {
    key: 'productCardMessages',
    title: 'Ürün Kart Yazıları',
    description: 'Fiyat üstünde görünen uyarı yazılarını yönetin',
    accentClassName: 'bg-red-50 text-red-600',
    component: AdminProductCardMessages,
  },
  {
    key: 'products',
    title: 'Ürün Yönetimi',
    description: 'Ürün ekleyin, düzenleyin, aktif/pasif yapın ve filtreleyin',
    accentClassName: 'bg-[#0a261d]/10 text-[#0a261d]',
    component: AdminProducts,
  },
  {
    key: 'productReviews',
    title: 'Ürün Yorumları',
    description: 'Site formundan ve WhatsApp/e-posta ile gelen yorumları yönetin, doğrulayın, yanıtlayın',
    accentClassName: 'bg-amber-100 text-amber-700',
    component: AdminProductReviews,
  },
  {
    key: 'customerRegistry',
    title: 'Müşteri Defteri',
    description: 'Sipariş veren müşterileri kaydedin — yorum doğrulamasında otomatik eşleştirme yapılır',
    accentClassName: 'bg-sky-100 text-sky-700',
    component: AdminCustomerRegistry,
  },
  {
    key: 'blog',
    title: 'Blog Yazıları',
    description: 'SEO odaklı rehber yazılarını yönetin (örn. "ahşap saksı seçimi")',
    accentClassName: 'bg-emerald-100 text-emerald-700',
    component: AdminBlog,
  },
  {
    key: 'announcement',
    title: 'Duyuru Bantı Yönetimi',
    description: 'Sitenin en üstünde kayan duyuru yazılarını yönetin',
    accentClassName: 'bg-amber-100 text-amber-700',
    component: AdminAnnouncements,
  },
  {
    key: 'about',
    title: 'Hakkımızda Yönetimi',
    description: 'Hakkımızda sayfasındaki görselleri yönetin',
    accentClassName: 'bg-lime-100 text-lime-800',
    component: AdminAbout,
  },
  {
    key: 'productionProcess',
    title: 'Üretim Sürecimiz',
    description: 'Atölye fotoğraflarını, YouTube videosunu ve giriş yazısını yönetin',
    accentClassName: 'bg-amber-100 text-amber-800',
    component: AdminProductionProcess,
  },
  {
    key: 'hero',
    title: 'Anasayfa Banner Yönetimi',
    description: 'Hero bölümündeki bannerları yönetin',
    accentClassName: 'bg-[#0a261d]/10 text-[#0a261d]',
    component: AdminHeroBanners,
  },
  {
    key: 'portfolio',
    title: 'Portfolyo Yönetimi',
    description: 'Portfolyo görselleri ve videolarını yönetin',
    accentClassName: 'bg-sky-100 text-sky-700',
    component: AdminPortfolio,
  },
  {
    key: 'faq',
    title: 'SSS Yönetimi',
    description: 'Sık sorulan soruları düzenleyin',
    accentClassName: 'bg-violet-100 text-violet-700',
    component: AdminFaq,
  },
  {
    key: 'testimonials',
    title: 'Müşteri Yorumları',
    description: 'Referans yorumlarını yönetin',
    accentClassName: 'bg-emerald-100 text-emerald-700',
    component: AdminTestimonials,
  },
];

const AdminSectionPlaceholder = ({
  section,
  onOpen,
}: {
  section: AdminSectionConfig;
  onOpen: () => void;
}) => (
  <div className="mb-6 overflow-hidden rounded-xl border border-stone-100 bg-white shadow-sm">
    <button
      type="button"
      onClick={onOpen}
      className="flex w-full items-center justify-between bg-stone-50 p-6 transition-colors hover:bg-stone-100"
    >
      <div className="flex items-center gap-3">
        <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${section.accentClassName}`}>
          <span className="text-sm font-black">{section.title.charAt(0)}</span>
        </div>
        <div className="text-left">
          <h2 className="text-xl font-bold text-stone-900">{section.title}</h2>
          <p className="text-sm font-normal text-stone-500">{section.description}</p>
        </div>
      </div>
      <div className="ml-4 flex shrink-0 items-center gap-3">
        <span className="rounded-full bg-stone-100 px-2.5 py-1 text-xs font-bold text-stone-500">
          Açınca yüklenir
        </span>
        <ChevronDown className="h-5 w-5 text-stone-500" />
      </div>
    </button>
  </div>
);

const AdminSectionLoading = () => (
  <div className="mb-6 rounded-xl border border-stone-100 bg-white p-6 shadow-sm">
    <div className="flex items-center gap-3 text-sm font-semibold text-stone-500">
      <RefreshCw className="h-4 w-4 animate-spin text-[#D4AF37]" />
      Modül yükleniyor...
    </div>
  </div>
);

function AdminPanelContent() {
  const { user, loading, isAdmin } = useAuth();
  const [isPublishingSeo, setIsPublishingSeo] = useState(false);
  const [isSeoDeployConfirmOpen, setIsSeoDeployConfirmOpen] = useState(false);
  const [isSigningOut, setIsSigningOut] = useState(false);
  const [seoDeployMessage, setSeoDeployMessage] = useState('');

  const [errorMsg, setErrorMsg] = useState("");

  const [openSections, setOpenSections] = useState<Record<string, boolean>>({});
  const [loadedSections, setLoadedSections] = useState<Record<string, boolean>>({});

  const toggleSection = (section: string) => {
    setOpenSections(prev => {
      const nextOpen = !prev[section];
      if (nextOpen) {
        setLoadedSections((loaded) => ({ ...loaded, [section]: true }));
      }
      return { ...prev, [section]: nextOpen };
    });
  };

  const openLazySection = (section: AdminSectionKey) => {
    setLoadedSections((prev) => ({ ...prev, [section]: true }));
    setOpenSections((prev) => ({ ...prev, [section]: true }));
  };


  const handleLogin = async () => {
    const provider = new GoogleAuthProvider();
    try {
      await signInWithPopup(auth, provider);
    } catch (err) {
      setErrorMsg(`Giriş başarısız: ${getSettledErrorMessage(err)}`);
    }
  };

  const handleSignOut = async () => {
    setIsSigningOut(true);
    setErrorMsg('');

    try {
      await signOut(auth);
    } catch (err) {
      setErrorMsg(`Çıkış yapılamadı: ${getSettledErrorMessage(err)}`);
    } finally {
      setIsSigningOut(false);
    }
  };

  const publishSeoDeploy = async () => {
    setIsSeoDeployConfirmOpen(false);
    setIsPublishingSeo(true);
    setSeoDeployMessage('');

    try {
      const result = await requestSeoDeploy({
        source: 'admin:manual-seo-publish',
        reason: 'Admin panel manuel SEO yayin istegi',
        force: true,
      });

      if (result.triggered) {
        setSeoDeployMessage('Canlı yayın tetiklendi. Snapshot, sitemap ve prerender HTML Cloudflare build sonunda yenilenecek.');
      } else if (result.throttled) {
        setSeoDeployMessage(`Canlı yayın zaten sırada. Yaklaşık ${result.retryAfterSeconds || 120} sn içinde tekrar istenebilir.`);
      } else {
        setSeoDeployMessage(result.message || 'Canlı yayın isteği alındı.');
      }
    } catch (err) {
      setSeoDeployMessage(`Canlı yayın tetiklenemedi: ${getSettledErrorMessage(err)}`);
    } finally {
      setIsPublishingSeo(false);
    }
  };

  const accessState = getAdminAccessState({ loading, user, isAdmin });

  if (accessState === 'loading') return <div className="p-10 text-center">Yükleniyor...</div>;

  if (accessState === 'login') {
    return (
      <div className="admin-panel flex min-h-screen items-center justify-center bg-stone-50 px-4 py-12 font-sans">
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

  if (accessState === 'unauthorized') {
    return (
      <div className="admin-panel flex min-h-screen items-center justify-center bg-stone-50 px-4 py-12 font-sans">
        <div className="bg-white p-8 rounded-xl shadow-lg max-w-sm w-full text-center border border-red-200">
          <div className="w-14 h-14 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <span className="text-red-600 text-2xl">✕</span>
          </div>
          <h2 className="text-xl font-bold text-stone-900 mb-2">Yetkisiz Erişim</h2>
          <p className="text-stone-500 text-sm mb-6">
            <strong>{user?.email}</strong> adresi yönetici olarak tanımlı değil.
          </p>
          <button
            type="button"
            onClick={handleSignOut}
            disabled={isSigningOut}
            className="w-full py-3 bg-red-600 text-white font-bold rounded hover:bg-red-700 transition-colors disabled:cursor-not-allowed disabled:opacity-60"
          >
            Çıkış Yap
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="admin-panel mx-auto min-h-screen max-w-7xl px-4 py-10 font-sans sm:px-6 lg:px-8 xl:px-0">
      <div className="flex justify-between items-center mb-8 flex-wrap gap-4">
        <h1 className="text-3xl font-serif text-stone-900">Yönetim Paneli</h1>
        <div className="flex items-center gap-4">
          <button
            type="button"
            onClick={() => setIsSeoDeployConfirmOpen(true)}
            disabled={isPublishingSeo}
            className="inline-flex items-center gap-2 rounded-lg border border-[#D4AF37]/35 bg-[#0a261d] px-4 py-2 text-sm font-bold text-[#D4AF37] shadow-sm transition-colors hover:bg-[#D4AF37] hover:text-[#0a261d] disabled:opacity-60"
            title="GitHub Actions ile snapshot, sitemap ve Cloudflare Worker çıktısını yenile"
          >
            {isPublishingSeo ? (
              <RefreshCw className="h-4 w-4 animate-spin" />
            ) : (
              <UploadCloud className="h-4 w-4" />
            )}
            Canlıya Yayınla
          </button>
          <div className="flex items-center gap-3 bg-white px-4 py-2 rounded-lg border border-stone-200 shadow-sm">
            <div className="w-8 h-8 bg-[#0a261d] rounded-full flex items-center justify-center text-[#D4AF37] font-bold text-sm">
              {user?.email?.charAt(0).toUpperCase()}
            </div>
            <span className="text-sm font-medium text-stone-700 truncate max-w-[150px]">{user?.email}</span>
            <button
              type="button"
              onClick={handleSignOut}
              disabled={isSigningOut}
              className="ml-2 text-stone-400 hover:text-red-600 transition-colors p-1 disabled:cursor-not-allowed disabled:opacity-50"
              title="Çıkış Yap"
            >
              <LogOut className="w-5 h-5" />
            </button>
          </div>
        </div>
      </div>

      {seoDeployMessage && (
        <div className={`mb-6 rounded-lg border px-4 py-3 text-sm font-medium ${
          seoDeployMessage.startsWith('Canlı yayın tetiklenemedi')
            ? 'border-red-200 bg-red-50 text-red-700'
            : 'border-emerald-200 bg-emerald-50 text-emerald-700'
        }`}>
          {seoDeployMessage}
        </div>
      )}

      {isSeoDeployConfirmOpen && (
        <div className="fixed inset-0 z-[80] flex items-center justify-center bg-stone-950/45 px-4 py-6 backdrop-blur-sm" role="dialog" aria-modal="true" aria-labelledby="seo-deploy-confirm-title">
          <div className="w-full max-w-md rounded-xl bg-white p-6 shadow-2xl">
            <div className="mb-4 flex items-start justify-between gap-4">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-amber-100 text-amber-700">
                  <AlertTriangle className="h-5 w-5" aria-hidden="true" />
                </span>
                <h2 id="seo-deploy-confirm-title" className="text-lg font-bold text-stone-900">Canlı yayın başlatılsın mı?</h2>
              </div>
              <button
                type="button"
                onClick={() => setIsSeoDeployConfirmOpen(false)}
                className="rounded-lg p-1.5 text-stone-400 transition-colors hover:bg-stone-100 hover:text-stone-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4AF37]/55"
                aria-label="Onay penceresini kapat"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>
            <p className="mb-6 text-sm leading-6 text-stone-600">
              GitHub Actions deploy çalışır; Firestore snapshot, sitemap, blog/ürün HTML çıktıları yenilenip Cloudflare Worker canlıya alınır.
            </p>
            <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={() => setIsSeoDeployConfirmOpen(false)}
                className="rounded-lg border border-stone-200 bg-white px-4 py-2 text-sm font-bold text-stone-700 transition-colors hover:bg-stone-50"
              >
                Vazgeç
              </button>
              <button
                type="button"
                onClick={publishSeoDeploy}
                disabled={isPublishingSeo}
                className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#0a261d] px-4 py-2 text-sm font-bold text-[#D4AF37] transition-colors hover:bg-[#D4AF37] hover:text-[#0a261d] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {isPublishingSeo && <RefreshCw className="h-4 w-4 animate-spin" aria-hidden="true" />}
                Yayını Başlat
              </button>
            </div>
          </div>
        </div>
      )}

      <React.Suspense fallback={<AdminSectionLoading />}>
        <AdminSettings />
      </React.Suspense>

      {ADMIN_SECTIONS.map((section) => {
        const SectionComponent = section.component;
        const shouldRenderSection = loadedSections[section.key] || openSections[section.key];

        if (!shouldRenderSection) {
          return (
            <AdminSectionPlaceholder
              key={section.key}
              section={section}
              onOpen={() => openLazySection(section.key)}
            />
          );
        }

        return (
          <React.Suspense key={section.key} fallback={<AdminSectionLoading />}>
            <SectionComponent openSections={openSections} toggleSection={toggleSection} />
          </React.Suspense>
        );
      })}

    </div>
  );
}

export default function AdminPanel() {
  return (
    <>
      <Seo title="Yönetici Paneli | İlen Design" robots="noindex,nofollow,noarchive" />
      <FirebaseProvider>
        <AdminToastViewport />
        <AdminPanelContent />
      </FirebaseProvider>
    </>
  );
}
