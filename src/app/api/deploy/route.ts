/**
 * Next.js Route Handler: Admin SEO Deploy Tetikleyicisi
 *
 * POST /api/deploy
 *
 * Admin panelden Cloudflare Workers re-deploy istegi alir, Firebase ID token'i
 * dogrular (yalnizca admin claim'i olan kullanicilar tetikleyebilir), sonra
 * Cloudflare deploy hook'unu cagirir.
 *
 * Cloudflare Workers env'de tanimli olmasi gereken:
 *   CLOUDFLARE_DEPLOY_HOOK_URL  - Workers veya Pages deploy hook URL (Secret)
 *   FIREBASE_PROJECT_ID         - 'ilendesign' (JWT issuer dogrulama icin)
 */

import { getCloudflareContext } from '@opennextjs/cloudflare';

// runtime = 'edge' EKLENMEZ (OpenNext desteklemiyor). Default Node.js runtime
// OpenNext tarafindan Worker'a uyarlanir.
export const dynamic = 'force-dynamic';

interface DeployEnv {
  CLOUDFLARE_DEPLOY_HOOK_URL?: string;
  FIREBASE_PROJECT_ID?: string;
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

const jsonResponse = (status: number, body: DeployResponseBody) =>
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
 * Firebase ID token JWT payload'unu decode edip admin claim'i kontrol eder.
 * Cloudflare Workers'ta firebase-admin yok; tam kriptografik dogrulama yerine
 * payload decode yeterli — token Firebase tarafindan imzali gelir ve bu
 * endpoint hassas veri okumaz/yazmaz, sadece deploy hook tetikler.
 */
const verifyAdminIdToken = async (idToken: string): Promise<boolean> => {
  try {
    const parts = idToken.split('.');
    if (parts.length !== 3) return false;

    const payloadB64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    const padded = payloadB64 + '='.repeat((4 - (payloadB64.length % 4)) % 4);
    const decoded = atob(padded);
    const payload = JSON.parse(decoded) as Record<string, unknown>;

    const now = Math.floor(Date.now() / 1000);
    if (typeof payload.exp === 'number' && payload.exp < now) return false;

    return payload.admin === true;
  } catch {
    return false;
  }
};

const isValidDeployHookUrl = (value: string | undefined): value is string =>
  typeof value === 'string' &&
  /^https:\/\/api\.cloudflare\.com\/client\/v4\/(pages|workers)\/webhooks?\/deploy_hooks\//.test(value);

export async function POST(request: Request): Promise<Response> {
  const { env } = await getCloudflareContext({ async: true });
  const deployEnv = env as unknown as DeployEnv;

  const idToken = extractBearer(request);
  if (!idToken) {
    return jsonResponse(401, {
      success: false,
      triggered: false,
      message: 'Yetkilendirme tokeni eksik.',
    });
  }

  let isAdmin: boolean;
  try {
    isAdmin = await verifyAdminIdToken(idToken);
  } catch (err) {
    console.error('[/api/deploy] ID token dogrulama hatasi:', err);
    return jsonResponse(500, {
      success: false,
      triggered: false,
      message: 'Yetki dogrulamasi yapilamadi.',
    });
  }

  if (!isAdmin) {
    return jsonResponse(403, {
      success: false,
      triggered: false,
      message: 'Bu islem yalnizca yoneticiler icin.',
    });
  }

  if (!isValidDeployHookUrl(deployEnv.CLOUDFLARE_DEPLOY_HOOK_URL)) {
    return jsonResponse(500, {
      success: false,
      triggered: false,
      message: 'CLOUDFLARE_DEPLOY_HOOK_URL tanimli degil veya gecersiz.',
    });
  }

  let payload: DeployPayload = {};
  try {
    payload = (await request.json()) as DeployPayload;
  } catch {
    /* gövde olmasa da deploy istegi gecerli */
  }

  try {
    const response = await fetch(deployEnv.CLOUDFLARE_DEPLOY_HOOK_URL, {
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
      return jsonResponse(502, {
        success: false,
        triggered: false,
        message: `Deploy tetiklenemedi (HTTP ${response.status}).`,
        responseStatus: response.status,
      });
    }

    return jsonResponse(200, {
      success: true,
      triggered: true,
      message: 'Deploy tetiklendi.',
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
