'use client';

import { useEffect } from 'react';
import { isStaleChunkError, recoverFromStaleChunkError } from '@/src/utils/chunkErrorRecovery';

// App Router kok hata siniri. Render sirasinda kok seviyeye kadar yukselen
// hatalari yakalar (kendi <html>/<body>'sini render etmeli). Stale-deploy chunk
// hatasinda otomatik bir kez reload eder; reload zaten denenmisse (kalici 404)
// kurtarma UI'i gosterir. ChunkErrorGuard pencere seviyesindeki uncaught
// hatalari yakalar; bu sinir render-fazindaki hatalar icindir.
export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    if (isStaleChunkError(error)) {
      recoverFromStaleChunkError();
    }
  }, [error]);

  return (
    <html lang="tr">
      <body style={{ margin: 0, fontFamily: 'system-ui, sans-serif', background: '#fafaf9', color: '#1c1917' }}>
        <main style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '24px' }}>
          <div
            style={{
              maxWidth: '32rem',
              width: '100%',
              border: '1px solid #e7e5e4',
              background: '#fff',
              borderRadius: '12px',
              padding: '24px',
              boxShadow: '0 1px 2px rgba(0,0,0,0.05)',
            }}
          >
            <p style={{ fontSize: '12px', fontWeight: 700, letterSpacing: '0.12em', textTransform: 'uppercase', color: '#047857', margin: 0 }}>
              Bir sorun oluştu
            </p>
            <h1 style={{ fontSize: '22px', fontWeight: 600, margin: '12px 0 0' }}>Sayfa şu anda yüklenemedi.</h1>
            <p style={{ fontSize: '14px', lineHeight: 1.6, color: '#57534e', margin: '12px 0 20px' }}>
              Geçici bir uygulama hatası yakalandı. Sayfayı yenileyerek kaldığınız yerden devam edebilirsiniz.
            </p>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '12px' }}>
              <button
                type="button"
                onClick={() => {
                  // Once reset (chunk dist degilse yeniden render etmeyi dene);
                  // chunk hatasiysa effect zaten reload tetikledi.
                  reset();
                  window.location.reload();
                }}
                style={{
                  borderRadius: '8px',
                  background: '#047857',
                  color: '#fff',
                  border: 'none',
                  padding: '10px 16px',
                  fontSize: '14px',
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                Yenile
              </button>
              <button
                type="button"
                onClick={() => window.location.assign('/')}
                style={{
                  borderRadius: '8px',
                  background: '#fff',
                  color: '#44403c',
                  border: '1px solid #d6d3d1',
                  padding: '10px 16px',
                  fontSize: '14px',
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                Ana sayfaya dön
              </button>
            </div>
          </div>
        </main>
      </body>
    </html>
  );
}
