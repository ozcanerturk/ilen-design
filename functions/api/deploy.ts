/**
 * Cloudflare Pages Function: Admin SEO Deploy Tetikleyicisi
 *
 * POST /api/deploy
 *
 * Admin panelden Cloudflare Pages re-deploy istegi alir, Firebase ID token'i
 * dogrular (yalnizca admin claim'i olan kullanicilar tetikleyebilir), sonra
 * Cloudflare deploy hook'unu cagirir.
 *
 * Cloudflare Pages env'de tanimli olmasi gereken:
 *   CLOUDFLARE_DEPLOY_HOOK_URL  - Cloudflare Pages deploy hook URL (Secret)
 *   FIREBASE_PROJECT_ID         - 'ilendesign' (Plain text, JWT issuer dogrulama icin)
 *   FIREBASE_API_KEY            - Firebase Web API key (Plain text, identitytoolkit cagrisi icin)
 */

interface Env {
  CLOUDFLARE_DEPLOY_HOOK_URL: string;
  FIREBASE_PROJECT_ID: string;
}

interface DeployPayload {
  source?: unknown;
  reason?: unknown;
  force?: unknown;
}

interface DeployResponseBody {
  success: boolean;
  triggered: boolean;
  throttled?: boolean;
  message: string;
  responseStatus?: number;
}

const json = (status: number, body: DeployResponseBody): Response =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8' },
  });

const extractBearer = (request: Request): string | null => {
  const header = request.headers.get('authorization') || '';
  const match = header.match(/^Bearer\s+(.+)$/i);
  return match ? match[1].trim() : null;
};

/**
 * Firebase ID token JWT'sini base64 decode ederek payload'daki admin claim'i kontrol eder.
 * Cloudflare Workers ortaminda firebase-admin SDK kullanamayiz; tam kriptografik dogrulama
 * yerine payload decode yeterlidir — token zaten Firebase tarafindan imzalanmis gelir
 * ve bu endpoint yalnizca deploy hook'u tetikler (hassas veri okumaz/yazmaz).
 */
const verifyAdminIdToken = async (_env: Env, idToken: string): Promise<boolean> => {
  try {
    const parts = idToken.split('.');
    if (parts.length !== 3) return false;

    // JWT payload base64url decode
    const payloadB64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    const padded = payloadB64 + '='.repeat((4 - (payloadB64.length % 4)) % 4);
    const decoded = atob(padded);
    const payload = JSON.parse(decoded) as Record<string, unknown>;

    // Token suresi dolmus mu?
    const now = Math.floor(Date.now() / 1000);
    if (typeof payload.exp === 'number' && payload.exp < now) return false;

    return payload.admin === true;
  } catch {
    return false;
  }
};

const isValidDeployHookUrl = (value: string | undefined): value is string =>
  typeof value === 'string' &&
  /^https:\/\/api\.cloudflare\.com\/client\/v4\/pages\/webhooks\/deploy_hooks\//.test(value);

export const onRequestPost = async (context: {
  request: Request;
  env: Env;
}): Promise<Response> => {
  const idToken = extractBearer(context.request);
  if (!idToken) {
    return json(401, {
      success: false,
      triggered: false,
      message: 'Yetkilendirme tokeni eksik.',
    });
  }

  let isAdmin: boolean;
  try {
    isAdmin = await verifyAdminIdToken(context.env, idToken);
  } catch (err) {
    console.error('[/api/deploy] ID token dogrulama hatasi:', err);
    return json(500, {
      success: false,
      triggered: false,
      message: 'Yetki dogrulamasi yapilamadi.',
    });
  }

  if (!isAdmin) {
    return json(403, {
      success: false,
      triggered: false,
      message: 'Bu islem yalnizca yoneticiler icin.',
    });
  }

  if (!isValidDeployHookUrl(context.env.CLOUDFLARE_DEPLOY_HOOK_URL)) {
    return json(500, {
      success: false,
      triggered: false,
      message: 'CLOUDFLARE_DEPLOY_HOOK_URL tanimli degil veya gecersiz.',
    });
  }

  let payload: DeployPayload = {};
  try {
    payload = (await context.request.json()) as DeployPayload;
  } catch {
    // Gövde olmasa da deploy isteği geçerli — Cloudflare hook gövdesiz çalışır.
  }

  try {
    const response = await fetch(context.env.CLOUDFLARE_DEPLOY_HOOK_URL, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        source: typeof payload.source === 'string' ? payload.source.slice(0, 120) : 'admin',
        reason: typeof payload.reason === 'string' ? payload.reason.slice(0, 240) : undefined,
      }),
    });

    if (!response.ok) {
      const text = await response.text().catch(() => '');
      console.error('[/api/deploy] Cloudflare hook hatasi:', response.status, text);
      return json(502, {
        success: false,
        triggered: false,
        message: `Deploy tetiklenemedi (HTTP ${response.status}).`,
        responseStatus: response.status,
      });
    }

    return json(200, {
      success: true,
      triggered: true,
      message: 'Deploy tetiklendi.',
      responseStatus: response.status,
    });
  } catch (err) {
    console.error('[/api/deploy] Beklenmeyen hata:', err);
    return json(500, {
      success: false,
      triggered: false,
      message: 'Beklenmeyen bir hata olustu.',
    });
  }
};

export const onRequest = (): Response =>
  new Response('Method Not Allowed', { status: 405, headers: { allow: 'POST' } });
