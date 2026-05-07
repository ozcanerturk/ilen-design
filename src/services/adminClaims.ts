import { getFunctions, httpsCallable } from 'firebase/functions';
import { app } from './firebaseApp';
import { ensureAppCheck } from './firebaseAppCheck';

type AdminClaimRequest = {
  uid: string;
};

type AdminClaimResponse = {
  success: boolean;
  message: string;
};

const functions = getFunctions(app, 'europe-west1');

const setAdminClaimCallable = httpsCallable<AdminClaimRequest, AdminClaimResponse>(
  functions,
  'setAdminClaim'
);

const removeAdminClaimCallable = httpsCallable<AdminClaimRequest, AdminClaimResponse>(
  functions,
  'removeAdminClaim'
);

const callAdminClaimFunction = async (
  callable: typeof setAdminClaimCallable,
  uid: string
) => {
  await ensureAppCheck();
  const result = await callable({ uid: uid.trim() });
  return result.data;
};

export const grantAdminClaim = (uid: string) =>
  callAdminClaimFunction(setAdminClaimCallable, uid);

export const revokeAdminClaim = (uid: string) =>
  callAdminClaimFunction(removeAdminClaimCallable, uid);
