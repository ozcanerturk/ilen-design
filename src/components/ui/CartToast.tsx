import { Check } from './InlineIcons';

export function CartToast({ message }: { message: string }) {
  return (
    <div
      className="cart-toast fixed bottom-20 left-1/2 z-[100] flex w-[calc(100vw-1.5rem)] max-w-sm -translate-x-1/2 items-center gap-2.5 rounded-2xl border border-stone-100 bg-white px-3.5 py-2.5 text-stone-900 shadow-[0_18px_38px_-12px_rgba(10,38,29,0.28)] sm:bottom-24 sm:w-auto sm:gap-3 sm:rounded-full sm:px-4 sm:py-2.5"
      role="status"
      aria-live="polite"
    >
      <span className="cart-toast__icon-wrap flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#D4AF37] text-stone-950 sm:h-8 sm:w-8">
        <Check className="h-3.5 w-3.5 sm:h-4 sm:w-4" strokeWidth={3} />
      </span>
      <span className="cart-toast__text min-w-0 line-clamp-2 pr-1 text-center text-[13px] font-semibold leading-snug sm:text-sm">{message}</span>
    </div>
  );
}
