import React from 'react';
import type { Product, ProductCategory } from '../../../types';
import { ArrowDown, ArrowUp, X } from 'lucide-react';
import { DISCOUNTED_CATEGORY } from '../../../constants/productCategories';
import { getProductCategoryIds, getProductCategoryNames } from '../../../utils/productCategoryFields';

type AdminProductCategoryManagerProps = {
  categories: ProductCategory[];
  products: Product[];
  draggedCategoryIdx: number | null;
  newCategoryName: string;
  onNewCategoryNameChange: (value: string) => void;
  onAddCategory: (event: React.FormEvent) => void;
  onDragStart: (event: React.DragEvent, index: number) => void;
  onDragOver: (event: React.DragEvent) => void;
  onDropItem: (event: React.DragEvent, index: number) => void;
  onMoveCategory: (index: number, direction: 'up' | 'down') => void;
  onDeleteCategory: (category: ProductCategory) => void;
};

function AdminProductCategoryManagerComponent({
  categories,
  products,
  draggedCategoryIdx,
  newCategoryName,
  onNewCategoryNameChange,
  onAddCategory,
  onDragStart,
  onDragOver,
  onDropItem,
  onMoveCategory,
  onDeleteCategory,
}: AdminProductCategoryManagerProps) {
  const visibleCategories = React.useMemo(
    () => categories.filter((category) => category.name !== DISCOUNTED_CATEGORY),
    [categories]
  );
  const productCountsByCategory = React.useMemo(() => {
    const counts = new Map<string, number>();
    products.forEach((product) => {
      [...getProductCategoryIds(product), ...getProductCategoryNames(product)].forEach((key) => {
        if (key) counts.set(key, (counts.get(key) || 0) + 1);
      });
    });
    return counts;
  }, [products]);

  return (
    <div className="bg-white rounded-xl border border-stone-200 shadow-sm overflow-hidden">
      <div className="px-5 py-4 border-b border-stone-100 bg-stone-50">
        <h3 className="font-bold text-stone-900 text-sm">Kategori Yönetimi</h3>
      </div>
      <div className="p-4 space-y-3">
        <form onSubmit={onAddCategory} className="flex gap-2">
          <input
            type="text"
            placeholder="Yeni kategori adı..."
            value={newCategoryName}
            onChange={(event) => onNewCategoryNameChange(event.target.value)}
            className="flex-1 border border-stone-200 px-3 py-2 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#0a261d]/20 focus:border-[#0a261d] transition"
          />
          <button type="submit" className="bg-[#0a261d] text-white px-4 py-2 rounded-lg text-sm font-bold hover:bg-[#D4AF37] hover:text-[#0a261d] transition-colors">
            Ekle
          </button>
        </form>
        <div className="flex flex-col gap-1 max-h-64 overflow-y-auto pr-1">
          {visibleCategories.map((category, visibleIdx) => {
            const idx = categories.indexOf(category);
            const productCount = Math.max(
              productCountsByCategory.get(category.id) || 0,
              productCountsByCategory.get(category.name) || 0
            );
            return (
              <div
                key={category.id}
                draggable
                onDragStart={(event) => onDragStart(event, visibleIdx)}
                onDragOver={onDragOver}
                onDrop={(event) => onDropItem(event, visibleIdx)}
                className={`flex items-center gap-2 bg-stone-50 border border-stone-200 rounded-lg px-3 py-2 cursor-grab active:cursor-grabbing hover:border-stone-300 transition-colors ${draggedCategoryIdx === visibleIdx ? 'opacity-50 scale-95' : ''}`}
              >
                <div className="flex flex-col gap-0.5 shrink-0">
                  <button type="button" onClick={() => onMoveCategory(idx, 'up')} disabled={visibleIdx === 0} className="text-stone-300 hover:text-stone-700 disabled:opacity-20 transition-colors">
                    <ArrowUp className="w-3 h-3" />
                  </button>
                  <button type="button" onClick={() => onMoveCategory(idx, 'down')} disabled={visibleIdx === visibleCategories.length - 1} className="text-stone-300 hover:text-stone-700 disabled:opacity-20 transition-colors">
                    <ArrowDown className="w-3 h-3" />
                  </button>
                </div>
                <span className="flex-1 text-sm text-stone-700 font-medium truncate">{category.name}</span>
                <span className="text-[10px] text-stone-400 shrink-0">{productCount} ürün</span>
                <button
                  type="button"
                  onClick={() => onDeleteCategory(category)}
                  className="text-stone-300 hover:text-red-500 transition-colors shrink-0 p-1"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            );
          })}
          {visibleCategories.length === 0 && (
            <p className="text-xs text-stone-400 text-center py-3">Henüz kategori yok.</p>
          )}
        </div>
      </div>
    </div>
  );
}

export default React.memo(AdminProductCategoryManagerComponent);
