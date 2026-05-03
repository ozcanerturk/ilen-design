import { getFunctions, httpsCallable } from 'firebase/functions';
import { app } from './firebaseApp';
import { ensureAppCheck } from './firebaseAppCheck';

export interface SeoDeployRequest {
  source: string;
  reason?: string;
  force?: boolean;
}

export interface SeoDeployResponse {
  success: boolean;
  triggered: boolean;
  throttled?: boolean;
  retryAfterSeconds?: number;
  responseStatus?: number;
  message: string;
}

export const requestSeoDeploy = async (request: SeoDeployRequest): Promise<SeoDeployResponse> => {
  await ensureAppCheck();

  const functions = getFunctions(app);
  const triggerDeploy = httpsCallable<SeoDeployRequest, SeoDeployResponse>(
    functions,
    'triggerCloudflarePagesDeploy'
  );

  const result = await triggerDeploy(request);
  return result.data;
};
