/**
 * Cloudflare Pages Function: Public Urun Yorumu Gonderimi
 *
 * POST /api/reviews
 *
 * Akis:
 * 1. Honeypot ve form validasyonu
 * 2. reCAPTCHA v3 token dogrulamasi (skor >= 0.5)
 * 3. Rate limit (ayni IP icin son 1 saatte 1 yorum, son 24 saatte 5 yorum)
 * 4. Anomali tespiti (ayni IP'den 5+ farkli urune kotu yorum, vb.)
 * 5. Firestore'a productReviews koleksiyonuna isPublished=false ile yazilir
 * 6. Admin paneline dusen yorum manual onay bekler
 *
 * Cloudflare Pages env'de tanimli olmasi gereken secret'lar:
 *   RECAPTCHA_V3_SECRET        - Google reCAPTCHA v3 secret key
 *   FIREBASE_SERVICE_ACCOUNT   - Firebase service account JSON (base64-encoded)
 */

import {
  createFirestoreDocument,
  runFirestoreQuery,
} from './_firebaseAdminHttp';

interface Env {
  RECAPTCHA_V3_SECRET: string;
  FIREBASE_SERVICE_ACCOUNT: string;
}

interface ReviewPayload {
  productId?: unknown;
  productName?: unknown;
  authorName?: unknown;
  authorEmail?: unknown;
  phoneSuffix?: unknown;
  orderApproxDate?: unknown;
  productVariant?: unknown;
  rating?: unknown;
  comment?: unknown;
  recaptchaToken?: unknown;
  honeypot?: unknown;
}

const RECAPTCHA_VERIFY_URL = 'https://www.recaptcha.net/recaptcha/api/siteverify';
const RECAPTCHA_MIN_SCORE = 0.5;
const RECAPTCHA_EXPECTED_ACTION = 'submit_review';

const COMMENT_MIN_LENGTH = 30;
const COMMENT_MAX_LENGTH = 2000;
const AUTHOR_NAME_MAX_LENGTH = 80;
const EMAIL_MAX_LENGTH = 200;
const RATE_LIMIT_PER_IP_PER_HOUR = 1;
const RATE_LIMIT_PER_IP_PER_DAY = 5;

const json = (status: number, body: Record<string, unknown>): Response =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8' },
  });

const sanitizeString = (value: unknown, maxLength: number): string => {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLength);
};

const sanitizeRating = (value: unknown): number => {
  const num = typeof value === 'number' ? value : Number(value);
  if (!Number.isFinite(num)) return 0;
  return Math.max(1, Math.min(5, Math.round(num)));
};

const hashString = async (input: string): Promise<string> => {
  const data = new TextEncoder().encode(input);
  const digest = await crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('')
    .slice(0, 32);
};

const isDisposableEmail = (email: string): boolean => {
  const lower = email.toLowerCase();
  const blocked = [
    'mailinator.com',
    '10minutemail.com',
    '10minutemail.net',
    'guerrillamail.com',
    'guerrillamail.info',
    'sharklasers.com',
    'maildrop.cc',
    'tempmail.com',
    'tempmail.net',
    'temp-mail.org',
    'yopmail.com',
    'throwaway.email',
    'getnada.com',
    'fakeinbox.com',
    'discard.email',
    'trashmail.com',
    'mintemail.com',
    'mohmal.com',
  ];
  return blocked.some((domain) => lower.endsWith(`@${domain}`));
};

const containsObviousProfanity = (text: string): boolean => {
  const lower = text.toLocaleLowerCase('tr-TR');
  const slurs = ['siktir', 'amk', 'aq', 'orospu', 'piç', 'puşt', 'göt', 'yarrak', 'mal mısın'];
  return slurs.some((slur) => lower.includes(slur));
};

const buildAnomalyFlags = async (params: {
  comment: string;
  rating: number;
  productVariant: string;
  email: string;
  ipHash: string;
  serviceAccount: string;
}): Promise<{
  flags: string[];
  blockSubmission: boolean;
}> => {
  const flags: string[] = [];
  let blockSubmission = false;

  // 1. Disposable email
  if (isDisposableEmail(params.email)) {
    flags.push('disposable_email');
    blockSubmission = true;
  }

  // 2. Comment uzunluk anomalileri
  if (params.rating <= 2 && params.comment.length < 60) {
    flags.push('low_rating_short_comment');
  }

  // 3. Tipik fake yorum kaliplari
  const lowerComment = params.comment.toLocaleLowerCase('tr-TR');
  const offTopicKeywords = ['pil', 'kumaş', 'şarj', 'batarya', 'ekran', 'kasa', 'lens', 'kamera'];
  const offTopicHits = offTopicKeywords.filter((word) => lowerComment.includes(word));
  if (offTopicHits.length > 0) {
    flags.push(`off_topic:${offTopicHits.join(',')}`);
  }

  // 4. Rakip marka mention
  const competitorKeywords = ['hepsiburada', 'trendyol', 'amazon daha iyi', 'x marka', 'rakip'];
  if (competitorKeywords.some((word) => lowerComment.includes(word))) {
    flags.push('competitor_mention');
  }

  // 5. Profanity
  if (containsObviousProfanity(params.comment)) {
    flags.push('profanity');
    blockSubmission = true;
  }

  // 6. Bu IP'den daha once reddedilen yorum var mi?
  try {
    const prevRejected = await runFirestoreQuery(params.serviceAccount, {
      collectionId: 'deletedReviews',
      whereFilters: [{ field: 'ipHash', op: 'EQUAL', value: params.ipHash }],
      limit: 1,
    });
    if (prevRejected.length > 0) {
      flags.push('previously_rejected_ip');
    }
  } catch {
    // Anomali sorgusu basarisiz olsa bile review gonderimi devam etmeli.
  }

  return { flags, blockSubmission };
};

const verifyRecaptchaToken = async (
  secret: string,
  token: string,
  remoteIp: string | null,
): Promise<{ score: number | null }> => {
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
    throw new ReviewError(503, 'reCAPTCHA dogrulanamadi.');
  }
  const data = (await response.json()) as {
    success?: boolean;
    score?: number;
    action?: string;
    'error-codes'?: string[];
  };
  if (!data.success) {
    throw new ReviewError(403, 'reCAPTCHA dogrulamasi basarisiz.');
  }
  if (typeof data.action === 'string' && data.action !== RECAPTCHA_EXPECTED_ACTION) {
    throw new ReviewError(403, 'Gecersiz dogrulama eylemi.');
  }
  if (typeof data.score === 'number' && data.score < RECAPTCHA_MIN_SCORE) {
    throw new ReviewError(403, 'Sistem suspheli bir gonderim tespit etti. Lutfen daha sonra tekrar deneyin.');
  }
  return { score: typeof data.score === 'number' ? data.score : null };
};

const checkRateLimit = async (
  serviceAccount: string,
  ipHash: string,
  productId: string,
): Promise<void> => {
  const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000).toISOString();
  const oneDayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();

  try {
    const recentHour = await runFirestoreQuery(serviceAccount, {
      collectionId: 'productReviews',
      whereFilters: [
        { field: 'ipHash', op: 'EQUAL', value: ipHash },
        { field: 'createdAt', op: 'GREATER_THAN', value: oneHourAgo },
      ],
      limit: RATE_LIMIT_PER_IP_PER_HOUR + 1,
    });
    if (recentHour.length >= RATE_LIMIT_PER_IP_PER_HOUR) {
      throw new ReviewError(
        429,
        'Bu cihazdan son bir saat icinde zaten yorum gondermissiniz. Lutfen daha sonra tekrar deneyin.',
      );
    }

    const recentDay = await runFirestoreQuery(serviceAccount, {
      collectionId: 'productReviews',
      whereFilters: [
        { field: 'ipHash', op: 'EQUAL', value: ipHash },
        { field: 'createdAt', op: 'GREATER_THAN', value: oneDayAgo },
      ],
      limit: RATE_LIMIT_PER_IP_PER_DAY + 1,
    });
    if (recentDay.length >= RATE_LIMIT_PER_IP_PER_DAY) {
      throw new ReviewError(
        429,
        'Gunluk yorum gonderim limitine ulastiniz. Yarin tekrar deneyebilirsiniz.',
      );
    }

    // Ayni IP'den ayni urune bir kez yorum
    const recentSameProduct = await runFirestoreQuery(serviceAccount, {
      collectionId: 'productReviews',
      whereFilters: [
        { field: 'ipHash', op: 'EQUAL', value: ipHash },
        { field: 'productId', op: 'EQUAL', value: productId },
      ],
      limit: 1,
    });
    if (recentSameProduct.length > 0) {
      throw new ReviewError(
        409,
        'Bu urune zaten bir yorum gondermissiniz. Tek bir yorum kabul ediyoruz.',
      );
    }
  } catch (err) {
    if (err instanceof ReviewError) throw err;
    // Rate limit kontrolu basarisiz olursa engellemeyelim, log atalim
    console.warn('[/api/reviews] Rate limit sorgusu basarisiz:', (err as Error).message);
  }
};

class ReviewError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

export const onRequestPost = async (context: {
  request: Request;
  env: Env;
}): Promise<Response> => {
  let payload: ReviewPayload;
  try {
    payload = (await context.request.json()) as ReviewPayload;
  } catch {
    return json(400, { success: false, error: 'Gecersiz istek govdesi.' });
  }

  // Honeypot
  if (sanitizeString(payload.honeypot, 200).length > 0) {
    // Bot tespit edildi — basarili gibi don, gercek veri yazma
    return json(200, { success: true, queued: false });
  }

  const productId = sanitizeString(payload.productId, 120);
  const productName = sanitizeString(payload.productName, 200);
  const authorName = sanitizeString(payload.authorName, AUTHOR_NAME_MAX_LENGTH);
  const authorEmail = sanitizeString(payload.authorEmail, EMAIL_MAX_LENGTH).toLowerCase();
  const phoneSuffix = sanitizeString(payload.phoneSuffix, 8).replace(/\D/g, '');
  const orderApproxDate = sanitizeString(payload.orderApproxDate, 80);
  const productVariant = sanitizeString(payload.productVariant, 80);
  const rating = sanitizeRating(payload.rating);
  const comment = sanitizeString(payload.comment, COMMENT_MAX_LENGTH);
  const recaptchaToken = sanitizeString(payload.recaptchaToken, 4096);

  if (!productId) {
    return json(400, { success: false, error: 'Urun bilgisi eksik.' });
  }
  if (!authorName || authorName.length < 3) {
    return json(400, { success: false, error: 'Lutfen tam adinizi girin.' });
  }
  if (!authorEmail) {
    return json(400, { success: false, error: 'E-posta adresi gereklidir.' });
  }
  const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  if (!emailPattern.test(authorEmail)) {
    return json(400, { success: false, error: 'Gecerli bir e-posta adresi girin.' });
  }
  if (phoneSuffix.length !== 4) {
    return json(400, { success: false, error: 'Telefon numaranizin son 4 hanesini girin.' });
  }
  if (rating < 1 || rating > 5) {
    return json(400, { success: false, error: 'Lutfen 1-5 arasi puan secin.' });
  }
  if (comment.length < COMMENT_MIN_LENGTH) {
    return json(400, {
      success: false,
      error: `Yorumunuz en az ${COMMENT_MIN_LENGTH} karakter olmali.`,
    });
  }
  if (!recaptchaToken) {
    return json(400, { success: false, error: 'reCAPTCHA token eksik.' });
  }

  if (!context.env.RECAPTCHA_V3_SECRET) {
    return json(500, { success: false, error: 'reCAPTCHA secret tanimli degil.' });
  }
  if (!context.env.FIREBASE_SERVICE_ACCOUNT) {
    return json(500, { success: false, error: 'Firebase service account tanimli degil.' });
  }

  const remoteIp =
    context.request.headers.get('cf-connecting-ip') ||
    context.request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
    'unknown';
  const userAgent = context.request.headers.get('user-agent')?.slice(0, 240) || '';

  try {
    const verification = await verifyRecaptchaToken(context.env.RECAPTCHA_V3_SECRET, recaptchaToken, remoteIp);
    const ipHash = await hashString(`${remoteIp}|${context.env.FIREBASE_SERVICE_ACCOUNT.slice(0, 16)}`);
    const emailHash = await hashString(authorEmail);

    await checkRateLimit(context.env.FIREBASE_SERVICE_ACCOUNT, ipHash, productId);

    const anomaly = await buildAnomalyFlags({
      comment,
      rating,
      productVariant,
      email: authorEmail,
      ipHash,
      serviceAccount: context.env.FIREBASE_SERVICE_ACCOUNT,
    });

    if (anomaly.blockSubmission) {
      // Disposable email / profanity gibi onemli durumlarda log alalim ama yazma
      try {
        await createFirestoreDocument(context.env.FIREBASE_SERVICE_ACCOUNT, 'deletedReviews', {
          productId,
          productName,
          authorName,
          authorEmail,
          phoneSuffix,
          comment,
          rating,
          ipHash,
          emailHash,
          userAgent,
          rejectedAt: new Date().toISOString(),
          rejectedBy: 'auto-filter',
          reason: anomaly.flags.join(','),
          recaptchaScore: verification.score,
        });
      } catch {
        // Log basarisiz olsa bile kullaniciya generic mesaj donelim
      }
      return json(403, {
        success: false,
        error: 'Yorumunuz spam filtremiz tarafindan reddedildi. Lutfen WhatsApp veya e-posta ile bize ulasin.',
      });
    }

    const now = new Date().toISOString();
    const docData = {
      productId,
      productName,
      authorName,
      comment,
      rating,
      source: 'site-form',
      isPublished: false,
      verified: false,
      receivedAt: orderApproxDate || now,
      createdAt: now,
      // Admin moderation metadata (publike gosterilmiyor)
      submissionMetadata: {
        authorEmail,
        phoneSuffix,
        orderApproxDate,
        productVariant,
        ipHash,
        emailHash,
        userAgent,
        recaptchaScore: verification.score,
        anomalyFlags: anomaly.flags,
        submittedAt: now,
      },
    };

    await createFirestoreDocument(context.env.FIREBASE_SERVICE_ACCOUNT, 'productReviews', docData);

    return json(201, {
      success: true,
      queued: true,
      message: 'Yorumunuz alindi. Inceleme sonrasi yayinlanacak.',
    });
  } catch (err) {
    if (err instanceof ReviewError) {
      return json(err.status, { success: false, error: err.message });
    }
    console.error('[/api/reviews] Beklenmeyen hata:', err);
    return json(500, { success: false, error: 'Beklenmeyen bir hata olustu. Lutfen daha sonra tekrar deneyin.' });
  }
};

export const onRequest = (): Response =>
  new Response('Method Not Allowed', { status: 405, headers: { allow: 'POST' } });
