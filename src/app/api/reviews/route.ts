/**
 * Next.js Route Handler: Public Urun Yorumu Gonderimi
 *
 * POST /api/reviews
 *
 * Eski functions/api/reviews.ts'den ayni mantik (honeypot, reCAPTCHA, rate
 * limit, anomali tespiti, Firestore yazimi). Sadece signature Next route
 * handler formatina cevrilmis; env okuma OpenNext getCloudflareContext.
 */

import { getCloudflareContext } from '@opennextjs/cloudflare';
import {
  createFirestoreDocument,
  runFirestoreQuery,
} from '@/src/lib/firebase-admin-http';

// runtime = 'edge' EKLENMEZ (OpenNext desteklemiyor). Default Node.js runtime
// OpenNext tarafindan Worker'a uyarlanir.
export const dynamic = 'force-dynamic';

interface ReviewEnv {
  RECAPTCHA_V3_SECRET?: string;
  FIREBASE_SERVICE_ACCOUNT?: string;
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
  images?: unknown;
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

// Yorum gorselleri: client kucultulmus WebP data-URL gonderir (ProductReviewForm).
// Firestore dokuman limiti 1MB; metin alanlariyla birlikte guvenli kalmak icin
// gorsel basina ~300KB, toplamda ~700KB data-URL siniri uygulanir.
const REVIEW_IMAGE_MAX_COUNT = 3;
const REVIEW_IMAGE_MAX_LENGTH = 320_000;
const REVIEW_IMAGES_TOTAL_MAX_LENGTH = 700_000;
const REVIEW_IMAGE_DATA_URL_PATTERN = /^data:image\/(webp|jpeg|png);base64,[A-Za-z0-9+/]+={0,2}$/;

// Kalite dogrulamasi (client ProductReviewForm ile AYNI mantik). Client kontrolu
// hizli geri bildirim icin; bu sunucu kontrolu GUVENLIK icin (JS atlatilamasin,
// API'ye dogrudan istek elenir). "sdafsdfsdf", "aaaa", "asdf@asdf.com" gibi
// anlamsiz/sahte girdileri engeller.
const hasExcessiveRepetition = (value: string) => /(.)\1{3,}/u.test(value);
const hasVowel = (value: string) => /[aeiouıöüâîûAEIOUIİÖÜ]/u.test(value);
const FAKE_EMAIL_DOMAINS = ['example.com', 'test.com', 'mail.com', 'asdf.com', 'aaa.com'];

const isPlausibleFullName = (value: string): boolean => {
  const trimmed = value.trim();
  if (trimmed.length < 3 || hasExcessiveRepetition(trimmed)) return false;
  if (!/^[\p{L}][\p{L}\s.'-]*$/u.test(trimmed)) return false;
  if (!hasVowel(trimmed)) return false;
  return trimmed.split(/\s+/).filter((w) => w.length >= 2).length >= 2;
};

const isPlausibleEmail = (value: string): boolean => {
  const trimmed = value.trim().toLowerCase();
  const at = trimmed.indexOf('@');
  if (at <= 0) return false;
  const local = trimmed.slice(0, at);
  const domain = trimmed.slice(at + 1);
  if (FAKE_EMAIL_DOMAINS.includes(domain)) return false;
  if (hasExcessiveRepetition(local)) return false;
  if (local.length >= 4 && !hasVowel(local) && !/[._-]/.test(local)) return false;
  return true;
};

const isPlausibleComment = (value: string): boolean => {
  const trimmed = value.trim();
  if (hasExcessiveRepetition(trimmed) || !hasVowel(trimmed)) return false;
  const meaningfulWords = trimmed.split(/\s+/).filter((w) => w.length >= 2 && hasVowel(w));
  if (meaningfulWords.length < 3) return false;
  const uniqueWords = new Set(meaningfulWords.map((w) => w.toLocaleLowerCase('tr-TR')));
  return uniqueWords.size >= 3;
};

const jsonResponse = (status: number, body: Record<string, unknown>) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8' },
  });

const sanitizeString = (value: unknown, maxLength: number): string => {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLength);
};

// Gorselleri dogrular; gecersiz/asiri buyuk girdide hata mesaji doner (sessizce
// kirpmak yerine — kullanici fotografinin kaybolmamasi icin acik geri bildirim).
const sanitizeReviewImages = (
  value: unknown
): { images: string[] } | { error: string } => {
  if (value === undefined || value === null) return { images: [] };
  if (!Array.isArray(value)) return { error: 'Gecersiz gorsel verisi.' };
  if (value.length > REVIEW_IMAGE_MAX_COUNT) {
    return { error: `En fazla ${REVIEW_IMAGE_MAX_COUNT} fotograf ekleyebilirsiniz.` };
  }

  const images: string[] = [];
  let totalLength = 0;
  for (const item of value) {
    if (typeof item !== 'string' || !REVIEW_IMAGE_DATA_URL_PATTERN.test(item)) {
      return { error: 'Fotograf formati desteklenmiyor. Lutfen JPEG, PNG veya WebP yukleyin.' };
    }
    if (item.length > REVIEW_IMAGE_MAX_LENGTH) {
      return { error: 'Fotograflardan biri cok buyuk. Lutfen daha kucuk bir fotograf deneyin.' };
    }
    totalLength += item.length;
    images.push(item);
  }
  if (totalLength > REVIEW_IMAGES_TOTAL_MAX_LENGTH) {
    return { error: 'Fotograflarin toplam boyutu cok buyuk. Lutfen daha az/kucuk fotograf ekleyin.' };
  }
  return { images };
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
    'mailinator.com', '10minutemail.com', '10minutemail.net',
    'guerrillamail.com', 'guerrillamail.info', 'sharklasers.com',
    'maildrop.cc', 'tempmail.com', 'tempmail.net', 'temp-mail.org',
    'yopmail.com', 'throwaway.email', 'getnada.com', 'fakeinbox.com',
    'discard.email', 'trashmail.com', 'mintemail.com', 'mohmal.com',
  ];
  return blocked.some((domain) => lower.endsWith(`@${domain}`));
};

const containsObviousProfanity = (text: string): boolean => {
  const lower = text.toLocaleLowerCase('tr-TR');
  const slurs = ['siktir', 'amk', 'aq', 'orospu', 'piç', 'puşt', 'göt', 'yarrak', 'mal mısın'];
  return slurs.some((slur) => lower.includes(slur));
};

class ReviewError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

const verifyRecaptchaToken = async (
  secret: string,
  token: string,
  remoteIp: string | null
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
  if (!response.ok) throw new ReviewError(503, 'reCAPTCHA dogrulanamadi.');
  const data = (await response.json()) as {
    success?: boolean;
    score?: number;
    action?: string;
  };
  if (!data.success) throw new ReviewError(403, 'reCAPTCHA dogrulamasi basarisiz.');
  if (typeof data.action === 'string' && data.action !== RECAPTCHA_EXPECTED_ACTION) {
    throw new ReviewError(403, 'Gecersiz dogrulama eylemi.');
  }
  if (typeof data.score === 'number' && data.score < RECAPTCHA_MIN_SCORE) {
    throw new ReviewError(403, 'Sistem suspheli bir gonderim tespit etti. Lutfen daha sonra tekrar deneyin.');
  }
  return { score: typeof data.score === 'number' ? data.score : null };
};

const buildAnomalyFlags = async (params: {
  comment: string;
  rating: number;
  productVariant: string;
  email: string;
  ipHash: string;
  serviceAccount: string;
}): Promise<{ flags: string[]; blockSubmission: boolean }> => {
  const flags: string[] = [];
  let blockSubmission = false;

  if (isDisposableEmail(params.email)) {
    flags.push('disposable_email');
    blockSubmission = true;
  }
  if (params.rating <= 2 && params.comment.length < 60) {
    flags.push('low_rating_short_comment');
  }
  const lowerComment = params.comment.toLocaleLowerCase('tr-TR');
  const offTopicKeywords = ['pil', 'kumaş', 'şarj', 'batarya', 'ekran', 'kasa', 'lens', 'kamera'];
  const offTopicHits = offTopicKeywords.filter((word) => lowerComment.includes(word));
  if (offTopicHits.length > 0) {
    flags.push(`off_topic:${offTopicHits.join(',')}`);
  }
  const competitorKeywords = ['hepsiburada', 'trendyol', 'amazon daha iyi', 'x marka', 'rakip'];
  if (competitorKeywords.some((word) => lowerComment.includes(word))) {
    flags.push('competitor_mention');
  }
  if (containsObviousProfanity(params.comment)) {
    flags.push('profanity');
    blockSubmission = true;
  }
  try {
    const prevRejected = await runFirestoreQuery(params.serviceAccount, {
      collectionId: 'deletedReviews',
      whereFilters: [{ field: 'ipHash', op: 'EQUAL', value: params.ipHash }],
      limit: 1,
    });
    if (prevRejected.length > 0) flags.push('previously_rejected_ip');
  } catch {
    /* anomali sorgusu basarisiz olsa bile devam */
  }
  return { flags, blockSubmission };
};

const checkRateLimit = async (
  serviceAccount: string,
  ipHash: string,
  productId: string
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
      throw new ReviewError(429, 'Bu cihazdan son bir saat icinde zaten yorum gondermissiniz. Lutfen daha sonra tekrar deneyin.');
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
      throw new ReviewError(429, 'Gunluk yorum gonderim limitine ulastiniz. Yarin tekrar deneyebilirsiniz.');
    }
    const recentSameProduct = await runFirestoreQuery(serviceAccount, {
      collectionId: 'productReviews',
      whereFilters: [
        { field: 'ipHash', op: 'EQUAL', value: ipHash },
        { field: 'productId', op: 'EQUAL', value: productId },
      ],
      limit: 1,
    });
    if (recentSameProduct.length > 0) {
      throw new ReviewError(409, 'Bu urune zaten bir yorum gondermissiniz. Tek bir yorum kabul ediyoruz.');
    }
  } catch (err) {
    if (err instanceof ReviewError) throw err;
    console.warn('[/api/reviews] Rate limit sorgusu basarisiz:', (err as Error).message);
  }
};

export async function POST(request: Request): Promise<Response> {
  const { env } = await getCloudflareContext({ async: true });
  const reviewEnv = env as unknown as ReviewEnv;

  let payload: ReviewPayload;
  try {
    payload = (await request.json()) as ReviewPayload;
  } catch {
    return jsonResponse(400, { success: false, error: 'Gecersiz istek govdesi.' });
  }

  // Honeypot
  if (sanitizeString(payload.honeypot, 200).length > 0) {
    return jsonResponse(200, { success: true, queued: false });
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
  const imagesResult = sanitizeReviewImages(payload.images);
  if ('error' in imagesResult) {
    return jsonResponse(400, { success: false, error: imagesResult.error });
  }
  const images = imagesResult.images;

  if (!productId) return jsonResponse(400, { success: false, error: 'Urun bilgisi eksik.' });
  if (!authorName || authorName.length < 3) {
    return jsonResponse(400, { success: false, error: 'Lutfen tam adinizi girin.' });
  }
  if (!isPlausibleFullName(authorName)) {
    return jsonResponse(400, { success: false, error: 'Lutfen gercek ad ve soyadinizi girin.' });
  }
  if (!authorEmail) return jsonResponse(400, { success: false, error: 'E-posta adresi gereklidir.' });
  const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  if (!emailPattern.test(authorEmail)) {
    return jsonResponse(400, { success: false, error: 'Gecerli bir e-posta adresi girin.' });
  }
  if (!isPlausibleEmail(authorEmail)) {
    return jsonResponse(400, { success: false, error: 'Lutfen gercek bir e-posta adresi girin.' });
  }
  if (phoneSuffix.length !== 4) {
    return jsonResponse(400, { success: false, error: 'Telefon numaranizin son 4 hanesini girin.' });
  }
  if (rating < 1 || rating > 5) {
    return jsonResponse(400, { success: false, error: 'Lutfen 1-5 arasi puan secin.' });
  }
  if (comment.length < COMMENT_MIN_LENGTH) {
    return jsonResponse(400, { success: false, error: `Yorumunuz en az ${COMMENT_MIN_LENGTH} karakter olmali.` });
  }
  if (!isPlausibleComment(comment)) {
    return jsonResponse(400, { success: false, error: 'Yorumunuz anlamli bir metin icermeli.' });
  }
  if (!recaptchaToken) {
    return jsonResponse(400, { success: false, error: 'reCAPTCHA token eksik.' });
  }
  if (!reviewEnv.RECAPTCHA_V3_SECRET) {
    return jsonResponse(500, { success: false, error: 'reCAPTCHA secret tanimli degil.' });
  }
  if (!reviewEnv.FIREBASE_SERVICE_ACCOUNT) {
    return jsonResponse(500, { success: false, error: 'Firebase service account tanimli degil.' });
  }

  const remoteIp =
    request.headers.get('cf-connecting-ip') ||
    request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
    'unknown';
  const userAgent = request.headers.get('user-agent')?.slice(0, 240) || '';

  try {
    const verification = await verifyRecaptchaToken(
      reviewEnv.RECAPTCHA_V3_SECRET,
      recaptchaToken,
      remoteIp
    );
    const ipHash = await hashString(
      `${remoteIp}|${reviewEnv.FIREBASE_SERVICE_ACCOUNT.slice(0, 16)}`
    );
    const emailHash = await hashString(authorEmail);

    await checkRateLimit(reviewEnv.FIREBASE_SERVICE_ACCOUNT, ipHash, productId);

    const anomaly = await buildAnomalyFlags({
      comment,
      rating,
      productVariant,
      email: authorEmail,
      ipHash,
      serviceAccount: reviewEnv.FIREBASE_SERVICE_ACCOUNT,
    });

    if (anomaly.blockSubmission) {
      try {
        await createFirestoreDocument(reviewEnv.FIREBASE_SERVICE_ACCOUNT, 'deletedReviews', {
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
        /* log basarisiz olsa bile kullaniciya generic mesaj */
      }
      return jsonResponse(403, {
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
      ...(images.length > 0 ? { images } : {}),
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

    await createFirestoreDocument(reviewEnv.FIREBASE_SERVICE_ACCOUNT, 'productReviews', docData);

    return jsonResponse(201, {
      success: true,
      queued: true,
      message: 'Yorumunuz alindi. Inceleme sonrasi yayinlanacak.',
    });
  } catch (err) {
    if (err instanceof ReviewError) {
      return jsonResponse(err.status, { success: false, error: err.message });
    }
    console.error('[/api/reviews] Beklenmeyen hata:', err);
    return jsonResponse(500, {
      success: false,
      error: 'Beklenmeyen bir hata olustu. Lutfen daha sonra tekrar deneyin.',
    });
  }
}

export function GET(): Response {
  return new Response('Method Not Allowed', { status: 405, headers: { allow: 'POST' } });
}
