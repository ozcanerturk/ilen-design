import React from 'react';
import type { Product, ProductCategory } from '../../../types';
import { CheckCircle, Edit2, Plus, Trash2, X } from 'lucide-react';
import {
  getCustomProductBadgeStyle,
  getCustomProductBadgeText,
  getProductSystemBadgeClassName,
  getProductSystemBadgeIconClassName,
  getProductSystemBadgeIconStyle,
  getProductSystemBadgeStyle,
  getProductSystemBadgeText,
  getVisibleCustomProductBadges,
  isProductSystemBadgeVisible,
} from '../../../utils/productCustomBadges';
import { getAdminProductBadges } from './adminProductBadges';
import { DISCOUNTED_CATEGORY } from '../../../constants/productCategories';

type AdminProductListPanelProps = {
  products: Product[];
  categories: ProductCategory[];
  adminFilter: string;
  onFilterChange: (filter: string) => void;
  onEditProduct: (product: Product) => void;
  onDuplicateProduct: (product: Product) => void;
  onDeleteProduct: (id: string) => void;
  onToggleProductActive: (product: Product) => void;
  globalSystemBadgeSettings: NonNullable<Product['systemBadgeSettings']>;
};

const getFilteredProducts = (products: Product[], adminFilter: string) =>
  products.filter((product) => {
    if (!adminFilter) return true;
    if (adminFilter === 'ACTIVE') return product.isActive !== false;
    if (adminFilter === 'PASSIVE') return product.isActive === false;
    if (adminFilter === 'BEST_SELLER') return product.isBestSeller;
    if (adminFilter === 'NEW_ARRIVAL') return product.isNewArrival;
    if (adminFilter === 'LOW_STOCK') return product.isLowStock;
    if (adminFilter === 'PRICE_DROPPED') return product.isPriceDropped;
    if (adminFilter === 'SPECIAL_DISCOUNTED') {
      return Boolean((product.oldPrice && Number(product.oldPrice) > 0) || (product.discount && product.discount !== ''));
    }
    if (adminFilter.startsWith('SEARCH:')) {
      const search = adminFilter.replace('SEARCH:', '').toLocaleLowerCase('tr-TR');
      return (
        product.name.toLocaleLowerCase('tr-TR').includes(search) ||
        product.description.toLocaleLowerCase('tr-TR').includes(search)
      );
    }
    return product.category === adminFilter || product.categoryName === adminFilter;
  });

function AdminProductListPanelComponent({
  products,
  categories,
  adminFilter,
  onFilterChange,
  onEditProduct,
  onDuplicateProduct,
  onDeleteProduct,
  onToggleProductActive,
  globalSystemBadgeSettings,
}: AdminProductListPanelProps) {
  const searchValue = adminFilter.startsWith('SEARCH:') ? adminFilter.replace('SEARCH:', '') : '';
  const visibleCategories = React.useMemo(
    () => categories.filter((category) => category.name !== DISCOUNTED_CATEGORY),
    [categories]
  );
  const filtered = React.useMemo(
    () => getFilteredProducts(products, adminFilter),
    [adminFilter, products]
  );

  return (
    <div className="xl:col-span-3 space-y-4">
      <div className="bg-white rounded-xl border border-stone-200 p-4 shadow-sm">
        <div className="flex flex-wrap gap-3 items-center">
          <div className="relative flex-1 min-w-[180px]">
            <input
              type="text"
              placeholder="Ürün adı ara..."
              value={searchValue}
              onChange={(event) => {
                const value = event.target.value;
                onFilterChange(value ? `SEARCH:${value}` : '');
              }}
              className="w-full border border-stone-200 pl-9 pr-3 py-2.5 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#0a261d]/20 focus:border-[#0a261d] transition"
            />
            <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-stone-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" /></svg>
          </div>
          <select
            value={adminFilter.startsWith('SEARCH:') ? '' : adminFilter}
            onChange={(event) => onFilterChange(event.target.value)}
            className="border border-stone-200 px-3 py-2.5 rounded-xl text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#0a261d]/20 focus:border-[#0a261d] transition min-w-[180px]"
          >
            <option value="">Tüm Ürünler</option>
            <optgroup label="Durum & Rozet">
              <option value="ACTIVE">Aktif Ürünler</option>
              <option value="PASSIVE">Pasif Ürünler</option>
              <option value="BEST_SELLER">Çok Satanlar</option>
              <option value="NEW_ARRIVAL">Yeni Gelenler</option>
              <option value="LOW_STOCK">Tükeniyor Olanlar</option>
              <option value="PRICE_DROPPED">Fiyatı Düşenler</option>
              <option value="SPECIAL_DISCOUNTED">İndirimli Ürünler</option>
            </optgroup>
            <optgroup label="Kategoriler">
              {visibleCategories.map((category) => (
                <option key={category.id} value={category.name}>{category.name}</option>
              ))}
            </optgroup>
          </select>
          {adminFilter && (
            <button onClick={() => onFilterChange('')} className="text-xs text-stone-400 hover:text-stone-700 flex items-center gap-1 whitespace-nowrap">
              <X className="w-3.5 h-3.5" /> Filtreyi Temizle
            </button>
          )}
        </div>
      </div>

      {products.length === 0 && (
        <div className="bg-white rounded-xl border border-stone-200 p-12 text-center">
          <div className="w-14 h-14 bg-stone-100 rounded-2xl flex items-center justify-center mx-auto mb-4">
            <Plus className="w-7 h-7 text-stone-400" />
          </div>
          <p className="text-stone-500 font-medium mb-1">Henüz ürün eklenmemiş</p>
          <p className="text-stone-400 text-sm">Sol formu kullanarak ilk ürününüzü ekleyin.</p>
        </div>
      )}

      {products.length > 0 && filtered.length === 0 && (
        <div className="bg-white rounded-xl border border-stone-200 p-10 text-center">
          <p className="text-stone-400 text-sm">Bu filtreyle eşleşen ürün bulunamadı.</p>
          <button onClick={() => onFilterChange('')} className="mt-3 text-xs text-[#0a261d] font-bold underline">Filtreyi Temizle</button>
        </div>
      )}

      {products.length > 0 && filtered.length > 0 && (
        <div className="bg-white rounded-xl border border-stone-200 shadow-sm overflow-hidden">
          <div className="flex items-center justify-between px-5 py-3 border-b border-stone-100 bg-stone-50">
            <p className="text-sm font-bold text-stone-700">{filtered.length} ürün</p>
            {adminFilter && <span className="text-xs text-[#0a261d] bg-[#0a261d]/10 px-2.5 py-1 rounded-full font-medium">Filtreli</span>}
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-stone-100 text-xs text-stone-500 uppercase tracking-wider">
                  <th className="px-4 py-3 font-semibold">Ürün</th>
                  <th className="px-4 py-3 font-semibold">Kategori</th>
                  <th className="px-4 py-3 font-semibold">Fiyat</th>
                  <th className="px-4 py-3 font-semibold">Rozetler</th>
                  <th className="px-4 py-3 font-semibold text-right">İşlemler</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-50">
                {filtered.map((product) => {
                  const badges = getAdminProductBadges(product).filter((badge) =>
                    isProductSystemBadgeVisible(globalSystemBadgeSettings[badge.key])
                  );
                  const customBadges = getVisibleCustomProductBadges(product.customBadges);
                  return (
                    <tr key={product.id} className={`hover:bg-stone-50/60 transition-colors group ${product.isActive === false ? 'opacity-60' : ''}`}>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <div className="relative w-12 h-12 shrink-0 rounded-xl overflow-hidden border border-stone-200 bg-stone-100">
                            <img src={product.imageUrl} alt={product.name} className={`w-full h-full object-cover ${product.isActive === false ? 'grayscale' : ''}`} />
                            {product.isActive === false && (
                              <div className="absolute inset-0 bg-black/50 flex items-center justify-center">
                                <span className="text-[7px] text-white font-bold uppercase tracking-widest">Pasif</span>
                              </div>
                            )}
                          </div>
                          <div className="min-w-0">
                            <p className="font-semibold text-stone-900 text-sm truncate max-w-[160px]">{product.name}</p>
                            {/* ID removed per user request */}
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <span className="bg-stone-100 text-stone-600 text-xs font-medium px-2 py-1 rounded-lg whitespace-nowrap">{product.categoryName || product.category}</span>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex flex-col gap-0.5">
                          <span className="font-bold text-stone-900 whitespace-nowrap">{product.price.toLocaleString('tr-TR')} TL</span>
                          {product.oldPrice && product.oldPrice > product.price && (
                            <span className="text-[10px] text-stone-400 line-through">{product.oldPrice.toLocaleString('tr-TR')} TL</span>
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex max-w-[240px] flex-wrap gap-1.5">
                          {product.isActive === false && <span className="inline-flex h-6 items-center rounded-full border border-stone-200 bg-stone-100 px-2 text-[9px] font-bold uppercase tracking-[0.06em] text-stone-500">Pasif</span>}
                          {(badges.length > 0 || customBadges.length > 0) ? badges.map((badge) => {
                            const BadgeIcon = badge.icon;
                            return (
                              <span
                                key={badge.key}
                                className={`product-badge inline-flex max-w-[110px] shrink-0 items-center whitespace-nowrap border ${getProductSystemBadgeClassName(badge.key)}`}
                                style={getProductSystemBadgeStyle(badge.key, badge.settings, { compact: true })}
                                title={getProductSystemBadgeText(badge.settings, badge.label, badge.shortLabel)}
                              >
                                {badge.settings.showDot && <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-current opacity-70" aria-hidden="true" />}
                                {badge.settings.showIcon !== false && <BadgeIcon className={getProductSystemBadgeIconClassName(badge.key, 'h-3 w-3')} style={getProductSystemBadgeIconStyle(badge.key)} />}
                                <span className="whitespace-nowrap font-semibold tracking-[0.04em]">{getProductSystemBadgeText(badge.settings, badge.label, badge.shortLabel, true)}</span>
                              </span>
                            );
                          }) : (
                            <span className="text-xs text-stone-300">Rozet yok</span>
                          )}
                          {customBadges.slice(0, 3).map((badge) => (
                            <span
                              key={badge.id}
                              className="product-badge inline-flex max-w-[110px] shrink-0 items-center gap-1 whitespace-nowrap border"
                              style={getCustomProductBadgeStyle(badge, { compact: true })}
                              title={badge.label}
                            >
                              {badge.showDot && <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-current opacity-70" aria-hidden="true" />}
                              <span className="whitespace-nowrap">{getCustomProductBadgeText(badge, true)}</span>
                            </span>
                          ))}
                          {customBadges.length > 3 && (
                            <span className="inline-flex h-6 items-center rounded-full border border-stone-200 bg-stone-50 px-2 text-[9px] font-bold text-stone-400">
                              +{customBadges.length - 3}
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-end gap-1">
                          <button
                            onClick={() => onToggleProductActive(product)}
                            title={product.isActive === false ? 'Aktifleştir' : 'Pasifleştir'}
                            className={`p-2 rounded-lg transition-colors ${product.isActive === false ? 'text-green-500 hover:bg-green-50' : 'text-stone-400 hover:text-amber-500 hover:bg-amber-50'}`}
                          >
                            {product.isActive === false ? <CheckCircle className="w-4 h-4" /> : <X className="w-4 h-4" />}
                          </button>
                          <button
                            onClick={() => onEditProduct(product)}
                            title="Düzenle"
                            className="p-2 rounded-lg text-stone-400 hover:text-[#0a261d] hover:bg-[#0a261d]/5 transition-colors"
                          >
                            <Edit2 className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => onDuplicateProduct(product)}
                            title="Kopyala"
                            className="p-2 rounded-lg text-stone-400 hover:text-sky-600 hover:bg-sky-50 transition-colors"
                          >
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" /></svg>
                          </button>
                          <button
                            onClick={() => onDeleteProduct(product.id)}
                            title="Sil"
                            className="p-2 rounded-lg text-stone-400 hover:text-red-500 hover:bg-red-50 transition-colors"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

export default React.memo(AdminProductListPanelComponent);
