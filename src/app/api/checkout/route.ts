/**
 * Next.js Route Handler: Checkout (Odeme Baslatma)
 *
 * POST /api/checkout
 *
 * Akis:
 *   1) Feature flag (PAYMENTS_ENABLED) kapaliysa 404 -> uc canlida "yok" gibi davranir.
 *   2) Rate limit (IP) + reCAPTCHA v3 (action: 'checkout').
 *   3) Musteri/teslimat bilgisi dogrula (sanitizeCustomer).
 *   4) Siparis kalemlerini SUNUCUDA yetkili fiyatla (urun snapshot'i) yeniden kur
 *      -> client'tan gelen fiyat GUVENILMEZ.
 *   5) Firestore'a siparis yaz (status: pending).
 *   6) Aktif saglayici (resolvePaymentProvider, default mock) ile odeme baslat.
 *   7) Siparise providerRef yaz, client'i odeme sayfasina yonlendir.
 *
 * Cloudflare Worker env (Settings -> Variables and Secrets):
 *   PAYMENTS_ENABLED      - 'true' degilse uc kapali
 *   PAYMENT_PROVIDER      - 'mock' | 'iyzico' | 'paytr' (tanimsiz -> mock)
 *   RECAPTCHA_V3_SECRET   - reCAPTCHA v3 secret
 *   FIREBASE_SERVICE_ACCOUNT - Firestore yazimi icin
 *   (+ saglayiciya ozel anahtarlar, adapter eklenince)
 */

import { getCloudflareContext } from '@opennextjs/cloudflare';
import { createFirestoreDocument, updateFirestoreDocument } from '@/src/lib/firebase-admin-http';
import { getAllProducts } from '@/src/app/_lib/productSnapshot';
import { isPaymentsEnabledServer, ORDER_RULES } from '@/src/config/payments';
import {
  buildOrderItems,
  computeTotals,
  generateOrderNumber,
  sanitizeCustomer,
  type PriceResolver,
} from '@/src/lib/orders';
import { resolvePaymentProvider } from '@/src/lib/payments';
import type { CheckoutRequest, OrderRecord } from '@/src/types/order';

export const dynamic = 'force-dynamic';

interface CheckoutEnv {
  PAYMENTS_ENABLED?: string;
  PAYMENT_PROVIDER?: string;
  RECAPTCHA_V3_SECRET?: string;
  FIREBASE_SERVICE_ACCOUNT?: string;
}

const RECAPTCHA_VERIFY_URL = 'https://www.recaptcha.net/recaptcha/api/siteverify';
const RECAPTCHA_MIN_SCORE = 0.5;
const RECAPTCHA_EXPECTED_ACTION = 'checkout';

// IP rate limit (contact route ile ayni desen; Worker isolate basina in-memory).
const RATE_LIMIT_WINDOW_MS = 60_000;
const RATE_LIMIT_MAX = 5;
const rateByIp = new Map<string, { count: number; resetAt: number }>();

const checkRateLimit = (ip: string, now: number): number | null => {
  if (rateByIp.size > 512) {
    for (const [key, bucket] of rateByIp) if (bucket.resetAt <= now) rateByIp.delete(key);
  }
  const bucket = rateByIp.get(ip);
  if (!bucket || bucket.resetAt <= now) {
    rateByIp.set(ip, { count: 1, resetAt: now + RATE_LIMIT_WINDOW_MS });
    return null;
  }
  if (bucket.count >= RATE_LIMIT_MAX) return Math.ceil((bucket.resetAt - now) / 1000);
  bucket.count += 1;
  return null;
};

const jsonResponse = (status: number, body: Record<string, unknown>) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8' },
  });

const hashString = async (input: string): Promise<string> => {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(input));
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('')
    .slice(0, 32);
};

const verifyRecaptcha = async (secret: string, token: string, ip: string | null): Promise<boolean> => {
  const params = new URLSearchParams();
  params.append('secret', secret);
  params.append('response', token);
  if (ip) params.append('remoteip', ip);
  const res = await fetch(RECAPTCHA_VERIFY_URL, {
    method: 'POST',
    headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: params.toString(),
  });
  if (!res.ok) return false;
  const data = (await res.json()) as { success?: boolean; score?: number; action?: string };
  if (!data.success) return false;
  if (typeof data.action === 'string' && data.action !== RECAPTCHA_EXPECTED_ACTION) return false;
  if (typeof data.score === 'number' && data.score < RECAPTCHA_MIN_SCORE) return false;
  return true;
};

// Urun snapshot'indan id -> yetkili fiyat cozumleyici (fiyat client'tan ALINMAZ).
const buildPriceResolver = (): PriceResolver => {
  const byId = new Map(getAllProducts().map((p) => [p.id, p]));
  return (id: string) => {
    const p = byId.get(id);
    if (!p) return null;
    return {
      name: p.name,
      price: typeof p.price === 'number' ? p.price : 0,
      slug: p.seoSlug || p.id,
      imageUrl: p.imageUrl,
      isAvailable: p.isAvailable,
    };
  };
};

const resolveBaseUrl = (request: Request): string => {
  try {
    const proto = request.headers.get('x-forwarded-proto') || 'https';
    const host = request.headers.get('x-forwarded-host') || request.headers.get('host');
    if (host) return `${proto}://${host}`;
    return new URL(request.url).origin;
  } catch {
    return 'https://www.ilendesign.com';
  }
};

export async function POST(request: Request): Promise<Response> {
  const { env } = await getCloudflareContext({ async: true });
  const checkoutEnv = env as unknown as CheckoutEnv;

  // 1) Feature flag kapaliysa: uc "yok" gibi davransin.
  if (!isPaymentsEnabledServer(env as unknown as Record<string, unknown>)) {
    return jsonResponse(404, { success: false, error: 'Bulunamadı.' });
  }

  const remoteIp =
    request.headers.get('cf-connecting-ip') ||
    request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
    null;

  // 2a) Rate limit.
  if (remoteIp) {
    const retryAfter = checkRateLimit(remoteIp, Date.now());
    if (retryAfter !== null) {
      return new Response(
        JSON.stringify({ success: false, error: `Çok fazla istek. ${retryAfter} sn sonra deneyin.` }),
        { status: 429, headers: { 'content-type': 'application/json; charset=utf-8', 'retry-after': String(retryAfter) } },
      );
    }
  }

  let payload: CheckoutRequest;
  try {
    payload = (await request.json()) as CheckoutRequest;
  } catch {
    return jsonResponse(400, { success: false, error: 'Geçersiz istek gövdesi.' });
  }

  // 2b) reCAPTCHA + Firestore secret zorunlu.
  if (!checkoutEnv.RECAPTCHA_V3_SECRET) {
    return jsonResponse(500, { success: false, error: 'reCAPTCHA secret tanımlı değil.' });
  }
  if (!checkoutEnv.FIREBASE_SERVICE_ACCOUNT) {
    return jsonResponse(500, { success: false, error: 'Sipariş servisi yapılandırması eksik.' });
  }
  const recaptchaToken = typeof payload.recaptchaToken === 'string' ? payload.recaptchaToken : '';
  if (!recaptchaToken) {
    return jsonResponse(400, { success: false, error: 'reCAPTCHA token eksik.' });
  }

  // 3) Yasal onay (mesafeli satis + KVKK).
  if (ORDER_RULES.requireLegalConsent && payload.legalConsent !== true) {
    return jsonResponse(400, { success: false, error: 'Mesafeli satış sözleşmesi ve KVKK onayı gereklidir.' });
  }

  // 4) Musteri + kalemler.
  const { customer, error: customerError } = sanitizeCustomer(payload.customer);
  if (!customer) {
    return jsonResponse(400, { success: false, error: customerError ?? 'Teslimat bilgileri geçersiz.' });
  }
  const { items, error: itemsError } = buildOrderItems(
    Array.isArray(payload.items) ? payload.items : [],
    buildPriceResolver(),
  );
  if (itemsError || items.length === 0) {
    return jsonResponse(400, { success: false, error: itemsError ?? 'Sepet geçersiz.' });
  }

  try {
    // reCAPTCHA dogrula.
    const recaptchaOk = await verifyRecaptcha(checkoutEnv.RECAPTCHA_V3_SECRET, recaptchaToken, remoteIp);
    if (!recaptchaOk) {
      return jsonResponse(403, { success: false, error: 'Güvenlik doğrulaması başarısız. Lütfen tekrar deneyin.' });
    }

    const totals = computeTotals(items, ORDER_RULES.shippingFee);
    const now = new Date().toISOString();
    const orderNumber = generateOrderNumber();
    const ipHash = remoteIp
      ? await hashString(`${remoteIp}|${checkoutEnv.FIREBASE_SERVICE_ACCOUNT.slice(0, 16)}`)
      : undefined;
    const userAgent = request.headers.get('user-agent')?.slice(0, 240) || undefined;
    const provider = resolvePaymentProvider(env as unknown as Record<string, unknown>);

    const order: OrderRecord = {
      orderNumber,
      status: 'pending',
      items,
      subtotal: totals.subtotal,
      shippingFee: totals.shippingFee,
      total: totals.total,
      currency: ORDER_RULES.currency,
      customer,
      provider: provider.id,
      providerRef: null,
      legalConsent: true,
      createdAt: now,
      updatedAt: now,
      ipHash,
      userAgent,
    };

    // 5) Siparisi yaz (pending). items/customer ic nesneleri Firestore'a uygun.
    const { id: orderId } = await createFirestoreDocument(
      checkoutEnv.FIREBASE_SERVICE_ACCOUNT,
      'orders',
      order as unknown as Record<string, unknown>,
    );

    // 6) Odeme baslat (saglayici/mock).
    const payment = await provider.createPayment({
      orderId,
      order,
      baseUrl: resolveBaseUrl(request),
      env: env as unknown as Record<string, unknown>,
    });

    // 7) providerRef'i siparise islet.
    if (payment.providerRef) {
      await updateFirestoreDocument(
        checkoutEnv.FIREBASE_SERVICE_ACCOUNT,
        `orders/${orderId}`,
        { providerRef: payment.providerRef, updatedAt: new Date().toISOString() },
      ).catch(() => { /* providerRef yazimi kritik degil; odeme yine takip edilir */ });
    }

    return jsonResponse(200, {
      success: true,
      orderId,
      orderNumber,
      redirectUrl: payment.redirectUrl,
      iframeToken: payment.iframeToken,
    });
  } catch (err) {
    console.error('[/api/checkout] Hata:', err);
    return jsonResponse(500, { success: false, error: 'Sipariş oluşturulamadı. Lütfen tekrar deneyin.' });
  }
}

export function GET(): Response {
  return new Response('Method Not Allowed', { status: 405, headers: { allow: 'POST' } });
}
