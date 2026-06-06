// Paylasilabilir reCAPTCHA v3 token uretici (client).
//
// Legacy Contact.tsx icindeki ayni mantik; checkout gibi yeni formlarin da
// kullanabilmesi icin util'e tasindi. Legacy dosyalara DOKUNULMADI (kendi
// kopyalari calismaya devam ediyor). Action parametriktir:
//   - 'checkout'      (odeme)
//   - 'contact_form'  (iletisim)  -> legacy kendi kopyasini kullanir
//   - 'submit_review' (yorum)
//
// Site key: import.meta.env.VITE_RECAPTCHA_V3_SITE_KEY (Next DefinePlugin koprusu).

declare global {
  interface Window {
    grecaptcha?: {
      ready: (callback: () => void) => void;
      execute: (siteKey: string, options: { action: string }) => Promise<string>;
    };
  }
}

const RECAPTCHA_SCRIPT_SELECTOR = 'script[data-recaptcha-v3="true"]';
let recaptchaScriptPromise: Promise<void> | null = null;

const getSiteKey = (): string => {
  try {
    return (import.meta.env?.VITE_RECAPTCHA_V3_SITE_KEY as string | undefined)?.trim() || '';
  } catch {
    return '';
  }
};

const loadRecaptchaScript = (siteKey: string): Promise<void> => {
  if (typeof window === 'undefined') return Promise.reject(new Error('No window'));
  if (recaptchaScriptPromise) return recaptchaScriptPromise;

  recaptchaScriptPromise = new Promise<void>((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>(RECAPTCHA_SCRIPT_SELECTOR);
    if (existing) {
      if (window.grecaptcha?.execute) {
        resolve();
        return;
      }
      existing.addEventListener('load', () => resolve(), { once: true });
      existing.addEventListener('error', () => reject(new Error('reCAPTCHA script load failed')), { once: true });
      return;
    }

    const script = document.createElement('script');
    script.src = `https://www.recaptcha.net/recaptcha/api.js?render=${encodeURIComponent(siteKey)}`;
    script.async = true;
    script.defer = true;
    script.dataset.recaptchaV3 = 'true';
    script.onload = () => resolve();
    script.onerror = () => {
      recaptchaScriptPromise = null;
      reject(new Error('reCAPTCHA script load failed'));
    };
    document.head.appendChild(script);
  });

  return recaptchaScriptPromise;
};

// Verilen action icin reCAPTCHA v3 token uretir. Site key tanimsizsa bos string
// doner (cagiran taraf token zorunlulugunu kendi degerlendirir).
export const executeRecaptcha = async (action: string, attempt = 0): Promise<string> => {
  const siteKey = getSiteKey();
  if (!siteKey) return '';

  await loadRecaptchaScript(siteKey);

  const stubDeadline = Date.now() + 3000;
  while (!window.grecaptcha?.ready && Date.now() < stubDeadline) {
    await new Promise((resolve) => setTimeout(resolve, 50));
  }
  if (!window.grecaptcha?.ready) throw new Error('grecaptcha not ready');

  await new Promise<void>((resolve) => window.grecaptcha!.ready(resolve));
  if (!window.grecaptcha.execute) throw new Error('grecaptcha.execute unavailable');

  try {
    return await window.grecaptcha.execute(siteKey, { action });
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    if (attempt < 1 && /invalid site key|not loaded/i.test(message)) {
      await new Promise((resolve) => setTimeout(resolve, 300));
      return executeRecaptcha(action, attempt + 1);
    }
    throw err;
  }
};
