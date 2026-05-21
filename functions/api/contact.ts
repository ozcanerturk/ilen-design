/**
 * Cloudflare Pages Function: İletişim Formu Gönderimi
 *
 * POST /api/contact
 *
 * - reCAPTCHA v3 token'i Google ile dogrular (skor >= 0.5)
 * - Mesaji EmailJS REST API uzerinden gonderir
 * - Tum secret'lar Cloudflare Pages env (Secret tipi) altinda
 *
 * Cloudflare Pages env'de tanimli olmasi gereken secret'lar:
 *   RECAPTCHA_V3_SECRET   - Google reCAPTCHA v3 secret key
 *   EMAILJS_SERVICE_ID    - EmailJS service id
 *   EMAILJS_TEMPLATE_ID   - EmailJS template id
 *   EMAILJS_PUBLIC_KEY    - EmailJS public key (user_id)
 *   EMAILJS_PRIVATE_KEY   - EmailJS private key (accessToken)
 */

interface Env {
  RECAPTCHA_V3_SECRET: string;
  EMAILJS_SERVICE_ID: string;
  EMAILJS_TEMPLATE_ID: string;
  EMAILJS_PUBLIC_KEY: string;
  EMAILJS_PRIVATE_KEY: string;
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
const EMAILJS_SEND_URL = 'https://api.emailjs.com/api/v1.0/email/send';

const sanitizeString = (value: unknown, maxLength: number): string => {
  if (typeof value !== 'string') return '';
  const trimmed = value.trim();
  if (!trimmed) return '';
  return trimmed.slice(0, maxLength);
};

const json = (status: number, body: Record<string, unknown>): Response =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8' },
  });

const verifyRecaptchaToken = async (
  secret: string,
  token: string,
  remoteIp: string | null,
): Promise<{ score: number | null; action: string | null }> => {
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

  return {
    score: typeof data.score === 'number' ? data.score : null,
    action: typeof data.action === 'string' ? data.action : null,
  };
};

const sendEmailViaEmailJs = async (
  env: Env,
  templateParams: Record<string, string>,
): Promise<void> => {
  const payload = {
    service_id: env.EMAILJS_SERVICE_ID,
    template_id: env.EMAILJS_TEMPLATE_ID,
    user_id: env.EMAILJS_PUBLIC_KEY,
    accessToken: env.EMAILJS_PRIVATE_KEY || undefined,
    template_params: templateParams,
  };

  let response: Response;
  try {
    response = await fetch(EMAILJS_SEND_URL, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(payload),
    });
  } catch (err) {
    console.error('[/api/contact] EmailJS network error:', err);
    throw new ContactError(503, 'EmailJS servisine ulasilamadi.');
  }

  if (!response.ok) {
    const text = await response.text().catch(() => '<okunamadi>');
    console.error('[/api/contact] EmailJS HTTP error:', response.status, text);
    // Hata mesajini response'a da koy — debug icin gecici (canlida cikan ham EmailJS yanitini Network tab'da gormek mumkun).
    throw new ContactError(502, `EmailJS reddetti (${response.status}): ${text.slice(0, 300)}`);
  }
};

class ContactError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

export const onRequestPost = async (context: {
  request: Request;
  env: Env;
}): Promise<Response> => {
  let payload: ContactPayload;
  try {
    payload = (await context.request.json()) as ContactPayload;
  } catch {
    return json(400, { success: false, error: 'Gecersiz istek govdesi.' });
  }

  const recaptchaToken = sanitizeString(payload.recaptchaToken, 4096);
  if (!recaptchaToken) {
    return json(400, { success: false, error: 'reCAPTCHA token eksik.' });
  }

  const fromName = sanitizeString(payload.fromName, MAX_FIELD_LENGTH);
  const fromEmail = sanitizeString(payload.fromEmail, MAX_FIELD_LENGTH);
  const phone = sanitizeString(payload.phone, MAX_FIELD_LENGTH);
  const message = sanitizeString(payload.message, MAX_MESSAGE_LENGTH);
  const kvkkAccepted = payload.kvkkAccepted === true;

  if (!fromName || !fromEmail || !phone || !message) {
    return json(400, { success: false, error: 'Tum alanlar zorunludur.' });
  }
  if (!kvkkAccepted) {
    return json(400, { success: false, error: 'KVKK onayi gereklidir.' });
  }

  const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  if (!emailPattern.test(fromEmail)) {
    return json(400, { success: false, error: 'Gecersiz e-posta adresi.' });
  }

  if (!context.env.RECAPTCHA_V3_SECRET) {
    return json(500, { success: false, error: 'reCAPTCHA secret tanimli degil.' });
  }
  if (!context.env.EMAILJS_SERVICE_ID || !context.env.EMAILJS_TEMPLATE_ID || !context.env.EMAILJS_PUBLIC_KEY) {
    return json(500, { success: false, error: 'EmailJS konfigurasyonu eksik.' });
  }

  const remoteIp =
    context.request.headers.get('cf-connecting-ip') ||
    context.request.headers.get('x-forwarded-for') ||
    null;

  try {
    await verifyRecaptchaToken(context.env.RECAPTCHA_V3_SECRET, recaptchaToken, remoteIp);

    await sendEmailViaEmailJs(context.env, {
      from_name: fromName,
      from_email: fromEmail,
      phone,
      message,
    });

    return json(200, { success: true });
  } catch (err) {
    if (err instanceof ContactError) {
      return json(err.status, { success: false, error: err.message });
    }
    console.error('[/api/contact] Beklenmeyen hata:', err);
    return json(500, { success: false, error: 'Beklenmeyen bir hata olustu.' });
  }
};

export const onRequest = (): Response =>
  new Response('Method Not Allowed', { status: 405, headers: { allow: 'POST' } });
