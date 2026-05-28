/**
 * Cloudflare Pages Function: Iletisim Formu Gonderimi
 *
 * POST /api/contact
 *
 * - reCAPTCHA v3 token'i Google ile dogrular (skor >= 0.5)
 * - Mesaji Resend REST API uzerinden gonderir
 * - Tum secret'lar Cloudflare Pages env (Secret tipi) altinda
 *
 * Cloudflare Pages env'de tanimli olmasi gereken degiskenler:
 *   RECAPTCHA_V3_SECRET   - Google reCAPTCHA v3 secret key
 *   RESEND_API_KEY        - Resend API key (https://resend.com/api-keys)
 *   RESEND_FROM_EMAIL     - Gonderici e-posta (Resend'de dogrulanmis domain'den, orn. noreply@ilendesign.com)
 *   RESEND_TO_EMAIL       - Mesajlarin iletilecegi adres (orn. info@ilendesign.com)
 */

interface Env {
  RECAPTCHA_V3_SECRET: string;
  RESEND_API_KEY: string;
  RESEND_FROM_EMAIL: string;
  RESEND_TO_EMAIL: string;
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

interface ContactFields {
  fromName: string;
  fromEmail: string;
  phone: string;
  message: string;
}

const buildEmailBodies = (fields: ContactFields): { subject: string; html: string; text: string } => {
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

const sendEmailViaResend = async (env: Env, fields: ContactFields): Promise<void> => {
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
    const text = await response.text().catch(() => '<okunamadi>');
    console.error('[/api/contact] Resend HTTP error:', response.status, text);
    throw new ContactError(502, 'Mesaj gonderilemedi.');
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
  if (
    !context.env.RESEND_API_KEY ||
    !context.env.RESEND_FROM_EMAIL ||
    !context.env.RESEND_TO_EMAIL
  ) {
    return json(500, { success: false, error: 'Mail servisi konfigurasyonu eksik.' });
  }

  const remoteIp =
    context.request.headers.get('cf-connecting-ip') ||
    context.request.headers.get('x-forwarded-for') ||
    null;

  try {
    await verifyRecaptchaToken(context.env.RECAPTCHA_V3_SECRET, recaptchaToken, remoteIp);

    await sendEmailViaResend(context.env, { fromName, fromEmail, phone, message });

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
