import { getFunctions, httpsCallable } from 'firebase/functions';
import { app } from './firebaseApp';
import { ensureAppCheck } from './firebaseAppCheck';

export type ContactFormSubmitRequest = {
  fromName: string;
  fromEmail: string;
  phone: string;
  message: string;
  kvkkAccepted: boolean;
  recaptchaToken: string;
};

export type ContactFormSubmitResponse = {
  success: boolean;
};

const submitContactFormCallable = httpsCallable<ContactFormSubmitRequest, ContactFormSubmitResponse>(
  getFunctions(app, 'europe-west1'),
  'submitContactForm'
);

export const submitContactForm = async (payload: ContactFormSubmitRequest) => {
  await ensureAppCheck();
  const result = await submitContactFormCallable(payload);
  return result.data;
};
