import { PRODUCTS_MOBILE_NAV_SCROLL_KEY } from '../constants/storage';

// Urun listesine (/urunler veya /urunler/[kategori]) giden linklerde en uste
// kaydirma istegini isaretler. Kalici urun listesi (urunler/layout.tsx) zaten bir
// /urunler sayfasindayken REMOUNT OLMAZ; bu yuzden mount'taki scroll-to-top
// tetiklenmez ve kullanici asagida kalir / window virtualizer scrollMargin'i ile
// footer'a dusebilir. sessionStorage flag'i Products.tsx'teki effect tarafindan
// okunup tuketilir; anlik + rAF + kisa gecikmeli scroll ise tarayicinin konum geri
// yuklemesini ezerek taze mount durumunda da guvenilir sonuc verir.
//
// AYNI-URL TIKLAMASI: Kullanici ZATEN bulundugu sayfanin linkine tiklarsa (orn.
// /urunler/indirimli'deyken FIRSATLAR'a) react-router HIC navigasyon yapmaz ->
// location effect'i (Products.tsx) calismaz, flag tuketilmez. Eski kodda yine de
// anlik scrollTo + rAF + 140ms timeout caliyordu; bu seri, virtualizer'in o anki
// yeniden olcumuyle yarisinca once footer goruluyor sonra en uste ziplaniyordu.
// Bu durumda flag kurmadan TEK seferlik yumusak scroll yeter (yaris + ziplama yok).
const scrollWindowTop = (behavior: ScrollBehavior = 'auto') => {
  window.scrollTo({ top: 0, left: 0, behavior });
};

// Hedef yol ZATEN aktif yolla ayni mi? (pathname [+ search]). react-router bu
// durumda navigasyon yapmaz; scroll'u kendimiz yumusak yapariz.
const isSameLocation = (to: string): boolean => {
  if (typeof window === 'undefined') return false;
  try {
    const target = new URL(to, window.location.origin);
    return (
      target.pathname === window.location.pathname &&
      target.search === window.location.search
    );
  } catch {
    return false;
  }
};

export const requestProductsScrollTop = (to?: string): void => {
  if (typeof window === 'undefined') return;

  // Zaten o sayfadaysak: navigasyon olmayacak. Flag kurmak yerine tek seferlik
  // yumusak scroll yap; rAF/timeout serisi ile virtualizer arasindaki yaris
  // (footer flash -> en uste ziplama) tamamen onlenir.
  if (to && isSameLocation(to)) {
    scrollWindowTop('smooth');
    return;
  }

  try {
    window.sessionStorage.setItem(PRODUCTS_MOBILE_NAV_SCROLL_KEY, '1');
  } catch {
    // Best-effort scroll restoration hint.
  }

  scrollWindowTop();
  window.requestAnimationFrame(() => scrollWindowTop());
  window.setTimeout(() => scrollWindowTop(), 140);
};
