// Siparis is mantigi (saf fonksiyonlar; saglayicidan ve Firestore'dan bagimsiz).
//
// KRITIK GUVENLIK ILKESI: Fiyat ASLA client'tan alinmaz. Checkout API, urunun
// yetkili fiyatini (urun snapshot'i) bir cozumleyici (resolvePrice) ile verir;
// burada siparis kalemleri o fiyatla yeniden olusturulur. Boylece client
// gelistirici araclariyla fiyati 1 TL'ye dusurup ucuza siparis veremez.

import type { OrderCustomer, OrderItem } from '@/src/types/order';
import { ORDER_RULES } from '@/src/config/payments';

// Urun yetkili verisi (snapshot'tan cozulur).
export interface ResolvedProduct {
  name: string;
  price: number;
  slug?: string;
  imageUrl?: string;
  isAvailable?: boolean;
}

export type PriceResolver = (productId: string) => ResolvedProduct | null;

// ILEN-YYYYMMDD-XXXX (XXXX: rastgele 4 hane). Insan-okunur + cakisma olasiligi dusuk.
export const generateOrderNumber = (now: Date = new Date()): string => {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  const rand = Math.floor(1000 + Math.random() * 9000);
  return `ILEN-${y}${m}${d}-${rand}`;
};

const clampQuantity = (q: unknown): number => {
  const n = typeof q === 'number' ? q : Number(q);
  if (!Number.isFinite(n)) return 0;
  return Math.min(ORDER_RULES.maxQuantityPerItem, Math.max(0, Math.floor(n)));
};

const sanitize = (value: unknown, maxLength: number): string =>
  typeof value === 'string' ? value.trim().slice(0, maxLength) : '';

// Sepet isteginden DOGRULANMIS siparis kalemleri uretir. Bilinmeyen/satista
// olmayan urun veya gecersiz adet -> hata. Bos sepet -> hata.
export const buildOrderItems = (
  requestItems: Array<{ id: unknown; quantity: unknown }>,
  resolvePrice: PriceResolver,
): { items: OrderItem[]; error: string | null } => {
  if (!Array.isArray(requestItems) || requestItems.length === 0) {
    return { items: [], error: 'Sepetiniz boş.' };
  }
  if (requestItems.length > ORDER_RULES.maxItems) {
    return { items: [], error: 'Sepette çok fazla ürün var.' };
  }

  const items: OrderItem[] = [];
  for (const raw of requestItems) {
    const id = sanitize(raw?.id, 120);
    const quantity = clampQuantity(raw?.quantity);
    if (!id || quantity <= 0) {
      return { items: [], error: 'Geçersiz sepet kalemi.' };
    }
    const product = resolvePrice(id);
    if (!product) {
      return { items: [], error: 'Sepetteki bir ürün artık mevcut değil. Lütfen sepeti güncelleyin.' };
    }
    if (product.isAvailable === false) {
      return { items: [], error: `"${product.name}" şu an satışta değil.` };
    }
    if (!Number.isFinite(product.price) || product.price <= 0) {
      return { items: [], error: 'Ürün fiyatı doğrulanamadı. Lütfen WhatsApp ile iletişime geçin.' };
    }
    const unitPrice = Math.round(product.price);
    items.push({
      productId: id,
      name: product.name,
      slug: product.slug,
      imageUrl: product.imageUrl,
      unitPrice,
      quantity,
      lineTotal: unitPrice * quantity,
    });
  }
  return { items, error: null };
};

export const computeTotals = (
  items: OrderItem[],
  shippingFee: number = ORDER_RULES.shippingFee,
): { subtotal: number; shippingFee: number; total: number } => {
  const subtotal = items.reduce((sum, item) => sum + item.lineTotal, 0);
  const safeShipping = Number.isFinite(shippingFee) && shippingFee > 0 ? shippingFee : 0;
  return { subtotal, shippingFee: safeShipping, total: subtotal + safeShipping };
};

// Checkout formundaki musteri/teslimat bilgisini dogrular + temizler.
const TR_PHONE = /^(?:\+?90|0)?5\d{9}$/; // 5xx xxx xx xx (cep)

export const sanitizeCustomer = (
  raw: Partial<OrderCustomer> | undefined,
): { customer: OrderCustomer | null; error: string | null } => {
  const fullName = sanitize(raw?.fullName, 120);
  const phoneRaw = sanitize(raw?.phone, 24).replace(/[\s()-]/g, '');
  const email = sanitize(raw?.email, 200).toLowerCase();
  const city = sanitize(raw?.city, 80);
  const district = sanitize(raw?.district, 80);
  const address = sanitize(raw?.address, 600);
  const note = sanitize(raw?.note, 600);

  if (fullName.split(/\s+/).filter((w) => w.length >= 2).length < 2) {
    return { customer: null, error: 'Lütfen ad ve soyadınızı girin.' };
  }
  if (!TR_PHONE.test(phoneRaw)) {
    return { customer: null, error: 'Geçerli bir cep telefonu numarası girin (5xx xxx xx xx).' };
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
    return { customer: null, error: 'Geçerli bir e-posta adresi girin.' };
  }
  if (!city || !district) {
    return { customer: null, error: 'İl ve ilçe bilgisi zorunludur.' };
  }
  if (address.length < 10) {
    return { customer: null, error: 'Lütfen açık adresinizi girin.' };
  }

  return {
    customer: { fullName, phone: phoneRaw, email, city, district, address, note: note || undefined },
    error: null,
  };
};

// Test edilebilirlik icin (tests/pure-utilities.test.mjs deseni).
export const __orderTestUtils = { clampQuantity, generateOrderNumber };
