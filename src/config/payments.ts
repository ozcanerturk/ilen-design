// Odeme altyapisi konfigurasyonu + feature flag.
//
// AMAC: Odeme akisini CANLI siteyi etkilemeden gelistirebilmek. Tum odeme UI'i
// ve API uclari bu flag arkasinda durur; flag KAPALI (default) iken site eski
// haliyle calisir -> sadece "WhatsApp ile Siparis" akisi gorunur.
//
// FLAG NASIL ACILIR:
//   - Client (UI gorunurlugu): VITE_PAYMENTS_ENABLED=true  (next.config.mjs
//     DefinePlugin koprusuyle import.meta.env'e gecer; bkz. KNOWN_VITE_KEYS)
//   - Server (API uclari): PAYMENTS_ENABLED=true  (Cloudflare Worker env / .dev.vars)
//
// Ikisi de string "true" olmali. Herhangi biri eksikse ilgili katman KAPALI kalir
// (guvenli default). Boylece "once API'yi acip UI'i kapali tut" gibi kademeli
// gecis mumkun.
//
// SAGLAYICI SECIMI: PAYMENT_PROVIDER env'i ('mock' | 'iyzico' | 'paytr' ...).
// Tanimsizsa 'mock' (sahte/sandbox saglayici) kullanilir -> gercek para hareketi
// OLMAZ, uctan uca test edilebilir. Gercek saglayici secilince tek bir adapter
// (src/lib/payments/) yazilip buraya baglanir.

export type PaymentProviderId = 'mock' | 'iyzico' | 'paytr';

// Client tarafi flag: UI (sepet "Kartla Ode" butonu, /odeme sayfasi) bunu okur.
// import.meta.env Vite-stili; Next build'inde DefinePlugin ile doldurulur.
export const isPaymentsEnabledClient = (): boolean => {
  try {
    return import.meta.env?.VITE_PAYMENTS_ENABLED === 'true';
  } catch {
    return false;
  }
};

// Server tarafi flag: API route'lari getCloudflareContext'ten gelen env ile cagirir.
export const isPaymentsEnabledServer = (env: Record<string, unknown> | undefined): boolean =>
  Boolean(env && env.PAYMENTS_ENABLED === 'true');

// Aktif saglayici kimligi (server env'inden). Tanimsiz/gecersizse 'mock'.
export const resolveProviderId = (
  env: Record<string, unknown> | undefined,
): PaymentProviderId => {
  const raw = typeof env?.PAYMENT_PROVIDER === 'string' ? env.PAYMENT_PROVIDER.trim() : '';
  if (raw === 'iyzico' || raw === 'paytr') return raw;
  return 'mock';
};

// Siparis is kurallari (tek yerden yonetilir; saglayici degisse de sabit kalir).
export const ORDER_RULES = {
  currency: 'TRY' as const,
  // Sepet limitleri useCart ile uyumlu olmali (client tarafi zaten sinirliyor;
  // bu sunucu tarafi ek savunma).
  maxItems: 100,
  maxQuantityPerItem: 99,
  // Kargo ucreti: su an "bolgeye gore degisir" modeli. Sabit ucret/esik
  // belirlenince burada tanimlanir. 0 = checkout'ta kargo ayrica hesaplanmaz
  // (WhatsApp/iletisimde netlesir). null = "checkout'ta kargo gosterme".
  shippingFee: 0,
  // KVKK / mesafeli satis sozlesmesi onayi zorunlu mu (yasal gereklilik: EVET).
  requireLegalConsent: true,
} as const;
