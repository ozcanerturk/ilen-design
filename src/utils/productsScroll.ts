import { PRODUCTS_MOBILE_NAV_SCROLL_KEY } from '../constants/storage';

// Urun listesine (/urunler veya /urunler/[kategori]) giden linklerde en uste
// kaydirma istegini isaretler. Kalici urun listesi (urunler/layout.tsx) zaten bir
// /urunler sayfasindayken REMOUNT OLMAZ; bu yuzden mount'taki scroll-to-top
// tetiklenmez ve kullanici asagida kalir / window virtualizer scrollMargin'i ile
// footer'a dusebilir. sessionStorage flag'i Products.tsx'teki effect tarafindan
// okunup tuketilir; anlik + rAF + kisa gecikmeli scroll ise tarayicinin konum geri
// yuklemesini ezerek taze mount durumunda da guvenilir sonuc verir.
export const requestProductsScrollTop = (): void => {
  if (typeof window === 'undefined') return;

  try {
    window.sessionStorage.setItem(PRODUCTS_MOBILE_NAV_SCROLL_KEY, '1');
  } catch {
    // Best-effort scroll restoration hint.
  }

  const scrollTop = () => window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
  scrollTop();
  window.requestAnimationFrame(scrollTop);
  window.setTimeout(scrollTop, 140);
};
