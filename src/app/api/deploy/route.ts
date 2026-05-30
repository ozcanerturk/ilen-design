/**
 * Next.js Route Handler: Admin Deploy Tetikleyicisi
 *
 * POST /api/deploy
 *
 * Admin panelden re-deploy istegi alir, Firebase ID token'i dogrular (yalnizca
 * admin claim'i olan kullanicilar tetikleyebilir), sonra GitHub Actions
 * deploy workflow'unu (repository_dispatch) tetikler.
 *
 * NOT: Cloudflare WORKERS deploy hook DESTEKLEMIYOR (sadece Pages destekliyordu).
 * Bu yuzden eski CLOUDFLARE_DEPLOY_HOOK_URL yerine GitHub repository_dispatch
 * kullaniyoruz. Workflow: .github/workflows/deploy.yml (event_type: admin-deploy)
 * snapshot'i Firestore'dan tazeleyip wrangler ile Worker'a deploy eder.
 *
 * Cloudflare Workers env'de tanimli olmasi gereken (Runtime secret):
 *   GITHUB_DISPATCH_TOKEN  - fine-grained PAT (sadece bu repo, Contents: write)
 *   GITHUB_REPO            - 'ozcanerturk/ilen-design' (opsiyonel; yoksa default)
 *   FIREBASE_PROJECT_ID    - 'ilendesign' (opsiyonel; JWT issuer/audience dogrulama)
 */

import { getCloudflareContext } from '@opennextjs/cloudflare';

// runtime = 'edge' EKLENMEZ (OpenNext desteklemiyor). Default Node.js runtime
// OpenNext tarafindan Worker'a uyarlanir.
export const dynamic = 'force-dynamic';

const DEFAULT_REPO = 'ozcanerturk/ilen-design';
const DEFAULT_FIREBASE_PROJECT_ID = 'ilendesign';
const DISPATCH_EVENT_TYPE = 'admin-deploy';
// Cift-tiklama / tekrar basma kaynakli GitHub dispatch spam'ini onlemek icin
// basit server-side throttle. NOT: Worker global state isolate basina yasar ve
// kalici degildir; bu yuzden DAGITIK bir kilit DEGIL — ayni isolate'e dusen hizli
// pes pese istekleri (tipik cift-tiklama senaryosu) engeller. Tam dagitik throttle
// icin KV/Durable Object gerekir; bu hafif koruma o gelene kadar pratik savunma.
const DEPLOY_THROTTLE_SECONDS = 90;
const FIREBASE_SECURETOKEN_JWKS_URL =
  'https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com';
const JWT_CLOCK_SKEW_SECONDS = 300;

interface DeployEnv {
  GITHUB_DISPATCH_TOKEN?: string;
  GITHUB_REPO?: string;
  FIREBASE_PROJECT_ID?: string;
}

interface DeployPayload {
  source?: unknown;
  reason?: unknown;
  force?: unknown;
}

interface FirebaseJwtHeader {
  alg?: unknown;
  kid?: unknown;
}

interface FirebaseJwtPayload {
  aud?: unknown;
  iss?: unknown;
  exp?: unknown;
  iat?: unknown;
  auth_time?: unknown;
  sub?: unknown;
  admin?: unknown;
}

type FirebaseJwk = JsonWebKey & { kid?: string };

interface CachedJwks {
  keys: FirebaseJwk[];
  expiresAt: number;
}

interface DeployResponseBody {
  success: boolean;
  triggered: boolean;
  throttled?: boolean;
  message: string;
  responseStatus?: number;
}

let cachedFirebaseJwks: CachedJwks | null = null;

// Admin (sub) basina son basarili dispatch zamani. Worker isolate yasam suresince
// tutulur (kalici degil; yukaridaki nota bak). Map sinirsiz buyumesin diye eski
// kayitlari periyodik temizliyoruz.
const lastDeployByAdmin = new Map<string, number>();

const pruneThrottleMap = (now: number) => {
  if (lastDeployByAdmin.size < 256) return;
  const cutoff = now - DEPLOY_THROTTLE_SECONDS * 1000;
  for (const [key, ts] of lastDeployByAdmin) {
    if (ts < cutoff) lastDeployByAdmin.delete(key);
  }
};

const jsonResponse = (status: number, body: DeployResponseBody) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8' },
  });

class DeployError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

const extractBearer = (request: Request): string | null => {
  const header = request.headers.get('authorization') || '';
  const match = header.match(/^Bearer\s+(.+)$/i);
  return match ? match[1].trim() : null;
};

// Firebase Admin SDK Cloudflare Worker bundle'ina uygun olmadigi icin token
// dogrulamasini WebCrypto ile burada yapiyoruz.
const decodeBase64UrlBytes = (value: string): Uint8Array => {
  const base64 = value.replace(/-/g, '+').replace(/_/g, '/');
  const padded = base64 + '='.repeat((4 - (base64.length % 4)) % 4);
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
};

const decodeBase64UrlJson = <T,>(value: string): T =>
  JSON.parse(new TextDecoder().decode(decodeBase64UrlBytes(value))) as T;

const getJwksMaxAgeMs = (response: Response): number => {
  const cacheControl = response.headers.get('cache-control') || '';
  const maxAgeMatch = cacheControl.match(/max-age=(\d+)/i);
  const maxAgeSeconds = maxAgeMatch ? Number(maxAgeMatch[1]) : 3600;
  if (!Number.isFinite(maxAgeSeconds) || maxAgeSeconds <= 0) return 3600_000;
  return Math.min(maxAgeSeconds, 6 * 60 * 60) * 1000;
};

const getFirebaseJwk = async (kid: string): Promise<FirebaseJwk> => {
  const now = Date.now();
  if (cachedFirebaseJwks && cachedFirebaseJwks.expiresAt > now) {
    const cachedKey = cachedFirebaseJwks.keys.find((key) => key.kid === kid);
    if (cachedKey) return cachedKey;
  }

  const response = await fetch(FIREBASE_SECURETOKEN_JWKS_URL, {
    headers: { accept: 'application/json' },
  });

  if (!response.ok) {
    throw new DeployError(503, 'Firebase public keyleri alinamadi.');
  }

  const body = (await response.json()) as { keys?: FirebaseJwk[] };
  const keys = Array.isArray(body.keys) ? body.keys : [];
  cachedFirebaseJwks = {
    keys,
    expiresAt: now + getJwksMaxAgeMs(response),
  };

  const key = keys.find((item) => item.kid === kid);
  if (!key) {
    throw new DeployError(401, 'Firebase token anahtari taninmiyor.');
  }
  return key;
};

const verifyJwtSignature = async (
  headerSegment: string,
  payloadSegment: string,
  signatureSegment: string,
  key: JsonWebKey
): Promise<boolean> => {
  const cryptoKey = await crypto.subtle.importKey(
    'jwk',
    key,
    { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' },
    false,
    ['verify']
  );
  const signedData = new TextEncoder().encode(`${headerSegment}.${payloadSegment}`);
  const signature = decodeBase64UrlBytes(signatureSegment);
  return crypto.subtle.verify('RSASSA-PKCS1-v1_5', cryptoKey, signature, signedData);
};

// Gecerli admin token'inda admin'in `sub` (uid) degerini doner; aksi halde null.
// sub throttle anahtari olarak kullanilir.
const verifyAdminIdToken = async (idToken: string, projectId: string): Promise<string | null> => {
  try {
    const [headerSegment, payloadSegment, signatureSegment] = idToken.split('.');
    if (!headerSegment || !payloadSegment || !signatureSegment) return null;

    const header = decodeBase64UrlJson<FirebaseJwtHeader>(headerSegment);
    const payload = decodeBase64UrlJson<FirebaseJwtPayload>(payloadSegment);

    if (header.alg !== 'RS256' || typeof header.kid !== 'string' || !header.kid) {
      return null;
    }

    const jwk = await getFirebaseJwk(header.kid);
    const hasValidSignature = await verifyJwtSignature(
      headerSegment,
      payloadSegment,
      signatureSegment,
      jwk
    );
    if (!hasValidSignature) return null;

    const now = Math.floor(Date.now() / 1000);
    if (payload.aud !== projectId) return null;
    if (payload.iss !== `https://securetoken.google.com/${projectId}`) return null;
    if (typeof payload.exp !== 'number' || payload.exp < now - JWT_CLOCK_SKEW_SECONDS) {
      return null;
    }
    if (typeof payload.iat !== 'number' || payload.iat > now + JWT_CLOCK_SKEW_SECONDS) {
      return null;
    }
    if (
      typeof payload.auth_time === 'number' &&
      payload.auth_time > now + JWT_CLOCK_SKEW_SECONDS
    ) {
      return null;
    }
    if (typeof payload.sub !== 'string' || payload.sub.length === 0 || payload.sub.length > 128) {
      return null;
    }

    return payload.admin === true ? payload.sub : null;
  } catch (err) {
    if (err instanceof DeployError) throw err;
    return null;
  }
};

export async function POST(request: Request): Promise<Response> {
  const { env } = await getCloudflareContext({ async: true });
  const deployEnv = env as unknown as DeployEnv;
  const firebaseProjectId =
    (typeof deployEnv.FIREBASE_PROJECT_ID === 'string' && deployEnv.FIREBASE_PROJECT_ID.trim()) ||
    DEFAULT_FIREBASE_PROJECT_ID;

  const idToken = extractBearer(request);
  if (!idToken) {
    return jsonResponse(401, {
      success: false,
      triggered: false,
      message: 'Yetkilendirme tokeni eksik.',
    });
  }

  let adminUid: string | null;
  try {
    adminUid = await verifyAdminIdToken(idToken, firebaseProjectId);
  } catch (err) {
    if (err instanceof DeployError) {
      return jsonResponse(err.status, {
        success: false,
        triggered: false,
        message: err.message,
      });
    }
    console.error('[/api/deploy] ID token dogrulama hatasi:', err);
    return jsonResponse(500, {
      success: false,
      triggered: false,
      message: 'Yetki dogrulamasi yapilamadi.',
    });
  }

  if (!adminUid) {
    return jsonResponse(403, {
      success: false,
      triggered: false,
      message: 'Bu islem yalnizca yoneticiler icin.',
    });
  }

  // Govde admin dogrulamasindan SONRA tek seferde okunur (Request gövdesi yalnizca
  // bir kez okunabilir). force throttle bypass'i icin buradan alinir.
  let payload: DeployPayload = {};
  try {
    payload = (await request.json()) as DeployPayload;
  } catch {
    /* gövde olmasa da deploy istegi gecerli */
  }

  // Server-side throttle: ayni admin'in cift-tiklama / hizli tekrar basmasi
  // GitHub dispatch spam'i yaratmasin. force=true ile bypass edilebilir (acil
  // re-deploy senaryosu icin), ama bu da admin dogrulamasindan SONRA.
  const now = Date.now();
  pruneThrottleMap(now);
  const forceDeploy = payload.force === true;
  const lastDeploy = lastDeployByAdmin.get(adminUid);
  if (!forceDeploy && typeof lastDeploy === 'number') {
    const elapsedSeconds = (now - lastDeploy) / 1000;
    if (elapsedSeconds < DEPLOY_THROTTLE_SECONDS) {
      const retryAfter = Math.ceil(DEPLOY_THROTTLE_SECONDS - elapsedSeconds);
      return new Response(
        JSON.stringify({
          success: false,
          triggered: false,
          throttled: true,
          message: `Az once bir deploy tetiklendi. ${retryAfter} saniye sonra tekrar deneyin.`,
        } satisfies DeployResponseBody),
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

  const dispatchToken = deployEnv.GITHUB_DISPATCH_TOKEN;
  if (typeof dispatchToken !== 'string' || dispatchToken.length < 20) {
    return jsonResponse(500, {
      success: false,
      triggered: false,
      message: 'GITHUB_DISPATCH_TOKEN tanimli degil. Otomatik deploy yapilandirilmamis.',
    });
  }

  const repo = (typeof deployEnv.GITHUB_REPO === 'string' && deployEnv.GITHUB_REPO.includes('/'))
    ? deployEnv.GITHUB_REPO
    : DEFAULT_REPO;

  try {
    // GitHub repository_dispatch: deploy workflow'unu tetikler.
    // https://docs.github.com/en/rest/repos/repos#create-a-repository-dispatch-event
    const response = await fetch(`https://api.github.com/repos/${repo}/dispatches`, {
      method: 'POST',
      headers: {
        accept: 'application/vnd.github+json',
        authorization: `Bearer ${dispatchToken}`,
        'content-type': 'application/json',
        'user-agent': 'ilen-design-admin-deploy',
        'x-github-api-version': '2022-11-28',
      },
      body: JSON.stringify({
        event_type: DISPATCH_EVENT_TYPE,
        client_payload: {
          source: typeof payload.source === 'string' ? payload.source.slice(0, 120) : 'admin',
          reason: typeof payload.reason === 'string' ? payload.reason.slice(0, 240) : undefined,
        },
      }),
    });

    // GitHub basarili dispatch'te 204 No Content doner.
    if (response.status !== 204) {
      const text = await response.text().catch(() => '');
      console.error('[/api/deploy] GitHub dispatch hatasi:', response.status, text);
      return jsonResponse(502, {
        success: false,
        triggered: false,
        message: `Deploy tetiklenemedi (GitHub HTTP ${response.status}).`,
        responseStatus: response.status,
      });
    }

    // Sadece basarili dispatch sonrasi throttle saatini guncelle; basarisiz
    // denemeler admin'i kilitlemesin.
    lastDeployByAdmin.set(adminUid, Date.now());

    return jsonResponse(200, {
      success: true,
      triggered: true,
      message: 'Deploy tetiklendi. Degisiklikler birkac dakika icinde yayinlanir.',
      responseStatus: response.status,
    });
  } catch (err) {
    console.error('[/api/deploy] Beklenmeyen hata:', err);
    return jsonResponse(500, {
      success: false,
      triggered: false,
      message: 'Beklenmeyen bir hata olustu.',
    });
  }
}

export function GET(): Response {
  return new Response('Method Not Allowed', { status: 405, headers: { allow: 'POST' } });
}
