'use client';

import { useShopInteractionsApi, useShopInteractionsState } from '@/src/contexts/ShopInteractionsContext';
import type { Product } from '@/src/types';

// Sepete ekle ve favori butonu - sadece bu kucuk parca client'ta render.
// Tum urun bilgisi (ad, fiyat, gorsel, aciklama) sunucu HTML'inde.

interface Props {
  product: Product;
}

export default function ProductInteractions({ product }: Props) {
  const { favorites } = useShopInteractionsState();
  const api = useShopInteractionsApi();
  // favorites bir Set<string>; .has() ile kontrol et.
  const isFavorite = favorites.has(product.id);

  const handleAddToCart = () => api.addToCart(product, 1);
  const handleToggleFavorite = () => api.toggleFavorite(product.id);

  return (
    <div className="flex items-center gap-3">
      <button
        type="button"
        onClick={handleAddToCart}
        className="inline-flex h-12 flex-1 items-center justify-center rounded-xl bg-[#0a261d] px-6 text-xs font-bold uppercase tracking-widest text-white shadow-lg transition-colors hover:bg-[#123b2f]"
        aria-label={`${product.name} sepete ekle`}
      >
        Sepete Ekle
      </button>
      <button
        type="button"
        onClick={handleToggleFavorite}
        className={`inline-flex h-12 w-12 items-center justify-center rounded-xl border transition-colors ${
          isFavorite
            ? 'border-[#D4AF37] bg-[#D4AF37]/10 text-[#D4AF37]'
            : 'border-stone-200 bg-white text-stone-500 hover:border-[#D4AF37] hover:text-[#D4AF37]'
        }`}
        aria-pressed={isFavorite}
        aria-label={isFavorite ? `${product.name} favorilerden cikar` : `${product.name} favorilere ekle`}
      >
        <svg viewBox="0 0 24 24" className="h-5 w-5" fill={isFavorite ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth={2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M21 8.25c0-2.485-2.099-4.5-4.688-4.5-1.935 0-3.597 1.126-4.312 2.733-.715-1.607-2.377-2.733-4.313-2.733C5.1 3.75 3 5.765 3 8.25c0 7.22 9 12 9 12s9-4.78 9-12z" />
        </svg>
      </button>
    </div>
  );
}
