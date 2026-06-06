// MOCK (sahte/sandbox) odeme saglayicisi.
//
// Gercek para hareketi OLMADAN tum checkout akisini uctan uca test etmek icin.
// Isletme kaydi / gercek saglayici hesabi olmadan gelistirmeyi mumkun kilar.
//
// Akis:
//   createPayment  -> kullaniciyi kendi /odeme/mock test sayfamiza yonlendirir.
//   (Test sayfasi "Basarili/Basarisiz ode" butonlariyla /api/payment/callback'e
//    POST atar.)
//   verifyCallback -> mock test sayfasinin gonderdigi { orderId, result } govdesini
//   okur. (Mock'ta imza dogrulamasi YOK; SADECE gelistirme icindir, asla canlida
//   PAYMENT_PROVIDER=mock ile yayina alma.)

import type {
  CreatePaymentParams,
  CreatePaymentResult,
  PaymentProvider,
  VerifyCallbackParams,
  VerifyCallbackResult,
} from './provider';

const randomRef = () =>
  `mock_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;

export const mockProvider: PaymentProvider = {
  id: 'mock',

  async createPayment({ orderId, baseUrl }: CreatePaymentParams): Promise<CreatePaymentResult> {
    const url = new URL('/odeme/mock', baseUrl);
    url.searchParams.set('orderId', orderId);
    return {
      redirectUrl: url.toString(),
      providerRef: randomRef(),
    };
  },

  async verifyCallback({ rawBody }: VerifyCallbackParams): Promise<VerifyCallbackResult> {
    let parsed: { orderId?: unknown; result?: unknown } = {};
    try {
      parsed = JSON.parse(rawBody);
    } catch {
      /* gecersiz govde -> failed */
    }
    const orderId = typeof parsed.orderId === 'string' ? parsed.orderId : null;
    const ok = parsed.result === 'success';
    return {
      orderId,
      status: ok ? 'paid' : 'failed',
      providerRef: randomRef(),
      providerAck: 'OK',
    };
  },
};
