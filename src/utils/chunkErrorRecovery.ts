// Stale-deploy chunk hatasi tespiti + tek seferlik otomatik reload.
//
// SORUN: Yeni bir Cloudflare deploy'u eski JS chunk dosyalarini siler. Hala onceki
// build'in HTML/webpack runtime'iyla acik duran sekmeler `_next/static/chunks/<hash>.js`
// isteyince 404 alir; sunucu 404 HTML donduren icin tarayici "Refused to execute
// script ... MIME type ('text/html')" + "ChunkLoadError: Loading chunk N failed" atar.
// Bu hata cogu zaman React render agacinin DISINDA (webpack async loader, prefetch,
// event handler'daki dynamic import) firladigi icin ErrorBoundary onu YAKALAYAMAZ;
// sonuc "Application error: a client-side exception has occurred" ekrani veya kategori
// degisiminde Next'in sert (full-page) navigasyona dusmesidir.
//
// COZUM: chunk hatasini tespit edip ayni yol icin SADECE BIR KEZ reload et. Reload
// taze HTML + taze chunk hash'lerini getirir. sessionStorage guard'i sonsuz reload
// dongusunu (gercekten kalici 404 ise) engeller.

const CHUNK_RECOVERY_KEY_PREFIX = 'ilen:chunk-recovery';

const CHUNK_ERROR_PATTERN =
  /ChunkLoadError|Loading chunk [\w-]+ failed|Failed to fetch dynamically imported module|Importing a module script failed|error loading dynamically imported module|'text\/html' is not executable/i;

const getErrorMessage = (value: unknown): string => {
  if (!value) return '';
  if (value instanceof Error) return `${value.name}: ${value.message}`;
  if (typeof value === 'string') return value;
  if (typeof value === 'object') {
    const maybe = value as { message?: unknown; reason?: unknown };
    if (typeof maybe.message === 'string') return maybe.message;
    if (maybe.reason) return getErrorMessage(maybe.reason);
  }
  return String(value);
};

export const isStaleChunkError = (value: unknown): boolean =>
  CHUNK_ERROR_PATTERN.test(getErrorMessage(value));

// Tek seferlik reload. Daha once bu yol icin reload denenmisse (kalici 404)
// tekrar denemez; false doner ki cagiran fallback UI gosterebilsin.
export const recoverFromStaleChunkError = (): boolean => {
  if (typeof window === 'undefined') return false;
  try {
    const recoveryKey = `${CHUNK_RECOVERY_KEY_PREFIX}:${window.location.pathname}`;
    if (sessionStorage.getItem(recoveryKey) === 'true') return false;
    sessionStorage.setItem(recoveryKey, 'true');
  } catch {
    // sessionStorage erisilemezse (private mode/quota) yine de bir kez reload dene;
    // guard olmadan dongu riski var ama chunk hatasinda taze HTML almak onceliklidir.
  }
  window.location.reload();
  return true;
};

// Basarili yuklemeden sonra guard'i temizle ki ileride (bir sonraki deploy)
// olusacak chunk hatasi yeniden reload tetikleyebilsin.
export const clearStaleChunkRecoveryFlag = (): void => {
  if (typeof window === 'undefined') return;
  try {
    sessionStorage.removeItem(`${CHUNK_RECOVERY_KEY_PREFIX}:${window.location.pathname}`);
  } catch {
    // yok say
  }
};
