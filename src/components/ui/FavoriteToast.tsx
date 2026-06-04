import { HeartIcon as Heart } from './InlineIcons';

export function FavoriteToast({ message }: { message: string }) {
  return (
    <div
      className="favorite-toast fixed bottom-20 left-1/2 z-[100] flex max-w-[calc(100vw-1.5rem)] -translate-x-1/2 items-center gap-2 rounded-full bg-stone-900 px-4 py-2.5 text-white shadow-[0_18px_38px_-12px_rgba(10,38,29,0.45)] sm:bottom-24 sm:gap-2.5 sm:px-6 sm:py-3"
      role="status"
      aria-live="polite"
    >
      <Heart className="h-4 w-4 shrink-0 fill-[#D4AF37] text-[#D4AF37]" />
      <span className="min-w-0 truncate text-[13px] font-medium sm:text-sm">{message}</span>
    </div>
  );
}
