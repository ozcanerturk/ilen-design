import { useCallback, useEffect, useRef, useState } from 'react';
import { Minus, Phone, Plus, ShoppingBag, Trash2, X } from '../ui/InlineIcons';
import { useModalAccessibility } from '../../hooks/useModalAccessibility';
import { isPaymentsEnabledClient } from '../../config/payments';
import type { CartItem } from '../../types';

type CartSidebarProps = {
  cart: CartItem[];
  totalItems: number;
  totalPrice: number;
  totalSavings: number;
  onClose: () => void;
  onCheckout: () => void;
  onRemove: (id: string) => void;
  onUpdateQuantity: (id: string, delta: number) => void;
};

// Acilis/kapanis animasyon suresi (index.css .cart-sidebar-panel animation ile
// AYNI olmali). Kapanista panel once SAGA disari kayar, sonra gercek onClose
// cagrilir -> simetrik "slider" hissi (MobileDrawer ile ayni desen).
const CART_ANIMATION_MS = 420;

export function CartSidebar({
  cart,
  totalItems,
  totalPrice,
  totalSavings,
  onClose,
  onCheckout,
  onRemove,
  onUpdateQuantity,
}: CartSidebarProps) {
  const [isClosing, setIsClosing] = useState(false);
  const closeTimeoutRef = useRef<number | null>(null);

  // Kapanis: slide-out animasyonunu oynat, bitince gercek onClose. Birden fazla
  // tetiklenmeyi (backdrop + X + Esc + checkout) guard'la (isClosing).
  const requestClose = useCallback(() => {
    setIsClosing((alreadyClosing) => {
      if (alreadyClosing) return true;
      if (closeTimeoutRef.current !== null) window.clearTimeout(closeTimeoutRef.current);
      closeTimeoutRef.current = window.setTimeout(() => {
        closeTimeoutRef.current = null;
        onClose();
      }, CART_ANIMATION_MS);
      return true;
    });
  }, [onClose]);

  useEffect(() => () => {
    if (closeTimeoutRef.current !== null) window.clearTimeout(closeTimeoutRef.current);
  }, []);

  const sidebarRef = useModalAccessibility<HTMLDivElement>({ onClose: requestClose });

  return (
    <>
      <div
        onClick={requestClose}
        aria-hidden="true"
        className={`cart-sidebar-backdrop fixed inset-0 z-50 bg-stone-900/60 backdrop-blur-sm ${isClosing ? 'cart-sidebar-backdrop--closing' : ''}`}
      />
      <div
        ref={sidebarRef}
        className={`cart-sidebar-panel fixed inset-y-0 right-0 z-50 flex w-[88%] max-w-md flex-col bg-white shadow-2xl transition-colors duration-300 sm:w-full ${isClosing ? 'cart-sidebar-panel--closing' : ''}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby="cart-sidebar-title"
        tabIndex={-1}
      >
        <div className="cart-sidebar-header flex items-center justify-between border-b border-stone-100 px-4 py-3.5 sm:px-5 sm:py-4 md:px-6 md:py-5">
          <h2
            id="cart-sidebar-title"
            className="cart-sidebar-title flex items-baseline gap-2 font-sans text-base font-bold text-stone-900 sm:text-lg md:text-xl"
          >
            Sepetiniz
            <span className="text-[13px] font-normal text-stone-500 sm:text-sm md:text-base">
              ({totalItems} Ürün)
            </span>
          </h2>
          <button
            onClick={requestClose}
            className="cart-sidebar-close -mr-1 flex h-9 w-9 cursor-pointer items-center justify-center rounded-full text-stone-400 transition-colors hover:bg-stone-100 hover:text-stone-800 sm:-mr-1.5 sm:h-10 sm:w-10"
            aria-label="Sepeti kapat"
          >
            <X className="h-4 w-4 sm:h-5 sm:w-5" />
          </button>
        </div>

        <div className="cart-sidebar-body flex-1 overflow-y-auto px-4 py-4 sm:px-5 sm:py-5 md:p-6">
          {cart.length === 0 ? (
            <div className="cart-sidebar-empty flex h-full flex-col items-center justify-center text-center text-stone-400">
              <ShoppingBag className="mb-4 h-14 w-14 text-stone-200 sm:h-16 sm:w-16" />
              <p className="mb-1.5 text-base font-medium text-stone-600 sm:text-lg">Sepetiniz şu an boş.</p>
              <p className="text-[13px] text-stone-500 sm:text-sm">Doğal tasarımlarımızı hemen keşfedin.</p>
              <button
                onClick={requestClose}
                className="mt-6 font-medium text-[#0a261d] underline underline-offset-4 transition-colors hover:text-[#c09d2f]"
              >
                Alışverişe Devam Et
              </button>
            </div>
          ) : (
            <ul className="flex flex-col">
              {cart.map((item) => (
                <li key={`cart-${item.id}`} className="cart-sidebar-item flex gap-3 border-t border-stone-100 py-3.5 first:border-t-0 first:pt-0 last:pb-0 sm:gap-3.5 sm:py-4">
                  <div className="cart-sidebar-image h-[68px] w-[68px] shrink-0 overflow-hidden rounded-lg border border-stone-100 bg-stone-50 sm:h-20 sm:w-20">
                    <img
                      src={item.imageUrl}
                      alt={item.name}
                      className="h-full w-full object-cover"
                      loading="lazy"
                      decoding="async"
                      referrerPolicy="no-referrer"
                    />
                  </div>
                  <div className="flex min-w-0 flex-1 flex-col justify-between gap-2">
                    <div className="flex items-start justify-between gap-2">
                      <h4 className="line-clamp-2 min-w-0 font-sans text-[13px] font-medium leading-[1.35] text-stone-900 sm:text-sm">
                        {item.name}
                      </h4>
                      <button
                        onClick={() => onRemove(item.id)}
                        aria-label={`${item.name} ürününü sepetten çıkar`}
                        className="cart-sidebar-remove -mr-1 -mt-1 flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-md text-stone-400 transition-colors hover:bg-red-50 hover:text-red-500"
                      >
                        <Trash2 className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                      </button>
                    </div>

                    <div className="flex items-center justify-between gap-2">
                      <div className="cart-sidebar-quantity flex items-center rounded-lg border border-stone-200 bg-stone-50 p-0.5">
                        <button
                          onClick={() => onUpdateQuantity(item.id, -1)}
                          aria-label={`${item.name} adetini azalt`}
                          className="cart-sidebar-quantity-button flex h-6 w-6 cursor-pointer items-center justify-center rounded-md bg-white text-stone-500 shadow-sm transition-colors hover:text-stone-900 sm:h-7 sm:w-7"
                        >
                          <Minus className="h-3 w-3" />
                        </button>
                        <span
                          className="w-7 text-center text-xs font-semibold text-stone-800 sm:w-9 sm:text-[13px]"
                          aria-live="polite"
                          aria-label={`${item.name} adedi: ${item.quantity}`}
                        >
                          {item.quantity}
                        </span>
                        <button
                          onClick={() => onUpdateQuantity(item.id, 1)}
                          aria-label={`${item.name} adetini artır`}
                          className="cart-sidebar-quantity-button flex h-6 w-6 cursor-pointer items-center justify-center rounded-md bg-white text-stone-500 shadow-sm transition-colors hover:text-stone-900 sm:h-7 sm:w-7"
                        >
                          <Plus className="h-3 w-3" />
                        </button>
                      </div>
                      <div className="flex flex-col items-end leading-none">
                        {item.oldPrice && item.oldPrice > item.price && (
                          <span className="mb-0.5 text-[10px] text-stone-400 line-through sm:text-[11px]">
                            {(item.oldPrice * item.quantity).toLocaleString('tr-TR')} TL
                          </span>
                        )}
                        <span className="font-sans text-[13px] font-bold text-stone-900 sm:text-sm">
                          {(item.price * item.quantity).toLocaleString('tr-TR')} TL
                        </span>
                      </div>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        {cart.length > 0 && (
          <div className="cart-sidebar-footer border-t border-stone-100 bg-white px-4 pb-4 pt-3 shadow-[0_-10px_20px_-10px_rgba(0,0,0,0.05)] transition-colors duration-300 sm:px-5 sm:pb-5 sm:pt-4 md:p-6">
            {totalSavings > 0 && (
              <div className="cart-sidebar-savings mb-2.5 flex items-center justify-between rounded-lg border border-green-100 bg-green-50/60 px-3 py-2">
                <span className="text-[12px] font-medium text-green-600 sm:text-[13px]">Sepetteki Kazancınız</span>
                <span className="text-[12px] font-bold text-green-600 sm:text-[13px]">
                  {totalSavings.toLocaleString('tr-TR')} TL
                </span>
              </div>
            )}
            <div className="mb-3.5 flex items-center justify-between gap-3 sm:mb-4 md:mb-5">
              <span className="text-[13px] font-medium text-stone-600 sm:text-sm md:text-[15px]">Ara Toplam</span>
              <div className="flex flex-col items-end leading-none">
                {totalSavings > 0 && (
                  <span className="mb-1 text-[11px] text-stone-400 line-through sm:text-xs">
                    {(totalPrice + totalSavings).toLocaleString('tr-TR')} TL
                  </span>
                )}
                <span className="font-sans text-lg font-bold text-stone-900 sm:text-xl">
                  {totalPrice.toLocaleString('tr-TR')} TL
                </span>
              </div>
            </div>
            {/* Kartla Ode: SADECE odeme feature flag (VITE_PAYMENTS_ENABLED=true)
                acikken gorunur. Kapaliyken (canli varsayilan) render EDILMEZ ->
                sepet eski haliyle yalniz WhatsApp akisini gosterir. */}
            {isPaymentsEnabledClient() && (
              <a
                href="/odeme"
                className="mb-2.5 flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#0a261d] py-3 text-[14px] font-semibold tracking-wide text-white shadow-lg transition-all duration-200 hover:bg-[#0f382a] sm:py-3.5 sm:text-[15px] md:py-4 md:text-base"
              >
                Kartla Öde
              </a>
            )}
            <button
              onClick={onCheckout}
              className="cart-sidebar-checkout flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#25D366] py-3 text-[14px] font-semibold tracking-wide text-white shadow-lg shadow-green-500/20 transition-all duration-200 hover:bg-[#20b958] sm:py-3.5 sm:text-[15px] md:py-4 md:text-base"
            >
              <Phone className="h-4 w-4 fill-current sm:h-5 sm:w-5" />
              WhatsApp İle Sipariş Ver
            </button>
          </div>
        )}
      </div>
    </>
  );
}
