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
  FIREBASE_API_KEY: string;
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

const IDENTITY_TOOLKIT_LOOKUP_URL = 'https://identitytoolkit.googleapis.com/v1/accounts:lookup';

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
 * Firebase ID token'ini Identity Toolkit ile dogrular ve kullaniciya ait
 * customAttributes icinde admin === true var mi kontrol eder.
 */
const verifyAdminIdToken = async (env: Env, idToken: string): Promise<boolean> => {
  if (!env.FIREBASE_API_KEY) {
    throw new Error('FIREBASE_API_KEY env tanimli degil.');
  }

  const url = `${IDENTITY_TOOLKIT_LOOKUP_URL}?key=${env.FIREBASE_API_KEY}`;
  const response = await fetch(url, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ idToken }),
  });

  if (!response.ok) return false;

  const data = (await response.json()) as {
    users?: Array<{ customAttributes?: string }>;
  };

  const user = data.users?.[0];
  if (!user?.customAttributes) return false;

  try {
    const claims = JSON.parse(user.customAttributes) as Record<string, unknown>;
    return claims.admin === true;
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
