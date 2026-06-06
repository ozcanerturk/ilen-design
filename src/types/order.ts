// Siparis ve odeme veri modelleri.
//
// Bu tipler hem client (checkout formu) hem server (API + Firestore) tarafinda
// kullanilir. Para tutarlari KURUS DEGIL, TL (number) olarak tutulur (sitenin
// geneliyle tutarli; toLocaleString('tr-TR') ile gosterilir). Saglayiciya
// gonderirken (orn. iyzico kurus ister) adapter icinde donusturulur.

export type OrderStatus =
  | 'pending' // olusturuldu, odeme bekleniyor
  | 'paid' // odeme basarili (saglayici onayladi)
  | 'failed' // odeme basarisiz/iptal
  | 'shipped' // kargolandi (admin)
  | 'cancelled'; // iptal edildi (admin/musteri)

// Siparis kalemi. Fiyat SUNUCUDA yetkili kaynaktan (urun snapshot'i) yeniden
// hesaplanir; client'tan gelen fiyat GUVENILMEZDIR (manipulasyon onleme).
export interface OrderItem {
  productId: string;
  name: string;
  slug?: string;
  imageUrl?: string;
  unitPrice: number; // sunucuda dogrulanmis birim fiyat (TL)
  quantity: number;
  lineTotal: number; // unitPrice * quantity
}

// Musteri / teslimat bilgisi (checkout formundan).
export interface OrderCustomer {
  fullName: string;
  phone: string;
  email: string;
  city: string;
  district: string;
  address: string;
  note?: string;
}

// Firestore'a yazilan tam siparis kaydi.
export interface OrderRecord {
  orderNumber: string;
  status: OrderStatus;
  items: OrderItem[];
  subtotal: number;
  shippingFee: number;
  total: number;
  currency: 'TRY';
  customer: OrderCustomer;
  provider: string; // 'mock' | 'iyzico' | ...
  providerRef: string | null; // saglayici islem/odeme kimligi
  legalConsent: boolean; // mesafeli satis + KVKK onayi
  createdAt: string; // ISO
  updatedAt: string; // ISO
  // Guvenlik/denetim (PII degil; hash'li).
  ipHash?: string;
  userAgent?: string;
}

// Client'tan /api/checkout'a gelen istek govdesi. DIKKAT: fiyat YOK; sadece
// urun id + adet gonderilir, fiyati sunucu belirler.
export interface CheckoutRequest {
  items: Array<{ id: string; quantity: number }>;
  customer: OrderCustomer;
  legalConsent: boolean;
  recaptchaToken: string;
}

// /api/checkout yaniti: client'i saglayicinin (veya mock'un) odeme sayfasina
// yonlendirir.
export interface CheckoutResponse {
  success: boolean;
  orderId?: string;
  orderNumber?: string;
  // Saglayicinin barindirdigi odeme sayfasi (redirect) VEYA iframe/token akisi.
  redirectUrl?: string;
  // Bazi saglayicilar HTML iframe icerigi/token doner (PayTR gibi).
  iframeToken?: string;
  error?: string;
}
