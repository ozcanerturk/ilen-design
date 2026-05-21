import { Check } from './InlineIcons';

export function CartToast({ message }: { message: string }) {
  return (
    <div
      className="cart-toast fixed bottom-20 left-1/2 z-[100] flex max-w-[calc(100vw-1.5rem)] -translate-x-1/2 items-center gap-2.5 rounded-full border border-stone-100 bg-white px-3 py-2 text-stone-900 shadow-[0_18px_38px_-12px_rgba(10,38,29,0.28)] sm:bottom-24 sm:gap-3 sm:px-4 sm:py-2.5"
      role="status"
      aria-live="polite"
    >
      <span className="cart-toast__icon-wrap flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#D4AF37] text-stone-950 sm:h-8 sm:w-8">
        <Check className="h-3.5 w-3.5 sm:h-4 sm:w-4" strokeWidth={3} />
      </span>
      <span className="cart-toast__text min-w-0 truncate pr-1 text-[13px] font-semibold sm:text-sm">{message}</span>
    </div>
  );
}
