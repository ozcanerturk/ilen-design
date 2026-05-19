import { HeartIcon as Heart } from './InlineIcons';

export function FavoriteToast({ message }: { message: string }) {
  return (
    <div
      className="fixed bottom-24 left-1/2 -translate-x-1/2 z-[100] bg-stone-900 text-white px-6 py-3 rounded-full shadow-2xl font-medium text-sm flex items-center gap-2"
    >
      <Heart className="w-4 h-4 fill-[#D4AF37] text-[#D4AF37]" />
      {message}
    </div>
  );
}
