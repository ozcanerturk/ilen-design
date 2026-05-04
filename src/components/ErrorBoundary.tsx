import React from 'react';

const CHUNK_BOUNDARY_RECOVERY_KEY = 'ilen:boundary-chunk-recovery';

const getErrorMessage = (error: unknown) => {
  if (error instanceof Error) return error.message;
  if (typeof error === 'string') return error;
  return String(error || '');
};

const isStaleChunkError = (error: unknown) =>
  /Failed to fetch dynamically imported module|Importing a module script failed|error loading dynamically imported module|Loading chunk/i.test(getErrorMessage(error));

interface ErrorBoundaryState {
  hasError: boolean;
}

export class ErrorBoundary extends React.Component<React.PropsWithChildren, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: unknown, errorInfo: React.ErrorInfo) {
    console.error('Uygulama hatası yakalandı:', error, errorInfo);

    if (!isStaleChunkError(error)) return;

    try {
      const recoveryKey = `${CHUNK_BOUNDARY_RECOVERY_KEY}:${window.location.pathname}`;
      if (sessionStorage.getItem(recoveryKey) === 'true') return;
      sessionStorage.setItem(recoveryKey, 'true');
      window.location.reload();
    } catch {
      // Fallback UI below remains available if browser storage is unavailable.
    }
  }

  private handleReload = () => {
    window.location.reload();
  };

  private handleGoHome = () => {
    window.location.assign('/');
  };

  render() {
    if (!this.state.hasError) return this.props.children;

    return (
      <main className="min-h-screen bg-stone-50 px-6 py-24 text-stone-900">
        <div className="mx-auto flex max-w-xl flex-col items-start gap-5 rounded-lg border border-stone-200 bg-white p-6 shadow-sm">
          <p className="text-sm font-semibold uppercase tracking-[0.12em] text-emerald-700">Bir sorun oluştu</p>
          <h1 className="text-2xl font-semibold">Sayfa şu anda yüklenemedi.</h1>
          <p className="text-sm leading-6 text-stone-600">
            Geçici bir uygulama hatası yakalandı. Sayfayı yenileyerek kaldığınız yerden devam edebilirsiniz.
          </p>
          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={this.handleReload}
              className="rounded-md bg-emerald-700 px-4 py-2 text-sm font-semibold text-white transition hover:bg-emerald-800"
            >
              Yenile
            </button>
            <button
              type="button"
              onClick={this.handleGoHome}
              className="rounded-md border border-stone-300 px-4 py-2 text-sm font-semibold text-stone-700 transition hover:bg-stone-100"
            >
              Ana sayfaya dön
            </button>
          </div>
        </div>
      </main>
    );
  }
}
