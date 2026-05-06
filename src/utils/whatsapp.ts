const WHATSAPP_NUMBER = import.meta.env.VITE_WHATSAPP_NUMBER;
const whatsappConfigWarningKeys = new Set<string>();

const warnWhatsAppConfigOnce = (reason: string) => {
  if (!import.meta.env.DEV || whatsappConfigWarningKeys.has(reason)) return;

  whatsappConfigWarningKeys.add(reason);
  console.warn(`[WhatsApp] ${reason}`);
};

const getConfiguredWhatsAppNumber = () => {
  if (typeof WHATSAPP_NUMBER !== 'string') {
    warnWhatsAppConfigOnce('VITE_WHATSAPP_NUMBER is missing.');
    return null;
  }

  const phoneNumber = WHATSAPP_NUMBER.trim().replace(/^\+/, '').replace(/\D/g, '');
  if (!phoneNumber) {
    warnWhatsAppConfigOnce('VITE_WHATSAPP_NUMBER is empty or invalid.');
    return null;
  }

  return phoneNumber;
};

export const getWhatsAppHref = (message: string) => {
  const phoneNumber = getConfiguredWhatsAppNumber();
  if (!phoneNumber) return null;

  return `https://wa.me/${phoneNumber}?text=${encodeURIComponent(message)}`;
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
