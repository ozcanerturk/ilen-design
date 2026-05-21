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

const CONTACT_ENDPOINT = '/api/contact';

export const submitContactForm = async (
  payload: ContactFormSubmitRequest,
): Promise<ContactFormSubmitResponse> => {
  let response: Response;
  try {
    response = await fetch(CONTACT_ENDPOINT, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(payload),
    });
  } catch {
    throw new Error('Ag baglantisi kurulamadi. Lutfen daha sonra tekrar deneyin.');
  }

  let body: { success?: boolean; error?: string } = {};
  try {
    body = (await response.json()) as { success?: boolean; error?: string };
  } catch {
    // Sunucu beklenmedik bir cevap verdi; varsayilan hata mesaji kullanilacak.
  }

  if (!response.ok || !body.success) {
    throw new Error(body.error || 'Mesaj gonderilemedi. Lutfen tekrar deneyin.');
  }

  return { success: true };
};
