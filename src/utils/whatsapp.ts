const WHATSAPP_NUMBER = process.env.NEXT_PUBLIC_WHATSAPP_NUMBER;
const WHATSAPP_MAX_HREF_LENGTH = 2000;
const whatsappConfigWarningKeys = new Set<string>();

const warnWhatsAppConfigOnce = (reason: string) => {
  if (process.env.NODE_ENV === 'production' || whatsappConfigWarningKeys.has(reason)) return;

  whatsappConfigWarningKeys.add(reason);
  console.warn(`[WhatsApp] ${reason}`);
};

export const __whatsappTestUtils = {
  WHATSAPP_MAX_HREF_LENGTH,
};

const getConfiguredWhatsAppNumber = () => {
  if (typeof WHATSAPP_NUMBER !== 'string') {
    warnWhatsAppConfigOnce('NEXT_PUBLIC_WHATSAPP_NUMBER is missing.');
    return null;
  }

  const phoneNumber = WHATSAPP_NUMBER.trim().replace(/^\+/, '').replace(/\D/g, '');
  if (!phoneNumber) {
    warnWhatsAppConfigOnce('NEXT_PUBLIC_WHATSAPP_NUMBER is empty or invalid.');
    return null;
  }

  return phoneNumber;
};

export const getWhatsAppHref = (message: string) => {
  const phoneNumber = getConfiguredWhatsAppNumber();
  if (!phoneNumber) return null;

  const href = `https://wa.me/${phoneNumber}?text=${encodeURIComponent(message)}`;
  if (href.length > WHATSAPP_MAX_HREF_LENGTH) {
    warnWhatsAppConfigOnce(`WhatsApp message URL exceeds ${WHATSAPP_MAX_HREF_LENGTH} characters.`);
    return null;
  }

  return href;
};

export const trimWhatsAppMessageToHrefLimit = (message: string) => {
  const phoneNumber = getConfiguredWhatsAppNumber();
  if (!phoneNumber) return message;

  const baseLength = `https://wa.me/${phoneNumber}?text=`.length;
  const maxEncodedMessageLength = WHATSAPP_MAX_HREF_LENGTH - baseLength;
  if (encodeURIComponent(message).length <= maxEncodedMessageLength) return message;

  let nextMessage = '';
  for (const char of message) {
    const candidate = nextMessage + char;
    if (encodeURIComponent(candidate).length > maxEncodedMessageLength) break;
    nextMessage = candidate;
  }

  return nextMessage;
};

export const openWhatsAppMessage = (message: string) => {
  const href = getWhatsAppHref(message);
  if (!href) return false;

  window.open(href, '_blank', 'noopener,noreferrer');
  return true;
};

export const showWhatsAppUnavailableMessage = () => {
  window.alert('WhatsApp hattı şu anda kullanılamıyor. Lütfen iletişim sayfasındaki diğer kanallardan bize ulaşın.');
};
