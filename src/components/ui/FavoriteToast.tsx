import { HeartIcon as Heart } from './InlineIcons';

export function FavoriteToast({ message }: { message: string }) {
  return (
    <div
      className="favorite-toast fixed bottom-20 left-1/2 z-[100] flex w-[calc(100vw-1.5rem)] max-w-sm -translate-x-1/2 items-center gap-2.5 rounded-2xl bg-stone-900 px-3.5 py-2.5 text-white shadow-[0_18px_38px_-12px_rgba(10,38,29,0.45)] sm:bottom-24 sm:w-auto sm:gap-3 sm:rounded-full sm:px-4 sm:py-2.5"
      role="status"
      aria-live="polite"
    >
      <Heart className="h-7 w-7 shrink-0 fill-[#D4AF37] text-[#D4AF37] sm:h-8 sm:w-8" />
      <span className="min-w-0 line-clamp-2 pr-1 text-center text-[13px] font-medium leading-snug sm:text-sm">{message}</span>
    </div>
  );
}
