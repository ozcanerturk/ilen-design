/**
 * Firebase Cloud Function: İletişim Formu Gönderimi
 *
 * Bu fonksiyon, istemciden gelen reCAPTCHA v3 token'ını Google ile doğrular,
 * skor 0.5'in altındaysa reddeder, üstündeyse mesajı EmailJS REST API üzerinden gönderir.
 *
 * Avantajları:
 *  - EmailJS public/private key'leri client'a sızmaz (sunucu tarafında tutulur)
 *  - reCAPTCHA v3 score sunucu tarafında doğrulanır (gerçek koruma)
 *  - Rate limit, IP logging, audit trail eklenebilir
 *
 * Gerekli Cloud Function ortam değişkenleri (Firebase Functions config veya `.env`):
 *   RECAPTCHA_V3_SECRET   - Google reCAPTCHA v3 secret key
 *   EMAILJS_SERVICE_ID    - EmailJS service id
 *   EMAILJS_TEMPLATE_ID   - EmailJS template id
 *   EMAILJS_PUBLIC_KEY    - EmailJS public key (user_id)
 *   EMAILJS_PRIVATE_KEY   - EmailJS private key (accessToken, isteğe bağlı ama önerilir)
 *
 * `firebase functions:secrets:set RECAPTCHA_V3_SECRET` (her secret için)
 */

const { onCall, HttpsError } = require('firebase-functions/v2/https');
const { defineSecret } = require('firebase-functions/params');
const { getApps, initializeApp } = require('firebase-admin/app');
const { getFirestore, FieldValue } = require('firebase-admin/firestore');

if (getApps().length === 0) {
  initializeApp();
}

const RECAPTCHA_V3_SECRET = defineSecret('RECAPTCHA_V3_SECRET');
const EMAILJS_SERVICE_ID = defineSecret('EMAILJS_SERVICE_ID');
const EMAILJS_TEMPLATE_ID = defineSecret('EMAILJS_TEMPLATE_ID');
const EMAILJS_PUBLIC_KEY = defineSecret('EMAILJS_PUBLIC_KEY');
const EMAILJS_PRIVATE_KEY = defineSecret('EMAILJS_PRIVATE_KEY');

const MIN_SCORE = 0.5;
const EXPECTED_ACTION = 'contact_form';
const MAX_FIELD_LENGTH = 2000;
const MAX_MESSAGE_LENGTH = 5000;
const RECAPTCHA_VERIFY_URL = 'https://www.recaptcha.net/recaptcha/api/siteverify';
const EMAILJS_SEND_URL = 'https://api.emailjs.com/api/v1.0/email/send';

const sanitizeString = (value, maxLength) => {
  if (typeof value !== 'string') return '';
  const trimmed = value.trim();
  if (!trimmed) return '';
  return trimmed.slice(0, maxLength);
};

const verifyRecaptchaToken = async (token, remoteIp) => {
  const params = new URLSearchParams();
  params.append('secret', RECAPTCHA_V3_SECRET.value());
  params.append('response', token);
  if (remoteIp) params.append('remoteip', remoteIp);

  let response;
  try {
    response = await fetch(RECAPTCHA_VERIFY_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: params.toString(),
    });
  } catch (err) {
    console.error('[contactFormSubmit] reCAPTCHA verify network error:', err);
    throw new HttpsError('unavailable', 'reCAPTCHA dogrulama servisine ulasilamadi.');
  }

  if (!response.ok) {
    console.error('[contactFormSubmit] reCAPTCHA verify HTTP error:', response.status);
    throw new HttpsError('unavailable', 'reCAPTCHA dogrulanamadi.');
  }

  const data = await response.json();
  if (!data.success) {
    console.warn('[contactFormSubmit] reCAPTCHA reddedildi:', data['error-codes']);
    throw new HttpsError('permission-denied', 'reCAPTCHA dogrulamasi basarisiz.');
  }

  if (typeof data.action === 'string' && data.action !== EXPECTED_ACTION) {
    console.warn('[contactFormSubmit] Beklenmeyen reCAPTCHA action:', data.action);
    throw new HttpsError('permission-denied', 'Gecersiz dogrulama eylemi.');
  }

  if (typeof data.score === 'number' && data.score < MIN_SCORE) {
    console.warn('[contactFormSubmit] Dusuk reCAPTCHA skoru:', data.score);
    throw new HttpsError('permission-denied', 'Bot etkinligi tespit edildi.');
  }

  return { score: data.score, action: data.action };
};

const sendEmailViaEmailJs = async (templateParams) => {
  const payload = {
    service_id: EMAILJS_SERVICE_ID.value(),
    template_id: EMAILJS_TEMPLATE_ID.value(),
    user_id: EMAILJS_PUBLIC_KEY.value(),
    accessToken: EMAILJS_PRIVATE_KEY.value() || undefined,
    template_params: templateParams,
  };

  let response;
  try {
    response = await fetch(EMAILJS_SEND_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
  } catch (err) {
    console.error('[contactFormSubmit] EmailJS network error:', err);
    throw new HttpsError('unavailable', 'Mesaj servisi su anda ulasilamiyor.');
  }

  if (!response.ok) {
    const text = await response.text().catch(() => '');
    console.error('[contactFormSubmit] EmailJS HTTP error:', response.status, text);
    throw new HttpsError('internal', 'Mesaj gonderilemedi.');
  }
};

exports.submitContactForm = onCall(
  {
    region: 'europe-west1',
    enforceAppCheck: true,
    secrets: [
      RECAPTCHA_V3_SECRET,
      EMAILJS_SERVICE_ID,
      EMAILJS_TEMPLATE_ID,
      EMAILJS_PUBLIC_KEY,
      EMAILJS_PRIVATE_KEY,
    ],
  },
  async (request) => {
    const data = request.data || {};

    const recaptchaToken = typeof data.recaptchaToken === 'string' ? data.recaptchaToken.trim() : '';
    if (!recaptchaToken) {
      throw new HttpsError('invalid-argument', 'reCAPTCHA token eksik.');
    }

    const fromName = sanitizeString(data.fromName, MAX_FIELD_LENGTH);
    const fromEmail = sanitizeString(data.fromEmail, MAX_FIELD_LENGTH);
    const phone = sanitizeString(data.phone, MAX_FIELD_LENGTH);
    const message = sanitizeString(data.message, MAX_MESSAGE_LENGTH);
    const kvkkAccepted = data.kvkkAccepted === true;

    if (!fromName || !fromEmail || !phone || !message) {
      throw new HttpsError('invalid-argument', 'Tum alanlar zorunludur.');
    }
    if (!kvkkAccepted) {
      throw new HttpsError('failed-precondition', 'KVKK onayi gereklidir.');
    }

    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
    if (!emailPattern.test(fromEmail)) {
      throw new HttpsError('invalid-argument', 'Gecersiz e-posta adresi.');
    }

    const remoteIp = request.rawRequest?.ip || request.rawRequest?.headers?.['x-forwarded-for'];
    const verification = await verifyRecaptchaToken(recaptchaToken, remoteIp);

    await sendEmailViaEmailJs({
      from_name: fromName,
      from_email: fromEmail,
      phone,
      message,
    });

    try {
      await getFirestore()
        .collection('contactFormLog')
        .add({
          fromEmail,
          phone,
          callerUid: request.auth?.uid || null,
          recaptchaScore: verification.score ?? null,
          recaptchaAction: verification.action ?? null,
          remoteIp: typeof remoteIp === 'string' ? remoteIp.slice(0, 64) : null,
          timestamp: FieldValue.serverTimestamp(),
        });
    } catch (err) {
      console.warn('[contactFormSubmit] Log yazilamadi:', err);
    }

    return { success: true };
  }
);
