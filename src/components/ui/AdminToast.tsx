import { useCallback, useEffect, useRef, useState } from 'react';
import { AlertTriangle, CheckCircle2, Info, X, XCircle } from 'lucide-react';

type AdminToastVariant = 'success' | 'error' | 'warning' | 'info';

type AdminToastItem = {
  id: number;
  message: string;
  variant: AdminToastVariant;
  durationMs: number;
};

type AdminToastEventDetail = {
  message: string;
  variant?: AdminToastVariant;
  durationMs?: number;
};

const ADMIN_TOAST_EVENT = 'ilen:admin-toast';
const DEFAULT_ADMIN_TOAST_DURATION_MS = 5200;
const MAX_VISIBLE_ADMIN_TOASTS = 4;

const resolveToastVariant = (message: string, variant?: AdminToastVariant): AdminToastVariant => {
  if (variant) return variant;

  const normalizedMessage = message.toLocaleLowerCase('tr-TR');

  if (
    normalizedMessage.includes('ancak') ||
    normalizedMessage.includes('lütfen') ||
    normalizedMessage.includes('zaten') ||
    normalizedMessage.includes('geçiyor') ||
    normalizedMessage.includes('kullanılıyor') ||
    normalizedMessage.includes('gerekirse')
  ) {
    return 'warning';
  }

  if (
    normalizedMessage.includes('hata') ||
    normalizedMessage.includes('edilemedi') ||
    normalizedMessage.includes('güncellenemedi') ||
    normalizedMessage.includes('silinemedi') ||
    normalizedMessage.includes('eklenemedi') ||
    normalizedMessage.includes('kaydedilemedi') ||
    normalizedMessage.includes('kopyalanamadı') ||
    normalizedMessage.includes('başarısız')
  ) {
    return 'error';
  }

  if (
    normalizedMessage.includes('başarı') ||
    normalizedMessage.includes('eklendi') ||
    normalizedMessage.includes('güncellendi') ||
    normalizedMessage.includes('kaydedildi') ||
    normalizedMessage.includes('kopyalandı') ||
    normalizedMessage.includes('silindi')
  ) {
    return 'success';
  }

  return 'info';
};

const getToastStyles = (variant: AdminToastVariant) => {
  switch (variant) {
    case 'success':
      return {
        Icon: CheckCircle2,
        className: 'border-emerald-200 bg-emerald-50 text-emerald-900',
        iconClassName: 'text-emerald-600',
      };
    case 'error':
      return {
        Icon: XCircle,
        className: 'border-red-200 bg-red-50 text-red-900',
        iconClassName: 'text-red-600',
      };
    case 'warning':
      return {
        Icon: AlertTriangle,
        className: 'border-amber-200 bg-amber-50 text-amber-950',
        iconClassName: 'text-amber-600',
      };
    default:
      return {
        Icon: Info,
        className: 'border-stone-200 bg-white text-stone-900',
        iconClassName: 'text-[#0A261D]',
      };
  }
};

export const showAdminToast = (
  message: string,
  variant?: AdminToastVariant,
  options?: { durationMs?: number }
) => {
  if (typeof window === 'undefined' || !message.trim()) return;

  window.dispatchEvent(new CustomEvent<AdminToastEventDetail>(ADMIN_TOAST_EVENT, {
    detail: {
      message,
      variant,
      durationMs: options?.durationMs,
    },
  }));
};

export function AdminToastViewport() {
  const [toasts, setToasts] = useState<AdminToastItem[]>([]);
  const timersRef = useRef<Map<number, number>>(new Map());

  const removeToast = useCallback((id: number) => {
    const timerId = timersRef.current.get(id);
    if (timerId) {
      window.clearTimeout(timerId);
      timersRef.current.delete(id);
    }
    setToasts((currentToasts) => currentToasts.filter((toast) => toast.id !== id));
  }, []);

  useEffect(() => {
    const activeTimers = timersRef.current;

    const handleToast = (event: Event) => {
      const detail = (event as CustomEvent<AdminToastEventDetail>).detail;
      if (!detail?.message?.trim()) return;

      const id = Date.now() + Math.floor(Math.random() * 1000);
      const durationMs = Math.max(2000, detail.durationMs ?? DEFAULT_ADMIN_TOAST_DURATION_MS);
      const toast: AdminToastItem = {
        id,
        message: detail.message,
        variant: resolveToastVariant(detail.message, detail.variant),
        durationMs,
      };

      setToasts((currentToasts) => [...currentToasts, toast].slice(-MAX_VISIBLE_ADMIN_TOASTS));
      const timerId = window.setTimeout(() => removeToast(id), durationMs);
      activeTimers.set(id, timerId);
    };

    window.addEventListener(ADMIN_TOAST_EVENT, handleToast);

    return () => {
      window.removeEventListener(ADMIN_TOAST_EVENT, handleToast);
      activeTimers.forEach((timerId) => window.clearTimeout(timerId));
      activeTimers.clear();
    };
  }, [removeToast]);

  if (toasts.length === 0) return null;

  return (
    <div
      className="pointer-events-none fixed inset-x-0 top-[calc(var(--app-header-height,6rem)+0.75rem)] z-[140] flex flex-col items-center gap-2 px-4 sm:inset-x-auto sm:right-5 sm:top-5 sm:w-[min(420px,calc(100vw-2rem))] sm:items-stretch sm:px-0"
      aria-live="polite"
      aria-atomic="true"
    >
      {toasts.map((toast) => {
        const { Icon, className, iconClassName } = getToastStyles(toast.variant);

        return (
          <div
            key={toast.id}
            role={toast.variant === 'error' ? 'alert' : 'status'}
            className={`pointer-events-auto flex w-full max-w-[min(420px,calc(100vw-2rem))] items-start gap-3 rounded-xl border px-4 py-3 text-sm font-semibold shadow-lg shadow-stone-950/10 ${className}`}
          >
            <Icon className={`mt-0.5 h-4 w-4 shrink-0 ${iconClassName}`} aria-hidden="true" />
            <p className="min-w-0 flex-1 break-words leading-5">{toast.message}</p>
            <button
              type="button"
              onClick={() => removeToast(toast.id)}
              className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-current opacity-65 transition-opacity hover:opacity-100"
              aria-label="Bildirimi kapat"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
