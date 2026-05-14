import React, { useEffect, useState } from 'react';
import { collection, doc, getDoc, getDocs, serverTimestamp, setDoc, writeBatch } from 'firebase/firestore/lite';
import { ChevronDown, ChevronUp, Clock, Flame, PencilLine, Plus, Save, Sparkles, Trash2, TrendingDown } from 'lucide-react';
import type {
  Product,
  ProductCustomBadge,
  ProductCustomBadgeCardPlacement,
  ProductCustomBadgeDetailPlacement,
  ProductSystemBadgeKey,
  ProductSystemBadgeSettings,
} from '../../types';
import { db } from '../../services/firebaseDb';
import { writeHomepageProductSnapshot } from '../../services/homepageSnapshotAdmin';
import { requestSeoDeploy } from '../../services/seoDeploy';
import {
  getCustomProductBadgeStyle,
  getCustomProductBadgeText,
  getProductSystemBadgeClassName,
  getProductSystemBadgeIconClassName,
  getProductSystemBadgeIconStyle,
  getProductSystemBadgeStyle,
  getProductSystemBadgeText,
  ensureLockedProductSystemBadgesVisible,
  isLockedProductSystemBadgeKey,
  isProductSystemBadgeVisible,
  normalizeSystemBadgeSettings,
  normalizeProductBadgeFontWeight,
} from '../../utils/productCustomBadges';
import { buildProductSearchTerms } from '../../utils/productSearch';

interface AdminProductBadgesProps {
  openSections: { [key: string]: boolean };
  toggleSection: (section: string) => void;
}

const getBadgeSettingsDoc = () => doc(db, 'settings', 'productBadges');
const PRODUCT_BADGE_WRITE_BATCH_LIMIT = 490;

const SYSTEM_BADGES: {
  key: ProductSystemBadgeKey;
  label: string;
  icon: React.ComponentType<{ className?: string; style?: React.CSSProperties }>;
  fallbackShortLabel?: string;
}[] = [
  { key: 'priceDropped', label: 'Fiyat Düştü', icon: TrendingDown, fallbackShortLabel: 'Düştü' },
  { key: 'newArrival', label: 'Yeni', icon: Sparkles },
  { key: 'bestSeller', label: 'Popüler', icon: Flame },
  { key: 'lowStock', label: 'Az Kaldı', icon: Clock, fallbackShortLabel: 'Az' },
];

const FONT_WEIGHTS = [
  { value: '500', label: '500' },
  { value: '600', label: '600' },
  { value: '700', label: '700' },
  { value: '800', label: '800' },
];

const CARD_BADGE_PLACEMENT_OPTIONS: { value: ProductCustomBadgeCardPlacement; label: string }[] = [
  { value: 'info-under-title', label: 'Kart: başlık altında' },
  { value: 'info-above-price', label: 'Kart: fiyat üstünde' },
  { value: 'image-top-left', label: 'Kart: görsel sol üst' },
  { value: 'image-top-right', label: 'Kart: görsel sağ üst' },
  { value: 'hidden', label: 'Kartta gösterme' },
];

const DETAIL_BADGE_PLACEMENT_OPTIONS: { value: ProductCustomBadgeDetailPlacement; label: string }[] = [
  { value: 'title-under', label: 'Detay: başlık altında' },
  { value: 'title-above', label: 'Detay: başlık üstünde' },
  { value: 'image-top-left', label: 'Detay: görsel sol üst' },
  { value: 'price-under', label: 'Detay: fiyat altında' },
  { value: 'description-above', label: 'Detay: açıklama üstünde' },
  { value: 'hidden', label: 'Detayda gösterme' },
];

type BadgeDesignStringKey =
  | 'bgColor'
  | 'textColor'
  | 'borderColor'
  | 'darkBgColor'
  | 'darkTextColor'
  | 'darkBorderColor'
  | 'fontSize'
  | 'borderRadius'
  | 'paddingX'
  | 'paddingY';

const isRecord = (value: unknown): value is Record<string, unknown> =>
  value !== null && typeof value === 'object' && !Array.isArray(value);

const getErrorMessage = (error: unknown) =>
  error instanceof Error ? error.message : typeof error === 'string' ? error : 'Bilinmeyen hata';

const asSystemBadgeSettings = (value: unknown): Product['systemBadgeSettings'] | undefined =>
  isRecord(value) ? value as Product['systemBadgeSettings'] : undefined;

const asUnknownList = (value: unknown): unknown[] =>
  Array.isArray(value) ? value : [];

const getBadgeDesignString = (
  value: ProductSystemBadgeSettings | ProductCustomBadge,
  key: BadgeDesignStringKey,
  fallback: string
) => value[key] || fallback;

const hasBadgeLabel = (value: Record<string, unknown>): value is Record<string, unknown> & { label: string } =>
  typeof value.label === 'string' && value.label.trim().length > 0;

const createBadgeId = () => `custom-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

const createCustomBadge = (overrides: Partial<ProductCustomBadge> = {}): ProductCustomBadge => ({
  id: overrides.id || createBadgeId(),
  label: 'Yeni Rozet',
  shortLabel: '',
  cardPlacement: 'hidden',
  detailPlacement: 'hidden',
  bgColor: '#0A261D',
  textColor: '#F6D65B',
  borderColor: '#D4AF37',
  darkBgColor: '#F6D65B',
  darkTextColor: '#0A261D',
  darkBorderColor: '#D4AF37',
  fontSize: '10',
  fontWeight: '700',
  borderRadius: '999',
  paddingX: '9',
  paddingY: '4',
  uppercase: true,
  showDot: false,
  ...overrides,
});

const normalizeCustomBadges = (badges: unknown = []) => {
  const seen = new Set<string>();

  return asUnknownList(badges)
    .filter(isRecord)
    .filter(hasBadgeLabel)
    .map((badge) => createCustomBadge({
      id: typeof badge.id === 'string' ? badge.id : createBadgeId(),
      label: badge.label.trim(),
      shortLabel: typeof badge.shortLabel === 'string' ? badge.shortLabel.trim() : '',
      cardPlacement: typeof badge.cardPlacement === 'string' ? badge.cardPlacement as ProductCustomBadgeCardPlacement : undefined,
      detailPlacement: typeof badge.detailPlacement === 'string' ? badge.detailPlacement as ProductCustomBadgeDetailPlacement : undefined,
      bgColor: typeof badge.bgColor === 'string' ? badge.bgColor : undefined,
      textColor: typeof badge.textColor === 'string' ? badge.textColor : undefined,
      borderColor: typeof badge.borderColor === 'string' ? badge.borderColor : undefined,
      darkBgColor: typeof badge.darkBgColor === 'string' ? badge.darkBgColor : undefined,
      darkTextColor: typeof badge.darkTextColor === 'string' ? badge.darkTextColor : undefined,
      darkBorderColor: typeof badge.darkBorderColor === 'string' ? badge.darkBorderColor : undefined,
      fontSize: typeof badge.fontSize === 'string' ? badge.fontSize : undefined,
      fontWeight: normalizeProductBadgeFontWeight(typeof badge.fontWeight === 'string' ? badge.fontWeight : undefined),
      borderRadius: typeof badge.borderRadius === 'string' ? badge.borderRadius : undefined,
      paddingX: typeof badge.paddingX === 'string' ? badge.paddingX : undefined,
      paddingY: typeof badge.paddingY === 'string' ? badge.paddingY : undefined,
      uppercase: typeof badge.uppercase === 'boolean' ? badge.uppercase : undefined,
      showDot: typeof badge.showDot === 'boolean' ? badge.showDot : undefined,
    }))
    .filter((badge) => {
      if (seen.has(badge.id)) return false;
      seen.add(badge.id);
      return true;
    });
};

const serializeBadgeSettings = (value: unknown) => JSON.stringify(value ?? null);

const hasProductBadgeAssignmentsChanged = (
  product: Product,
  nextSystemSettings: NonNullable<Product['systemBadgeSettings']>,
  nextCustomBadges: ProductCustomBadge[]
) =>
  serializeBadgeSettings(normalizeSystemBadgeSettings(product.systemBadgeSettings)) !== serializeBadgeSettings(nextSystemSettings) ||
  serializeBadgeSettings(normalizeCustomBadges(product.customBadges || [])) !== serializeBadgeSettings(nextCustomBadges);

const commitProductBadgeUpdates = async (productsToUpdate: Product[]) => {
  for (let index = 0; index < productsToUpdate.length; index += PRODUCT_BADGE_WRITE_BATCH_LIMIT) {
    const batch = writeBatch(db);
    let operationCount = 0;
    productsToUpdate.slice(index, index + PRODUCT_BADGE_WRITE_BATCH_LIMIT).forEach((product) => {
      batch.set(doc(db, 'products', product.id), {
        systemBadgeSettings: product.systemBadgeSettings,
        customBadges: product.customBadges || [],
        searchTerms: buildProductSearchTerms(product),
        updatedAt: serverTimestamp(),
      }, { merge: true });
      operationCount++;
    });
    if (operationCount > 0 && operationCount <= 500) {
      await batch.commit();
    }
  }
};

export default function AdminProductBadges({
  openSections,
  toggleSection,
}: AdminProductBadgesProps) {
  const [products, setProducts] = useState<Product[]>([]);
  const [systemBadgeSettings, setSystemBadgeSettings] = useState(normalizeSystemBadgeSettings());
  const [customBadges, setCustomBadges] = useState<ProductCustomBadge[]>([]);
  const [editingBadgeId, setEditingBadgeId] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [message, setMessage] = useState('');

  const loadBadgeSettings = async () => {
    const [settingsSnapshot, productsSnapshot] = await Promise.all([
      getDoc(getBadgeSettingsDoc()),
      getDocs(collection(db, 'products')),
    ]);

    const loadedProducts = productsSnapshot.docs.map((docSnap) => ({ id: docSnap.id, ...docSnap.data() } as Product));
    const settingsData = settingsSnapshot.exists() && isRecord(settingsSnapshot.data()) ? settingsSnapshot.data() : {};
    const productBadges = loadedProducts.flatMap((product) => product.customBadges || []);

    setProducts(loadedProducts);
    setSystemBadgeSettings(ensureLockedProductSystemBadgesVisible(asSystemBadgeSettings(settingsData.systemBadgeSettings)));
    setCustomBadges(normalizeCustomBadges([...asUnknownList(settingsData.customBadges), ...productBadges]));
  };

  useEffect(() => {
    loadBadgeSettings().catch((err: unknown) => {
      console.error(err);
      setMessage(`Rozetler yüklenemedi: ${getErrorMessage(err)}`);
    }).finally(() => {
      setIsLoading(false);
    });
  }, []);

  const updateSystemBadge = (key: ProductSystemBadgeKey, patch: Partial<ProductSystemBadgeSettings>) => {
    setSystemBadgeSettings(prev => ensureLockedProductSystemBadgesVisible({
      ...prev,
      [key]: {
        ...prev[key],
        ...patch,
      },
    }));
  };

  const updateCustomBadge = (badgeId: string, patch: Partial<ProductCustomBadge>) => {
    setCustomBadges(prev => prev.map((badge) =>
      badge.id === badgeId ? { ...badge, ...patch } : badge
    ));
  };

  const addCustomBadge = () => {
    const nextBadge = createCustomBadge();
    setCustomBadges(prev => [...prev, nextBadge]);
    setEditingBadgeId(`custom:${nextBadge.id}`);
  };

  const removeCustomBadge = async (badgeId: string) => {
    if (!window.confirm('Bu rozeti silmek istediğinize emin misiniz?')) return;
    const previousCustomBadges = customBadges;
    const previousEditingBadgeId = editingBadgeId;
    const nextCustomBadges = customBadges.filter((badge) => badge.id !== badgeId);
    setCustomBadges(nextCustomBadges);
    setEditingBadgeId(prev => prev === `custom:${badgeId}` ? null : prev);
    const saved = await saveBadgeSettings(systemBadgeSettings, nextCustomBadges);
    if (!saved) {
      setCustomBadges(previousCustomBadges);
      setEditingBadgeId(previousEditingBadgeId);
    }
  };

  const hideSystemBadge = async (key: ProductSystemBadgeKey) => {
    if (isLockedProductSystemBadgeKey(key)) {
      setMessage('Yeni ve Popüler rozetleri kaldırılamaz.');
      return;
    }

    if (!window.confirm('Bu rozeti kaldırmak istediğinize emin misiniz?')) return;
    const previousSystemBadgeSettings = systemBadgeSettings;
    const previousEditingBadgeId = editingBadgeId;
    const nextSystemBadgeSettings = {
      ...systemBadgeSettings,
      [key]: {
        ...systemBadgeSettings[key],
        cardPlacement: 'hidden' as const,
        detailPlacement: 'hidden' as const,
      },
    };
    setSystemBadgeSettings(nextSystemBadgeSettings);
    setEditingBadgeId(prev => prev === `system:${key}` ? null : prev);
    const saved = await saveBadgeSettings(nextSystemBadgeSettings, customBadges);
    if (!saved) {
      setSystemBadgeSettings(previousSystemBadgeSettings);
      setEditingBadgeId(previousEditingBadgeId);
    }
  };

  const saveBadgeSettings = async (
    settingsToSave = systemBadgeSettings,
    badgesToSave = customBadges
  ): Promise<boolean> => {
    setIsSaving(true);
    setMessage('');

    try {
      const normalizedCustomBadges = normalizeCustomBadges(badgesToSave);
      const normalizedSystemSettings = ensureLockedProductSystemBadgesVisible(settingsToSave);
      const customBadgeById = new Map(normalizedCustomBadges.map((badge) => [badge.id, badge]));

      const updatedProducts = products.map((product) => {
        const nextSystemSettings: NonNullable<Product['systemBadgeSettings']> = {
          ...normalizedSystemSettings,
        };

        const nextCustomBadges = (product.customBadges || [])
          .filter((badge) => customBadgeById.has(badge.id))
          .map((badge) => ({
            ...customBadgeById.get(badge.id)!,
          }));

        return {
          ...product,
          systemBadgeSettings: nextSystemSettings,
          customBadges: nextCustomBadges,
        };
      });
      const changedProducts = updatedProducts.filter((product, index) =>
        hasProductBadgeAssignmentsChanged(products[index], product.systemBadgeSettings || {}, product.customBadges || [])
      );

      await setDoc(getBadgeSettingsDoc(), {
        systemBadgeSettings: normalizedSystemSettings,
        customBadges: normalizedCustomBadges,
        updatedAt: serverTimestamp(),
      }, { merge: true });

      await commitProductBadgeUpdates(changedProducts);

      await writeHomepageProductSnapshot(updatedProducts);
      void requestSeoDeploy({
        source: 'admin:product-badges',
        reason: 'Urun rozet tasarimlari guncellendi',
        skipOnLocalhost: true,
      }).catch((err) => {
        console.warn('SEO yayini tetiklenemedi:', err);
      });

      setProducts(updatedProducts);
      setSystemBadgeSettings(normalizedSystemSettings);
      setCustomBadges(normalizedCustomBadges);
      window.dispatchEvent(new CustomEvent('productBadgesUpdated'));
      setMessage('Rozet tasarımları kaydedildi ve ürünlere uygulandı.');
      return true;
    } catch (err: unknown) {
      console.error(err);
      setMessage(`Kaydedilemedi: ${getErrorMessage(err)}`);
      return false;
    } finally {
      setIsSaving(false);
    }
  };

  const handleSave = async () => {
    await saveBadgeSettings();
  };

  const renderDesignControls = (
    value: ProductSystemBadgeSettings | ProductCustomBadge,
    onChange: (patch: Partial<ProductSystemBadgeSettings & ProductCustomBadge>) => void,
    fallback: { label: string; shortLabel?: string }
  ) => (
    <>
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        <div>
          <label className="mb-1 block text-[10px] font-bold uppercase tracking-wider text-stone-500">Rozet metni</label>
          <input
            type="text"
            value={value.label || ''}
            onChange={e => onChange({ label: e.target.value })}
            placeholder={fallback.label}
            maxLength={32}
            className="w-full rounded-lg border border-stone-200 bg-white px-3 py-2 text-sm focus:border-[#0A261D] focus:outline-none focus:ring-2 focus:ring-[#0A261D]/15"
          />
        </div>
        <div>
          <label className="mb-1 block text-[10px] font-bold uppercase tracking-wider text-stone-500">Kısa metin</label>
          <input
            type="text"
            value={value.shortLabel || ''}
            onChange={e => onChange({ shortLabel: e.target.value })}
            placeholder={fallback.shortLabel || fallback.label}
            maxLength={16}
            className="w-full rounded-lg border border-stone-200 bg-white px-3 py-2 text-sm focus:border-[#0A261D] focus:outline-none focus:ring-2 focus:ring-[#0A261D]/15"
          />
        </div>
      </div>

      <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
        <div>
          <label className="mb-1 block text-[10px] font-bold uppercase tracking-wider text-stone-500">Ürün kartı konumu</label>
          <select
            value={value.cardPlacement || 'hidden'}
            onChange={e => onChange({ cardPlacement: e.target.value as ProductCustomBadgeCardPlacement })}
            className="w-full rounded-lg border border-stone-200 bg-white px-3 py-2 text-sm focus:border-[#0A261D] focus:outline-none focus:ring-2 focus:ring-[#0A261D]/15"
          >
            {CARD_BADGE_PLACEMENT_OPTIONS.map(option => (
              <option key={option.value} value={option.value}>{option.label}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="mb-1 block text-[10px] font-bold uppercase tracking-wider text-stone-500">Ürün detay konumu</label>
          <select
            value={value.detailPlacement || 'hidden'}
            onChange={e => onChange({ detailPlacement: e.target.value as ProductCustomBadgeDetailPlacement })}
            className="w-full rounded-lg border border-stone-200 bg-white px-3 py-2 text-sm focus:border-[#0A261D] focus:outline-none focus:ring-2 focus:ring-[#0A261D]/15"
          >
            {DETAIL_BADGE_PLACEMENT_OPTIONS.map(option => (
              <option key={option.value} value={option.value}>{option.label}</option>
            ))}
          </select>
        </div>
      </div>

      <div className="mt-3 grid grid-cols-3 gap-2">
        {([
          { key: 'bgColor', label: 'Arka plan', fallback: '#0A261D' },
          { key: 'textColor', label: 'Yazı', fallback: '#F6D65B' },
          { key: 'borderColor', label: 'Çizgi', fallback: '#D4AF37' },
        ] as Array<{ key: BadgeDesignStringKey; label: string; fallback: string }>).map(item => (
          <label key={item.key} className="block">
            <span className="mb-1 block text-[10px] font-bold uppercase tracking-wider text-stone-500">{item.label}</span>
            <input
              type="color"
              value={getBadgeDesignString(value, item.key, item.fallback)}
              onChange={e => onChange({ [item.key]: e.target.value } as Partial<ProductSystemBadgeSettings & ProductCustomBadge>)}
              className="h-9 w-full cursor-pointer rounded-lg border border-stone-200 bg-white p-1"
            />
          </label>
        ))}
      </div>

      <div className="public-dark-theme mt-3 rounded-xl border border-stone-200 bg-stone-950 p-3">
        <div className="mb-3 flex items-center justify-between gap-3">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-wider text-stone-200">Dark tema</p>
            <p className="mt-0.5 text-[10px] text-stone-400">Koyu temada kullanilacak rozet renkleri.</p>
          </div>
          <span
            className="product-badge inline-flex max-w-[150px] items-center gap-1 whitespace-nowrap border leading-none"
            style={getCustomProductBadgeStyle(value as ProductCustomBadge, { compact: true })}
          >
            {value.showDot && <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-current opacity-70" aria-hidden="true" />}
            <span className="truncate">{value.shortLabel || value.label || fallback.shortLabel || fallback.label}</span>
          </span>
        </div>
        <div className="grid grid-cols-3 gap-2">
          {([
            { key: 'darkBgColor', label: 'Arka plan', fallback: '#F6D65B' },
            { key: 'darkTextColor', label: 'Yazi', fallback: '#0A261D' },
            { key: 'darkBorderColor', label: 'Cizgi', fallback: '#D4AF37' },
          ] as Array<{ key: BadgeDesignStringKey; label: string; fallback: string }>).map(item => (
            <label key={item.key} className="block">
              <span className="mb-1 block text-[10px] font-bold uppercase tracking-wider text-stone-300">{item.label}</span>
              <input
                type="color"
                value={getBadgeDesignString(value, item.key, item.fallback)}
                onChange={e => onChange({ [item.key]: e.target.value } as Partial<ProductSystemBadgeSettings & ProductCustomBadge>)}
                className="h-9 w-full cursor-pointer rounded-lg border border-white/10 bg-stone-900 p-1"
              />
            </label>
          ))}
        </div>
      </div>

      <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-5">
        {([
          { key: 'fontSize', label: 'Boyut', min: 8, max: 18, fallback: '10' },
          { key: 'borderRadius', label: 'Radius', min: 0, max: 999, fallback: '999' },
          { key: 'paddingX', label: 'Yatay', min: 4, max: 24, fallback: '9' },
          { key: 'paddingY', label: 'Dikey', min: 2, max: 14, fallback: '4' },
        ] as Array<{ key: BadgeDesignStringKey; label: string; min: number; max: number; fallback: string }>).map(item => (
          <div key={item.key}>
            <label className="mb-1 block text-[10px] font-bold uppercase tracking-wider text-stone-500">{item.label}</label>
            <input
              type="number"
              min={item.min}
              max={item.max}
              value={getBadgeDesignString(value, item.key, item.fallback)}
              onChange={e => onChange({ [item.key]: e.target.value } as Partial<ProductSystemBadgeSettings & ProductCustomBadge>)}
              className="w-full rounded-lg border border-stone-200 bg-white px-2 py-2 text-sm focus:border-[#0A261D] focus:outline-none focus:ring-2 focus:ring-[#0A261D]/15"
            />
          </div>
        ))}
        <div>
          <label className="mb-1 block text-[10px] font-bold uppercase tracking-wider text-stone-500">Kalınlık</label>
          <select
            value={normalizeProductBadgeFontWeight(value.fontWeight)}
            onChange={e => onChange({ fontWeight: e.target.value })}
            className="w-full rounded-lg border border-stone-200 bg-white px-2 py-2 text-sm focus:border-[#0A261D] focus:outline-none focus:ring-2 focus:ring-[#0A261D]/15"
          >
            {FONT_WEIGHTS.map(option => (
              <option key={option.value} value={option.value}>{option.label}</option>
            ))}
          </select>
        </div>
      </div>

      <div className="mt-3 grid grid-cols-3 gap-2">
        <label className="flex items-center justify-between gap-2 rounded-xl border border-stone-200 bg-white px-3 py-2 text-xs font-bold text-stone-600">
          Büyük harf
          <input type="checkbox" checked={value.uppercase !== false} onChange={e => onChange({ uppercase: e.target.checked })} className="h-4 w-4 rounded accent-[#D4AF37]" />
        </label>
        {'showIcon' in value && (
          <label className="flex items-center justify-between gap-2 rounded-xl border border-stone-200 bg-white px-3 py-2 text-xs font-bold text-stone-600">
            İkon
            <input type="checkbox" checked={(value as ProductSystemBadgeSettings).showIcon !== false} onChange={e => onChange({ showIcon: e.target.checked })} className="h-4 w-4 rounded accent-[#D4AF37]" />
          </label>
        )}
        <label className="flex items-center justify-between gap-2 rounded-xl border border-stone-200 bg-white px-3 py-2 text-xs font-bold text-stone-600">
          Nokta
          <input type="checkbox" checked={value.showDot === true} onChange={e => onChange({ showDot: e.target.checked })} className="h-4 w-4 rounded accent-[#D4AF37]" />
        </label>
      </div>
    </>
  );

  const selectedSystemBadge = editingBadgeId?.startsWith('system:')
    ? SYSTEM_BADGES.find((item) => item.key === editingBadgeId.replace('system:', ''))
    : undefined;
  const selectedSystemSetting = selectedSystemBadge ? systemBadgeSettings[selectedSystemBadge.key] || {} : undefined;
  const SelectedSystemIcon = selectedSystemBadge?.icon;
  const selectedCustomBadge = editingBadgeId?.startsWith('custom:')
    ? customBadges.find((badge) => badge.id === editingBadgeId.replace('custom:', ''))
    : undefined;
  const getBadgeRowClasses = (isEditing: boolean) =>
    isEditing
      ? 'border-[#D4AF37] bg-[#FFF8DC] shadow-sm ring-2 ring-[#D4AF37]/25'
      : 'border-stone-200 bg-white hover:border-[#D4AF37]/60 hover:bg-[#FFFDF5]';
  const visibleSystemBadges = SYSTEM_BADGES.filter((item) => {
    const setting = systemBadgeSettings[item.key];
    return isProductSystemBadgeVisible(setting);
  });

  return (
    <div className="mb-6 overflow-hidden rounded-xl border border-stone-100 bg-white shadow-sm">
      <button
        onClick={() => toggleSection('productBadges')}
        className="flex w-full items-center justify-between bg-stone-50 p-6 transition-colors hover:bg-stone-100"
      >
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#0a261d]/10">
            <Sparkles className="h-5 w-5 text-[#0a261d]" />
          </div>
          <div className="text-left">
            <h2 className="text-xl font-bold text-stone-900">Rozet Yönetimi</h2>
            <p className="text-sm font-normal text-stone-500">Ürün rozetlerini tek ekrandan tasarlayın ve yönetin</p>
          </div>
        </div>
        <div className="ml-4 flex shrink-0 items-center gap-3">
          <span className="rounded-full bg-[#0a261d]/10 px-2.5 py-1 text-xs font-bold text-[#0a261d]">
            {visibleSystemBadges.length + customBadges.length} rozet
          </span>
          {openSections.productBadges ? <ChevronUp className="h-5 w-5 text-stone-500" /> : <ChevronDown className="h-5 w-5 text-stone-500" />}
        </div>
      </button>

      {openSections.productBadges && (
        <div className="space-y-4 border-t border-stone-100 p-5">
          {isLoading ? (
            <div className="flex h-64 items-center justify-center text-sm font-semibold text-stone-500">
              Rozet verileri yükleniyor...
            </div>
          ) : (
            <>
          {message && (
            <div className={`rounded-xl border px-4 py-3 text-sm font-medium ${
              message.startsWith('Kaydedilemedi') || message.startsWith('Rozetler yüklenemedi')
                ? 'border-red-200 bg-red-50 text-red-700'
                : 'border-emerald-200 bg-emerald-50 text-emerald-700'
            }`}>
              {message}
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-bold text-stone-900">Rozetler</h3>
              <p className="mt-0.5 text-xs text-stone-500">Rozeti seçip görünümünü düzenleyin, yeni rozet ekleyin veya kaldırın.</p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1fr)_340px]">
            <div className="rounded-xl border border-stone-200 bg-stone-50/70 p-4">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h4 className="text-sm font-bold text-stone-900">Düzenleme</h4>
                  <p className="mt-0.5 text-xs text-stone-500">Seçili rozetin metin ve görünüm ayarları.</p>
                </div>
                <button
                  type="button"
                  onClick={addCustomBadge}
                  className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-xl bg-[#0A261D] px-3 text-xs font-bold text-white transition-colors hover:bg-[#D4AF37] hover:text-[#0A261D]"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Yeni Rozet
                </button>
              </div>

              {selectedSystemBadge && selectedSystemSetting ? (
                <div>
                  <div className="mb-3 flex items-center justify-between gap-3 rounded-xl border border-stone-200 bg-white px-3 py-2">
                    <span
                      className={`product-badge inline-flex max-w-full shrink-0 items-center whitespace-nowrap border leading-none ${getProductSystemBadgeClassName(selectedSystemBadge.key)}`}
                      style={getProductSystemBadgeStyle(selectedSystemBadge.key, selectedSystemSetting, { compact: true })}
                    >
                      {selectedSystemSetting.showDot && <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-current opacity-70" aria-hidden="true" />}
                      {selectedSystemSetting.showIcon !== false && SelectedSystemIcon && <SelectedSystemIcon className={getProductSystemBadgeIconClassName(selectedSystemBadge.key, 'h-3 w-3')} style={getProductSystemBadgeIconStyle(selectedSystemBadge.key)} />}
                      <span className="truncate font-semibold tracking-[0.04em]">
                        {getProductSystemBadgeText(selectedSystemSetting, selectedSystemBadge.label, selectedSystemBadge.fallbackShortLabel, true)}
                      </span>
                    </span>
                    {!isLockedProductSystemBadgeKey(selectedSystemBadge.key) && (
                      <button
                        type="button"
                        onClick={() => hideSystemBadge(selectedSystemBadge.key)}
                        className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-stone-400 transition-colors hover:bg-red-50 hover:text-red-500"
                        title="Rozeti kart ve detayda gizle"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                  {renderDesignControls(
                    selectedSystemSetting,
                    (patch) => updateSystemBadge(selectedSystemBadge.key, patch),
                    { label: selectedSystemBadge.label, shortLabel: selectedSystemBadge.fallbackShortLabel }
                  )}
                  <div className="mt-4 flex justify-end">
                    <button
                      type="button"
                      onClick={handleSave}
                      disabled={isSaving}
                      className="inline-flex h-10 items-center gap-2 rounded-xl bg-[#0A261D] px-4 text-xs font-bold text-white transition-colors hover:bg-[#D4AF37] hover:text-[#0A261D] disabled:opacity-60"
                    >
                      <Save className="h-4 w-4" />
                      {isSaving ? 'Kaydediliyor' : 'Rozeti Kaydet'}
                    </button>
                  </div>
                </div>
              ) : selectedCustomBadge ? (
                <div>
                  <div className="mb-3 flex items-center justify-between gap-3 rounded-xl border border-stone-200 bg-white px-3 py-2">
                    <span
                      className="product-badge inline-flex max-w-full shrink-0 items-center gap-1 whitespace-nowrap border leading-none"
                      style={getCustomProductBadgeStyle(selectedCustomBadge, { compact: true })}
                    >
                      {selectedCustomBadge.showDot && <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-current opacity-70" aria-hidden="true" />}
                      <span className="truncate">{getCustomProductBadgeText(selectedCustomBadge, true)}</span>
                    </span>
                    <button
                      type="button"
                      onClick={() => removeCustomBadge(selectedCustomBadge.id)}
                      className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-stone-400 transition-colors hover:bg-red-50 hover:text-red-500"
                      title="Rozeti kaldır"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  {renderDesignControls(
                    selectedCustomBadge,
                    (patch) => updateCustomBadge(selectedCustomBadge.id, patch),
                    { label: 'Yeni Rozet', shortLabel: 'Rozet' }
                  )}
                  <div className="mt-4 flex justify-end">
                    <button
                      type="button"
                      onClick={handleSave}
                      disabled={isSaving}
                      className="inline-flex h-10 items-center gap-2 rounded-xl bg-[#0A261D] px-4 text-xs font-bold text-white transition-colors hover:bg-[#D4AF37] hover:text-[#0A261D] disabled:opacity-60"
                    >
                      <Save className="h-4 w-4" />
                      {isSaving ? 'Kaydediliyor' : 'Rozeti Kaydet'}
                    </button>
                  </div>
                </div>
              ) : (
                <div className="flex min-h-[260px] items-center justify-center rounded-xl border border-dashed border-stone-300 bg-white px-4 text-center">
                  <div>
                    <p className="text-sm font-bold text-stone-700">Düzenlemek için sağdaki rozetlerden birini seçin.</p>
                    <p className="mt-1 text-xs text-stone-500">Yeni bir rozet oluşturmak için sol üstteki butonu kullanabilirsiniz.</p>
                  </div>
                </div>
              )}
            </div>

            <div className="overflow-hidden rounded-2xl border border-stone-200 bg-[#FBFAF6] shadow-sm">
              <div className="border-b border-stone-200 bg-white px-3 py-2.5">
                <div className="flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <h4 className="text-xs font-bold uppercase tracking-[0.08em] text-stone-800">Rozet Galerisi</h4>
                  </div>
                  <div className="flex items-center gap-2">
                    {SYSTEM_BADGES.filter(item => !isProductSystemBadgeVisible(systemBadgeSettings[item.key])).map(hiddenBadge => (
                      <button
                        key={hiddenBadge.key}
                        type="button"
                        onClick={() => updateSystemBadge(hiddenBadge.key, {
                          cardPlacement: 'info-under-title',
                          detailPlacement: 'title-under'
                        })}
                        className="inline-flex h-8 items-center gap-1.5 rounded-xl border border-stone-200 bg-white px-2.5 text-xs font-bold text-stone-600 transition-colors hover:border-[#0A261D] hover:text-[#0A261D]"
                        title={`${hiddenBadge.label} rozetini geri ekle`}
                      >
                        <Plus className="h-3.5 w-3.5" />
                        {hiddenBadge.label} Ekle
                      </button>
                    ))}
                    <button
                      type="button"
                      onClick={addCustomBadge}
                      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#0A261D] text-white transition-colors hover:bg-[#D4AF37] hover:text-[#0A261D]"
                      title="Yeni rozet ekle"
                    >
                      <Plus className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </div>
              <div className="flex max-h-[620px] flex-wrap content-start gap-2 overflow-y-auto p-3">
                {visibleSystemBadges.map((item) => {
                  const setting = systemBadgeSettings[item.key] || {};
                  const Icon = item.icon;
                  const badgeId = `system:${item.key}`;
                  const isEditing = editingBadgeId === badgeId;
                  return (
                    <div
                      key={item.key}
                      className={`group inline-flex max-w-full items-center gap-1.5 rounded-xl border px-2 py-1.5 transition-all ${getBadgeRowClasses(isEditing)}`}
                    >
                      <button
                        type="button"
                        onClick={() => setEditingBadgeId(badgeId)}
                        className="min-w-0"
                      >
                        <div className="flex min-h-0 w-auto items-center justify-center px-0">
                          <span
                            className={`product-badge inline-flex max-w-[150px] items-center whitespace-nowrap border leading-none ${getProductSystemBadgeClassName(item.key)}`}
                            style={getProductSystemBadgeStyle(item.key, setting, { compact: true })}
                          >
                            {setting.showDot && <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-current opacity-70" aria-hidden="true" />}
                            {setting.showIcon !== false && <Icon className={getProductSystemBadgeIconClassName(item.key, 'h-3 w-3')} style={getProductSystemBadgeIconStyle(item.key)} />}
                            <span className="truncate font-semibold tracking-[0.04em]">
                              {getProductSystemBadgeText(setting, item.label, item.fallbackShortLabel, true)}
                            </span>
                          </span>
                        </div>
                      </button>
                      <div className="flex shrink-0 gap-1">
                      <button
                        type="button"
                        onClick={() => setEditingBadgeId(badgeId)}
                        className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg transition-colors ${isEditing ? 'bg-[#0A261D] text-white' : 'text-stone-400 hover:bg-stone-100 hover:text-[#0A261D]'}`}
                        title="Rozeti düzenle"
                      >
                        <PencilLine className="h-3.5 w-3.5" />
                      </button>
                      {!isLockedProductSystemBadgeKey(item.key) && (
                        <button
                          type="button"
                          onClick={() => hideSystemBadge(item.key)}
                          className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-stone-400 transition-colors hover:bg-red-50 hover:text-red-500"
                          title="Rozeti kart ve detayda gizle"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                      </div>
                    </div>
                  );
                })}

                {customBadges.map((badge) => {
                  const badgeId = `custom:${badge.id}`;
                  const isEditing = editingBadgeId === badgeId;
                  return (
                    <div
                      key={badge.id}
                      className={`group inline-flex max-w-full items-center gap-1.5 rounded-xl border px-2 py-1.5 transition-all ${getBadgeRowClasses(isEditing)}`}
                    >
                      <button
                        type="button"
                        onClick={() => setEditingBadgeId(badgeId)}
                        className="min-w-0"
                      >
                        <div className="flex min-h-0 w-auto items-center justify-center px-0">
                          <span
                            className="product-badge inline-flex max-w-[150px] items-center gap-1 whitespace-nowrap border leading-none"
                            style={getCustomProductBadgeStyle(badge, { compact: true })}
                          >
                            {badge.showDot && <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-current opacity-70" aria-hidden="true" />}
                            <span className="truncate">{getCustomProductBadgeText(badge, true)}</span>
                          </span>
                        </div>
                      </button>
                      <div className="flex shrink-0 gap-1">
                      <button
                        type="button"
                        onClick={() => setEditingBadgeId(badgeId)}
                        className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg transition-colors ${isEditing ? 'bg-[#0A261D] text-white' : 'text-stone-400 hover:bg-stone-100 hover:text-[#0A261D]'}`}
                        title="Rozeti düzenle"
                      >
                        <PencilLine className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => removeCustomBadge(badge.id)}
                        className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-stone-400 transition-colors hover:bg-red-50 hover:text-red-500"
                        title="Rozeti kaldır"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
          </>
          )}
        </div>
      )}
    </div>
  );
}
