export const CONTACT_PHONE_E164 = '+905373418190';
export const CONTACT_PHONE_DISPLAY = '0537 341 81 90';
export const CONTACT_EMAIL = 'ilendesignn@gmail.com';
export const CONTACT_INSTAGRAM_URL = 'https://www.instagram.com/ilen.designn/';
export const CONTACT_INSTAGRAM_HANDLE = '@ilen.designn';
export const CONTACT_YOUTUBE_URL = 'https://www.youtube.com/@%C4%B0lenDesign';
export const CONTACT_YOUTUBE_HANDLE = '@İlenDesign';

export const CONTACT_ADDRESS_SHORT = 'Sancaktepe / İstanbul';
export const CONTACT_ADDRESS_FULL = 'Merve Mah. Efeler Sk. No:2/A, Sancaktepe / İstanbul';

const CONTACT_LAT = 41.00507570575344;
const CONTACT_LNG = 29.25557673961398;

// Isletmenin Google Maps isletme profili linki. Sitedeki TUM adres tiklamalari
// (footer, iletisim, anasayfa iletisim bolumu) bu linki yeni sekmede acar.
export const CONTACT_MAPS_URL = 'https://maps.app.goo.gl/mi3LobzfdFkmGKSg9';
// Isletme ADIYLA embed: eski pb-embed ham koordinat pin'i gosteriyordu ve
// haritadaki "Daha buyuk haritada goruntule / Open in Maps" linki koordinat
// sayfasina gidiyordu. q=isletme-adi ile embed, isaretciyi isletme kaydina
// baglar; link artik "İlen Design - Ahşap Ürünler" Google Maps sayfasini acar.
// ll=koordinat: ayni isimli baska kayit cikmasin diye aramayi konuma sabitler.
export const CONTACT_MAPS_EMBED_URL =
  // Host www.google.com olmali: CSP frame-src yalnizca ona izin veriyor.
  `https://www.google.com/maps?q=${encodeURIComponent('İlen Design - Ahşap Ürünler')}&ll=${CONTACT_LAT},${CONTACT_LNG}&z=16&hl=tr&output=embed`;

export const CONTACT_PHONE_HREF = `tel:${CONTACT_PHONE_E164}`;
export const CONTACT_EMAIL_HREF = `mailto:${CONTACT_EMAIL}`;

// Calisma saatleri — anasayfa iletisim bolumu tek kaynaktan okur. Saat
// degisikliginde yalnizca burayi guncelle.
export const CONTACT_WORKING_HOURS = [
  { days: 'Pazartesi – Cumartesi', hours: '09:30 – 21:00', isClosed: false },
  { days: 'Pazar', hours: '12:00 – 19:00', isClosed: false },
] as const;

// Iade / kargo politikasi. Hem urun JSON-LD'sinde (Offer.hasMerchantReturnPolicy
// + Offer.shippingDetails -> Google Rich Results "shippingDetails" ve
// "hasMerchantReturnPolicy" uyarilarini giderir) hem de gorunur iade formu/
// politika metninde TEK kaynak olarak kullanilir. Degerler is karariyla
// belirlendi (Haziran 2026): 14 gun cayma hakki, musteri kaynakli iadelerde
// kargo aliciya ait, firma kaynakli sorunlarda (hasarli/yanlis urun) ucretsiz
// degisim. Ozel uretim de firma kaynakli sorunda standart politikaya tabidir.
export const RETURN_POLICY_DAYS = 14;
export const SHIPPING_COUNTRY = 'TR';
