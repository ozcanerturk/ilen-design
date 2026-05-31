'use client';

import { useEffect } from 'react';
import {
  clearStaleChunkRecoveryFlag,
  isStaleChunkError,
  recoverFromStaleChunkError,
} from '@/src/utils/chunkErrorRecovery';

// Pencere seviyesinde (React agaci DISINDA) firlayan ChunkLoadError'lari yakalar.
// Console'daki "Uncaught ChunkLoadError: Loading chunk N failed" ve "Refused to
// execute script ... MIME type ('text/html')" hatalari webpack'in async chunk
// loader'indan / prefetch'ten gelir; ErrorBoundary bunlari goremez. Burada
// 'error' + 'unhandledrejection' dinleyip stale-deploy chunk hatasinda sayfayi
// bir kez yenileyerek taze chunk hash'lerini getiririz.
export default function ChunkErrorGuard() {
  useEffect(() => {
    // Sayfa basariyla mount oldu -> onceki reload guard'ini temizle ki bir
    // sonraki deploy'da olusacak chunk hatasi yeniden reload tetikleyebilsin.
    clearStaleChunkRecoveryFlag();

    const handleError = (event: ErrorEvent) => {
      if (isStaleChunkError(event.error) || isStaleChunkError(event.message)) {
        recoverFromStaleChunkError();
      }
    };

    const handleRejection = (event: PromiseRejectionEvent) => {
      if (isStaleChunkError(event.reason)) {
        recoverFromStaleChunkError();
      }
    };

    window.addEventListener('error', handleError);
    window.addEventListener('unhandledrejection', handleRejection);
    return () => {
      window.removeEventListener('error', handleError);
      window.removeEventListener('unhandledrejection', handleRejection);
    };
  }, []);

  return null;
}
