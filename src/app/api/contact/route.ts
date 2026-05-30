/**
 * Next.js Route Handler: Iletisim Formu Gonderimi
 *
 * POST /api/contact
 *
 * - reCAPTCHA v3 token'i Google ile dogrular (skor >= 0.5)
 * - Mesaji Resend REST API uzerinden gonderir
 * - Tum secret'lar Cloudflare Workers env (Settings -> Variables and Secrets)
 *
 * Cloudflare Workers env'de tanimli olmasi gereken degiskenler:
 *   RECAPTCHA_V3_SECRET   - Google reCAPTCHA v3 secret key
 *   RESEND_API_KEY        - Resend API key
 *   RESEND_FROM_EMAIL     - Gonderici e-posta (Resend dogrulanmis domain)
 *   RESEND_TO_EMAIL       - Mesajlarin iletilecegi adres
 *
 * Eski functions/api/contact.ts'den ayni mantik tasinmistir; sadece signature
 * Next route handler formatina cevrilmis ve env okuma OpenNext getCloudflareContext'e.
 */

import { getCloudflareContext } from '@opennextjs/cloudflare';

// OpenNext'te route handler'lar Worker ortaminda calisir; `runtime = 'edge'`
// EKLENMEZ - OpenNext edge runtime'i ayri fonksiyon ister ve build'i patlatir.
// Default (Node.js) runtime OpenNext tarafindan Worker'a uyarlanir.
// Dinamik olmasi icin force-dynamic yeterli.
export const dynamic = 'force-dynamic';

interface ContactEnv {
  RECAPTCHA_V3_SECRET?: string;
  RESEND_API_KEY?: string;
  RESEND_FROM_EMAIL?: string;
  RESEND_TO_EMAIL?: string;
}

interface ContactPayload {
  fromName?: unknown;
  fromEmail?: unknown;
  phone?: unknown;
  message?: unknown;
  kvkkAccepted?: unknown;
  recaptchaToken?: unknown;
}

const MIN_SCORE = 0.5;
const EXPECTED_ACTION = 'contact_form';
const MAX_FIELD_LENGTH = 2000;
const MAX_MESSAGE_LENGTH = 5000;
const RECAPTCHA_VERIFY_URL = 'https://www.recaptcha.net/recaptcha/api/siteverify';
const RESEND_SEND_URL = 'https://api.resend.com/emails';

// IP bazli rate limit. reCAPTCHA v3 asil savunma; bu ek katman cift-tiklama /
// basit spam dalgalarini erkenden (reCAPTCHA/Resend cagrisi YAPMADAN) keser ve
// Resend maliyet riskini dusurur. NOT: Worker isolate'i basina in-memory'dir
// (kalici/dagitik DEGIL); tam dagitik limit icin KV/Durable Object gerekir.
const RATE_LIMIT_WINDOW_MS = 60_000;
const RATE_LIMIT_MAX = 3;

interface RateBucket {
  count: number;
  resetAt: number;
}
const contactRateByIp = new Map<string, RateBucket>();

// Donen deger: izin verilirse null; engellenirse kalan saniye.
const checkRateLimit = (ip: string, now: number): number | null => {
  // Map sinirsiz buyumesin: ara sira suresi dolmus kayitlari temizle.
  if (contactRateByIp.size > 512) {
    for (const [key, bucket] of contactRateByIp) {
      if (bucket.resetAt <= now) contactRateByIp.delete(key);
    }
  }

  const bucket = contactRateByIp.get(ip);
  if (!bucket || bucket.resetAt <= now) {
    contactRateByIp.set(ip, { count: 1, resetAt: now + RATE_LIMIT_WINDOW_MS });
    return null;
  }
  if (bucket.count >= RATE_LIMIT_MAX) {
    return Math.ceil((bucket.resetAt - now) / 1000);
  }
  bucket.count += 1;
  return null;
};

const sanitizeString = (value: unknown, maxLength: number): string => {
  if (typeof value !== 'string') return '';
  const trimmed = value.trim();
  if (!trimmed) return '';
  return trimmed.slice(0, maxLength);
};

const escapeHtml = (value: string): string =>
  value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

const jsonResponse = (status: number, body: Record<string, unknown>) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8' },
  });

class ContactError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

const verifyRecaptchaToken = async (
  secret: string,
  token: string,
  remoteIp: string | null
): Promise<void> => {
  const params = new URLSearchParams();
  params.append('secret', secret);
  params.append('response', token);
  if (remoteIp) params.append('remoteip', remoteIp);

  const response = await fetch(RECAPTCHA_VERIFY_URL, {
    method: 'POST',
    headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: params.toString(),
  });

  if (!response.ok) {
    throw new ContactError(503, 'reCAPTCHA dogrulanamadi.');
  }

  const data = (await response.json()) as {
    success?: boolean;
    score?: number;
    action?: string;
    'error-codes'?: string[];
  };

  if (!data.success) {
    throw new ContactError(403, 'reCAPTCHA dogrulamasi basarisiz.');
  }
  if (typeof data.action === 'string' && data.action !== EXPECTED_ACTION) {
    throw new ContactError(403, 'Gecersiz dogrulama eylemi.');
  }
  if (typeof data.score === 'number' && data.score < MIN_SCORE) {
    throw new ContactError(403, 'Bot etkinligi tespit edildi.');
  }
};

interface ContactFields {
  fromName: string;
  fromEmail: string;
  phone: string;
  message: string;
}

const buildEmailBodies = (fields: ContactFields) => {
  const subject = `Yeni iletisim mesaji: ${fields.fromName}`.slice(0, 200);
  const text =
    `Ad Soyad: ${fields.fromName}\n` +
    `E-posta: ${fields.fromEmail}\n` +
    `Telefon: ${fields.phone}\n\n` +
    `Mesaj:\n${fields.message}\n`;
  const html =
    `<div style="font-family:Arial,sans-serif;font-size:14px;line-height:1.6;color:#111">` +
    `<h2 style="margin:0 0 16px">Yeni iletisim formu mesaji</h2>` +
    `<p><strong>Ad Soyad:</strong> ${escapeHtml(fields.fromName)}</p>` +
    `<p><strong>E-posta:</strong> ${escapeHtml(fields.fromEmail)}</p>` +
    `<p><strong>Telefon:</strong> ${escapeHtml(fields.phone)}</p>` +
    `<p><strong>Mesaj:</strong></p>` +
    `<div style="white-space:pre-wrap;padding:12px;border-left:3px solid #ccc;background:#f7f7f7">${escapeHtml(fields.message)}</div>` +
    `</div>`;
  return { subject, html, text };
};

const sendEmailViaResend = async (env: ContactEnv, fields: ContactFields): Promise<void> => {
  const { subject, html, text } = buildEmailBodies(fields);
  const payload = {
    from: env.RESEND_FROM_EMAIL,
    to: [env.RESEND_TO_EMAIL],
    reply_to: fields.fromEmail,
    subject,
    html,
    text,
  };

  let response: Response;
  try {
    response = await fetch(RESEND_SEND_URL, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        authorization: `Bearer ${env.RESEND_API_KEY}`,
      },
      body: JSON.stringify(payload),
    });
  } catch (err) {
    console.error('[/api/contact] Resend network error:', err);
    throw new ContactError(503, 'Mesaj servisine ulasilamadi.');
  }

  if (!response.ok) {
    const errText = await response.text().catch(() => '<okunamadi>');
    console.error('[/api/contact] Resend HTTP error:', response.status, errText);
    throw new ContactError(502, 'Mesaj gonderilemedi.');
  }
};

export async function POST(request: Request): Promise<Response> {
  const { env } = await getCloudflareContext({ async: true });
  const contactEnv = env as unknown as ContactEnv;

  const remoteIp =
    request.headers.get('cf-connecting-ip') ||
    request.headers.get('x-forwarded-for') ||
    null;

  // Rate limit: gövde okuma / reCAPTCHA / Resend cagrilarindan ONCE. IP yoksa
  // (beklenmez ama) limit atlanir; reCAPTCHA yine korur.
  if (remoteIp) {
    const retryAfter = checkRateLimit(remoteIp, Date.now());
    if (retryAfter !== null) {
      return new Response(
        JSON.stringify({
          success: false,
          error: `Cok fazla istek. Lutfen ${retryAfter} saniye sonra tekrar deneyin.`,
        }),
        {
          status: 429,
          headers: {
            'content-type': 'application/json; charset=utf-8',
            'retry-after': String(retryAfter),
          },
        }
      );
    }
  }

  let payload: ContactPayload;
  try {
    payload = (await request.json()) as ContactPayload;
  } catch {
    return jsonResponse(400, { success: false, error: 'Gecersiz istek govdesi.' });
  }

  const recaptchaToken = sanitizeString(payload.recaptchaToken, 4096);
  if (!recaptchaToken) {
    return jsonResponse(400, { success: false, error: 'reCAPTCHA token eksik.' });
  }

  const fromName = sanitizeString(payload.fromName, MAX_FIELD_LENGTH);
  const fromEmail = sanitizeString(payload.fromEmail, MAX_FIELD_LENGTH);
  const phone = sanitizeString(payload.phone, MAX_FIELD_LENGTH);
  const message = sanitizeString(payload.message, MAX_MESSAGE_LENGTH);
  const kvkkAccepted = payload.kvkkAccepted === true;

  if (!fromName || !fromEmail || !phone || !message) {
    return jsonResponse(400, { success: false, error: 'Tum alanlar zorunludur.' });
  }
  if (!kvkkAccepted) {
    return jsonResponse(400, { success: false, error: 'KVKK onayi gereklidir.' });
  }

  const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  if (!emailPattern.test(fromEmail)) {
    return jsonResponse(400, { success: false, error: 'Gecersiz e-posta adresi.' });
  }

  if (!contactEnv.RECAPTCHA_V3_SECRET) {
    return jsonResponse(500, { success: false, error: 'reCAPTCHA secret tanimli degil.' });
  }
  if (
    !contactEnv.RESEND_API_KEY ||
    !contactEnv.RESEND_FROM_EMAIL ||
    !contactEnv.RESEND_TO_EMAIL
  ) {
    return jsonResponse(500, { success: false, error: 'Mail servisi konfigurasyonu eksik.' });
  }

  try {
    await verifyRecaptchaToken(contactEnv.RECAPTCHA_V3_SECRET, recaptchaToken, remoteIp);
    await sendEmailViaResend(contactEnv, { fromName, fromEmail, phone, message });
    return jsonResponse(200, { success: true });
  } catch (err) {
    if (err instanceof ContactError) {
      return jsonResponse(err.status, { success: false, error: err.message });
    }
    console.error('[/api/contact] Beklenmeyen hata:', err);
    return jsonResponse(500, { success: false, error: 'Beklenmeyen bir hata olustu.' });
  }
}

export function GET(): Response {
  return new Response('Method Not Allowed', { status: 405, headers: { allow: 'POST' } });
}
