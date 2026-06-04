import React from 'react';
import { ArrowDown, ArrowUp, ChevronDown, ChevronUp, Flame, GripVertical, LayoutGrid, Sparkles, Star } from 'lucide-react';
import { writeBatch, doc } from 'firebase/firestore/lite';
import type { Product } from '../../../types';
import { db } from '../../../services/firebaseDb';
import { showAdminToast } from '../../ui/AdminToast';

// Anasayfa vitrin bolumlerinin (Fırsatlar / Çok Satanlar / Yeni Gelenler) ve
// genel urun listesinin (Tüm Ürünler) BAGIMSIZ siralanmasini saglayan panel.
// Vitrin bolumleri urunun ilgili bayragina (indirim / isBestSeller /
// isNewArrival) gore filtrelenir ve bolum-bazli order alaniyla (dealsOrder /
// bestSellersOrder / newArrivalsOrder) siralanir. "Tüm Ürünler" sekmesi ise tum
// aktif urunleri genel `order` alaniyla siralar (eski sira-numarasi yerine
// gorsel surukle-birak). Surukle-birak veya ok butonlariyla yeniden siralama
// yapilinca etkilenen tum urunlere ardisik order yazilir (Firestore batch) ve
// snapshot yeniden senkron edilir (onPersisted). Snapshot builder'lari
// (homepageSnapshotAdmin.ts + firebase-functions/exportHomepageSnapshot.js) ayni
// alanlari okur.

type HomeSectionKey = 'all' | 'deals' | 'bestSellers' | 'newArrivals';

type SectionConfig = {
  key: HomeSectionKey;
  orderField: 'order' | 'dealsOrder' | 'bestSellersOrder' | 'newArrivalsOrder';
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  emptyHint: string;
  matches: (product: Product) => boolean;
  // Vitrin bolumlerinde ilk N urun anasayfaya cikar; "Tüm Ürünler"de boyle bir
  // gorunurluk esigi yok (limitsiz).
  hasVisibleLimit: boolean;
};

const isDealProduct = (product: Product) => {
  if (typeof product.isFeaturedDeal === 'boolean') return product.isFeaturedDeal;
  if (product.isPriceDropped) return true;
  if (product.oldPrice && product.oldPrice > product.price) return true;
  if (!product.discount) return false;
  const discountValue = parseInt(product.discount.replace(/[^0-9]/g, ''), 10);
  return !Number.isNaN(discountValue) && discountValue > 0;
};

const SECTIONS: SectionConfig[] = [
  {
    key: 'all',
    orderField: 'order',
    label: 'Tüm Ürünler',
    icon: LayoutGrid,
    emptyHint: 'Henüz aktif ürün yok.',
    matches: () => true,
    hasVisibleLimit: false,
  },
  {
    key: 'deals',
    orderField: 'dealsOrder',
    label: 'Öne Çıkan Fırsatlar',
    icon: Flame,
    emptyHint: 'Henüz fırsat/indirimli ürün yok. Ürüne indirim veya “Fırsat” işareti ekleyin.',
    matches: isDealProduct,
    hasVisibleLimit: true,
  },
  {
    key: 'bestSellers',
    orderField: 'bestSellersOrder',
    label: 'En Çok Satanlar',
    icon: Star,
    emptyHint: 'Henüz “Çok Satan” işaretli ürün yok.',
    matches: (product) => Boolean(product.isBestSeller),
    hasVisibleLimit: true,
  },
  {
    key: 'newArrivals',
    orderField: 'newArrivalsOrder',
    label: 'Yeni Gelenler',
    icon: Sparkles,
    emptyHint: 'Henüz “Yeni” işaretli ürün yok.',
    matches: (product) => Boolean(product.isNewArrival),
    hasVisibleLimit: true,
  },
];

// Sadece ilk SNAPSHOT_PRODUCT_LIMIT urun vitrine cikar; admin'e siralarken
// bunu hatirlatmak icin esik. (homepageSnapshotAdmin.ts ile ayni deger.)
const SECTION_VISIBLE_LIMIT = 8;

const timestampToMillis = (value: Product['createdAt']): number => {
  if (!value) return 0;
  if (typeof value.toMillis === 'function') return value.toMillis();
  return value.seconds * 1000 + Math.floor(value.nanoseconds / 1_000_000);
};

const getSectionOrderValue = (product: Product, field: SectionConfig['orderField']): number => {
  const sectionOrder = product[field];
  if (typeof sectionOrder === 'number' && Number.isFinite(sectionOrder)) return sectionOrder;
  return typeof product.order === 'number' ? product.order : 9999;
};

// Bir bolumun urunlerini getir. newArrivals'ta hic manuel siralama yoksa
// (hicbir urunde newArrivalsOrder yok) public taraf createdAt'e gore (en yeni
// once) gosterir; admin listesini de ayni sirada gosterelim ki gorunenle birebir
// olsun. Aksi halde tum bolumler bolum-order'ina gore siralanir.
const getSectionProducts = (products: Product[], section: SectionConfig): Product[] => {
  const matching = products.filter((product) => product.isActive !== false && section.matches(product));

  if (section.key === 'newArrivals') {
    const hasManualOrder = matching.some((product) => typeof product.newArrivalsOrder === 'number');
    if (!hasManualOrder) {
      return [...matching].sort((a, b) => timestampToMillis(b.createdAt) - timestampToMillis(a.createdAt));
    }
  }

  return [...matching].sort(
    (a, b) => getSectionOrderValue(a, section.orderField) - getSectionOrderValue(b, section.orderField)
  );
};

type AdminHomeSectionOrderProps = {
  products: Product[];
  // Reorder Firestore'a yazildiktan SONRA cagrilir; AdminProducts urun
  // listesini gunceller ve snapshot'i yeniden yazar.
  onPersisted: (nextProducts: Product[]) => void | Promise<void>;
};

function AdminHomeSectionOrderComponent({ products, onPersisted }: AdminHomeSectionOrderProps) {
  // Panel ilk acilista kapali (sekme/akordeon). Acilinca aktif bolum gosterilir.
  const [isOpen, setIsOpen] = React.useState(false);
  const [activeSectionKey, setActiveSectionKey] = React.useState<HomeSectionKey>('all');
  const [draggedIdx, setDraggedIdx] = React.useState<number | null>(null);
  const [isSaving, setIsSaving] = React.useState(false);

  const activeSection = SECTIONS.find((section) => section.key === activeSectionKey) ?? SECTIONS[0];
  const sectionProducts = React.useMemo(
    () => getSectionProducts(products, activeSection),
    [products, activeSection]
  );

  const persistOrder = React.useCallback(
    async (orderedSectionProducts: Product[]) => {
      const field = activeSection.orderField;
      // Etkilenen urunlere ardisik (0,1,2,...) bolum-order yaz. Diger bolumlerin
      // order alanlari (ve "Tüm Ürünler" disindaki bolumlerde genel `order`)
      // degismez.
      const orderById = new Map(orderedSectionProducts.map((product, index) => [product.id, index]));
      const nextProducts = products.map((product) =>
        orderById.has(product.id) ? { ...product, [field]: orderById.get(product.id)! } : product
      );

      setIsSaving(true);
      try {
        const batch = writeBatch(db);
        orderedSectionProducts.forEach((product, index) => {
          batch.set(doc(db, 'products', product.id), { [field]: index }, { merge: true });
        });
        await batch.commit();
        await onPersisted(nextProducts);
      } catch (err) {
        showAdminToast('Sıralama kaydedilemedi: ' + (err instanceof Error ? err.message : 'Bilinmeyen hata'));
      } finally {
        setIsSaving(false);
      }
    },
    [activeSection.orderField, onPersisted, products]
  );

  const moveProduct = React.useCallback(
    (fromIdx: number, toIdx: number) => {
      if (
        fromIdx === toIdx ||
        fromIdx < 0 ||
        toIdx < 0 ||
        fromIdx >= sectionProducts.length ||
        toIdx >= sectionProducts.length
      ) {
        return;
      }
      const reordered = [...sectionProducts];
      const [moved] = reordered.splice(fromIdx, 1);
      reordered.splice(toIdx, 0, moved);
      void persistOrder(reordered);
    },
    [persistOrder, sectionProducts]
  );

  const handleDragStart = React.useCallback((event: React.DragEvent, idx: number) => {
    event.dataTransfer.effectAllowed = 'move';
    event.dataTransfer.setData('text/plain', String(idx));
    setDraggedIdx(idx);
  }, []);

  const handleDragOver = React.useCallback((event: React.DragEvent) => {
    event.preventDefault();
    event.dataTransfer.dropEffect = 'move';
  }, []);

  const handleDrop = React.useCallback(
    (event: React.DragEvent, dropIdx: number) => {
      event.preventDefault();
      const draggedIdxStr = event.dataTransfer.getData('text/plain');
      setDraggedIdx(null);
      const fromIdx = Number.parseInt(draggedIdxStr, 10);
      if (Number.isNaN(fromIdx)) return;
      moveProduct(fromIdx, dropIdx);
    },
    [moveProduct]
  );

  // Akordeon basligindaki ozet: toplam aktif urun sayisi.
  const activeProductCount = React.useMemo(
    () => products.filter((product) => product.isActive !== false).length,
    [products]
  );

  return (
    <div className="overflow-hidden rounded-xl border border-stone-200 bg-white shadow-sm">
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-expanded={isOpen}
        className="flex w-full items-center justify-between gap-3 border-b border-stone-100 bg-stone-50 px-5 py-4 text-left transition-colors hover:bg-stone-100"
      >
        <div className="min-w-0">
          <h3 className="text-sm font-bold text-stone-900">Anasayfa Vitrin &amp; Ürün Sıralaması</h3>
          <p className="mt-0.5 text-xs text-stone-500">
            Anasayfa bölümlerini ve genel ürün listesini sürükleyip bırakarak sıralayın.
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-3">
          <span className="rounded-full bg-[#0a261d]/10 px-2.5 py-1 text-xs font-bold text-[#0a261d]">
            {activeProductCount} ürün
          </span>
          {isOpen ? <ChevronUp className="h-5 w-5 text-stone-500" /> : <ChevronDown className="h-5 w-5 text-stone-500" />}
        </div>
      </button>

      {isOpen && (
        <>
          <div className="flex flex-wrap gap-2 border-b border-stone-100 px-4 py-3">
            {SECTIONS.map((section) => {
              const Icon = section.icon;
              const count = getSectionProducts(products, section).length;
              const isActive = section.key === activeSectionKey;
              return (
                <button
                  key={section.key}
                  type="button"
                  onClick={() => setActiveSectionKey(section.key)}
                  className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-bold transition-colors ${
                    isActive
                      ? 'border-[#0a261d] bg-[#0a261d] text-white'
                      : 'border-stone-200 bg-white text-stone-600 hover:border-stone-300 hover:text-[#0a261d]'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {section.label}
                  <span
                    className={`ml-0.5 rounded-full px-1.5 py-0.5 text-[10px] ${
                      isActive ? 'bg-white/20 text-white' : 'bg-stone-100 text-stone-500'
                    }`}
                  >
                    {count}
                  </span>
                </button>
              );
            })}
          </div>

          <p className="border-b border-stone-100 px-4 py-2 text-[11px] text-stone-500">
            {activeSection.hasVisibleLimit
              ? `İlk ${SECTION_VISIBLE_LIMIT} ürün anasayfada gösterilir; sonrakiler “gizli” olarak işaretlenir.`
              : 'Buradaki sıra, /ürünler sayfasındaki genel listelemeyi belirler. Tümü gösterilir.'}
          </p>

          <div className="max-h-[28rem] space-y-1.5 overflow-y-auto p-4">
            {sectionProducts.length === 0 ? (
              <p className="py-6 text-center text-xs text-stone-400">{activeSection.emptyHint}</p>
            ) : (
              sectionProducts.map((product, index) => {
                const isBeyondLimit = activeSection.hasVisibleLimit && index >= SECTION_VISIBLE_LIMIT;
                return (
                  <div
                    key={product.id}
                    draggable={!isSaving}
                    onDragStart={(event) => handleDragStart(event, index)}
                    onDragOver={handleDragOver}
                    onDrop={(event) => handleDrop(event, index)}
                    onDragEnd={() => setDraggedIdx(null)}
                    className={`flex items-center gap-2 rounded-lg border bg-stone-50 px-3 py-2 transition-colors hover:border-stone-300 ${
                      draggedIdx === index ? 'border-[#D4AF37] opacity-60' : 'border-stone-200'
                    } ${isBeyondLimit ? 'opacity-50' : ''} ${isSaving ? 'cursor-wait' : 'cursor-grab active:cursor-grabbing'}`}
                  >
                    <GripVertical className="h-4 w-4 shrink-0 text-stone-300" aria-hidden="true" />
                    <span className="w-5 shrink-0 text-center text-[11px] font-bold text-stone-400">{index + 1}</span>
                    <div className="h-9 w-9 shrink-0 overflow-hidden rounded-lg border border-stone-200 bg-stone-100">
                      {product.imageUrl ? (
                        <img src={product.imageUrl} alt="" className="h-full w-full object-cover" />
                      ) : null}
                    </div>
                    <span className="min-w-0 flex-1 truncate text-sm font-medium text-stone-700">{product.name}</span>
                    {isBeyondLimit && (
                      <span className="shrink-0 rounded-md bg-amber-50 px-1.5 py-0.5 text-[9px] font-bold text-amber-600">
                        gizli
                      </span>
                    )}
                    <div className="flex shrink-0 flex-col gap-0.5">
                      <button
                        type="button"
                        onClick={() => moveProduct(index, index - 1)}
                        disabled={index === 0 || isSaving}
                        className="text-stone-300 transition-colors hover:text-stone-700 disabled:opacity-20"
                        aria-label={`${product.name} ürününü yukarı taşı`}
                      >
                        <ArrowUp className="h-3 w-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => moveProduct(index, index + 1)}
                        disabled={index === sectionProducts.length - 1 || isSaving}
                        className="text-stone-300 transition-colors hover:text-stone-700 disabled:opacity-20"
                        aria-label={`${product.name} ürününü aşağı taşı`}
                      >
                        <ArrowDown className="h-3 w-3" />
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </>
      )}
    </div>
  );
}

export default React.memo(AdminHomeSectionOrderComponent);
