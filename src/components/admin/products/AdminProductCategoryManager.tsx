import React from 'react';
import type { Product, ProductCategory, ProductCategoryFaq } from '../../../types';
import { ArrowDown, ArrowUp, Check, ChevronDown, ChevronUp, Pencil, Plus, Trash2, X } from 'lucide-react';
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
  onUpdateCategory: (categoryId: string, patch: { seoTitle?: string; description?: string; seoFaqs?: ProductCategoryFaq[] }) => void;
  // Kategori adini degistirir ve eski ada bagli urunleri yeni ada baglar.
  onRenameCategory: (categoryId: string, name: string) => void;
};

// Google arama sonucu basligi (<title>) ve aciklamasi (meta description) icin
// onerilen ust sinirlar. Asilirsa Google kirpabilir; uyari (sari) gosterilir.
const CATEGORY_TITLE_HINT_LIMIT = 60;
const CATEGORY_DESCRIPTION_HINT_LIMIT = 155;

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
  onUpdateCategory,
  onRenameCategory,
}: AdminProductCategoryManagerProps) {
  // Panel ilk acilista kapali (akordeon).
  const [isOpen, setIsOpen] = React.useState(false);
  // Hangi kategorinin bilgileri duzenleniyor + taslak metinler (ad + baslik + aciklama).
  const [editingId, setEditingId] = React.useState<string | null>(null);
  const [draftName, setDraftName] = React.useState('');
  const [draftTitle, setDraftTitle] = React.useState('');
  const [draftDescription, setDraftDescription] = React.useState('');
  // Gorunur SSS taslagi (kategori sayfasi altinda accordion + FAQPage schema).
  const [draftFaqs, setDraftFaqs] = React.useState<ProductCategoryFaq[]>([]);

  const startEditing = React.useCallback((category: ProductCategory) => {
    setEditingId(category.id);
    setDraftName(category.name ?? '');
    setDraftTitle(category.seoTitle ?? '');
    setDraftDescription(category.description ?? '');
    setDraftFaqs(
      Array.isArray(category.seoFaqs)
        ? category.seoFaqs.map((faq) => ({ question: faq.question ?? '', answer: faq.answer ?? '' }))
        : []
    );
  }, []);

  const cancelEditing = React.useCallback(() => {
    setEditingId(null);
    setDraftName('');
    setDraftTitle('');
    setDraftDescription('');
    setDraftFaqs([]);
  }, []);

  const addDraftFaq = React.useCallback(() => {
    setDraftFaqs((items) => [...items, { question: '', answer: '' }]);
  }, []);

  const updateDraftFaq = React.useCallback(
    (index: number, field: 'question' | 'answer', value: string) => {
      setDraftFaqs((items) =>
        items.map((faq, i) => (i === index ? { ...faq, [field]: value } : faq))
      );
    },
    []
  );

  const removeDraftFaq = React.useCallback((index: number) => {
    setDraftFaqs((items) => items.filter((_, i) => i !== index));
  }, []);

  const saveEditing = React.useCallback((category: ProductCategory) => {
    // Ad degismisse once urunleri de kapsayan yeniden adlandirmayi tetikle.
    if (draftName.trim() && draftName.trim() !== category.name) {
      onRenameCategory(category.id, draftName.trim());
    }
    // Bos soru/cevaplari ele; ikisi de dolu olanlari kaydet.
    const cleanedFaqs = draftFaqs
      .map((faq) => ({ question: faq.question.trim(), answer: faq.answer.trim() }))
      .filter((faq) => faq.question && faq.answer);
    onUpdateCategory(category.id, {
      seoTitle: draftTitle,
      description: draftDescription,
      seoFaqs: cleanedFaqs,
    });
    setEditingId(null);
    setDraftName('');
    setDraftTitle('');
    setDraftDescription('');
    setDraftFaqs([]);
  }, [draftName, draftTitle, draftDescription, draftFaqs, onRenameCategory, onUpdateCategory]);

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
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-expanded={isOpen}
        className="flex w-full items-center justify-between gap-3 border-b border-stone-100 bg-stone-50 px-5 py-4 text-left transition-colors hover:bg-stone-100"
      >
        <h3 className="text-sm font-bold text-stone-900">Kategori Yönetimi</h3>
        <div className="flex shrink-0 items-center gap-3">
          <span className="rounded-full bg-[#0a261d]/10 px-2.5 py-1 text-xs font-bold text-[#0a261d]">
            {visibleCategories.length} kategori
          </span>
          {isOpen ? <ChevronUp className="h-5 w-5 text-stone-500" /> : <ChevronDown className="h-5 w-5 text-stone-500" />}
        </div>
      </button>
      {isOpen && (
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
            const isEditing = editingId === category.id;
            // SEO rozeti: baslik VEYA aciklamadan en az biri girilmisse "dolu" sayilir.
            const hasSeoData = Boolean(category.seoTitle?.trim() || category.description?.trim());
            return (
              <div key={category.id} className="flex flex-col gap-1.5">
                <div
                  // Duzenleme acikken drag'i kapatiriz (textarea secimi ile cakismasin).
                  draggable={!isEditing}
                  onDragStart={(event) => onDragStart(event, visibleIdx)}
                  onDragOver={onDragOver}
                  onDrop={(event) => onDropItem(event, visibleIdx)}
                  className={`flex items-center gap-2 bg-stone-50 border border-stone-200 rounded-lg px-3 py-2 hover:border-stone-300 transition-colors ${isEditing ? '' : 'cursor-grab active:cursor-grabbing'} ${draggedCategoryIdx === visibleIdx ? 'opacity-50 scale-95' : ''}`}
                >
                  <div className="flex flex-col gap-0.5 shrink-0">
                    <button type="button" onClick={() => onMoveCategory(idx, 'up')} disabled={visibleIdx === 0} className="text-stone-300 hover:text-stone-700 disabled:opacity-20 transition-colors">
                      <ArrowUp className="w-3 h-3" />
                    </button>
                    <button type="button" onClick={() => onMoveCategory(idx, 'down')} disabled={visibleIdx === visibleCategories.length - 1} className="text-stone-300 hover:text-stone-700 disabled:opacity-20 transition-colors">
                      <ArrowDown className="w-3 h-3" />
                    </button>
                  </div>
                  <div className="flex min-w-0 flex-1 items-center gap-2">
                    <span className="truncate text-sm text-stone-700 font-medium">{category.name}</span>
                    {/* Aciklama girilmisse SEO rozeti goster. */}
                    <span
                      className={`shrink-0 rounded-full px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider ${hasSeoData ? 'bg-emerald-50 text-emerald-600' : 'bg-stone-100 text-stone-400'}`}
                      title={hasSeoData ? 'SEO başlığı/açıklaması girildi' : 'SEO bilgisi yok (otomatik metin kullanılır)'}
                    >
                      SEO
                    </span>
                  </div>
                  <span className="text-[10px] text-stone-400 shrink-0">{productCount} ürün</span>
                  <button
                    type="button"
                    onClick={() => (isEditing ? cancelEditing() : startEditing(category))}
                    className={`shrink-0 p-1 transition-colors ${isEditing ? 'text-[#0a261d]' : 'text-stone-300 hover:text-[#0a261d]'}`}
                    title="Kategori adını ve SEO bilgilerini düzenle"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteCategory(category)}
                    className="text-stone-300 hover:text-red-500 transition-colors shrink-0 p-1"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>

                {isEditing && (
                  <div className="rounded-lg border border-[#0a261d]/15 bg-white p-3 shadow-sm">
                    <label className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-stone-500">
                      Kategori adı
                    </label>
                    <input
                      type="text"
                      value={draftName}
                      onChange={(event) => setDraftName(event.target.value)}
                      placeholder="Kategori adı"
                      autoFocus
                      className="w-full rounded-lg border border-stone-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#0a261d]/20 focus:border-[#0a261d] transition"
                    />
                    <p className="mb-3 mt-1.5 text-[10px] leading-relaxed text-stone-400">
                      Ad değiştirilirse bu kategoriye bağlı ürünler de otomatik olarak yeni ada bağlanır.
                    </p>
                    <label className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-stone-500">
                      Google arama başlığı (SEO title)
                    </label>
                    <input
                      type="text"
                      value={draftTitle}
                      onChange={(event) => setDraftTitle(event.target.value)}
                      placeholder={`Örn: ${category.name} Modelleri | El İşçiliği`}
                      className="w-full rounded-lg border border-stone-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#0a261d]/20 focus:border-[#0a261d] transition"
                    />
                    <div className="mb-3 mt-1.5 flex items-center justify-between gap-2">
                      <span className={`text-[10px] ${draftTitle.trim().length > CATEGORY_TITLE_HINT_LIMIT ? 'text-amber-600' : 'text-stone-400'}`}>
                        {draftTitle.trim().length}/{CATEGORY_TITLE_HINT_LIMIT} karakter (önerilen)
                      </span>
                      <span className="text-[10px] text-stone-400">&quot; - İlen Design&quot; eki otomatik eklenir</span>
                    </div>
                    <label className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-stone-500">
                      Google arama açıklaması (meta description)
                    </label>
                    <textarea
                      value={draftDescription}
                      onChange={(event) => setDraftDescription(event.target.value)}
                      rows={3}
                      placeholder={`Örn: ${category.name} kategorisindeki el işçiliği ürünleri keşfedin...`}
                      className="w-full resize-y rounded-lg border border-stone-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#0a261d]/20 focus:border-[#0a261d] transition"
                    />
                    <div className="mt-1.5 flex items-center gap-2">
                      <span className={`text-[10px] ${draftDescription.trim().length > CATEGORY_DESCRIPTION_HINT_LIMIT ? 'text-amber-600' : 'text-stone-400'}`}>
                        {draftDescription.trim().length}/{CATEGORY_DESCRIPTION_HINT_LIMIT} karakter (önerilen)
                      </span>
                    </div>

                    {/* Gorunur SSS: kategori sayfasi altinda accordion + FAQPage
                        JSON-LD. Hem kullaniciya deger katar hem de Google'a icerik
                        derinligi/yapilandirilmis veri sinyali verir. Yalnizca soru
                        VE cevabi dolu olanlar kaydedilir. */}
                    <div className="mt-4 rounded-lg border border-stone-200 bg-stone-50 p-3">
                      <div className="mb-2 flex items-center justify-between gap-2">
                        <span className="text-[11px] font-bold uppercase tracking-wider text-stone-500">
                          Sıkça Sorulan Sorular (sayfada görünür)
                        </span>
                        <button
                          type="button"
                          onClick={addDraftFaq}
                          className="inline-flex items-center gap-1 rounded-lg bg-white border border-stone-200 px-2.5 py-1 text-[11px] font-bold text-stone-700 hover:border-[#0a261d] hover:text-[#0a261d] transition-colors"
                        >
                          <Plus className="w-3 h-3" /> Soru ekle
                        </button>
                      </div>
                      {draftFaqs.length === 0 ? (
                        <p className="py-1 text-[10px] text-stone-400">
                          Henüz soru eklenmedi. &quot;Soru ekle&quot; ile kategori sayfasında görünecek SSS oluşturun.
                        </p>
                      ) : (
                        <div className="space-y-2.5">
                          {draftFaqs.map((faq, faqIndex) => (
                            <div key={faqIndex} className="rounded-lg border border-stone-200 bg-white p-2.5">
                              <div className="mb-1.5 flex items-center justify-between gap-2">
                                <span className="text-[10px] font-bold text-stone-400">Soru {faqIndex + 1}</span>
                                <button
                                  type="button"
                                  onClick={() => removeDraftFaq(faqIndex)}
                                  aria-label={`Soru ${faqIndex + 1} sil`}
                                  className="inline-flex items-center justify-center rounded p-1 text-stone-400 hover:bg-red-50 hover:text-red-500 transition-colors"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                              <input
                                type="text"
                                value={faq.question}
                                onChange={(event) => updateDraftFaq(faqIndex, 'question', event.target.value)}
                                placeholder="Soru (örn: Dış mekan ahşap saksı yağmura dayanıklı mı?)"
                                className="mb-1.5 w-full rounded-md border border-stone-200 px-2.5 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#0a261d]/20 focus:border-[#0a261d] transition"
                              />
                              <textarea
                                value={faq.answer}
                                onChange={(event) => updateDraftFaq(faqIndex, 'answer', event.target.value)}
                                rows={2}
                                placeholder="Cevap"
                                className="w-full resize-y rounded-md border border-stone-200 px-2.5 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#0a261d]/20 focus:border-[#0a261d] transition"
                              />
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    <div className="mt-3 flex items-center justify-end gap-2">
                      <button
                        type="button"
                        onClick={cancelEditing}
                        className="rounded-lg bg-stone-100 px-3 py-1.5 text-xs font-bold text-stone-600 hover:bg-stone-200 transition-colors"
                      >
                        İptal
                      </button>
                      <button
                        type="button"
                        onClick={() => saveEditing(category)}
                        className="inline-flex items-center gap-1 rounded-lg bg-[#0a261d] px-3 py-1.5 text-xs font-bold text-white hover:bg-[#D4AF37] hover:text-[#0a261d] transition-colors"
                      >
                        <Check className="w-3.5 h-3.5" /> Kaydet
                      </button>
                    </div>
                    <p className="mt-2 text-[10px] leading-relaxed text-stone-400">
                      Başlık boş bırakılırsa kategori adı, açıklama boş bırakılırsa otomatik metin kullanılır.
                      Açıklama ve SSS, kategori sayfasının altında görünür SEO içeriği olarak da gösterilir.
                      Değişikliğin Google'da görünmesi için &quot;Canlıya Yayınla&quot; gerekir; yansıması birkaç hafta sürebilir.
                    </p>
                  </div>
                )}
              </div>
            );
          })}
          {visibleCategories.length === 0 && (
            <p className="text-xs text-stone-400 text-center py-3">Henüz kategori yok.</p>
          )}
        </div>
      </div>
      )}
    </div>
  );
}

export default React.memo(AdminProductCategoryManagerComponent);
