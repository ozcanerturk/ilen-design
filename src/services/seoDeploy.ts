import { getFunctions, httpsCallable } from 'firebase/functions';
import { app } from './firebaseApp';
import { ensureAppCheck } from './firebaseAppCheck';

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

const isLocalhostOrigin = () => {
  if (typeof window === 'undefined') return false;
  return window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';
};

const triggerCloudflarePagesDeploy = httpsCallable<SeoDeployRequest, SeoDeployResponse>(
  getFunctions(app, 'europe-west1'),
  'triggerCloudflarePagesDeploy'
);

export const requestSeoDeploy = async (request: SeoDeployRequest): Promise<SeoDeployResponse> => {
  const { skipOnLocalhost, ...callableRequest } = request;

  if (skipOnLocalhost && isLocalhostOrigin() && !request.force) {
    return {
      success: true,
      triggered: false,
      message: 'Yerel geliştirme ortamında otomatik SEO yayını atlandı.',
    };
  }

  await ensureAppCheck();

  const result = await triggerCloudflarePagesDeploy(callableRequest);
  return result.data;
};
