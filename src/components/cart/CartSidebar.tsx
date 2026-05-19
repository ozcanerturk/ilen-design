import { Minus, Phone, Plus, ShoppingBag, Trash2, X } from '../ui/InlineIcons';
import { useModalAccessibility } from '../../hooks/useModalAccessibility';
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
  const sidebarRef = useModalAccessibility<HTMLDivElement>({ onClose });

  return (
    <>
      <div
        onClick={onClose}
        className="fixed inset-0 bg-stone-900/60 z-50 backdrop-blur-sm"
      />
      <div
        ref={sidebarRef}
        className="cart-sidebar-panel fixed inset-y-0 right-0 w-full max-w-md bg-white z-50 shadow-2xl flex flex-col transition-colors duration-300"
        role="dialog"
        aria-modal="true"
        aria-labelledby="cart-sidebar-title"
        tabIndex={-1}
      >
        <div className="cart-sidebar-header px-6 py-5 border-b border-stone-100 flex items-center justify-between">
          <h2 id="cart-sidebar-title" className="cart-sidebar-title font-sans font-bold text-xl text-stone-900 flex items-center gap-2">
            Sepetiniz <span className="text-stone-500 text-base font-normal">({totalItems} Ürün)</span>
          </h2>
          <button
            onClick={onClose}
            className="cart-sidebar-close cursor-pointer p-2 text-stone-400 hover:text-stone-800 rounded-full hover:bg-stone-100 transition-colors"
            aria-label="Sepeti kapat"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6">
          {cart.length === 0 ? (
            <div className="cart-sidebar-empty h-full flex flex-col items-center justify-center text-stone-400 text-center">
              <ShoppingBag className="w-16 h-16 mb-4 text-stone-200" />
              <p className="text-lg mb-2 text-stone-600 font-medium">Sepetiniz şu an boş.</p>
              <p className="text-sm text-stone-500">Doğal tasarımlarımızı hemen keşfedin.</p>
              <button
                onClick={onClose}
                className="mt-6 text-[#0a261d] font-medium hover:text-[#c09d2f] underline underline-offset-4 transition-colors"
              >
                Alışverişe Devam Et
              </button>
            </div>
          ) : (
            <div className="space-y-6">
              {cart.map((item) => (
                <div key={`cart-${item.id}`} className="cart-sidebar-item flex gap-4">
                  <div className="cart-sidebar-image w-20 h-20 rounded-lg overflow-hidden shrink-0 border border-stone-100 bg-stone-50">
                    <img
                      src={item.imageUrl}
                      alt={item.name}
                      className="w-full h-full object-cover"
                      loading="lazy"
                      decoding="async"
                      referrerPolicy="no-referrer"
                    />
                  </div>
                  <div className="flex flex-col flex-1 py-0.5 justify-between">
                    <div className="flex justify-between items-start mb-1 gap-2">
                      <h4 className="font-sans font-medium text-stone-900 line-clamp-2 text-sm leading-tight">
                        {item.name}
                      </h4>
                      <button
                        onClick={() => onRemove(item.id)}
                        aria-label={`${item.name} ürününü sepetten çıkar`}
                        className="cart-sidebar-remove cursor-pointer text-stone-400 hover:text-red-500 transition-colors p-1"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>

                    <div className="flex items-center justify-between mt-2">
                      <div className="cart-sidebar-quantity flex items-center border border-stone-200 rounded-lg p-0.5 bg-stone-50">
                        <button
                          onClick={() => onUpdateQuantity(item.id, -1)}
                          aria-label={`${item.name} adetini azalt`}
                          className="cart-sidebar-quantity-button cursor-pointer w-6 h-6 flex items-center justify-center text-stone-500 hover:text-stone-900 bg-white shadow-sm rounded-md transition-colors"
                        >
                          <Minus className="w-3 h-3" />
                        </button>
                        <span className="w-8 text-center text-xs font-semibold text-stone-800" aria-live="polite" aria-label={`${item.name} adedi: ${item.quantity}`}>
                          {item.quantity}
                        </span>
                        <button
                          onClick={() => onUpdateQuantity(item.id, 1)}
                          aria-label={`${item.name} adetini artır`}
                          className="cart-sidebar-quantity-button cursor-pointer w-6 h-6 flex items-center justify-center text-stone-500 hover:text-stone-900 bg-white shadow-sm rounded-md transition-colors"
                        >
                          <Plus className="w-3 h-3" />
                        </button>
                      </div>
                      <div className="text-right">
                        {item.oldPrice && item.oldPrice > item.price && (
                          <div className="text-[10px] text-stone-400 line-through mb-0.5">
                            {(item.oldPrice * item.quantity).toLocaleString('tr-TR')} TL
                          </div>
                        )}
                        <span className="font-bold text-stone-900 text-sm">
                          {(item.price * item.quantity).toLocaleString('tr-TR')} TL
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {cart.length > 0 && (
          <div className="cart-sidebar-footer p-6 bg-white border-t border-stone-100 shadow-[0_-10px_20px_-10px_rgba(0,0,0,0.05)] transition-colors duration-300">
            {totalSavings > 0 && (
              <div className="cart-sidebar-savings flex justify-between items-center mb-2 px-3 py-2 bg-green-50/50 rounded-lg border border-green-100">
                <span className="text-green-600 font-medium text-sm">Sepetteki Kazancınız</span>
                <span className="text-green-600 font-bold text-sm">
                  {totalSavings.toLocaleString('tr-TR')} TL
                </span>
              </div>
            )}
            <div className="flex justify-between items-center mb-6 mt-4">
              <span className="text-stone-600">Ara Toplam</span>
              <div className="text-right">
                {totalSavings > 0 && (
                  <div className="text-xs text-stone-400 line-through mb-1">
                    {(totalPrice + totalSavings).toLocaleString('tr-TR')} TL
                  </div>
                )}
                <span className="font-sans text-xl font-bold text-stone-900">
                  {totalPrice.toLocaleString('tr-TR')} TL
                </span>
              </div>
            </div>
            <button
              onClick={onCheckout}
              className="cart-sidebar-checkout cursor-pointer w-full py-4 bg-[#25D366] hover:bg-[#20b958] text-white rounded-xl font-medium tracking-wide flex items-center justify-center gap-2 transition-all duration-200 shadow-lg shadow-green-500/20"
            >
              <Phone className="w-5 h-5 fill-current" />
              WhatsApp İle Sipariş Ver
            </button>
          </div>
        )}
      </div>
    </>
  );
}
