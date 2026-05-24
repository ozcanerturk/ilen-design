import React from 'react';
import type { AdminProductFormData } from './adminProductFormTypes';
import { SITE_URL, getProductPath, slugifySeo, truncateSeoDescription } from '../../../utils/seo';

type AdminProductSeoFieldsProps = {
  formData: AdminProductFormData;
  setFormData: React.Dispatch<React.SetStateAction<AdminProductFormData>>;
  isEditing?: boolean;
};

const normalizeProductSlug = (value: string, fallback: string) =>
  slugifySeo(value || fallback, 'urun');

const buildFormProductPath = (product: { id: string; name: string; seoSlug?: string }) => {
  if (!product.id) return '/urun/yeni-urun';
  return getProductPath({
    id: product.id,
    name: product.name || product.id,
    seoSlug: product.seoSlug,
  });
};

const getSeoDescriptionPreview = (description?: string, fallback?: string) =>
  description || truncateSeoDescription(fallback || '');

function AdminProductSeoFieldsComponent({ formData, setFormData, isEditing }: AdminProductSeoFieldsProps) {
  const siteHost = SITE_URL.replace(/^https?:\/\//, '');

  return (
    <div className="space-y-4">
      <div className="bg-stone-50 border border-stone-200 rounded-xl p-3 text-xs text-stone-500 leading-relaxed">
        Bu alanlar urun detayinin canonical URL, Product schema, gorsel alt metni ve sitemap ciktisinda kullanilir. Bos birakilan alanlarda urun adi ve aciklamasi otomatik yedek olur.
      </div>
      <div>
        <div className="flex items-center justify-between mb-1.5">
          <label className="block text-xs font-semibold text-stone-600 uppercase tracking-wider">SEO URL Slug</label>
          <button
            type="button"
            onClick={() => {
              const newSlug = normalizeProductSlug(formData.name, formData.id || 'urun');
              setFormData({ 
                ...formData, 
                seoSlug: newSlug,
                ...( !isEditing ? { id: newSlug.slice(0, 50) } : {} )
              });
            }}
            className="text-[10px] font-bold text-[#0a261d] hover:text-[#D4AF37] transition-colors"
          >
            Urun adindan olustur
          </button>
        </div>
        <input
          type="text"
          value={formData.seoSlug || ''}
          onChange={e => {
            const newSlug = normalizeProductSlug(e.target.value, formData.id || 'urun');
            setFormData({ 
              ...formData, 
              seoSlug: newSlug,
              ...( !isEditing ? { id: newSlug.slice(0, 50) } : {} )
            });
          }}
          placeholder="ahsap-bahce-saksisi"
          maxLength={80}
          className="w-full border border-stone-200 px-3 py-2.5 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#0a261d]/20 focus:border-[#0a261d] transition"
        />
        <p className="mt-1.5 text-[11px] text-stone-400 break-all">
          Canonical: {siteHost}{buildFormProductPath(formData)}
        </p>
      </div>
      <div>
        <div className="flex items-center justify-between mb-1.5">
          <label className="block text-xs font-semibold text-stone-600 uppercase tracking-wider">SEO Basligi</label>
          <span className={`text-[10px] font-mono ${(formData.seoTitle?.length || 0) > 55 ? 'text-red-500' : 'text-stone-400'}`}>
            {formData.seoTitle?.length || 0}/60
          </span>
        </div>
        <input
          type="text"
          value={formData.seoTitle || ''}
          onChange={e => setFormData({ ...formData, seoTitle: e.target.value })}
          placeholder="Google'da gorunecek baslik"
          maxLength={60}
          className="w-full border border-stone-200 px-3 py-2.5 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#0a261d]/20 focus:border-[#0a261d] transition"
        />
      </div>
      <div>
        <div className="flex items-center justify-between mb-1.5">
          <label className="block text-xs font-semibold text-stone-600 uppercase tracking-wider">SEO Aciklamasi</label>
          <span className={`text-[10px] font-mono ${(formData.seoDescription?.length || 0) > 145 ? 'text-red-500' : 'text-stone-400'}`}>
            {formData.seoDescription?.length || 0}/160
          </span>
        </div>
        <textarea
          value={formData.seoDescription || ''}
          onChange={e => setFormData({ ...formData, seoDescription: e.target.value })}
          placeholder="Google'da gorunecek aciklama"
          maxLength={160}
          className="w-full border border-stone-200 px-3 py-2.5 rounded-lg text-sm h-24 resize-none focus:outline-none focus:ring-2 focus:ring-[#0a261d]/20 focus:border-[#0a261d] transition"
        />
      </div>
      <div>
        <label className="block text-xs font-semibold text-stone-600 uppercase tracking-wider mb-1.5">Gorsel Alt Metni</label>
        <input
          type="text"
          value={formData.seoImageAlt || ''}
          onChange={e => setFormData({ ...formData, seoImageAlt: e.target.value })}
          placeholder={`${formData.name || 'Urun adi'} - ilen Design`}
          maxLength={120}
          className="w-full border border-stone-200 px-3 py-2.5 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#0a261d]/20 focus:border-[#0a261d] transition"
        />
      </div>
      <div>
        <label className="block text-xs font-semibold text-stone-600 uppercase tracking-wider mb-1.5">Odak Kelimeler</label>
        <input
          type="text"
          value={formData.seoKeywords || ''}
          onChange={e => setFormData({ ...formData, seoKeywords: e.target.value })}
          placeholder="ahsap saksi, bahce citi, ozel olcu"
          maxLength={180}
          className="w-full border border-stone-200 px-3 py-2.5 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#0a261d]/20 focus:border-[#0a261d] transition"
        />
        <p className="mt-1 text-[11px] text-stone-400">Google meta keywords icin degil, urun ic aramasi ve editor notu icin kullanilir.</p>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label className="block text-xs font-semibold text-stone-600 uppercase tracking-wider mb-1.5">SKU / Urun Kodu</label>
          <input
            type="text"
            value={formData.sku || ''}
            onChange={e => setFormData({ ...formData, sku: e.target.value })}
            placeholder={formData.id || 'urun-kodu'}
            maxLength={80}
            className="w-full border border-stone-200 px-3 py-2.5 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#0a261d]/20 focus:border-[#0a261d] transition"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-stone-600 uppercase tracking-wider mb-1.5">Schema Marka</label>
          <input
            type="text"
            value={formData.brand || ''}
            onChange={e => setFormData({ ...formData, brand: e.target.value })}
            placeholder="ilen Design"
            maxLength={80}
            className="w-full border border-stone-200 px-3 py-2.5 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#0a261d]/20 focus:border-[#0a261d] transition"
          />
        </div>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <label className="flex items-center justify-between gap-3 rounded-xl border border-stone-200 bg-white p-3 cursor-pointer">
          <span>
            <span className="block text-xs font-bold text-stone-700">Google index acik</span>
            <span className="block text-[11px] text-stone-400 mt-0.5">Kapaliysa sitemap disi kalir.</span>
          </span>
          <input
            type="checkbox"
            checked={!formData.seoNoIndex}
            onChange={e => setFormData({ ...formData, seoNoIndex: !e.target.checked })}
            className="h-4 w-4 rounded accent-[#D4AF37] shrink-0"
          />
        </label>
        <label className="flex items-center justify-between gap-3 rounded-xl border border-stone-200 bg-white p-3 cursor-pointer">
          <span>
            <span className="block text-xs font-bold text-stone-700">Schema stokta</span>
            <span className="block text-[11px] text-stone-400 mt-0.5">Product Offer availability alani.</span>
          </span>
          <input
            type="checkbox"
            checked={formData.isAvailable !== false}
            onChange={e => setFormData({ ...formData, isAvailable: e.target.checked })}
            className="h-4 w-4 rounded accent-[#D4AF37] shrink-0"
          />
        </label>
      </div>
      {formData.name && (
        <div className="bg-white border border-stone-200 rounded-xl p-3">
          <p className="text-[10px] font-bold text-stone-400 uppercase tracking-wider mb-2">Google Onizlemesi</p>
          <p className="text-[#1a0dab] text-sm font-medium leading-tight truncate">{formData.seoTitle || formData.name}</p>
          <p className="text-[#006621] text-xs mt-0.5 break-all">{siteHost}{buildFormProductPath(formData)}</p>
          <p className="text-stone-500 text-xs mt-1 line-clamp-2 leading-relaxed">{getSeoDescriptionPreview(formData.seoDescription, formData.description)}</p>
        </div>
      )}
    </div>
  );
}

const AdminProductSeoFields = React.memo(AdminProductSeoFieldsComponent);

export default AdminProductSeoFields;
