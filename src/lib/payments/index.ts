// Aktif odeme saglayicisini cozer (env'e gore).
//
// Yeni saglayici eklemek icin:
//   1) src/lib/payments/iyzicoProvider.ts (PaymentProvider implementasyonu) yaz,
//   2) asagidaki switch'e 'iyzico' kolu ekle,
//   3) PAYMENT_PROVIDER=iyzico env'ini set et + saglayici anahtarlarini ekle.
// Baska hicbir yer degismez (adapter pattern).

import { resolveProviderId } from '@/src/config/payments';
import type { PaymentProvider } from './provider';
import { mockProvider } from './mockProvider';

export const resolvePaymentProvider = (
  env: Record<string, unknown> | undefined,
): PaymentProvider => {
  const id = resolveProviderId(env);
  switch (id) {
    // case 'iyzico': return iyzicoProvider;
    // case 'paytr': return paytrProvider;
    case 'mock':
    default:
      return mockProvider;
  }
};

export type { PaymentProvider } from './provider';
