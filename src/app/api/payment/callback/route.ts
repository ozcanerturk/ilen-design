/**
 * Next.js Route Handler: Odeme Sonucu / Callback (Webhook)
 *
 * POST /api/payment/callback
 *
 * Saglayicinin (3D Secure donusu / webhook) odeme sonucu bildirimini DOGRULAR
 * ve siparis durumunu (paid/failed) gunceller.
 *
 * KRITIK GUVENLIK: Saglayici imzasi/hash'i provider.verifyCallback ICINDE
 * dogrulanir. Mock disindaki adapter'lar bunu uygulamak ZORUNDADIR; aksi halde
 * saldirgan sahte "odendi" gonderir.
 *
 * NOT: Bu uc, durum guncellemesinin guvenli kaynagidir. Kullaniciya gosterilen
 * /odeme/sonuc sayfasi yalniz GORSEL bildirimdir; gercek durum buradan yazilir.
 */

import { getCloudflareContext } from '@opennextjs/cloudflare';
import { updateFirestoreDocument } from '@/src/lib/firebase-admin-http';
import { isPaymentsEnabledServer } from '@/src/config/payments';
import { resolvePaymentProvider } from '@/src/lib/payments';

export const dynamic = 'force-dynamic';

interface CallbackEnv {
  PAYMENTS_ENABLED?: string;
  PAYMENT_PROVIDER?: string;
  FIREBASE_SERVICE_ACCOUNT?: string;
}

const jsonResponse = (status: number, body: Record<string, unknown>) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8' },
  });

export async function POST(request: Request): Promise<Response> {
  const { env } = await getCloudflareContext({ async: true });
  const callbackEnv = env as unknown as CallbackEnv;

  if (!isPaymentsEnabledServer(env as unknown as Record<string, unknown>)) {
    return jsonResponse(404, { success: false, error: 'Bulunamadı.' });
  }
  if (!callbackEnv.FIREBASE_SERVICE_ACCOUNT) {
    return jsonResponse(500, { success: false, error: 'Sipariş servisi yapılandırması eksik.' });
  }

  const rawBody = await request.text().catch(() => '');
  const provider = resolvePaymentProvider(env as unknown as Record<string, unknown>);

  try {
    const result = await provider.verifyCallback({
      request,
      rawBody,
      env: env as unknown as Record<string, unknown>,
    });

    if (!result.orderId) {
      return jsonResponse(400, { success: false, error: 'Sipariş bulunamadı.' });
    }

    await updateFirestoreDocument(
      callbackEnv.FIREBASE_SERVICE_ACCOUNT,
      `orders/${result.orderId}`,
      {
        status: result.status,
        providerRef: result.providerRef ?? undefined,
        updatedAt: new Date().toISOString(),
      },
    );

    // Bazi saglayicilar duz metin "OK" bekler (orn. PayTR webhook). providerAck
    // varsa onu doner; yoksa JSON.
    if (result.providerAck) {
      return new Response(result.providerAck, { status: 200, headers: { 'content-type': 'text/plain' } });
    }
    return jsonResponse(200, { success: true, status: result.status, orderId: result.orderId });
  } catch (err) {
    console.error('[/api/payment/callback] Hata:', err);
    return jsonResponse(500, { success: false, error: 'Ödeme sonucu işlenemedi.' });
  }
}

// Bazi saglayicilar GET ile return URL'e doner; su an POST ile calisiyoruz.
export function GET(): Response {
  return new Response('Method Not Allowed', { status: 405, headers: { allow: 'POST' } });
}
