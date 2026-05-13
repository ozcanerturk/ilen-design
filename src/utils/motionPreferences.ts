const REDUCED_MOTION_QUERY = '(prefers-reduced-motion: reduce)';

type ConnectionLike = {
  saveData?: boolean;
  effectiveType?: string;
};

const getConnection = (): ConnectionLike | null => {
  if (typeof navigator === 'undefined') return null;
  const nav = navigator as Navigator & {
    connection?: ConnectionLike;
    mozConnection?: ConnectionLike;
    webkitConnection?: ConnectionLike;
  };
  return nav.connection || nav.mozConnection || nav.webkitConnection || null;
};

export const prefersReducedMotion = () => {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return false;
  return window.matchMedia(REDUCED_MOTION_QUERY).matches;
};

export const prefersDataSaving = () => {
  const connection = getConnection();
  if (!connection) return false;
  if (connection.saveData === true) return true;
  const effectiveType = connection.effectiveType;
  return effectiveType === 'slow-2g' || effectiveType === '2g';
};

// Tek bir gate fonksiyonu: kullanıcı azaltılmış hareket istiyorsa veya
// veri tasarrufu modundaysa, otomatik medya animasyonlarını/sliderları
// durdurmak için false döner.
export const shouldRunAmbientMotion = () => !prefersReducedMotion() && !prefersDataSaving();

export const subscribeToMotionPreferenceChange = (callback: () => void) => {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return () => undefined;
  }
  const mediaQuery = window.matchMedia(REDUCED_MOTION_QUERY);
  mediaQuery.addEventListener('change', callback);
  return () => mediaQuery.removeEventListener('change', callback);
};
