import { auth } from './firebaseAuth';

export interface SeoDeployRequest {
  source: string;
  reason?: string;
  force?: boolean;
  skipOnLocalhost?: boolean;
}

export interface SeoDeployResponse {
  success: boolean;
  triggered: boolean;
  throttled?: boolean;
  retryAfterSeconds?: number;
  responseStatus?: number;
  message: string;
}

const DEPLOY_ENDPOINT = '/api/deploy';

const isLocalhostOrigin = () => {
  if (typeof window === 'undefined') return false;
  return window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';
};

export const requestSeoDeploy = async (request: SeoDeployRequest): Promise<SeoDeployResponse> => {
  const { skipOnLocalhost, ...payload } = request;

  if (skipOnLocalhost && isLocalhostOrigin() && !request.force) {
    return {
      success: true,
      triggered: false,
      message: 'Yerel geliştirme ortamında otomatik SEO yayını atlandı.',
    };
  }

  const currentUser = auth.currentUser;
  if (!currentUser) {
    throw new Error('Oturum bulunamadı. Lütfen tekrar giriş yapın.');
  }

  const idToken = await currentUser.getIdToken();

  let response: Response;
  try {
    response = await fetch(DEPLOY_ENDPOINT, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        authorization: `Bearer ${idToken}`,
      },
      body: JSON.stringify(payload),
    });
  } catch {
    throw new Error('Ağ bağlantısı kurulamadı. Lütfen tekrar deneyin.');
  }

  let body: Partial<SeoDeployResponse> & { error?: string } = {};
  try {
    body = (await response.json()) as Partial<SeoDeployResponse> & { error?: string };
  } catch {
    // Sunucu beklenmedik bir cevap verdi.
  }

  if (!response.ok) {
    throw new Error(body.message || body.error || 'Deploy isteği başarısız.');
  }

  return {
    success: body.success === true,
    triggered: body.triggered === true,
    throttled: body.throttled,
    retryAfterSeconds: body.retryAfterSeconds,
    responseStatus: body.responseStatus,
    message: body.message || 'Deploy isteği gönderildi.',
  };
};
