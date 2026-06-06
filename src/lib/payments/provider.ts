// Saglayicidan BAGIMSIZ odeme soyutlamasi (adapter pattern).
//
// Amac: Odeme saglayicisi (iyzico/PayTR/...) henuz secilmedi. Tum uygulama bu
// arayuze gore yazilir; saglayici secilince SADECE yeni bir adapter dosyasi
// (orn. iyzicoProvider.ts) yazip src/lib/payments/index.ts'e eklemek yeterli.
// Hicbir UI/route kodu degismez.
//
// Iki temel islem:
//   1) createPayment  -> siparis icin odeme baslatir; kullaniciyi saglayicinin
//      barindirdigi guvenli odeme sayfasina (redirect) veya iframe'e yonlendirir.
//   2) verifyCallback -> saglayicinin odeme sonucu bildirimini (3D Secure donusu/
//      webhook) DOGRULAR (imza/hash) ve siparis durumunu (paid/failed) doner.
//
// KRITIK GUVENLIK: verifyCallback saglayicinin imzasini/hash'ini mutlaka
// dogrulamali. Aksi halde saldirgan sahte "odendi" bildirimi gonderip bedava
// siparis olusturabilir. Mock disindaki her adapter bunu uygulamak ZORUNDA.

import type { OrderRecord } from '@/src/types/order';

export interface CreatePaymentParams {
  orderId: string;
  order: OrderRecord;
  // Site kok URL'i (callback/return URL'leri uretmek icin). Orn:
  // https://www.ilendesign.com
  baseUrl: string;
  // Cloudflare Worker env (saglayici API anahtarlari burada).
  env: Record<string, unknown>;
}

export interface CreatePaymentResult {
  // Kullanicinin yonlendirilecegi odeme sayfasi (cogu saglayici).
  redirectUrl?: string;
  // iframe/token tabanli saglayicilar (PayTR) icin.
  iframeToken?: string;
  // Saglayici islem/odeme referansi (varsa) -> siparise yazilir.
  providerRef: string | null;
}

export interface VerifyCallbackParams {
  request: Request;
  rawBody: string;
  env: Record<string, unknown>;
}

export interface VerifyCallbackResult {
  // Hangi siparis (bizim Firestore doc id'miz). Cozemezse null.
  orderId: string | null;
  // Dogrulanmis odeme sonucu.
  status: 'paid' | 'failed';
  providerRef: string | null;
  // Saglayiciya verilecek yanit (bazi saglayicilar "OK" string'i bekler, orn. PayTR).
  providerAck?: string;
}

export interface PaymentProvider {
  readonly id: string;
  createPayment(params: CreatePaymentParams): Promise<CreatePaymentResult>;
  verifyCallback(params: VerifyCallbackParams): Promise<VerifyCallbackResult>;
}
