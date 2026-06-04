import React from 'react';
import { ArrowDown, ArrowUp, ChevronDown, ChevronUp, X } from 'lucide-react';
import type { Product, ProductColor } from '../../../types';
import { getProductColorDisplay, normalizeProductColorHex } from '../../../utils/productColor';

type AdminProductColorManagerProps = {
  colors: ProductColor[];
  products: Product[];
  newColorName: string;
  newColorHex: string;
  onNewColorNameChange: (value: string) => void;
  onNewColorHexChange: (value: string) => void;
  onAddColor: (event: React.FormEvent) => void;
  onMoveColor: (index: number, direction: 'up' | 'down') => void;
  onDeleteColor: (color: ProductColor) => void;
};

function AdminProductColorManagerComponent({
  colors,
  products,
  newColorName,
  newColorHex,
  onNewColorNameChange,
  onNewColorHexChange,
  onAddColor,
  onMoveColor,
  onDeleteColor,
}: AdminProductColorManagerProps) {
  // Panel ilk acilista kapali (akordeon).
  const [isOpen, setIsOpen] = React.useState(false);
  const productCountsByColor = React.useMemo(() => {
    const counts = new Map<string, number>();
    products.forEach((product) => {
      if (product.colorId) counts.set(product.colorId, (counts.get(product.colorId) || 0) + 1);
      const productColor = getProductColorDisplay(product.colorName, product.colorHex);
      if (productColor) {
        const key = `${productColor.name.toLocaleLowerCase('tr-TR')}|${productColor.hex}`;
        counts.set(key, (counts.get(key) || 0) + 1);
      }
    });
    return counts;
  }, [products]);

  return (
    <div className="overflow-hidden rounded-xl border border-stone-200 bg-white shadow-sm">
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-expanded={isOpen}
        className="flex w-full items-center justify-between gap-3 border-b border-stone-100 bg-stone-50 px-5 py-4 text-left transition-colors hover:bg-stone-100"
      >
        <div className="min-w-0">
          <h3 className="text-sm font-bold text-stone-900">Renk Yönetimi</h3>
          <p className="mt-0.5 text-xs text-stone-500">Ürünlerde kullanılacak hazır renk sınıflarını oluşturun.</p>
        </div>
        <div className="flex shrink-0 items-center gap-3">
          <span className="rounded-full bg-[#0a261d]/10 px-2.5 py-1 text-xs font-bold text-[#0a261d]">
            {colors.length} renk
          </span>
          {isOpen ? <ChevronUp className="h-5 w-5 text-stone-500" /> : <ChevronDown className="h-5 w-5 text-stone-500" />}
        </div>
      </button>
      {isOpen && (
      <div className="space-y-3 p-4">
        <form onSubmit={onAddColor} className="grid grid-cols-1 gap-2 sm:grid-cols-[minmax(0,1fr)_8.5rem_auto]">
          <input
            type="text"
            placeholder="Renk adı..."
            value={newColorName}
            onChange={(event) => onNewColorNameChange(event.target.value)}
            className="min-w-0 rounded-lg border border-stone-200 px-3 py-2 text-sm transition focus:border-[#0a261d] focus:outline-none focus:ring-2 focus:ring-[#0a261d]/20"
          />
          <div className="flex min-w-0 items-center gap-2">
            <input
              type="color"
              value={normalizeProductColorHex(newColorHex) || '#D4AF37'}
              onChange={(event) => onNewColorHexChange(event.target.value)}
              aria-label="Yeni renk seç"
              className="h-10 w-11 shrink-0 cursor-pointer rounded-lg border border-stone-200 bg-white p-1"
            />
            <input
              type="text"
              placeholder="#8B5E34"
              value={newColorHex}
              maxLength={7}
              onChange={(event) => onNewColorHexChange(event.target.value)}
              className="min-w-0 flex-1 rounded-lg border border-stone-200 px-3 py-2 text-sm uppercase transition focus:border-[#0a261d] focus:outline-none focus:ring-2 focus:ring-[#0a261d]/20"
            />
          </div>
          <button
            type="submit"
            className="rounded-lg bg-[#0a261d] px-4 py-2 text-sm font-bold text-white transition-colors hover:bg-[#D4AF37] hover:text-[#0a261d]"
          >
            Ekle
          </button>
        </form>

        <div className="flex max-h-64 flex-col gap-1 overflow-y-auto pr-1">
          {colors.map((color, index) => {
            const colorKey = `${color.name.toLocaleLowerCase('tr-TR')}|${color.hex}`;
            const productCount = Math.max(
              productCountsByColor.get(color.id) || 0,
              productCountsByColor.get(colorKey) || 0
            );

            return (
              <div
                key={color.id}
                className="flex items-center gap-2 rounded-lg border border-stone-200 bg-stone-50 px-3 py-2 transition-colors hover:border-stone-300"
              >
                <div className="flex shrink-0 flex-col gap-0.5">
                  <button
                    type="button"
                    onClick={() => onMoveColor(index, 'up')}
                    disabled={index === 0}
                    className="text-stone-300 transition-colors hover:text-stone-700 disabled:opacity-20"
                    aria-label={`${color.name} rengini yukarı taşı`}
                  >
                    <ArrowUp className="h-3 w-3" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onMoveColor(index, 'down')}
                    disabled={index === colors.length - 1}
                    className="text-stone-300 transition-colors hover:text-stone-700 disabled:opacity-20"
                    aria-label={`${color.name} rengini aşağı taşı`}
                  >
                    <ArrowDown className="h-3 w-3" />
                  </button>
                </div>
                <span
                  className="h-5 w-5 shrink-0 rounded-full border border-stone-200 shadow-[inset_0_0_0_1px_rgba(255,255,255,0.35)]"
                  style={{ backgroundColor: color.hex }}
                  aria-hidden="true"
                />
                <span className="min-w-0 flex-1 truncate text-sm font-medium text-stone-700">{color.name}</span>
                <span className="shrink-0 font-mono text-[10px] text-stone-400">{color.hex}</span>
                <span className="shrink-0 text-[10px] text-stone-400">{productCount} ürün</span>
                <button
                  type="button"
                  onClick={() => onDeleteColor(color)}
                  className="shrink-0 p-1 text-stone-300 transition-colors hover:text-red-500"
                  aria-label={`${color.name} rengini sil`}
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            );
          })}
          {colors.length === 0 && (
            <p className="py-3 text-center text-xs text-stone-400">Henüz renk sınıfı yok.</p>
          )}
        </div>
      </div>
      )}
    </div>
  );
}

export default React.memo(AdminProductColorManagerComponent);
