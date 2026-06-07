import React, { useState, useEffect } from 'react';
import { db } from '../../services/firebaseDb';
import { collection, getDoc, getDocs, deleteDoc, doc, setDoc, serverTimestamp, addDoc, writeBatch, type FieldValue } from 'firebase/firestore/lite';
import type {
  Product,
  ProductCardMessage,
  ProductColor,
  ProductCategory,
  ProductCategoryFaq,
  ProductCustomBadge,
  ProductCustomBadgeCardPlacement,
  ProductCustomBadgeDetailPlacement,
  ProductSystemBadgeKey,
  ProductSystemBadgeSettings,
} from '../../types';
import { Plus, Image as ImageIcon, X, CheckCircle, ChevronDown, ChevronUp, Percent, GripVertical, RefreshCw, Loader2, ShoppingBag } from 'lucide-react';
import { uploadResponsiveImageToCloudflareR2, collectProductImageUrls, deleteImagesFromR2 } from '../../utils/imageUpload';
import { DISCOUNTED_CATEGORY, RESERVED_PRODUCT_FILTER_CATEGORIES } from '../../constants/productCategories';
import { PRODUCT_VARIANTS, type ResponsiveImageVariant } from '../../utils/imageVariants';
import {
  getProductCategoryIds,
  getProductCategoryNames,
  getProductPrimaryCategoryName,
  productBelongsToCategory,
} from '../../utils/productCategoryFields';
import { getProductColorDisplay, normalizeProductColorHex, normalizeProductColorName } from '../../utils/productColor';
import { buildProductSearchTerms } from '../../utils/productSearch';
import { slugifySeo } from '../../utils/seo';
import { writeHomepageCategorySnapshot, writeHomepageProductSnapshot } from '../../services/homepageSnapshotAdmin';
import { invalidateCategoryCache } from '../../services/categoryCache';
import { writeJsonLocalStorageIfChanged } from '../../utils/localStorage';
import { useObjectUrls } from '../../hooks/useObjectUrls';
import {
  getCustomProductBadgeStyle,
  getCustomProductBadgeText,
  getProductSystemBadgeClassName,
  getProductSystemBadgeIconClassName,
  getProductSystemBadgeIconStyle,
  getProductSystemBadgeSettings,
  getProductSystemBadgeStyle,
  getProductSystemBadgeText,
  getVisibleCustomProductBadges,
  ensureLockedProductSystemBadgesVisible,
  isProductSystemBadgeVisible,
  normalizeSystemBadgeSettings,
  normalizeProductBadgeFontWeight,
} from '../../utils/productCustomBadges';
import {
  getDefaultProductCardMessages,
  getProductCardMessageIcon,
  getProductCardMessageKey,
  getProductCardMessageStyle,
  getVisibleProductCardMessages,
  normalizeProductCardMessages,
} from '../../utils/productCardMessages';
import AdminProductCategoryManager from './products/AdminProductCategoryManager';
import AdminProductColorManager from './products/AdminProductColorManager';
import AdminHomeSectionOrder from './products/AdminHomeSectionOrder';
import AdminProductListPanel from './products/AdminProductListPanel';
import AdminProductSeoFields from './products/AdminProductSeoFields';
import { showAdminToast } from '../ui/AdminToast';
import ImageFocusPicker from './ImageFocusPicker';
import { useImageCropQueue } from '../../hooks/useImageCropQueue';
import type {
  AdminProductCardBadgeVisibility,
  AdminProductFormData,
  AdminProductFormTab,
  AdminProductSystemBadgeSettings,
} from './products/adminProductFormTypes';

interface AdminProductsProps {
  openSections: { [key: string]: boolean };
  toggleSection: (section: string) => void;
}

type FormTab = AdminProductFormTab;
type CardBadgeVisibility = AdminProductCardBadgeVisibility;
type SystemBadgeSettings = AdminProductSystemBadgeSettings;
type BadgeVisibilityTarget = 'card' | 'detail';
type ProductBadgeFormFlag = 'isPriceDropped' | 'isNewArrival' | 'isBestSeller' | 'isLowStock';
type ProductDimensions = NonNullable<Product['dimensions']>;

type ProductWritePayload = Omit<Product, 'categoryId' | 'createdAt' | 'oldPrice' | 'discount'> & {
  categoryId: string | null;
  categoryIds: string[];
  categoryNames: string[];
  oldPrice: number | null;
  discount: string | null;
  imageVariants: NonNullable<Product['imageVariants']>;
  gallery: string[];
  imageObjectPosition?: string;
  searchTerms: string[];
  galleryObjectPositions?: string[];
  youtubeUrl: string;
  seoTitle: string;
  seoDescription: string;
  seoSlug: string;
  seoImageAlt: string;
  seoKeywords: string;
  seoNoIndex: boolean;
  sku: string;
  brand: string;
  isAvailable: boolean;
  dimensions: ProductDimensions;
  isLowStock: boolean;
  isActive: boolean;
  isPriceDropped: boolean;
  cardBadgeVisibility: CardBadgeVisibility;
  systemBadgeSettings: SystemBadgeSettings;
  customBadges: ProductCustomBadge[];
  cardMessages: ProductCardMessage[];
  youtubePosition: NonNullable<Product['youtubePosition']>;
  order: number;
  createdAt?: FieldValue;
  updatedAt: FieldValue;
};

const HEADER_CATEGORIES_CACHE_KEY = 'cachedNavCategories';

const getPublicNavCategoryNames = (items: ProductCategory[]) => {
  const seen = new Set<string>(RESERVED_PRODUCT_FILTER_CATEGORIES);
  return [...items]
    .sort((a, b) => a.order - b.order)
    .filter((category) => category.isActive !== false)
    .map((category) => category.name.trim())
    .filter((name) => {
      if (!name || seen.has(name)) return false;
      seen.add(name);
      return true;
    });
};

const DEFAULT_CARD_BADGE_VISIBILITY: CardBadgeVisibility = {
  discount: true,
  priceDropped: true,
  newArrival: true,
  bestSeller: true,
  lowStock: true,
};

const DEFAULT_SYSTEM_BADGE_SETTINGS = normalizeSystemBadgeSettings();

const SYSTEM_BADGE_FORM_FLAGS: Partial<Record<ProductSystemBadgeKey, ProductBadgeFormFlag>> = {
  priceDropped: 'isPriceDropped',
  newArrival: 'isNewArrival',
  bestSeller: 'isBestSeller',
  lowStock: 'isLowStock',
};

const PRODUCT_DIMENSION_FIELDS: { label: string; key: keyof ProductDimensions }[] = [
  { label: 'Yükseklik', key: 'height' },
  { label: 'En', key: 'width' },
  { label: 'Uzunluk', key: 'depth' },
];

const CUSTOM_BADGE_CARD_PLACEMENTS = new Set<ProductCustomBadgeCardPlacement>([
  'hidden',
  'image-top-left',
  'image-top-right',
  'info-under-title',
  'info-above-price',
]);

const CUSTOM_BADGE_DETAIL_PLACEMENTS = new Set<ProductCustomBadgeDetailPlacement>([
  'hidden',
  'image-top-left',
  'title-above',
  'title-under',
  'price-under',
  'description-above',
]);

const isRecord = (value: unknown): value is Record<string, unknown> =>
  value !== null && typeof value === 'object' && !Array.isArray(value);

const getErrorMessage = (error: unknown) =>
  error instanceof Error ? error.message : typeof error === 'string' ? error : 'Bilinmeyen hata';

const asOptionalString = (value: unknown) =>
  typeof value === 'string' ? value : undefined;

const asOptionalBoolean = (value: unknown) =>
  typeof value === 'boolean' ? value : undefined;

const isCustomBadgeCardPlacement = (value: unknown): value is ProductCustomBadgeCardPlacement =>
  typeof value === 'string' && CUSTOM_BADGE_CARD_PLACEMENTS.has(value as ProductCustomBadgeCardPlacement);

const isCustomBadgeDetailPlacement = (value: unknown): value is ProductCustomBadgeDetailPlacement =>
  typeof value === 'string' && CUSTOM_BADGE_DETAIL_PLACEMENTS.has(value as ProductCustomBadgeDetailPlacement);

const asSystemBadgeSettings = (value: unknown): Product['systemBadgeSettings'] | undefined =>
  isRecord(value) ? value as Product['systemBadgeSettings'] : undefined;

const createCustomBadgeId = () => `custom-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

const createCustomBadge = (overrides: Partial<ProductCustomBadge> = {}): ProductCustomBadge => ({
  id: overrides.id || createCustomBadgeId(),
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

const normalizeCustomBadges = (badges: unknown = []): ProductCustomBadge[] =>
  (Array.isArray(badges) ? badges : [])
    .filter(isRecord)
    .filter((badge) => typeof badge.label === 'string' && badge.label.trim())
    .map((badge) => createCustomBadge({
      id: asOptionalString(badge.id) || createCustomBadgeId(),
      label: String(badge.label).trim(),
      shortLabel: asOptionalString(badge.shortLabel)?.trim() || '',
      enabled: asOptionalBoolean(badge.enabled),
      cardPlacement: isCustomBadgeCardPlacement(badge.cardPlacement) ? badge.cardPlacement : 'info-under-title',
      detailPlacement: isCustomBadgeDetailPlacement(badge.detailPlacement) ? badge.detailPlacement : 'title-under',
      bgColor: asOptionalString(badge.bgColor),
      textColor: asOptionalString(badge.textColor),
      borderColor: asOptionalString(badge.borderColor),
      darkBgColor: asOptionalString(badge.darkBgColor),
      darkTextColor: asOptionalString(badge.darkTextColor),
      darkBorderColor: asOptionalString(badge.darkBorderColor),
      fontSize: asOptionalString(badge.fontSize),
      fontWeight: normalizeProductBadgeFontWeight(asOptionalString(badge.fontWeight)),
      borderRadius: asOptionalString(badge.borderRadius),
      paddingX: asOptionalString(badge.paddingX),
      paddingY: asOptionalString(badge.paddingY),
      uppercase: asOptionalBoolean(badge.uppercase),
      showDot: asOptionalBoolean(badge.showDot),
    }));

const getCustomBadgeLibraryKey = (badge: ProductCustomBadge) =>
  badge.id || [
    badge.label.trim().toLocaleLowerCase('tr-TR'),
    badge.shortLabel?.trim().toLocaleLowerCase('tr-TR') || '',
    badge.bgColor || '',
    badge.textColor || '',
    badge.borderColor || '',
    badge.darkBgColor || '',
    badge.darkTextColor || '',
    badge.darkBorderColor || '',
  ].join('|');

const getCustomBadgeLibrary = (products: Product[]) => {
  const library = new Map<string, ProductCustomBadge>();

  products.forEach((product) => {
    normalizeCustomBadges(product.customBadges || []).forEach((badge) => {
      const key = getCustomBadgeLibraryKey(badge);
      if (!library.has(key)) {
        library.set(key, badge);
      }
    });
  });

  return Array.from(library.values()).sort((a, b) => a.label.localeCompare(b.label, 'tr-TR'));
};

const getManagedBadgeOptions = (
  currentBadges: ProductCustomBadge[],
  libraryBadges: ProductCustomBadge[]
) => {
  const options = new Map<string, { badge: ProductCustomBadge; isAttached: boolean }>();

  currentBadges.forEach((badge) => {
    options.set(getCustomBadgeLibraryKey(badge), { badge, isAttached: true });
  });

  libraryBadges.forEach((badge) => {
    const key = getCustomBadgeLibraryKey(badge);
    if (!options.has(key)) {
      options.set(key, { badge, isAttached: false });
    }
  });

  return Array.from(options.values());
};

const normalizeProductSlug = (value: string, fallback: string) =>
  slugifySeo(value || fallback, 'urun');

const normalizeCategoryNameForCompare = (value: string) =>
  value.trim().toLocaleLowerCase('tr-TR');

const RESERVED_PRODUCT_FILTER_CATEGORY_NAMES = new Set(
  [...RESERVED_PRODUCT_FILTER_CATEGORIES].map(normalizeCategoryNameForCompare)
);

const getSelectableProductCategories = (items: ProductCategory[]) =>
  items.filter((category) => category.name !== DISCOUNTED_CATEGORY);

const uniqueAdminStrings = (values: Array<string | null | undefined>) => {
  const seen = new Set<string>();
  const items: string[] = [];

  values.forEach((value) => {
    const item = (value || '').trim();
    if (!item) return;

    const key = normalizeCategoryNameForCompare(item);
    if (seen.has(key)) return;

    seen.add(key);
    items.push(item);
  });

  return items;
};

const resolveProductCategorySelection = (
  categories: ProductCategory[],
  categoryIds: string[],
  categoryNames: string[],
  primaryCategoryName: string
) => {
  const categoryById = new Map(categories.map((category) => [category.id, category]));
  const categoryByName = new Map(
    categories.map((category) => [normalizeCategoryNameForCompare(category.name), category])
  );
  const nextCategoryIds = uniqueAdminStrings(categoryIds);
  const namesFromIds = nextCategoryIds
    .map((id) => categoryById.get(id)?.name)
    .filter((name): name is string => Boolean(name));
  const nextCategoryNames = uniqueAdminStrings([...namesFromIds, ...categoryNames, primaryCategoryName]);
  let nextPrimaryCategoryName = primaryCategoryName.trim();

  if (
    nextPrimaryCategoryName &&
    !nextCategoryNames.some((name) => normalizeCategoryNameForCompare(name) === normalizeCategoryNameForCompare(nextPrimaryCategoryName))
  ) {
    nextPrimaryCategoryName = '';
  }

  if (!nextPrimaryCategoryName) {
    nextPrimaryCategoryName = nextCategoryNames[0] || '';
  }

  const primaryCategory = nextPrimaryCategoryName
    ? categoryByName.get(normalizeCategoryNameForCompare(nextPrimaryCategoryName))
    : undefined;

  if (primaryCategory && !nextCategoryIds.includes(primaryCategory.id)) {
    nextCategoryIds.push(primaryCategory.id);
  }

  return {
    category: nextPrimaryCategoryName,
    categoryId: primaryCategory?.id || null,
    categoryIds: nextCategoryIds,
    categoryNames: nextCategoryNames,
  };
};

const getNextCategoryOrder = (items: ProductCategory[]) =>
  items.reduce((maxOrder, category) => (
    typeof category.order === 'number' && Number.isFinite(category.order)
      ? Math.max(maxOrder, category.order)
      : maxOrder
  ), -1) + 1;

const getNextColorOrder = (items: ProductColor[]) =>
  items.reduce((maxOrder, color) => (
    typeof color.order === 'number' && Number.isFinite(color.order)
      ? Math.max(maxOrder, color.order)
      : maxOrder
  ), -1) + 1;

const createLocalTimestampLike = (): NonNullable<Product['createdAt']> => ({
  seconds: Math.floor(Date.now() / 1000),
  nanoseconds: 0,
});

const toLocalProductData = <T extends object>(data: T): Omit<T, 'createdAt' | 'updatedAt'> => {
  const localData = { ...data } as Omit<T, 'createdAt' | 'updatedAt'> & {
    createdAt?: unknown;
    updatedAt?: unknown;
  };
  delete localData.createdAt;
  delete localData.updatedAt;
  return localData;
};

const uploadGalleryFilesWithLimit = async (
  files: File[],
  concurrency = 3,
  signal?: AbortSignal,
  nameHint?: string
): Promise<Array<{ url: string; variants: ResponsiveImageVariant[] }>> => {
  const results: Array<{ url: string; variants: ResponsiveImageVariant[] }> = [];
  for (let i = 0; i < files.length; i += concurrency) {
    if (signal?.aborted) throw new DOMException('Aborted', 'AbortError');
    const chunk = files.slice(i, i + concurrency);
    const uploaded = await Promise.all(
      chunk.map((file, chunkIdx) => {
        const galleryIndex = i + chunkIdx + 1;
        const hint = nameHint ? `${nameHint}-galeri-${galleryIndex}` : undefined;
        // uploadResponsiveImageToCloudflareR2: ana gorsel gibi AVIF+WebP responsive
        // varyant uretir ve {url, variants} doner. Onceki uploadToCloudflareR2 da
        // varyant dosyalarini R2'ye yukluyordu ama sadece URL donduruyordu; variants
        // kaybedildigi icin galeri gosteriminde responsive secim yapilamiyordu.
        return uploadResponsiveImageToCloudflareR2(file, PRODUCT_VARIANTS, { nameHint: hint }, signal);
      })
    );
    results.push(...uploaded);
  }
  return results;
};

const CARD_BADGE_VISIBILITY_OPTIONS: {
  key: ProductSystemBadgeKey;
  label: string;
  sub: string;
  icon: React.ComponentType<{ className?: string; style?: React.CSSProperties }>;
}[] = [];

type AdminProductBadge = {
  key: ProductSystemBadgeKey;
  label: string;
  shortLabel?: string;
  icon: React.ComponentType<{ className?: string; style?: React.CSSProperties }>;
  settings: ProductSystemBadgeSettings;
};

const getDiscountValue = (product: Pick<Product, 'discount' | 'oldPrice' | 'price'>) => {
  if (product.discount) {
    return product.discount.replace(/[^0-9]/g, '');
  }
  if (product.oldPrice && product.oldPrice > product.price) {
    return String(Math.round(((product.oldPrice - product.price) / product.oldPrice) * 100));
  }
  return '';
};

const getAdminProductBadges = (
  product: Pick<Product, 'discount' | 'oldPrice' | 'price' | 'isPriceDropped' | 'isNewArrival' | 'isBestSeller' | 'isLowStock' | 'cardBadgeVisibility' | 'systemBadgeSettings'>
) => {
  const discountValue = getDiscountValue(product);
  const badges: Array<AdminProductBadge | false | '' | undefined> = [
    discountValue && {
      key: 'discount',
      label: `-%${discountValue}`,
      shortLabel: `-%${discountValue}`,
      icon: Percent,
      settings: getProductSystemBadgeSettings(product, 'discount'),
    },
  ];

  return badges.filter((badge): badge is AdminProductBadge => {
    if (!badge) return false;
    return isProductSystemBadgeVisible(badge.settings);
  });
};

const applyGlobalHiddenSystemBadges = (
  settings: Product['systemBadgeSettings'],
  globalSettings: NonNullable<Product['systemBadgeSettings']>
) => {
  const nextSettings = normalizeSystemBadgeSettings(settings);

  Object.entries(globalSettings).forEach(([key, setting]) => {
    if (isProductSystemBadgeVisible(setting)) return;

    nextSettings[key as ProductSystemBadgeKey] = {
      ...nextSettings[key as ProductSystemBadgeKey],
      cardPlacement: 'hidden',
      detailPlacement: 'hidden',
    };
  });

  return nextSettings;
};

export default function AdminProducts({
  openSections,
  toggleSection,
}: AdminProductsProps) {
  const [draggedCategoryIdx, setDraggedCategoryIdx] = useState<number | null>(null);

  const handleDragStart = React.useCallback((e: React.DragEvent, idx: number) => {
    e.dataTransfer.setData('text/plain', idx.toString());
    setDraggedCategoryIdx(idx);
  }, []);

  const handleDragOver = React.useCallback((e: React.DragEvent) => {
    e.preventDefault();
  }, []);

  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<ProductCategory[]>([]);
  const [productColors, setProductColors] = useState<ProductColor[]>([]);
  const [isEditing, setIsEditing] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [adminFilter, setAdminFilter] = useState('');
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [galleryFiles, setGalleryFiles] = useState<File[]>([]);
  // Ana gorsel: secilince once 5:6 orana kirpilir (ImageCropModal), sonra mevcut
  // ImageFocusPicker ile odak ince ayari yapilir. Kirpilmis dosya setImageFile'a girer.
  const mainImageCrop = useImageCropQueue({
    aspectRatio: 5 / 6,
    title: 'Ana Görseli Kırp',
    onComplete: (files) => {
      if (files[0]) setImageFile(files[0]);
    },
  });
  // Galeri gorselleri: her biri sirayla 1:1 orana kirpilir, sonra mevcut listeye eklenir.
  const galleryCrop = useImageCropQueue({
    aspectRatio: 1,
    title: 'Galeri Görselini Kırp',
    onComplete: (files) => setGalleryFiles((prev) => [...prev, ...files]),
  });
  const [draggedGalleryIdx, setDraggedGalleryIdx] = useState<number | null>(null);
  const [imagePreviewUrl, setImagePreviewUrl] = useState('');
  const [newCategoryName, setNewCategoryName] = useState('');
  const [newColorName, setNewColorName] = useState('');
  const [newColorHex, setNewColorHex] = useState('#D4AF37');
  const [formTab, setFormTab] = useState<FormTab>('temel');
  const [formData, setFormData] = useState<AdminProductFormData>({
    id: '', name: '', description: '', price: 0, oldPrice: 0, discount: '', imageUrl: '', imageVariants: [],
    imageObjectPosition: '50% 50%', imageObjectPositionMobile: '', category: '', categoryIds: [], categoryNames: [], colorId: '', colorName: '', colorHex: '', gallery: [], galleryImageVariants: {}, galleryObjectPositions: [], galleryObjectPositionsMobile: [], isBestSeller: false, isNewArrival: false, isFeaturedDeal: false, youtubeUrl: '',
    seoTitle: '', seoDescription: '', seoSlug: '', seoImageAlt: '', seoKeywords: '', seoNoIndex: false, sku: '', brand: 'İlen Design', isAvailable: true, dimensions: { width: '', depth: '', height: '' },
    isLowStock: false, isActive: true, isPriceDropped: false,
    cardBadgeVisibility: DEFAULT_CARD_BADGE_VISIBILITY,
    systemBadgeSettings: DEFAULT_SYSTEM_BADGE_SETTINGS,
    customBadges: [],
    cardMessages: [],
    youtubePosition: 'description', order: 9999
  });
  const [globalSystemBadgeSettings, setGlobalSystemBadgeSettings] = useState<SystemBadgeSettings>(DEFAULT_SYSTEM_BADGE_SETTINGS);
  const [globalCustomBadges, setGlobalCustomBadges] = useState<ProductCustomBadge[]>([]);
  const [globalProductCardMessages, setGlobalProductCardMessages] = useState<ProductCardMessage[]>([]);
  const uploadAbortControllerRef = React.useRef<AbortController | null>(null);
  const galleryPreviewUrls = useObjectUrls(galleryFiles);

  useEffect(() => {
    return () => {
      uploadAbortControllerRef.current?.abort();
    };
  }, []);

  const handleCategoryDragStart = React.useCallback((event: React.DragEvent, index: number) => {
    handleDragStart(event, index);
  }, [handleDragStart]);
  const handleCategoryDragOver = React.useCallback((event: React.DragEvent) => {
    handleDragOver(event);
  }, [handleDragOver]);
  const handleCategoryDropItem = React.useCallback(async (event: React.DragEvent, dropIdx: number) => {
    event.preventDefault();
    const draggedIdxStr = event.dataTransfer.getData('text/plain');
    if (!draggedIdxStr) return;
    const draggedIdx = parseInt(draggedIdxStr, 10);
    if (draggedIdx === dropIdx) {
      setDraggedCategoryIdx(null);
      return;
    }

    setDraggedCategoryIdx(null);
    const newList = [...categories];
    const item = newList.splice(draggedIdx, 1)[0];
    newList.splice(dropIdx, 0, item);
    const updatedList = newList.map((category, index) => ({ ...category, order: index }));
    setCategories(updatedList);
    try {
      const batch = writeBatch(db);
      updatedList.forEach((category, index) => {
        batch.set(doc(db, 'categories', category.id), { order: index }, { merge: true });
      });
      await batch.commit();
      invalidateCategoryCache();
    } catch (err: unknown) {
      showAdminToast('Sıralama güncellenemedi: ' + getErrorMessage(err));
    }
  }, [categories]);
  const customBadgeLibrary = React.useMemo(
    () => getCustomBadgeLibrary([
      ...products,
      {
        id: '__global_badges__',
        name: 'Global rozetler',
        description: '',
        price: 1,
        imageUrl: '',
        category: '',
        customBadges: globalCustomBadges,
      } as Product,
    ]),
    [products, globalCustomBadges]
  );

  const loadProducts = React.useCallback(async () => {
    try {
      const querySnapshot = await getDocs(collection(db, 'products'));
      const prods: Product[] = [];
      querySnapshot.forEach((d) => {
        prods.push({ ...d.data(), id: d.id } as Product);
      });
      setProducts(prods);
      return prods;
    } catch (err: unknown) {
      console.error(err);
      return [];
    }
  }, []);

  const loadCategories = React.useCallback(async () => {
    try {
      const querySnapshot = await getDocs(collection(db, 'categories'));
      const cats: ProductCategory[] = [];
      querySnapshot.forEach((docSnap) => {
        const d = docSnap.data();
        cats.push({
          id: docSnap.id,
          name: d.name,
          order: typeof d.order === 'number' ? d.order : 9999,
          seoTitle: typeof d.seoTitle === 'string' ? d.seoTitle : '',
          description: typeof d.description === 'string' ? d.description : '',
        });
      });
      cats.sort((a, b) => a.order - b.order);
      setCategories(cats);
    } catch (err: unknown) {
      console.error(err);
    }
  }, []);

  const loadProductColors = React.useCallback(async () => {
    try {
      const querySnapshot = await getDocs(collection(db, 'productColors'));
      const colors: ProductColor[] = [];
      querySnapshot.forEach((docSnap) => {
        const data = docSnap.data();
        const name = normalizeProductColorName(data.name);
        const hex = normalizeProductColorHex(data.hex);
        if (!name || !hex) return;
        colors.push({
          id: docSnap.id,
          name,
          hex,
          order: typeof data.order === 'number' ? data.order : 9999,
          isActive: data.isActive !== false,
        });
      });
      colors.sort((a, b) => a.order - b.order);
      setProductColors(colors);
    } catch (err: unknown) {
      console.error(err);
    }
  }, []);

  const loadProductBadgeSettings = React.useCallback(async () => {
    try {
      const snapshot = await getDoc(doc(db, 'settings', 'productBadges'));
      const data = snapshot.exists() && isRecord(snapshot.data()) ? snapshot.data() : {};
      const nextSystemSettings = ensureLockedProductSystemBadgesVisible(asSystemBadgeSettings(data.systemBadgeSettings));
      const nextCustomBadges = normalizeCustomBadges(data.customBadges);

      setGlobalSystemBadgeSettings(nextSystemSettings);
      setGlobalCustomBadges(nextCustomBadges);
      setFormData(prev => {
        if (prev.id) return prev;
        return {
          ...prev,
          systemBadgeSettings: nextSystemSettings,
        };
      });
    } catch (err) {
      console.error('Rozet ayarlari yuklenemedi:', err);
    }
  }, []);

  const loadProductCardMessages = React.useCallback(() => {
    setGlobalProductCardMessages(getDefaultProductCardMessages());
  }, []);

  const syncHomepageProductSnapshot = React.useCallback(async (nextProducts: Product[]) => {
    setProducts(nextProducts);
    await writeHomepageProductSnapshot(nextProducts);
  }, []);

  const syncPublicCategoryNavigation = React.useCallback((nextCategories: ProductCategory[]) => {
    const navCategories = getPublicNavCategoryNames(nextCategories);

    try {
      writeJsonLocalStorageIfChanged(HEADER_CATEGORIES_CACHE_KEY, {
        items: navCategories,
        savedAt: Date.now(),
      });
    } catch {
      // Navbar cache is only a same-browser fast path; Firestore snapshot remains authoritative.
    }

    void writeHomepageCategorySnapshot(nextCategories).catch((err) => {
      console.warn('Kategori snapshot guncellenemedi:', err);
      showAdminToast('Kategori kaydedildi ancak navbar snapshot güncellenemedi. Gerekirse Snapshot Yenile butonunu kullanın.');
    });
  }, []);

  useEffect(() => {
    loadProducts();
    loadCategories();
    loadProductColors();
    loadProductBadgeSettings();
    loadProductCardMessages();
  }, [loadCategories, loadProductBadgeSettings, loadProductCardMessages, loadProductColors, loadProducts]);

  useEffect(() => {
    const handleProductBadgesUpdated = () => {
      loadProductBadgeSettings();
      loadProducts();
    };

    window.addEventListener('productBadgesUpdated', handleProductBadgesUpdated);
    return () => {
      window.removeEventListener('productBadgesUpdated', handleProductBadgesUpdated);
    };
  }, [loadProductBadgeSettings, loadProducts]);

  useEffect(() => {
    if (!imageFile) {
      setImagePreviewUrl('');
      return;
    }

    let objectUrl = '';
    const timer = setTimeout(() => {
      objectUrl = URL.createObjectURL(imageFile);
      setImagePreviewUrl(objectUrl);
    }, 150);

    return () => {
      clearTimeout(timer);
      if (objectUrl) {
        URL.revokeObjectURL(objectUrl);
      }
    };
  }, [imageFile]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name || !formData.price || !formData.id) return;
    if (!formData.imageUrl && !imageFile) {
      showAdminToast("Lütfen bir görsel yükleyin veya URL girin.");
      return;
    }
    // SKU ZORUNLU: URL slug'in tek kaynagi SKU. Bos SKU -> slug uretilemez.
    if (!formData.sku?.trim()) {
      showAdminToast("SKU / Ürün Kodu zorunludur.");
      return;
    }
    const categorySelection = resolveProductCategorySelection(
      categories,
      formData.categoryIds,
      formData.categoryNames,
      formData.category
    );
    if (categorySelection.categoryNames.length === 0) {
      showAdminToast('Lutfen en az bir kategori secin.');
      return;
    }
    const selectedManagedColor = productColors.find((color) => color.id === formData.colorId);
    const productColorName = normalizeProductColorName(selectedManagedColor?.name || formData.colorName);
    const productColorHex = normalizeProductColorHex(selectedManagedColor?.hex || formData.colorHex);
    const productColorId = selectedManagedColor && productColorName && productColorHex ? selectedManagedColor.id : '';
    const rawProductColorHex = typeof formData.colorHex === 'string' ? formData.colorHex.trim() : '';
    if ((productColorName || rawProductColorHex) && (!productColorName || !productColorHex)) {
      showAdminToast('Renk icin ad ve gecerli HEX kodu birlikte girilmeli. Ornek: Ceviz / #8B5E34');
      return;
    }
    setUploading(true);
    try {
      const docRef = doc(db, 'products', formData.id);
      if (!isEditing) {
        const existingProductSnapshot = await getDoc(docRef);
        if (existingProductSnapshot.exists()) {
          throw new Error('Bu urun ID zaten kullaniliyor. Urun adini veya SEO URL bilgisini degistirip tekrar deneyin.');
        }
      }

      uploadAbortControllerRef.current = new AbortController();
      const signal = uploadAbortControllerRef.current.signal;

      const imageNameHint = normalizeProductSlug(formData.seoSlug || formData.name, formData.id);

      let finalImageUrl = formData.imageUrl;
      let finalImageVariants = formData.imageVariants || [];
      if (imageFile) {
        const uploadedImage = await uploadResponsiveImageToCloudflareR2(imageFile, PRODUCT_VARIANTS, { nameHint: imageNameHint }, signal);
        finalImageUrl = uploadedImage.url;
        finalImageVariants = uploadedImage.variants;
      }

      const finalGalleryUrls = [...(formData.gallery || [])];
      // Yeni yuklenen galeri gorsellerinin varyantlarini URL-anahtarli map'e topla.
      // Mevcut (daha once yuklenmis) galeri varyantlari formData.galleryImageVariants'ta.
      const finalGalleryImageVariants: Record<string, ResponsiveImageVariant[]> = {
        ...(formData.galleryImageVariants || {}),
      };
      if (galleryFiles.length > 0) {
        const uploadedGallery = await uploadGalleryFilesWithLimit(galleryFiles, 3, signal, imageNameHint);
        for (const { url, variants } of uploadedGallery) {
          finalGalleryUrls.push(url);
          if (variants.length > 0) finalGalleryImageVariants[url] = variants;
        }
      }
      // Galeride artik bulunmayan URL'lerin varyant kayitlarini temizle (sisme onleme).
      const galleryUrlSet = new Set(finalGalleryUrls);
      const prunedGalleryImageVariants: Record<string, ResponsiveImageVariant[]> = {};
      for (const [url, variants] of Object.entries(finalGalleryImageVariants)) {
        if (galleryUrlSet.has(url)) prunedGalleryImageVariants[url] = variants;
      }
      const finalGalleryObjectPositions = finalGalleryUrls.map((_, index) =>
        formData.galleryObjectPositions?.[index] || '50% 50%'
      );
      const finalGalleryObjectPositionsMobile = finalGalleryUrls.map((_, index) =>
        formData.galleryObjectPositionsMobile?.[index] || ''
      );

      // Slug TEK KAYNAGI SKU: formData.seoSlug'a guvenme (eski/elle bozulmus
      // olabilir), SKU'dan yeniden turet. Boylece slug == slugify(sku) garanti.
      const finalSku = (formData.sku || '').trim();
      const finalSeoSlug = normalizeProductSlug(finalSku, formData.id);
      const categoryName = categorySelection.category;
      const docData: ProductWritePayload = {
        id: formData.id,
        name: formData.name,
        description: formData.description,
        price: Number(formData.price),
        oldPrice: (Number(formData.oldPrice) && Number(formData.oldPrice) !== Number(formData.price)) ? Number(formData.oldPrice) : null,
        discount: (Number(formData.oldPrice) && Number(formData.oldPrice) > Number(formData.price)) ? formData.discount : null,
        imageUrl: finalImageUrl,
        imageVariants: finalImageVariants,
        imageObjectPosition: formData.imageObjectPosition || '50% 50%',
        imageObjectPositionMobile: formData.imageObjectPositionMobile || '',
        gallery: finalGalleryUrls,
        galleryImageVariants: prunedGalleryImageVariants,
        galleryObjectPositions: finalGalleryObjectPositions,
        galleryObjectPositionsMobile: finalGalleryObjectPositionsMobile,
        category: categoryName,
        categoryId: categorySelection.categoryId,
        categoryName,
        categoryIds: categorySelection.categoryIds,
        categoryNames: categorySelection.categoryNames,
        colorId: productColorId,
        colorName: productColorName || '',
        colorHex: productColorHex || '',
        searchTerms: buildProductSearchTerms({
          name: formData.name,
          category: categoryName,
          categoryName,
          categoryNames: categorySelection.categoryNames,
          colorName: productColorName,
          description: formData.description,
          seoKeywords: formData.seoKeywords,
        }),
        isBestSeller: formData.isBestSeller,
        isNewArrival: formData.isNewArrival,
        isFeaturedDeal: formData.isFeaturedDeal,
        youtubeUrl: formData.youtubeUrl || "",
        youtubePosition: formData.youtubePosition || 'description',
        seoTitle: formData.seoTitle || "",
        seoDescription: formData.seoDescription || "",
        seoSlug: finalSeoSlug,
        seoImageAlt: formData.seoImageAlt || "",
        seoKeywords: formData.seoKeywords || "",
        seoNoIndex: formData.seoNoIndex || false,
        sku: finalSku,
        brand: formData.brand || "İlen Design",
        isAvailable: formData.isAvailable !== false,
        dimensions: formData.dimensions || { width: "", depth: "", height: "" },
        isLowStock: formData.isLowStock || false,
        isActive: formData.isActive !== false,
        isPriceDropped: formData.isPriceDropped || false,
        cardBadgeVisibility: {
          ...DEFAULT_CARD_BADGE_VISIBILITY,
          ...(formData.cardBadgeVisibility || {}),
        },
        systemBadgeSettings: applyGlobalHiddenSystemBadges(formData.systemBadgeSettings, globalSystemBadgeSettings),
        customBadges: normalizeCustomBadges(formData.customBadges),
        cardMessages: normalizeProductCardMessages(formData.cardMessages),
        order: Number.isFinite(formData.order) ? (formData.order as number) : 9999,
        updatedAt: serverTimestamp()
      };

      if (!isEditing) {
        docData.createdAt = serverTimestamp();
      }

      await setDoc(docRef, docData, { merge: true });

      const existingProduct = products.find((product) => product.id === formData.id);
      const localDocData = toLocalProductData(docData);
      const savedProduct = {
        ...(existingProduct || {}),
        ...localDocData,
        oldPrice: docData.oldPrice ?? undefined,
        discount: docData.discount ?? undefined,
        createdAt: existingProduct?.createdAt || createLocalTimestampLike(),
      } as Product;

      const nextProducts = products.some((product) => product.id === savedProduct.id)
        ? products.map((product) => (product.id === savedProduct.id ? savedProduct : product))
        : [...products, savedProduct];

      setImageFile(null);
      setGalleryFiles([]);
      setUploading(false);

      if (!isEditing) {
        setFormData({
          id: '', name: '', description: '', price: 0, oldPrice: 0, discount: '', imageUrl: '',
          imageVariants: [], imageObjectPosition: '50% 50%', imageObjectPositionMobile: '', category: '', categoryIds: [], categoryNames: [], colorId: '', colorName: '', colorHex: '', gallery: [], galleryObjectPositions: [], galleryObjectPositionsMobile: [], isBestSeller: false, isNewArrival: false, isFeaturedDeal: false,
          youtubeUrl: '', seoTitle: '', seoDescription: '', seoSlug: '', seoImageAlt: '', seoKeywords: '', seoNoIndex: false, sku: '', brand: 'İlen Design', isAvailable: true,
          dimensions: { width: '', depth: '', height: '' },
          isLowStock: false, isActive: true, isPriceDropped: false,
          cardBadgeVisibility: DEFAULT_CARD_BADGE_VISIBILITY,
          systemBadgeSettings: globalSystemBadgeSettings,
          customBadges: [],
          cardMessages: [],
          youtubePosition: 'description', order: 9999
        });
      } else {
        setFormData(prev => ({
          ...prev,
          imageUrl: finalImageUrl || prev.imageUrl,
          imageVariants: finalImageVariants,
          imageObjectPosition: formData.imageObjectPosition || prev.imageObjectPosition,
          imageObjectPositionMobile: formData.imageObjectPositionMobile || prev.imageObjectPositionMobile,
          gallery: finalGalleryUrls,
          galleryImageVariants: prunedGalleryImageVariants,
          galleryObjectPositions: finalGalleryObjectPositions,
          galleryObjectPositionsMobile: finalGalleryObjectPositionsMobile,
        }));
      }
      await syncHomepageProductSnapshot(nextProducts);
    } catch (err: unknown) {
      console.error(err);
      setUploading(false);
      if (err instanceof DOMException && err.name === 'AbortError') {
        showAdminToast('Yükleme işlemi iptal edildi.');
      } else {
        showAdminToast("Kaydedilemedi: " + getErrorMessage(err));
      }
    } finally {
      uploadAbortControllerRef.current = null;
    }
  };

  const handleDelete = React.useCallback(async (id: string) => {
    if (confirm("Bu ürünü silmek istediğinize emin misiniz?")) {
      // Silinecek urunun gorsel URL'lerini Firestore silmeden ONCE topla (sonra
      // products listesinden cikinca erisemeyiz). R2 temizligi icin kullanilir.
      const deletedProduct = products.find((product) => product.id === id);
      const imageUrls = deletedProduct ? collectProductImageUrls(deletedProduct) : [];
      try {
        await deleteDoc(doc(db, 'products', id));
        const nextProducts = products.filter((product) => product.id !== id);
        await syncHomepageProductSnapshot(nextProducts);
        // R2'deki gorsel varyantlarini da sil (yetim dosya birikmesin). Best-effort:
        // basarisiz olsa bile urun zaten silindi, akisi bloklamaz.
        if (imageUrls.length > 0) {
          void deleteImagesFromR2(imageUrls);
        }
      } catch (err: unknown) {
        showAdminToast("Silinemedi: " + getErrorMessage(err));
      }
    }
  }, [products, syncHomepageProductSnapshot]);

  const editProduct = React.useCallback((p: Product) => {
    const productCategoryNames = getProductCategoryNames(p);
    const productCategoryIds = uniqueAdminStrings([
      ...getProductCategoryIds(p),
      ...productCategoryNames.map((categoryName) =>
        categories.find((category) => normalizeCategoryNameForCompare(category.name) === normalizeCategoryNameForCompare(categoryName))?.id
      ),
    ]);
    const categorySelection = resolveProductCategorySelection(
      categories,
      productCategoryIds,
      productCategoryNames,
      getProductPrimaryCategoryName(p)
    );
    const productColor = getProductColorDisplay(p.colorName, p.colorHex);
    const matchedProductColor = productColors.find((color) => (
      color.id === p.colorId ||
      (productColor && color.name === productColor.name && color.hex === productColor.hex)
    ));
    setFormData({
      id: p.id,
      name: p.name,
      description: p.description,
      price: p.price,
      oldPrice: p.oldPrice || 0,
      discount: p.discount || "",
      imageUrl: p.imageUrl,
      imageVariants: p.imageVariants || [],
      imageObjectPosition: p.imageObjectPosition || '50% 50%',
      imageObjectPositionMobile: p.imageObjectPositionMobile || '',
      gallery: p.gallery || [],
      galleryImageVariants: p.galleryImageVariants || {},
      galleryObjectPositions: p.galleryObjectPositions || [],
      galleryObjectPositionsMobile: p.galleryObjectPositionsMobile || [],
      category: categorySelection.category,
      categoryIds: categorySelection.categoryIds,
      categoryNames: categorySelection.categoryNames,
      colorId: matchedProductColor?.id || p.colorId || '',
      colorName: matchedProductColor?.name || p.colorName || '',
      colorHex: matchedProductColor?.hex || p.colorHex || '',
      isBestSeller: p.isBestSeller || false,
      isNewArrival: p.isNewArrival || false,
      isFeaturedDeal: typeof p.isFeaturedDeal === 'boolean'
        ? p.isFeaturedDeal
        : Boolean((p.oldPrice && p.oldPrice > p.price) || p.isPriceDropped || (p.discount && parseInt(p.discount.replace(/[^0-9]/g, ''), 10) > 0)),
      youtubeUrl: p.youtubeUrl || "",
      seoTitle: p.seoTitle || "",
      seoDescription: p.seoDescription || "",
      seoSlug: p.seoSlug || "",
      seoImageAlt: p.seoImageAlt || "",
      seoKeywords: p.seoKeywords || "",
      seoNoIndex: p.seoNoIndex || false,
      sku: p.sku || p.id,
      brand: p.brand || "İlen Design",
      isAvailable: p.isAvailable !== false,
      dimensions: p.dimensions || { width: "", depth: "", height: "" },
      isLowStock: p.isLowStock || false,
      isActive: p.isActive !== false,
      isPriceDropped: p.isPriceDropped || false,
      cardBadgeVisibility: {
        ...DEFAULT_CARD_BADGE_VISIBILITY,
        ...(p.cardBadgeVisibility || {}),
      },
      systemBadgeSettings: applyGlobalHiddenSystemBadges(p.systemBadgeSettings || globalSystemBadgeSettings, globalSystemBadgeSettings),
      customBadges: normalizeCustomBadges(p.customBadges || []),
      cardMessages: normalizeProductCardMessages(p.cardMessages || []),
      youtubePosition: p.youtubePosition || 'description',
      order: typeof p.order === 'number' ? p.order : 9999,
    });
    setIsEditing(true);
    setImageFile(null);
    setGalleryFiles([]);
    setFormTab('temel');
  }, [categories, globalSystemBadgeSettings, productColors]);

  const handleEditProductFromList = React.useCallback((product: Product) => {
    editProduct(product);
    document.getElementById('product-form-section')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, [editProduct]);

  const reorderGalleryImages = React.useCallback((fromIndex: number, toIndex: number) => {
    setFormData(prev => {
      const gallery = [...(prev.gallery || [])];
      if (
        fromIndex === toIndex ||
        fromIndex < 0 ||
        toIndex < 0 ||
        fromIndex >= gallery.length ||
        toIndex >= gallery.length
      ) {
        return prev;
      }

      const [movedImage] = gallery.splice(fromIndex, 1);
      const galleryObjectPositions = [...(prev.galleryObjectPositions || [])];
      const [movedObjectPosition = '50% 50%'] = galleryObjectPositions.splice(fromIndex, 1);
      const galleryObjectPositionsMobile = [...(prev.galleryObjectPositionsMobile || [])];
      const [movedObjectPositionMobile = ''] = galleryObjectPositionsMobile.splice(fromIndex, 1);
      gallery.splice(toIndex, 0, movedImage);
      galleryObjectPositions.splice(toIndex, 0, movedObjectPosition);
      galleryObjectPositionsMobile.splice(toIndex, 0, movedObjectPositionMobile);
      return { ...prev, gallery, galleryObjectPositions, galleryObjectPositionsMobile };
    });
  }, []);

  const moveGalleryImage = React.useCallback((idx: number, direction: 'up' | 'down') => {
    reorderGalleryImages(idx, direction === 'up' ? idx - 1 : idx + 1);
  }, [reorderGalleryImages]);

  const handleGalleryDragStart = React.useCallback((event: React.DragEvent, idx: number) => {
    event.dataTransfer.effectAllowed = 'move';
    event.dataTransfer.setData('text/plain', idx.toString());
    setDraggedGalleryIdx(idx);
  }, []);

  const handleGalleryDragOver = React.useCallback((event: React.DragEvent) => {
    event.preventDefault();
    event.dataTransfer.dropEffect = 'move';
  }, []);

  const handleGalleryDrop = React.useCallback((event: React.DragEvent, dropIdx: number) => {
    event.preventDefault();
    const draggedIdx = Number.parseInt(event.dataTransfer.getData('text/plain'), 10);
    if (!Number.isNaN(draggedIdx)) {
      reorderGalleryImages(draggedIdx, dropIdx);
    }
    setDraggedGalleryIdx(null);
  }, [reorderGalleryImages]);

  const removeGalleryImage = React.useCallback((idx: number) => {
    setFormData(prev => ({
      ...prev,
      gallery: (prev.gallery || []).filter((_, imageIdx) => imageIdx !== idx),
      galleryObjectPositions: (prev.galleryObjectPositions || []).filter((_, imageIdx) => imageIdx !== idx),
      galleryObjectPositionsMobile: (prev.galleryObjectPositionsMobile || []).filter((_, imageIdx) => imageIdx !== idx),
    }));
  }, []);

  const updateGalleryObjectPosition = React.useCallback((idx: number, objectPosition: string) => {
    setFormData(prev => {
      const galleryObjectPositions = [...(prev.galleryObjectPositions || [])];
      galleryObjectPositions[idx] = objectPosition;
      return { ...prev, galleryObjectPositions };
    });
  }, []);

  const updateGalleryObjectPositionMobile = React.useCallback((idx: number, objectPosition: string) => {
    setFormData(prev => {
      const galleryObjectPositionsMobile = [...(prev.galleryObjectPositionsMobile || [])];
      galleryObjectPositionsMobile[idx] = objectPosition;
      return { ...prev, galleryObjectPositionsMobile };
    });
  }, []);

  const removePendingGalleryFile = React.useCallback((idx: number) => {
    const objectPositionIdx = (formData.gallery || []).length + idx;
    setGalleryFiles(prev => prev.filter((_, fileIdx) => fileIdx !== idx));
    setFormData(prev => ({
      ...prev,
      galleryObjectPositions: (prev.galleryObjectPositions || []).filter((_, imageIdx) => imageIdx !== objectPositionIdx),
      galleryObjectPositionsMobile: (prev.galleryObjectPositionsMobile || []).filter((_, imageIdx) => imageIdx !== objectPositionIdx),
    }));
  }, [formData.gallery]);

  const clearPendingGalleryFiles = React.useCallback(() => {
    const existingGalleryLength = (formData.gallery || []).length;
    setGalleryFiles([]);
    setFormData(prev => ({
      ...prev,
      galleryObjectPositions: (prev.galleryObjectPositions || []).slice(0, existingGalleryLength),
      galleryObjectPositionsMobile: (prev.galleryObjectPositionsMobile || []).slice(0, existingGalleryLength),
    }));
  }, [formData.gallery]);

  const [replacingGalleryIdx, setReplacingGalleryIdx] = useState<number | null>(null);

  const replaceGalleryImage = React.useCallback(async (idx: number, file: File) => {
    setReplacingGalleryIdx(idx);
    try {
      const productSlug = normalizeProductSlug(formData.seoSlug || formData.name, formData.id);
      const { url, variants } = await uploadResponsiveImageToCloudflareR2(file, PRODUCT_VARIANTS, {
        nameHint: `${productSlug}-galeri-${idx + 1}`,
      });
      setFormData(prev => {
        const gallery = [...(prev.gallery || [])];
        if (idx < 0 || idx >= gallery.length) return prev;
        const oldUrl = gallery[idx];
        gallery[idx] = url;
        // URL-anahtarli varyant map'ini guncelle: eski URL kaydini sil, yenisini ekle.
        const galleryImageVariants = { ...(prev.galleryImageVariants || {}) };
        if (oldUrl) delete galleryImageVariants[oldUrl];
        if (variants.length > 0) galleryImageVariants[url] = variants;
        return { ...prev, gallery, galleryImageVariants };
      });
    } catch (err) {
      showAdminToast('Görsel değiştirilemedi: ' + (err instanceof Error ? err.message : 'Bilinmeyen hata'));
    } finally {
      setReplacingGalleryIdx(null);
    }
  }, []);

  const handleDuplicate = React.useCallback(async (p: Product) => {
    const newId = `${p.id}-kopya-${Date.now()}`;
    const copiedName = `${p.name} (Kopya)`;
    const copyableProduct = { ...p } as Product & { updatedAt?: unknown };
    delete copyableProduct.createdAt;
    delete copyableProduct.updatedAt;
    const copiedCategoryNames = getProductCategoryNames(p);
    const copiedPrimaryCategoryName = getProductPrimaryCategoryName(p);

      const newData = {
        ...copyableProduct,
        id: newId,
        name: copiedName,
        isActive: false,
        categoryId: p.categoryId || null,
        category: copiedPrimaryCategoryName,
        categoryName: copiedPrimaryCategoryName,
        categoryIds: getProductCategoryIds(p),
        categoryNames: copiedCategoryNames,
        searchTerms: buildProductSearchTerms({
          name: copiedName,
          category: copiedPrimaryCategoryName,
          categoryName: copiedPrimaryCategoryName,
          categoryNames: copiedCategoryNames,
          colorName: p.colorName,
          description: p.description,
          seoKeywords: p.seoKeywords,
        }),
      seoSlug: `${normalizeProductSlug(p.seoSlug || copiedName, newId)}-kopya`,
      sku: `${p.sku || p.id}-copy`,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    try {
      await setDoc(doc(db, 'products', newId), newData);
      const localProductData = toLocalProductData(newData);
      const duplicatedProduct = {
        ...localProductData,
        createdAt: createLocalTimestampLike(),
      } as Product;
      const nextProducts = [...products, duplicatedProduct];
      await syncHomepageProductSnapshot(nextProducts);
      showAdminToast(`"${p.name}" kopyalandı. Düzenleyebilirsiniz.`);
    } catch (err: unknown) { showAdminToast('Kopyalanamadı: ' + getErrorMessage(err)); }
  }, [products, syncHomepageProductSnapshot]);

  const handleToggleProductActive = React.useCallback(async (product: Product) => {
    const nextIsActive = product.isActive === false;
    await setDoc(doc(db, 'products', product.id), {
      isActive: nextIsActive,
      searchTerms: buildProductSearchTerms(product),
    }, { merge: true });
    const nextProducts = products.map((item) =>
      item.id === product.id ? { ...item, isActive: nextIsActive } : item
    );
    await syncHomepageProductSnapshot(nextProducts);
  }, [products, syncHomepageProductSnapshot]);

  const resetForm = () => {
    setIsEditing(false);
    setImageFile(null);
    setGalleryFiles([]);
    setFormTab('temel');
    setFormData({
      id: '', name: '', description: '', price: 0, oldPrice: 0, discount: '', imageUrl: '',
      imageVariants: [], imageObjectPosition: '50% 50%', imageObjectPositionMobile: '', category: '', categoryIds: [], categoryNames: [], colorId: '', colorName: '', colorHex: '', gallery: [], galleryObjectPositions: [], galleryObjectPositionsMobile: [], isBestSeller: false, isNewArrival: false, isFeaturedDeal: false,
      youtubeUrl: '', seoTitle: '', seoDescription: '', seoSlug: '', seoImageAlt: '', seoKeywords: '', seoNoIndex: false, sku: '', brand: 'İlen Design', isAvailable: true,
      dimensions: { width: '', depth: '', height: '' },
      isLowStock: false, isActive: true, isPriceDropped: false,
      cardBadgeVisibility: DEFAULT_CARD_BADGE_VISIBILITY,
      systemBadgeSettings: globalSystemBadgeSettings,
      customBadges: [],
      cardMessages: [],
      youtubePosition: 'description', order: 9999
    });
  };

  const selectableProductCategories = React.useMemo(
    () => getSelectableProductCategories(categories),
    [categories]
  );

  const setProductColorFromManagedColor = React.useCallback((colorId: string) => {
    const selectedColor = productColors.find((color) => color.id === colorId);
    setFormData((prev) => ({
      ...prev,
      colorId: selectedColor?.id || '',
      colorName: selectedColor?.name || '',
      colorHex: selectedColor?.hex || '',
    }));
  }, [productColors]);

  const setProductCategoryChecked = React.useCallback((category: ProductCategory, checked: boolean) => {
    setFormData((prev) => {
      const categoryIds = new Set(prev.categoryIds || []);
      const categoryNames = new Set(prev.categoryNames || []);

      if (checked) {
        categoryIds.add(category.id);
        categoryNames.add(category.name);
      } else {
        categoryIds.delete(category.id);
        categoryNames.delete(category.name);
      }

      const nextCategoryNames = checked
        ? Array.from(categoryNames)
        : Array.from(categoryNames).filter(
          (name) => normalizeCategoryNameForCompare(name) !== normalizeCategoryNameForCompare(category.name)
        );
      const removedPrimary = !checked && normalizeCategoryNameForCompare(prev.category) === normalizeCategoryNameForCompare(category.name);
      const selection = resolveProductCategorySelection(
        categories,
        Array.from(categoryIds),
        nextCategoryNames,
        removedPrimary ? '' : prev.category
      );

      return {
        ...prev,
        category: selection.category,
        categoryIds: selection.categoryIds,
        categoryNames: selection.categoryNames,
      };
    });
  }, [categories]);

  const setPrimaryProductCategory = React.useCallback((category: ProductCategory) => {
    setFormData((prev) => {
      const selection = resolveProductCategorySelection(
        categories,
        [...(prev.categoryIds || []), category.id],
        [...(prev.categoryNames || []), category.name],
        category.name
      );

      return {
        ...prev,
        category: selection.category,
        categoryIds: selection.categoryIds,
        categoryNames: selection.categoryNames,
      };
    });
  }, [categories]);

  const getEnabledSystemBadgePlacement = (badgeKey: ProductSystemBadgeKey, target: BadgeVisibilityTarget) => {
    const placementKey = target === 'card' ? 'cardPlacement' : 'detailPlacement';
    const globalPlacement = globalSystemBadgeSettings[badgeKey]?.[placementKey];
    const defaultPlacement = DEFAULT_SYSTEM_BADGE_SETTINGS[badgeKey]?.[placementKey];
    return globalPlacement && globalPlacement !== 'hidden' ? globalPlacement : defaultPlacement;
  };

  const getEnabledCustomBadgeCardPlacement = (badge: ProductCustomBadge): ProductCustomBadgeCardPlacement =>
    badge.cardPlacement && badge.cardPlacement !== 'hidden' ? badge.cardPlacement : 'info-under-title';

  const getEnabledCustomBadgeDetailPlacement = (badge: ProductCustomBadge): ProductCustomBadgeDetailPlacement =>
    badge.detailPlacement && badge.detailPlacement !== 'hidden' ? badge.detailPlacement : 'title-under';

  const setSystemBadgeVisibility = (
    badgeKey: ProductSystemBadgeKey,
    target: BadgeVisibilityTarget,
    checked: boolean
  ) => {
    setFormData(prev => {
      const currentSettings = getProductSystemBadgeSettings(prev, badgeKey);
      const nextSettings = {
        ...currentSettings,
        ...(target === 'card'
          ? { cardPlacement: checked ? getEnabledSystemBadgePlacement(badgeKey, 'card') : 'hidden' }
          : { detailPlacement: checked ? getEnabledSystemBadgePlacement(badgeKey, 'detail') : 'hidden' }),
      };
      const flagKey = SYSTEM_BADGE_FORM_FLAGS[badgeKey];
      const nextFormData: typeof prev = {
        ...prev,
        systemBadgeSettings: {
          ...normalizeSystemBadgeSettings(prev.systemBadgeSettings),
          [badgeKey]: nextSettings,
        },
        cardBadgeVisibility: target === 'card'
          ? {
              ...DEFAULT_CARD_BADGE_VISIBILITY,
              ...(prev.cardBadgeVisibility || {}),
              [badgeKey]: checked,
            }
          : prev.cardBadgeVisibility,
      };

      if (flagKey) {
        nextFormData[flagKey] = checked
          ? true
          : nextSettings.cardPlacement !== 'hidden' || nextSettings.detailPlacement !== 'hidden'
            ? prev[flagKey] ?? false
            : false;
      }

      return nextFormData;
    });
  };

  const setManagedBadgeVisibility = (
    sourceBadge: ProductCustomBadge,
    target: BadgeVisibilityTarget,
    checked: boolean
  ) => {
    setFormData(prev => {
      const currentBadges = prev.customBadges || [];
      const sourceKey = getCustomBadgeLibraryKey(sourceBadge);
      const existingBadge = currentBadges.find((badge) => getCustomBadgeLibraryKey(badge) === sourceKey);
      const nextCardPlacement = checked ? getEnabledCustomBadgeCardPlacement(sourceBadge) : 'hidden';
      const nextDetailPlacement = checked ? getEnabledCustomBadgeDetailPlacement(sourceBadge) : 'hidden';

      if (existingBadge) {
        const nextBadge = createCustomBadge({
          ...existingBadge,
          ...sourceBadge,
          id: existingBadge.id || sourceBadge.id,
          cardPlacement: target === 'card' ? nextCardPlacement : existingBadge.cardPlacement || 'hidden',
          detailPlacement: target === 'detail' ? nextDetailPlacement : existingBadge.detailPlacement || 'hidden',
        });
        const shouldKeepBadge = nextBadge.cardPlacement !== 'hidden' || nextBadge.detailPlacement !== 'hidden';

        return {
          ...prev,
          customBadges: shouldKeepBadge
            ? currentBadges.map((badge) =>
                getCustomBadgeLibraryKey(badge) === sourceKey ? nextBadge : badge
              )
            : currentBadges.filter((badge) => getCustomBadgeLibraryKey(badge) !== sourceKey),
        };
      }

      if (!checked) return prev;

      return {
        ...prev,
        customBadges: [
          ...currentBadges,
          createCustomBadge({
            ...sourceBadge,
            cardPlacement: target === 'card' ? getEnabledCustomBadgeCardPlacement(sourceBadge) : 'hidden',
            detailPlacement: target === 'detail' ? getEnabledCustomBadgeDetailPlacement(sourceBadge) : 'hidden',
          }),
        ],
      };
    });
  };

  const setProductCardMessageVisibility = (
    sourceMessage: ProductCardMessage,
    checked: boolean
  ) => {
    setFormData(prev => {
      const currentMessages = normalizeProductCardMessages(prev.cardMessages || []);
      const sourceKey = getProductCardMessageKey(sourceMessage);
      const hasMessage = currentMessages.some((item) => getProductCardMessageKey(item) === sourceKey);

      if (checked && !hasMessage) {
        return {
          ...prev,
          cardMessages: normalizeProductCardMessages([...currentMessages, sourceMessage]),
        };
      }

      if (!checked && hasMessage) {
        return {
          ...prev,
          cardMessages: currentMessages.filter((item) => getProductCardMessageKey(item) !== sourceKey),
        };
      }

      return prev;
    });
  };

  const handleAddCategory = React.useCallback(async (e: React.FormEvent) => {
    e.preventDefault();
    const categoryName = newCategoryName.trim();
    if (!categoryName) return;
    const normalizedCategoryName = normalizeCategoryNameForCompare(categoryName);
    if (RESERVED_PRODUCT_FILTER_CATEGORY_NAMES.has(normalizedCategoryName)) {
      showAdminToast('Bu isim ürün filtreleri tarafından kullanılıyor. Lütfen farklı bir kategori adı girin.');
      return;
    }
    if (categories.some((category) => normalizeCategoryNameForCompare(category.name) === normalizedCategoryName)) {
      showAdminToast('Bu kategori zaten var.');
      return;
    }
    try {
      const order = getNextCategoryOrder(categories);
      const categoryRef = await addDoc(collection(db, 'categories'), { name: categoryName, order });
      const nextCategories = [...categories, { id: categoryRef.id, name: categoryName, order }];
      invalidateCategoryCache();
      setCategories(nextCategories);
      syncPublicCategoryNavigation(nextCategories);
      setNewCategoryName('');
      loadCategories();
    } catch (err: unknown) {
      showAdminToast("Kategori eklenemedi: " + getErrorMessage(err));
    }
  }, [categories, loadCategories, newCategoryName, syncPublicCategoryNavigation]);

  // Kategori meta description'i (Google arama sonucu aciklamasi) kaydeder.
  // handleAddColor/handleAddCategory kalibi: Firestore'a yaz (merge) -> local
  // state guncelle -> yeniden cek. Public sayfaya yansimasi icin snapshot
  // tazelenip yeni build/deploy gerekir (admin "Canliya Yayinla").
  const handleUpdateCategory = React.useCallback(async (
    categoryId: string,
    patch: { seoTitle?: string; description?: string; seoFaqs?: ProductCategoryFaq[] }
  ) => {
    const target = categories.find((category) => category.id === categoryId);
    if (!target) return;

    // Yalnizca verilen alanlari guncelle (kismi patch). seoTitle ve description
    // ayni formda birlikte kaydedilir; biri verilmezse mevcut deger korunur.
    const nextSeoTitle = patch.seoTitle !== undefined ? patch.seoTitle.trim() : (target.seoTitle ?? '');
    const nextDescription = patch.description !== undefined ? patch.description.trim() : (target.description ?? '');
    // SSS: form bos soru/cevaplari zaten elemis halde gonderir; burada da
    // savunmaci olarak temizleriz (ikisi de dolu olanlar kalir).
    const nextFaqs =
      patch.seoFaqs !== undefined
        ? patch.seoFaqs
            .map((faq) => ({ question: (faq.question ?? '').trim(), answer: (faq.answer ?? '').trim() }))
            .filter((faq) => faq.question && faq.answer)
        : (target.seoFaqs ?? []);
    try {
      await setDoc(
        doc(db, 'categories', categoryId),
        { seoTitle: nextSeoTitle, description: nextDescription, seoFaqs: nextFaqs },
        { merge: true }
      );
      setCategories((items) =>
        items.map((category) =>
          category.id === categoryId
            ? { ...category, seoTitle: nextSeoTitle, description: nextDescription, seoFaqs: nextFaqs }
            : category
        )
      );
      invalidateCategoryCache();
      showAdminToast('Kategori SEO bilgileri kaydedildi. Yayına yansıması için "Canlıya Yayınla" gerekir.');
      loadCategories();
    } catch (err: unknown) {
      showAdminToast('Kategori güncellenemedi: ' + getErrorMessage(err));
    }
  }, [categories, loadCategories]);

  // Kategori adini degistirir VE eski ada bagli tum urunleri yeni ada baglar.
  // Urunler kategoriyi denormalize string olarak tutar (category / categoryName /
  // categoryNames); kategori doc id'si sabit kaldigi icin id-bazli referanslar
  // korunur ama bu string alanlarin yeniden yazilmasi gerekir. Hem Firestore
  // (batch) hem local state + snapshot + navbar guncellenir.
  const handleRenameCategory = React.useCallback(async (categoryId: string, rawName: string) => {
    const target = categories.find((category) => category.id === categoryId);
    if (!target) return;

    const nextName = rawName.trim();
    if (!nextName) {
      showAdminToast('Kategori adı boş olamaz.');
      return;
    }
    if (nextName === target.name) return;

    const nextNameLower = normalizeCategoryNameForCompare(nextName);
    if (RESERVED_PRODUCT_FILTER_CATEGORY_NAMES.has(nextNameLower)) {
      showAdminToast('Bu isim ürün filtreleri tarafından kullanılıyor. Lütfen farklı bir kategori adı girin.');
      return;
    }
    if (
      categories.some(
        (category) => category.id !== categoryId && normalizeCategoryNameForCompare(category.name) === nextNameLower
      )
    ) {
      showAdminToast('Bu kategori adı zaten kullanılıyor.');
      return;
    }

    const oldNameLower = normalizeCategoryNameForCompare(target.name);
    // Bu kategoriye (id veya eski ada gore) bagli urunler.
    const productsToUpdate = products.filter(
      (product) =>
        getProductCategoryIds(product).includes(categoryId) ||
        productBelongsToCategory(product, target.name)
    );

    // Bir urunun kategori string alanlarinda eski adi yenisiyle degistir.
    const renameProductCategory = (product: Product) => {
      const replaceName = (name: string) =>
        normalizeCategoryNameForCompare(name) === oldNameLower ? nextName : name;
      const nextCategoryNames = uniqueAdminStrings(getProductCategoryNames(product).map(replaceName));
      const nextPrimaryName = replaceName(getProductPrimaryCategoryName(product));
      // Kategori listesinde adi degismis hali (resolve dogru id/ad eslemesi yapsin).
      const renamedCategories = categories.map((category) =>
        category.id === categoryId ? { ...category, name: nextName } : category
      );
      const categorySelection = resolveProductCategorySelection(
        renamedCategories,
        getProductCategoryIds(product),
        nextCategoryNames,
        nextPrimaryName
      );
      return {
        ...product,
        categoryId: categorySelection.categoryId || undefined,
        category: categorySelection.category,
        categoryName: categorySelection.category,
        categoryIds: categorySelection.categoryIds,
        categoryNames: categorySelection.categoryNames,
        searchTerms: buildProductSearchTerms({
          ...product,
          category: categorySelection.category,
          categoryName: categorySelection.category,
          categoryNames: categorySelection.categoryNames,
          colorName: product.colorName,
          seoKeywords: product.seoKeywords,
          description: product.description,
        }),
      };
    };

    try {
      const batch = writeBatch(db);
      batch.set(doc(db, 'categories', categoryId), { name: nextName }, { merge: true });

      const updatedById = new Map<string, Product>();
      productsToUpdate.forEach((product) => {
        const updated = renameProductCategory(product);
        updatedById.set(product.id, updated);
        batch.update(doc(db, 'products', product.id), {
          categoryId: updated.categoryId ?? null,
          category: updated.category,
          categoryName: updated.categoryName,
          categoryIds: updated.categoryIds,
          categoryNames: updated.categoryNames,
          searchTerms: updated.searchTerms,
        });
      });

      await batch.commit();

      invalidateCategoryCache();
      const nextCategories = categories.map((category) =>
        category.id === categoryId ? { ...category, name: nextName } : category
      );
      setCategories(nextCategories);
      syncPublicCategoryNavigation(nextCategories);

      if (updatedById.size > 0) {
        const nextProducts = products.map((product) => updatedById.get(product.id) || product);
        await syncHomepageProductSnapshot(nextProducts);
      }

      showAdminToast(
        updatedById.size > 0
          ? `Kategori adı güncellendi; ${updatedById.size} ürün yeni ada bağlandı. Yayına yansıması için "Canlıya Yayınla" gerekir.`
          : 'Kategori adı güncellendi. Yayına yansıması için "Canlıya Yayınla" gerekir.'
      );
      loadCategories();
    } catch (err: unknown) {
      showAdminToast('Kategori adı güncellenemedi: ' + getErrorMessage(err));
    }
  }, [categories, loadCategories, products, syncHomepageProductSnapshot, syncPublicCategoryNavigation]);

  const handleMoveCategory = React.useCallback(async (index: number, direction: 'up' | 'down') => {
    if ((direction === 'up' && index === 0) || (direction === 'down' && index === categories.length - 1)) return;
    const swapIndex = direction === 'up' ? index - 1 : index + 1;
    try {
      const normalized = [...categories];
      const batch = writeBatch(db);
      for (let i = 0; i < normalized.length; i++) {
        if (normalized[i].order !== i) {
          batch.set(doc(db, 'categories', normalized[i].id), { order: i }, { merge: true });
          normalized[i] = { ...normalized[i], order: i };
        }
      }
      const orderA = swapIndex;
      const orderB = index;
      batch.set(doc(db, 'categories', normalized[index].id), { order: orderA }, { merge: true });
      batch.set(doc(db, 'categories', normalized[swapIndex].id), { order: orderB }, { merge: true });
      await batch.commit();
      const nextCategories = normalized
        .map((category, categoryIndex) => {
          if (categoryIndex === index) return { ...category, order: orderA };
          if (categoryIndex === swapIndex) return { ...category, order: orderB };
          return category;
        })
        .sort((a, b) => a.order - b.order);
      invalidateCategoryCache();
      setCategories(nextCategories);
      syncPublicCategoryNavigation(nextCategories);
      loadCategories();
    } catch (err: unknown) {
      showAdminToast('Sıralama güncellenemedi: ' + getErrorMessage(err));
    }
  }, [categories, loadCategories, syncPublicCategoryNavigation]);

  const handleAddColor = React.useCallback(async (e: React.FormEvent) => {
    e.preventDefault();
    const colorName = normalizeProductColorName(newColorName);
    const colorHex = normalizeProductColorHex(newColorHex);
    if (!colorName || !colorHex) {
      showAdminToast('Renk adı ve geçerli HEX kodu girin. Örn: Ceviz / #8B5E34');
      return;
    }

    const normalizedColorName = normalizeCategoryNameForCompare(colorName);
    if (productColors.some((color) => normalizeCategoryNameForCompare(color.name) === normalizedColorName)) {
      showAdminToast('Bu renk adı zaten var.');
      return;
    }

    try {
      const order = getNextColorOrder(productColors);
      const colorRef = await addDoc(collection(db, 'productColors'), {
        name: colorName,
        hex: colorHex,
        order,
        isActive: true,
      });
      const nextColors = [...productColors, { id: colorRef.id, name: colorName, hex: colorHex, order, isActive: true }];
      nextColors.sort((a, b) => a.order - b.order);
      setProductColors(nextColors);
      setNewColorName('');
      setNewColorHex('#D4AF37');
      loadProductColors();
    } catch (err: unknown) {
      showAdminToast('Renk eklenemedi: ' + getErrorMessage(err));
    }
  }, [loadProductColors, newColorHex, newColorName, productColors]);

  const handleMoveColor = React.useCallback(async (index: number, direction: 'up' | 'down') => {
    if ((direction === 'up' && index === 0) || (direction === 'down' && index === productColors.length - 1)) return;
    const swapIndex = direction === 'up' ? index - 1 : index + 1;
    try {
      const nextColors = [...productColors];
      const batch = writeBatch(db);
      const currentColor = nextColors[index];
      const swapColor = nextColors[swapIndex];
      nextColors[index] = { ...swapColor, order: index };
      nextColors[swapIndex] = { ...currentColor, order: swapIndex };
      batch.set(doc(db, 'productColors', currentColor.id), { order: swapIndex }, { merge: true });
      batch.set(doc(db, 'productColors', swapColor.id), { order: index }, { merge: true });
      await batch.commit();
      setProductColors(nextColors);
      loadProductColors();
    } catch (err: unknown) {
      showAdminToast('Renk sıralaması güncellenemedi: ' + getErrorMessage(err));
    }
  }, [loadProductColors, productColors]);

  const handleDeleteColor = React.useCallback(async (color: ProductColor) => {
    if (!confirm(`"${color.name}" rengini silmek istiyor musunuz?`)) return;
    try {
      await deleteDoc(doc(db, 'productColors', color.id));
      setProductColors((items) => items.filter((item) => item.id !== color.id).map((item, index) => ({ ...item, order: index })));
      if (formData.colorId === color.id) {
        setFormData((prev) => ({ ...prev, colorId: '', colorName: color.name, colorHex: color.hex }));
      }
      loadProductColors();
    } catch (err: unknown) {
      showAdminToast('Renk silinemedi: ' + getErrorMessage(err));
    }
  }, [formData.colorId, loadProductColors]);

  const handleDeleteCategory = React.useCallback(async (category: ProductCategory) => {
    if (confirm(`"${category.name}" kategorisini silmek istiyor musunuz?`)) {
      try {
        const batch = writeBatch(db);
        const categoryNameLower = normalizeCategoryNameForCompare(category.name);
        const remainingCategories = categories.filter((item) => item.id !== category.id);
        
        const productsToUpdate = products.filter(p => 
          getProductCategoryIds(p).includes(category.id) ||
          productBelongsToCategory(p, category.name)
        );
        
        productsToUpdate.forEach(p => {
          const primaryCategoryName = getProductPrimaryCategoryName(p);
          const nextCategoryNames = getProductCategoryNames(p).filter(
            (name) => normalizeCategoryNameForCompare(name) !== categoryNameLower
          );
          const nextCategoryIds = getProductCategoryIds(p).filter((id) => id !== category.id);
          const nextPrimaryCategoryName =
            normalizeCategoryNameForCompare(primaryCategoryName) === categoryNameLower
              ? nextCategoryNames[0] || ''
              : primaryCategoryName;
          const categorySelection = resolveProductCategorySelection(
            remainingCategories,
            nextCategoryIds,
            nextCategoryNames,
            nextPrimaryCategoryName
          );
          const updatedProduct = {
            ...p,
            categoryId: categorySelection.categoryId || undefined,
            category: categorySelection.category,
            categoryName: categorySelection.category,
            categoryIds: categorySelection.categoryIds,
            categoryNames: categorySelection.categoryNames,
          };
          batch.update(doc(db, 'products', p.id), {
            categoryId: categorySelection.categoryId,
            category: categorySelection.category,
            categoryName: categorySelection.category,
            categoryIds: categorySelection.categoryIds,
            categoryNames: categorySelection.categoryNames,
            searchTerms: buildProductSearchTerms({
              ...updatedProduct,
              seoKeywords: p.seoKeywords,
              description: p.description
            })
          });
        });
        
        await deleteDoc(doc(db, 'categories', category.id));
        await batch.commit();
        
        invalidateCategoryCache();
        const nextCategories = categories
          .filter((item) => item.id !== category.id)
          .map((item, index) => ({ ...item, order: index }));
        setCategories(nextCategories);
        syncPublicCategoryNavigation(nextCategories);
        loadCategories();
        
        if (productsToUpdate.length > 0) {
          const nextProducts = products.map(p => {
            if (productsToUpdate.some(up => up.id === p.id)) {
              const primaryCategoryName = getProductPrimaryCategoryName(p);
              const nextCategoryNames = getProductCategoryNames(p).filter(
                (name) => normalizeCategoryNameForCompare(name) !== categoryNameLower
              );
              const nextCategoryIds = getProductCategoryIds(p).filter((id) => id !== category.id);
              const nextPrimaryCategoryName =
                normalizeCategoryNameForCompare(primaryCategoryName) === categoryNameLower
                  ? nextCategoryNames[0] || ''
                  : primaryCategoryName;
              const categorySelection = resolveProductCategorySelection(
                remainingCategories,
                nextCategoryIds,
                nextCategoryNames,
                nextPrimaryCategoryName
              );
              return {
                ...p,
                categoryId: categorySelection.categoryId || undefined,
                category: categorySelection.category,
                categoryName: categorySelection.category,
                categoryIds: categorySelection.categoryIds,
                categoryNames: categorySelection.categoryNames,
                searchTerms: buildProductSearchTerms({
                  ...p,
                  category: categorySelection.category,
                  categoryName: categorySelection.category,
                  categoryNames: categorySelection.categoryNames,
                  seoKeywords: p.seoKeywords,
                  description: p.description
                })
              };
            }
            return p;
          });
          await syncHomepageProductSnapshot(nextProducts);
        }
      } catch (err: unknown) {
        showAdminToast('Silinemedi: ' + getErrorMessage(err));
      }
    }
  }, [categories, loadCategories, products, syncHomepageProductSnapshot, syncPublicCategoryNavigation]);

  return (
    <div className="mb-6 bg-white rounded-xl shadow-sm border border-stone-100 overflow-hidden">
      <button
        onClick={() => toggleSection('products')}
        className="w-full flex items-center justify-between p-6 bg-stone-50 hover:bg-stone-100 transition-colors"
      >
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#0a261d]/10 flex items-center justify-center shrink-0">
            <Plus className="w-5 h-5 text-[#0a261d]" />
          </div>
          <div className="text-left">
            <h2 className="text-xl font-bold text-stone-900">Ürün Yönetimi</h2>
            <p className="text-sm text-stone-500 font-normal">Ürün ekleyin, düzenleyin, aktif/pasif yapın ve filtreleyin</p>
          </div>
        </div>
        <div className="flex items-center gap-3 shrink-0 ml-4">
          <span className="bg-[#0a261d]/10 text-[#0a261d] text-xs font-bold px-2.5 py-1 rounded-full">
            {products.length} ürün
          </span>
          {openSections.products ? <ChevronUp className="w-5 h-5 text-stone-500" /> : <ChevronDown className="w-5 h-5 text-stone-500" />}
        </div>
      </button>

      {openSections.products && (
        <div className="p-6 border-t border-stone-100" id="product-form-section">

          {/* İstatistik Satırı */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6">
            {[
              { label: 'Toplam', value: products.length, cardClassName: 'bg-stone-50 border-stone-100', valueClassName: 'text-stone-700', labelClassName: 'text-stone-500' },
              { label: 'Aktif', value: products.filter(p => p.isActive !== false).length, cardClassName: 'bg-emerald-50 border-emerald-100', valueClassName: 'text-emerald-700', labelClassName: 'text-emerald-600' },
              { label: 'Pasif', value: products.filter(p => p.isActive === false).length, cardClassName: 'bg-red-50 border-red-100', valueClassName: 'text-red-700', labelClassName: 'text-red-500' },
              { label: 'İndirimli', value: products.filter(p => p.oldPrice && p.oldPrice > p.price).length, cardClassName: 'bg-[#FFF8E1] border-[#D4AF37]/20', valueClassName: 'text-[#6B4E00]', labelClassName: 'text-[#8A6A12]' },
            ].map(stat => (
              <div key={stat.label} className={`rounded-xl border p-3 text-center ${stat.cardClassName}`}>
                <p className={`text-2xl font-bold ${stat.valueClassName}`}>{stat.value}</p>
                <p className={`text-xs font-medium uppercase tracking-wider ${stat.labelClassName}`}>{stat.label}</p>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 xl:grid-cols-5 gap-6">

            {/* FORM - Sol sütun */}
            <div className="xl:col-span-2 space-y-4">
              {/* Form Başlık */}
              <div className="bg-white rounded-xl border border-stone-200 overflow-hidden shadow-sm">
                <div className="flex items-center justify-between px-5 py-4 border-b border-stone-100 bg-stone-50">
                  <div>
                    <h3 className="font-bold text-stone-900">{isEditing ? 'Ürünü Düzenle' : 'Yeni Ürün Ekle'}</h3>
                    {isEditing && formData.id && (
                      <p className="text-[11px] text-stone-400 font-mono mt-0.5">ID: {formData.id}</p>
                    )}
                  </div>
                  {isEditing ? (
                    <button type="button" onClick={resetForm} className="flex items-center gap-1.5 text-xs font-bold bg-[#0a261d] text-white px-3 py-1.5 rounded-lg hover:bg-[#D4AF37] hover:text-[#0a261d] transition-colors">
                      <Plus className="w-3.5 h-3.5" /> Yeni Ekle
                    </button>
                  ) : (
                    <span className="text-xs text-stone-400 bg-stone-100 px-2 py-1 rounded-full">Yeni</span>
                  )}
                </div>

                {/* Form Sekmeleri */}
                <div className="flex border-b border-stone-100">
                  {(['temel', 'gorsel', 'etiket', 'seo'] as const).map(tab => (
                    <button
                      key={tab}
                      type="button"
                      onClick={() => setFormTab(tab)}
                      className={`flex-1 py-2.5 text-xs font-bold uppercase tracking-wider transition-colors ${formTab === tab ? 'text-[#0a261d] border-b-2 border-[#0a261d] bg-white' : 'text-stone-400 hover:text-stone-700 bg-stone-50'}`}
                    >
                      {tab === 'temel' && 'Temel'}
                      {tab === 'gorsel' && 'Görsel'}
                      {tab === 'etiket' && 'Rozet'}
                      {tab === 'seo' && 'SEO'}
                    </button>
                  ))}
                </div>

                <form onSubmit={handleSave}>
                  <div className="p-5 space-y-4">

                    {/* SEKMİ: TEMEL */}
                    {formTab === 'temel' && (
                      <>
                        <div>
                          <label className="block text-xs font-semibold text-stone-600 uppercase tracking-wider mb-1.5">Ürün Adı <span className="text-red-500">*</span></label>
                          <input
                            required
                            type="text"
                            value={formData.name}
                            onChange={e => {
                              const name = e.target.value;
                              const autoId = slugifySeo(name, 'urun').slice(0, 50);
                              const shouldAutoSeoSlug = !isEditing && (!formData.seoSlug || formData.seoSlug === formData.id);
                              const nextSeoSlug = shouldAutoSeoSlug ? autoId : (formData.seoSlug ?? '');
                              const previousAutoAlt = formData.name ? `${formData.name} - İlen Design` : '';
                              const shouldAutoImageAlt = !formData.seoImageAlt || formData.seoImageAlt === previousAutoAlt;
                              setFormData({
                                ...formData,
                                name,
                                id: isEditing ? formData.id : nextSeoSlug.slice(0, 50),
                                seoSlug: nextSeoSlug,
                                seoImageAlt: shouldAutoImageAlt ? `${name} - İlen Design` : formData.seoImageAlt,
                              });
                            }}
                            placeholder="Ürün adını girin"
                            className="w-full border border-stone-200 px-3 py-2.5 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#0a261d]/20 focus:border-[#0a261d] transition"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-semibold text-stone-600 uppercase tracking-wider mb-1.5">Açıklama <span className="text-red-500">*</span></label>
                          <textarea
                            required
                            value={formData.description}
                            onChange={e => setFormData({ ...formData, description: e.target.value })}
                            placeholder="Ürün açıklaması..."
                            className="w-full border border-stone-200 px-3 py-2.5 rounded-lg text-sm h-24 resize-none focus:outline-none focus:ring-2 focus:ring-[#0a261d]/20 focus:border-[#0a261d] transition"
                          />
                        </div>
                        <div className="grid grid-cols-2 gap-3">
                          <div>
                            <label className="block text-xs font-semibold text-stone-600 uppercase tracking-wider mb-1.5">Fiyat (TL) <span className="text-red-500">*</span></label>
                            <input
                              required
                              type="number"
                              min="0"
                              value={formData.price || ''}
                              onChange={e => {
                                const newPrice = Number(e.target.value);
                                const discount = formData.oldPrice && newPrice && formData.oldPrice > newPrice
                                  ? `%${Math.round(((formData.oldPrice - newPrice) / formData.oldPrice) * 100)}`
                                  : '';
                                setFormData({ ...formData, price: newPrice, discount });
                              }}
                              placeholder="0"
                              className="w-full border border-stone-200 px-3 py-2.5 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#0a261d]/20 focus:border-[#0a261d] transition"
                            />
                          </div>
                          <div>
                            <label className="block text-xs font-semibold text-stone-600 uppercase tracking-wider mb-1.5">
                              Eski Fiyat
                              {formData.discount && <span className="ml-1.5 text-red-500 font-bold normal-case">{formData.discount}</span>}
                            </label>
                            <input
                              type="number"
                              min="0"
                              value={formData.oldPrice || ''}
                              onChange={e => {
                                const oldPrice = Number(e.target.value);
                                const discount = oldPrice && formData.price && oldPrice > formData.price
                                  ? `%${Math.round(((oldPrice - formData.price) / oldPrice) * 100)}`
                                  : '';
                                setFormData({ ...formData, oldPrice, discount });
                              }}
                              placeholder="Yoksa boş bırakın"
                              className="w-full border border-stone-200 px-3 py-2.5 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#0a261d]/20 focus:border-[#0a261d] transition"
                            />
                          </div>
                        </div>
                        <div className="rounded-xl border border-stone-100 bg-stone-50/70 p-3">
                          <div>
                            <label className="block text-xs font-semibold text-stone-600 uppercase tracking-wider mb-1.5">Hazır Renklerden Seç</label>
                            <div className="flex items-center gap-2">
                              {formData.colorHex && (
                                <span
                                  className="h-9 w-9 shrink-0 rounded-lg border border-stone-200 shadow-[inset_0_0_0_1px_rgba(255,255,255,0.35)]"
                                  style={{ backgroundColor: formData.colorHex }}
                                  aria-hidden="true"
                                />
                              )}
                              <select
                                value={formData.colorId || ''}
                                onChange={e => setProductColorFromManagedColor(e.target.value)}
                                className="min-w-0 flex-1 rounded-lg border border-stone-200 bg-white px-3 py-2.5 text-sm transition focus:border-[#0a261d] focus:outline-none focus:ring-2 focus:ring-[#0a261d]/20"
                              >
                                <option value="">Renk yok</option>
                                {productColors.map((color) => (
                                  <option key={color.id} value={color.id}>
                                    {color.name} ({color.hex})
                                  </option>
                                ))}
                              </select>
                            </div>
                          </div>
                          <p className="mt-2 text-[11px] leading-relaxed text-stone-400">
                            Boş bırakılabilir. Yalnızca aşağıdaki Renk Yönetimi listesinde tanımlı renklerden seçilebilir. Yeni bir renk eklemek için Renk Yönetimi bölümünü kullanın.
                          </p>
                        </div>
                        <div className="grid grid-cols-1 gap-3 md:grid-cols-[minmax(0,1fr)_12rem]">
                          <div>
                            <label className="block text-xs font-semibold text-stone-600 uppercase tracking-wider mb-1.5">Kategoriler <span className="text-red-500">*</span></label>
                            <div className="max-h-48 overflow-y-auto rounded-xl border border-stone-200 bg-white p-2">
                              {selectableProductCategories.map((category) => {
                                const isSelected =
                                  (formData.categoryIds || []).includes(category.id) ||
                                  (formData.categoryNames || []).some((name) => normalizeCategoryNameForCompare(name) === normalizeCategoryNameForCompare(category.name)) ||
                                  normalizeCategoryNameForCompare(formData.category) === normalizeCategoryNameForCompare(category.name);
                                const isPrimary = normalizeCategoryNameForCompare(formData.category) === normalizeCategoryNameForCompare(category.name);

                                return (
                                  <div key={category.id} className="flex items-center gap-2 rounded-lg px-2 py-1.5 hover:bg-stone-50">
                                    <label className="flex min-w-0 flex-1 cursor-pointer items-center gap-2">
                                      <input
                                        type="checkbox"
                                        checked={isSelected}
                                        onChange={(event) => setProductCategoryChecked(category, event.target.checked)}
                                        className="h-4 w-4 shrink-0 rounded accent-[#0a261d]"
                                      />
                                      <span className="min-w-0 truncate text-sm font-medium text-stone-700">{category.name}</span>
                                    </label>
                                    <label className={`flex shrink-0 cursor-pointer items-center gap-1.5 rounded-full border px-2 py-1 text-[10px] font-bold uppercase tracking-[0.08em] transition-colors ${
                                      isPrimary
                                        ? 'border-[#D4AF37]/70 bg-[#D4AF37]/15 text-[#0a261d]'
                                        : isSelected
                                          ? 'border-stone-200 text-stone-500 hover:border-[#D4AF37]/50 hover:text-[#0a261d]'
                                          : 'cursor-not-allowed border-stone-100 text-stone-300'
                                    }`}>
                                      <input
                                        type="radio"
                                        name="primary-product-category"
                                        checked={isPrimary}
                                        disabled={!isSelected}
                                        onChange={() => setPrimaryProductCategory(category)}
                                        className="h-3.5 w-3.5 accent-[#D4AF37]"
                                      />
                                      Kart
                                    </label>
                                  </div>
                                );
                              })}
                              {selectableProductCategories.length === 0 && (
                                <p className="px-2 py-3 text-center text-xs font-semibold text-stone-400">Önce kategori ekleyin.</p>
                              )}
                            </div>
                            <p className="mt-1.5 text-[11px] leading-relaxed text-stone-400">
                              Birden fazla kategori seçilebilir. Kart işaretli olan kategori ürün kartında görünür.
                            </p>
                          </div>
                          <div>
                            <label className="block text-xs font-semibold text-stone-600 uppercase tracking-wider mb-1.5">Sıra No</label>
                            <input
                              type="number"
                              step="any"
                              value={formData.order === 9999 ? '' : formData.order}
                              onChange={e => {
                                const raw = e.target.value;
                                if (raw === '') {
                                  setFormData({ ...formData, order: 9999 });
                                  return;
                                }
                                const parsed = Number(raw);
                                if (!Number.isNaN(parsed)) {
                                  setFormData({ ...formData, order: parsed });
                                }
                              }}
                              placeholder="Varsayılan"
                              title="Daha küçük sayı öne gelir. Eksi ve virgüllü (ör. -1, 2.5) değerler kullanılabilir."
                              className="w-full border border-stone-200 px-3 py-2.5 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#0a261d]/20 focus:border-[#0a261d] transition"
                            />
                          </div>
                        </div>
                        <div className="pt-2 border-t border-stone-100 space-y-3">
                          <label className="block text-xs font-semibold text-stone-600 uppercase tracking-wider">Boyutlar (cm)</label>
                          <div className="grid grid-cols-3 gap-2">
                            {PRODUCT_DIMENSION_FIELDS.map(dim => (
                              <div key={dim.key}>
                                <label className="block text-[10px] text-stone-400 mb-1">{dim.label}</label>
                                <input
                                  type="text"
                                  value={formData.dimensions?.[dim.key] || ''}
                                  onChange={e => setFormData({ ...formData, dimensions: { ...(formData.dimensions || {}), [dim.key]: e.target.value } })}
                                  placeholder="-"
                                  className="w-full border border-stone-200 px-2.5 py-2 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#0a261d]/20 focus:border-[#0a261d] transition"
                                />
                              </div>
                            ))}
                          </div>
                        </div>
                        <div className="pt-2 border-t border-stone-100">
                          <label className="block text-xs font-semibold text-stone-600 uppercase tracking-wider mb-1.5">YouTube Video URL</label>
                          <input
                            type="text"
                            value={formData.youtubeUrl || ''}
                            onChange={e => setFormData({ ...formData, youtubeUrl: e.target.value })}
                            placeholder="https://www.youtube.com/watch?v=..."
                            className="w-full border border-stone-200 px-3 py-2.5 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#0a261d]/20 focus:border-[#0a261d] transition"
                          />
                          {formData.youtubeUrl && (
                            <div className="mt-2">
                              <label className="block text-[10px] text-stone-400 mb-1">Video Konumu</label>
                              <select
                                value={formData.youtubePosition || 'description'}
                                onChange={e => setFormData({ ...formData, youtubePosition: e.target.value as 'gallery' | 'description' })}
                                className="w-full border border-stone-200 px-3 py-2 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#0a261d]/20 focus:border-[#0a261d] transition"
                              >
                                <option value="description">Açıklama Altında</option>
                                <option value="gallery">Görsel Galerisinde</option>
                              </select>
                            </div>
                          )}
                        </div>
                        <div className="pt-3 border-t border-stone-100 space-y-2">
                          <label className="block text-xs font-semibold text-stone-600 uppercase tracking-wider">Anasayfa Bölümleri</label>
                          <p className="text-[11px] text-stone-500 leading-relaxed">Bu ürünün anasayfada hangi bölümlerde gösterileceğini seçin.</p>
                          <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                            <label className={`flex cursor-pointer items-center gap-2 rounded-xl border px-3 py-2.5 transition-colors ${
                              formData.isFeaturedDeal ? 'border-[#7A2E1D]/40 bg-[#FFF8F2] text-[#7A2E1D]' : 'border-stone-200 bg-white text-stone-500 hover:border-stone-300'
                            }`}>
                              <input
                                type="checkbox"
                                checked={formData.isFeaturedDeal}
                                onChange={e => setFormData({ ...formData, isFeaturedDeal: e.target.checked })}
                                className="h-4 w-4 shrink-0 rounded accent-[#7A2E1D]"
                              />
                              <span className="text-xs font-semibold">Öne Çıkan Fırsatlar</span>
                            </label>
                            <label className={`flex cursor-pointer items-center gap-2 rounded-xl border px-3 py-2.5 transition-colors ${
                              formData.isBestSeller ? 'border-[#0A3622]/40 bg-[#F2FBF6] text-[#0A3622]' : 'border-stone-200 bg-white text-stone-500 hover:border-stone-300'
                            }`}>
                              <input
                                type="checkbox"
                                checked={formData.isBestSeller}
                                onChange={e => setFormData({ ...formData, isBestSeller: e.target.checked })}
                                className="h-4 w-4 shrink-0 rounded accent-[#0A3622]"
                              />
                              <span className="text-xs font-semibold">En Çok Satanlar</span>
                            </label>
                            <label className={`flex cursor-pointer items-center gap-2 rounded-xl border px-3 py-2.5 transition-colors ${
                              formData.isNewArrival ? 'border-[#8A5A2B]/40 bg-[#FFF8EC] text-[#8A5A2B]' : 'border-stone-200 bg-white text-stone-500 hover:border-stone-300'
                            }`}>
                              <input
                                type="checkbox"
                                checked={formData.isNewArrival}
                                onChange={e => setFormData({ ...formData, isNewArrival: e.target.checked })}
                                className="h-4 w-4 shrink-0 rounded accent-[#8A5A2B]"
                              />
                              <span className="text-xs font-semibold">Yeni Gelenler</span>
                            </label>
                          </div>
                        </div>
                      </>
                    )}

                    {/* SEKMİ: GÖRSEL */}
                    {formTab === 'gorsel' && (
                      <>
                        <div className="rounded-xl border border-stone-200 bg-white p-3">
                          <div className="mb-2 flex items-center justify-between">
                            <label className="block text-xs font-semibold text-stone-600 uppercase tracking-wider">Ana Kapak Görseli</label>
                            {imageFile && (
                              <span className="rounded-full bg-green-500 px-2 py-0.5 text-[10px] font-bold text-white shadow-sm">Yeni</span>
                            )}
                          </div>

                          {(imagePreviewUrl || formData.imageUrl) ? (
                            <div className="flex gap-3">
                              {/* Sol: küçük önizleme + yükle butonu */}
                              <div className="flex w-28 shrink-0 flex-col gap-2">
                                <div className={`relative aspect-[5/6] overflow-hidden rounded-lg border ${imageFile ? 'border-green-400' : 'border-stone-200'}`}>
                                  <img src={imagePreviewUrl || formData.imageUrl} className="h-full w-full object-cover" style={{ objectPosition: formData.imageObjectPosition || '50% 50%' }} alt="Ana kapak önizleme" />
                                  {imageFile && (
                                    <button type="button" onClick={() => setImageFile(null)} aria-label="Yeni seçimi iptal et" className="absolute right-1 top-1 flex h-5 w-5 items-center justify-center rounded-full bg-white/95 text-red-500 shadow hover:bg-red-50">
                                      <X className="h-3 w-3" />
                                    </button>
                                  )}
                                </div>
                                <label className="flex cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-dashed border-stone-300 bg-stone-50 px-2 py-1.5 text-[11px] font-bold text-stone-500 transition-colors hover:border-[#c09d2f] hover:text-[#c09d2f]">
                                  <ImageIcon className="h-3.5 w-3.5" />
                                  Değiştir
                                  <input type="file" accept="image/*" className="hidden" onChange={e => { mainImageCrop.enqueueFiles(e.target.files); e.target.value = ''; }} />
                                </label>
                              </div>

                              {/* Sağ: compact focus picker */}
                              <div className="flex-1 min-w-0">
                                <ImageFocusPicker
                                  imageUrl={imagePreviewUrl || formData.imageUrl}
                                  value={formData.imageObjectPosition || '50% 50%'}
                                  onChange={(imageObjectPosition) => setFormData({ ...formData, imageObjectPosition })}
                                  valueMobile={formData.imageObjectPositionMobile}
                                  onChangeMobile={(imageObjectPositionMobile) => setFormData({ ...formData, imageObjectPositionMobile })}
                                  aspectRatio="5 / 6"
                                  aspectRatioMobile="1 / 1"
                                  label="Kart çerçeve odağı"
                                  compact
                                />
                              </div>
                            </div>
                          ) : (
                            <label className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl border-2 border-dashed border-stone-300 bg-stone-50 px-4 py-6 text-sm text-stone-500 transition-colors hover:border-[#c09d2f] hover:bg-amber-50/30 hover:text-[#c09d2f]">
                              <ImageIcon className="h-4 w-4" />
                              Ana Görsel Seç
                              <input type="file" accept="image/*" className="hidden" onChange={e => { mainImageCrop.enqueueFiles(e.target.files); e.target.value = ''; }} />
                            </label>
                          )}

                          <details className="mt-2 rounded-lg bg-stone-50 px-3 py-1.5 text-[11px] text-stone-500 [&_summary::-webkit-details-marker]:hidden">
                            <summary className="cursor-pointer font-bold text-stone-600 hover:text-[#c09d2f]">Önerilen yükleme ölçüleri</summary>
                            <ul className="mt-2 list-disc space-y-0.5 pl-4 leading-relaxed">
                              <li><span className="font-semibold">Oran:</span> 5:6 dikey — ürün kartı ve detay kapağı bu çerçeveyi kullanır (tablet ve masaüstü).</li>
                              <li><span className="font-semibold">Çözünürlük:</span> en az 1250 × 1500 px, ideal 1600 × 1920 px.</li>
                              <li><span className="font-semibold">Format:</span> JPG / WebP, maks. 2 MB.</li>
                              <li><span className="font-semibold">İpucu:</span> ürünü ortalayın; üst/alt %10 boşluk bırakın (mobilde 1:1'e kırpılır).</li>
                            </ul>
                          </details>
                          {mainImageCrop.modal}
                        </div>

                        <div className="rounded-xl border border-stone-200 bg-white p-3">
                          <div className="mb-2 flex items-center justify-between">
                            <label className="block text-xs font-semibold text-stone-600 uppercase tracking-wider">Galeri Görselleri</label>
                            {formData.gallery && formData.gallery.length > 0 && (
                              <span className="rounded-full bg-stone-100 px-2 py-0.5 text-[10px] font-bold text-stone-500">{formData.gallery.length} görsel</span>
                            )}
                          </div>

                          {formData.gallery && formData.gallery.length > 0 && (
                            <div className="mb-3 space-y-2">
                              {formData.gallery.map((gUrl, idx) => (
                                <div
                                  key={`${gUrl}-${idx}`}
                                  draggable
                                  onDragStart={(event) => handleGalleryDragStart(event, idx)}
                                  onDragOver={handleGalleryDragOver}
                                  onDrop={(event) => handleGalleryDrop(event, idx)}
                                  onDragEnd={() => setDraggedGalleryIdx(null)}
                                  className={`group flex items-stretch gap-3 rounded-lg border bg-stone-50 p-2 transition-all ${
                                    draggedGalleryIdx === idx
                                      ? 'border-[#D4AF37] opacity-60 ring-2 ring-[#D4AF37]/30'
                                      : 'border-stone-200 hover:border-[#D4AF37]/40'
                                  }`}
                                >
                                  {/* Sol: drag tutamağı + sıra no */}
                                  <div className="flex w-7 flex-col items-center justify-center gap-1 cursor-grab active:cursor-grabbing text-stone-400">
                                    <GripVertical className="h-4 w-4" />
                                    <span className="text-[11px] font-bold text-stone-500">{idx + 1}</span>
                                  </div>

                                  {/* Orta: küçük thumbnail + değiştir */}
                                  <label
                                    className={`group/replace relative h-20 w-20 shrink-0 overflow-hidden rounded-md border border-stone-200 bg-white ${replacingGalleryIdx === idx ? 'cursor-wait' : 'cursor-pointer'}`}
                                    title="Görseli değiştir"
                                  >
                                    <img
                                      src={gUrl}
                                      alt={`galeri ${idx + 1}`}
                                      className="h-full w-full object-cover"
                                      style={{ objectPosition: formData.galleryObjectPositions?.[idx] || '50% 50%' }}
                                    />
                                    <div className="absolute inset-0 flex flex-col items-center justify-center gap-1 bg-black/55 text-white opacity-0 transition-opacity group-hover/replace:opacity-100">
                                      <RefreshCw className="h-4 w-4" />
                                      <span className="text-[10px] font-bold">Değiştir</span>
                                    </div>
                                    {replacingGalleryIdx === idx && (
                                      <div className="absolute inset-0 flex items-center justify-center bg-white/80">
                                        <Loader2 className="h-5 w-5 animate-spin text-[#0a261d]" />
                                      </div>
                                    )}
                                    <input
                                      type="file"
                                      accept="image/*"
                                      className="hidden"
                                      disabled={replacingGalleryIdx !== null}
                                      onChange={(e) => {
                                        const file = e.target.files?.[0];
                                        if (file) replaceGalleryImage(idx, file);
                                        e.target.value = '';
                                      }}
                                    />
                                  </label>

                                  {/* Sağ: compact picker */}
                                  <div className="min-w-0 flex-1">
                                    <ImageFocusPicker
                                      imageUrl={gUrl}
                                      value={formData.galleryObjectPositions?.[idx] || '50% 50%'}
                                      onChange={(objectPosition) => updateGalleryObjectPosition(idx, objectPosition)}
                                      valueMobile={formData.galleryObjectPositionsMobile?.[idx]}
                                      onChangeMobile={(objectPosition) => updateGalleryObjectPositionMobile(idx, objectPosition)}
                                      aspectRatio="1 / 1"
                                      label="Odak"
                                      compact
                                    />
                                  </div>

                                  {/* Sağ uç: kontroller */}
                                  <div className="flex flex-col items-center justify-center gap-1">
                                    <button
                                      type="button"
                                      onClick={() => moveGalleryImage(idx, 'up')}
                                      disabled={idx === 0}
                                      aria-label={`${idx + 1}. görseli öne al`}
                                      className="flex h-6 w-6 items-center justify-center rounded-md border border-stone-200 bg-white text-stone-500 transition-colors hover:border-[#D4AF37] hover:text-[#D4AF37] disabled:cursor-not-allowed disabled:opacity-30"
                                    >
                                      <ChevronUp className="h-3 w-3" />
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => moveGalleryImage(idx, 'down')}
                                      disabled={idx === formData.gallery.length - 1}
                                      aria-label={`${idx + 1}. görseli geriye al`}
                                      className="flex h-6 w-6 items-center justify-center rounded-md border border-stone-200 bg-white text-stone-500 transition-colors hover:border-[#D4AF37] hover:text-[#D4AF37] disabled:cursor-not-allowed disabled:opacity-30"
                                    >
                                      <ChevronDown className="h-3 w-3" />
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => removeGalleryImage(idx)}
                                      aria-label={`${idx + 1}. görseli sil`}
                                      className="flex h-6 w-6 items-center justify-center rounded-md border border-red-200 bg-white text-red-500 transition-colors hover:border-red-500 hover:bg-red-50"
                                    >
                                      <X className="h-3 w-3" />
                                    </button>
                                  </div>
                                </div>
                              ))}
                            </div>
                          )}

                          <label className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl border-2 border-dashed border-stone-300 bg-stone-50 px-4 py-2.5 text-sm text-stone-500 transition-colors hover:border-[#c09d2f] hover:bg-amber-50/30 hover:text-[#c09d2f]">
                            <ImageIcon className="h-4 w-4" />
                            Galeri Görseli Ekle (Çoklu)
                            <input type="file" accept="image/*" multiple className="hidden" onChange={e => {
                              galleryCrop.enqueueFiles(e.target.files);
                              e.target.value = '';
                            }} />
                          </label>
                          {galleryCrop.modal}

                          {galleryPreviewUrls.length > 0 && (
                            <div className="mt-3 space-y-2">
                              {galleryPreviewUrls.map((previewUrl, idx) => {
                                const objectPositionIdx = (formData.gallery?.length || 0) + idx;
                                return (
                                  <div key={`${previewUrl}-${idx}`} className="flex items-stretch gap-3 rounded-lg border border-green-200 bg-green-50/70 p-2">
                                    <div className="flex w-7 flex-col items-center justify-center gap-1 text-green-600">
                                      <span className="rounded-full bg-green-600 px-1.5 py-0.5 text-[9px] font-bold text-white">Yeni</span>
                                      <span className="text-[11px] font-bold">{objectPositionIdx + 1}</span>
                                    </div>
                                    <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-md border border-green-300 bg-white">
                                      <img
                                        src={previewUrl}
                                        alt={`yeni galeri ${idx + 1}`}
                                        className="h-full w-full object-cover"
                                        style={{ objectPosition: formData.galleryObjectPositions?.[objectPositionIdx] || '50% 50%' }}
                                      />
                                    </div>
                                    <div className="min-w-0 flex-1">
                                      <ImageFocusPicker
                                        imageUrl={previewUrl}
                                        value={formData.galleryObjectPositions?.[objectPositionIdx] || '50% 50%'}
                                        onChange={(objectPosition) => updateGalleryObjectPosition(objectPositionIdx, objectPosition)}
                                        valueMobile={formData.galleryObjectPositionsMobile?.[objectPositionIdx]}
                                        onChangeMobile={(objectPosition) => updateGalleryObjectPositionMobile(objectPositionIdx, objectPosition)}
                                        aspectRatio="1 / 1"
                                        label="Yeni galeri odağı"
                                        compact
                                      />
                                    </div>
                                    <div className="flex flex-col items-center justify-center">
                                      <button
                                        type="button"
                                        onClick={() => removePendingGalleryFile(idx)}
                                        aria-label={`${idx + 1}. yeni galeri görselini kaldır`}
                                        className="flex h-7 w-7 items-center justify-center rounded-md border border-red-200 bg-white text-red-500 transition-colors hover:border-red-500 hover:bg-red-50"
                                      >
                                        <X className="h-3.5 w-3.5" />
                                      </button>
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          )}

                          <details className="mt-2 rounded-lg bg-stone-50 px-3 py-1.5 text-[11px] text-stone-500 [&_summary::-webkit-details-marker]:hidden">
                            <summary className="cursor-pointer font-bold text-stone-600 hover:text-[#c09d2f]">Önerilen yükleme ölçüleri</summary>
                            <ul className="mt-2 list-disc space-y-0.5 pl-4 leading-relaxed">
                              <li><span className="font-semibold">Oran:</span> 1:1 kare — detay sayfa galerisi kare çerçevede gösterilir.</li>
                              <li><span className="font-semibold">Çözünürlük:</span> en az 1400 × 1400 px, ideal 1800 × 1800 px.</li>
                              <li><span className="font-semibold">Format:</span> JPG / WebP, dosya başı maks. 2 MB.</li>
                              <li><span className="font-semibold">İpucu:</span> aynı arka plan/aydınlatma kullanın; farklı açılar (önden, yandan, detay) ekleyin.</li>
                            </ul>
                          </details>
                          {galleryFiles.length > 0 && (
                            <div className="mt-2 flex items-center justify-between bg-green-50 border border-green-200 rounded-lg px-3 py-2">
                              <span className="text-xs text-green-700 font-medium">{galleryFiles.length} yeni dosya seçildi</span>
                              <button type="button" onClick={clearPendingGalleryFiles} className="text-xs text-red-500 hover:text-red-700">Temizle</button>
                            </div>
                          )}
                        </div>
                      </>
                    )}

                    {/* SEKMİ: ROZET */}
                    {formTab === 'etiket' && (() => {
                      const previewBadges = getAdminProductBadges(formData).filter((badge) =>
                        isProductSystemBadgeVisible(globalSystemBadgeSettings[badge.key])
                      );
                      const cardImageLeftBadges = previewBadges.filter((badge) => badge.settings.cardPlacement === 'image-top-left');
                      const cardImageRightBadges = previewBadges.filter((badge) => badge.settings.cardPlacement === 'image-top-right');
                      const cardUnderTitleBadges = previewBadges.filter((badge) => badge.settings.cardPlacement === 'info-under-title');
                      const cardAbovePriceBadges = previewBadges.filter((badge) => badge.settings.cardPlacement === 'info-above-price');
                      const customBadges: ProductCustomBadge[] = [];
                      const customCardImageLeftBadges = customBadges.filter((badge) => badge.cardPlacement === 'image-top-left');
                      const customCardImageRightBadges = customBadges.filter((badge) => badge.cardPlacement === 'image-top-right');
                      const customCardUnderTitleBadges = customBadges.filter((badge) => badge.cardPlacement === 'info-under-title');
                      const customCardAbovePriceBadges = customBadges.filter((badge) => badge.cardPlacement === 'info-above-price');
                      const managedBadgeOptions: { badge: ProductCustomBadge; isAttached: boolean }[] = [];
                      const productCardMessages = getVisibleProductCardMessages(formData.cardMessages || []);
                      const selectedProductCardMessageIds = new Set(productCardMessages.map(getProductCardMessageKey));
                      const selectableProductCardMessages = getVisibleProductCardMessages(globalProductCardMessages);
                      const previewProductColor = getProductColorDisplay(formData.colorName, formData.colorHex);
                      const renderPreviewCustomBadge = (
                        badge: ProductCustomBadge,
                        options: { compact?: boolean; floating?: boolean } = {}
                      ) => (
                        <span
                          key={badge.id}
                          className="inline-flex max-w-full shrink-0 items-center gap-1 whitespace-nowrap border leading-none"
                          style={getCustomProductBadgeStyle(badge, options)}
                          title={badge.label}
                        >
                          {badge.showDot && (
                            <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-current opacity-70" aria-hidden="true" />
                          )}
                          <span className="min-w-0 truncate">
                            {getCustomProductBadgeText(badge, options.compact)}
                          </span>
                        </span>
                      );
                      const renderPreviewSystemBadge = (
                        badge: AdminProductBadge,
                        options: { compact?: boolean; floating?: boolean } = {}
                      ) => {
                        const BadgeIcon = badge.icon;
                        return (
                          <span
                            key={badge.key}
                            className={`product-badge inline-flex max-w-full shrink-0 items-center whitespace-nowrap border leading-none ${getProductSystemBadgeClassName(badge.key)}`}
                            style={getProductSystemBadgeStyle(badge.key, badge.settings, options)}
                            title={getProductSystemBadgeText(badge.settings, badge.label, badge.shortLabel)}
                          >
                            {badge.settings.showDot && <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-current opacity-70" aria-hidden="true" />}
                            {badge.settings.showIcon !== false && <BadgeIcon className={getProductSystemBadgeIconClassName(badge.key, 'h-3 w-3')} style={getProductSystemBadgeIconStyle(badge.key)} />}
                            <span className="min-w-0 truncate font-semibold tracking-[0.04em]">
                              {getProductSystemBadgeText(badge.settings, badge.label, badge.shortLabel, options.compact)}
                            </span>
                          </span>
                        );
                      };
                      const isSystemBadgeSelected = (badgeKey: ProductSystemBadgeKey, target: BadgeVisibilityTarget) => {
                        const settings = getProductSystemBadgeSettings(formData, badgeKey);
                        const flagKey = SYSTEM_BADGE_FORM_FLAGS[badgeKey];
                        const isBadgeEnabled = flagKey ? Boolean(formData[flagKey]) : true;
                        const placement = target === 'card' ? settings.cardPlacement : settings.detailPlacement;
                        return isBadgeEnabled && placement !== 'hidden';
                      };
                      const isManagedBadgeSelected = (sourceBadge: ProductCustomBadge, target: BadgeVisibilityTarget) => {
                        const sourceKey = getCustomBadgeLibraryKey(sourceBadge);
                        const attachedBadge = (formData.customBadges || []).find((badge) => getCustomBadgeLibraryKey(badge) === sourceKey);
                        if (!attachedBadge) return false;

                        return target === 'card'
                          ? attachedBadge.cardPlacement !== 'hidden'
                          : attachedBadge.detailPlacement !== 'hidden';
                      };
                      const visibleSystemBadgeOptions = CARD_BADGE_VISIBILITY_OPTIONS.filter((item) =>
                        isProductSystemBadgeVisible(globalSystemBadgeSettings[item.key])
                      );
                      const renderSystemBadgeSelector = (target: BadgeVisibilityTarget) => (
                        visibleSystemBadgeOptions.map((item) => {
                          const currentSettings = getProductSystemBadgeSettings(formData, item.key);
                          const Icon = item.icon;
                          return (
                            <label
                              key={`${target}-${item.key}`}
                              className={`flex min-h-10 max-w-full cursor-pointer items-center gap-2 rounded-xl border px-2 py-2 transition-colors ${
                                isSystemBadgeSelected(item.key, target)
                                  ? 'border-[#D4AF37]/45 bg-white text-stone-900'
                                  : 'border-stone-200 bg-stone-50/80 text-stone-500'
                              }`}
                            >
                              <input
                                type="checkbox"
                                checked={isSystemBadgeSelected(item.key, target)}
                                onChange={e => setSystemBadgeVisibility(item.key, target, e.target.checked)}
                                className="h-4 w-4 shrink-0 rounded accent-[#D4AF37]"
                              />
                              <span
                                className={`product-badge inline-flex min-w-0 max-w-full shrink items-center whitespace-nowrap border ${getProductSystemBadgeClassName(item.key)}`}
                                style={getProductSystemBadgeStyle(item.key, currentSettings, { compact: true })}
                                title={getProductSystemBadgeText(currentSettings, item.label, undefined)}
                              >
                                {currentSettings.showDot && <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-current opacity-70" aria-hidden="true" />}
                                {currentSettings.showIcon !== false && <Icon className={getProductSystemBadgeIconClassName(item.key, 'h-3 w-3')} style={getProductSystemBadgeIconStyle(item.key)} />}
                                <span className="whitespace-nowrap font-semibold tracking-[0.04em]">{getProductSystemBadgeText(currentSettings, item.label, undefined, true)}</span>
                              </span>
                            </label>
                          );
                        })
                      );
                      const renderManagedBadgeSelector = (target: BadgeVisibilityTarget) => (
                        managedBadgeOptions.map(({ badge }) => (
                          <label
                            key={`${target}-${getCustomBadgeLibraryKey(badge)}`}
                            className={`flex min-h-10 max-w-full cursor-pointer items-center gap-2 rounded-xl border px-2 py-2 transition-colors ${
                              isManagedBadgeSelected(badge, target)
                                ? 'border-[#D4AF37]/45 bg-white text-stone-900'
                                : 'border-stone-200 bg-stone-50/80 text-stone-500'
                            }`}
                          >
                            <input
                              type="checkbox"
                              checked={isManagedBadgeSelected(badge, target)}
                              onChange={e => setManagedBadgeVisibility(badge, target, e.target.checked)}
                              className="h-4 w-4 shrink-0 rounded accent-[#D4AF37]"
                            />
                          <span className="flex min-w-0 flex-1 items-center">
                            {renderPreviewCustomBadge(badge, { compact: true })}
                          </span>
                          </label>
                        ))
                      );
                      const renderProductCardMessageSelector = () => (
                        selectableProductCardMessages.length > 0 ? (
                          selectableProductCardMessages.map((cardMessage) => {
                            const messageKey = getProductCardMessageKey(cardMessage);
                            const isSelected = selectedProductCardMessageIds.has(messageKey);
                            return (
                              <label
                                key={messageKey}
                                className={`flex min-h-10 max-w-full cursor-pointer items-center gap-2 rounded-xl border px-2 py-2 transition-colors ${
                                  isSelected
                                    ? 'border-red-300 bg-red-50 text-red-900'
                                    : 'border-stone-200 bg-white text-stone-500 hover:border-red-200 hover:bg-red-50/40'
                                }`}
                              >
                                <input
                                  type="checkbox"
                                  checked={isSelected}
                                  onChange={e => setProductCardMessageVisibility(cardMessage, e.target.checked)}
                                  className="h-4 w-4 shrink-0 rounded accent-red-600"
                                />
                                <span className="flex min-w-0 flex-1 items-center">
                                  {(() => {
                                    const SelectorIcon = getProductCardMessageIcon(cardMessage.icon);
                                    return (
                                      <span
                                        className="product-card-message inline-flex max-w-full items-center gap-1 text-xs font-semibold leading-none"
                                        style={getProductCardMessageStyle(cardMessage)}
                                        title={cardMessage.text}
                                      >
                                        {SelectorIcon && (
                                          <span
                                            className="product-card-message__icon inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full"
                                            aria-hidden
                                          >
                                            <SelectorIcon className="h-[10px] w-[10px]" strokeWidth={2.75} />
                                          </span>
                                        )}
                                        <span className="truncate">{cardMessage.text}</span>
                                      </span>
                                    );
                                  })()}
                                </span>
                              </label>
                            );
                          })
                        ) : (
                          <p className="w-full rounded-xl border border-dashed border-stone-200 bg-white px-3 py-4 text-center text-xs font-bold text-stone-400">
                            Kart yazılarını Ürün Kart Yazıları alanından oluşturup aktif edebilirsiniz.
                          </p>
                        )
                      );
                      return (
                        <div className="space-y-4">
                          <label className="flex items-center justify-between gap-4 cursor-pointer rounded-2xl border border-emerald-100 bg-emerald-50/70 p-4 transition-colors hover:bg-emerald-50">
                            <div className="min-w-0">
                              <p className="text-sm font-bold text-emerald-900">Ürün sitede görünür</p>
                              <p className="text-xs text-emerald-700/80 mt-0.5">Kapalıysa ürün public listelerde ve detayda pasif kabul edilir.</p>
                            </div>
                            <div className="relative shrink-0">
                              <input type="checkbox" checked={formData.isActive !== false} onChange={e => setFormData({ ...formData, isActive: e.target.checked })} className="peer sr-only" />
                              <div className="h-6 w-11 rounded-full bg-stone-200 transition-colors peer-checked:bg-emerald-500 after:absolute after:left-[2px] after:top-[2px] after:h-5 after:w-5 after:rounded-full after:border after:border-stone-300 after:bg-white after:transition-all after:content-[''] peer-checked:after:translate-x-full peer-checked:after:border-white" />
                            </div>
                          </label>

                          <div className="rounded-2xl border border-stone-200 bg-white p-4">
                            <div className="mb-3 flex items-center justify-between gap-3">
                              <div>
                                <p className="text-sm font-bold text-stone-900">Kart Önizlemesi</p>
                                <p className="text-xs text-stone-500 mt-0.5">İndirim görsel üstünde, diğer rozetler ürün bilgisinin altında görünür.</p>
                              </div>
                              <span className="rounded-full bg-[#0A261D]/10 px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.1em] text-[#0A261D]">
                                Önizleme
                              </span>
                            </div>

                            <div className="mx-auto max-w-[260px] overflow-hidden rounded-lg border border-stone-200 bg-white shadow-[0_10px_28px_rgba(28,25,23,0.06)]">
                              <div className="relative aspect-[5/6] bg-[#f4f1eb]">
                                {(imagePreviewUrl || formData.imageUrl) ? (
                                  <img
                                    src={imagePreviewUrl || formData.imageUrl}
                                    alt={formData.name || 'Ürün önizleme'}
                                    className="h-full w-full object-cover"
                                    style={{ objectPosition: formData.imageObjectPosition || '50% 50%' }}
                                  />
                                ) : (
                                  <div className="flex h-full w-full flex-col items-center justify-center gap-2 text-stone-300">
                                    <ImageIcon className="h-8 w-8" />
                                    <span className="text-xs font-semibold">Kapak görseli</span>
                                  </div>
                                )}
                                <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-stone-950/30 via-transparent to-stone-950/8 opacity-90" aria-hidden="true" />
                                {imageFile && (
                                  <span className="absolute bottom-3 left-3 rounded-full bg-white/90 px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.08em] text-[#0A261D] shadow">
                                    Yeni görsel seçildi
                                  </span>
                                )}
                                {(cardImageLeftBadges.length > 0 || customCardImageLeftBadges.length > 0) && (
                                  <div className="absolute left-3 top-3 flex max-w-[calc(100%-5rem)] flex-col items-start gap-1.5">
                                    {cardImageLeftBadges.map((badge) => renderPreviewSystemBadge(badge, { compact: true, floating: true }))}
                                    {customCardImageLeftBadges.map((badge) => renderPreviewCustomBadge(badge, { compact: true, floating: true }))}
                                  </div>
                                )}
                                {(cardImageRightBadges.length > 0 || customCardImageRightBadges.length > 0) && (
                                  <div className="absolute right-3 top-3 flex max-w-[calc(100%-5rem)] flex-col items-end gap-1.5">
                                    {cardImageRightBadges.map((badge) => renderPreviewSystemBadge(badge, { compact: true, floating: true }))}
                                    {customCardImageRightBadges.map((badge) => renderPreviewCustomBadge(badge, { compact: true, floating: true }))}
                                  </div>
                                )}
                              </div>
                              <div className="flex min-h-[120px] flex-col px-4 pb-3 pt-2.5">
                                <div className="mb-2 flex min-w-0 items-center justify-between gap-2">
                                  <p className="min-w-0 truncate text-[12px] font-medium leading-none text-[#937200]">{formData.category || 'Kategori'}</p>
                                  {previewProductColor && (
                                    <span className="inline-flex min-w-0 max-w-[48%] shrink-0 items-center gap-1 text-[11px] font-medium leading-none text-stone-600" title={previewProductColor.name}>
                                      <span
                                        className="-mt-px h-[15px] w-[15px] shrink-0 rounded-full border border-stone-200 shadow-[inset_0_0_0_1px_rgba(255,255,255,0.35)]"
                                        style={{ backgroundColor: previewProductColor.hex }}
                                        aria-hidden="true"
                                      />
                                      <span className="min-w-0 truncate leading-none">{previewProductColor.name}</span>
                                    </span>
                                  )}
                                </div>
                                <h3 className="mb-0 line-clamp-2 font-['Inter',sans-serif] text-[17px] font-medium leading-[1.35] tracking-[-0.02em] text-stone-950">{formData.name || 'Ürün adı'}</h3>
                                {(cardUnderTitleBadges.length > 0 || customCardUnderTitleBadges.length > 0) && (
                                  <div className="mt-1 flex flex-wrap items-center gap-1.5 overflow-hidden">
                                    {cardUnderTitleBadges.map((badge) => renderPreviewSystemBadge(badge, { compact: true }))}
                                    {customCardUnderTitleBadges.map((badge) => renderPreviewCustomBadge(badge, { compact: true }))}
                                  </div>
                                )}
                                <div className="mt-auto pt-1">
                                  {(cardAbovePriceBadges.length > 0 || customCardAbovePriceBadges.length > 0) && (
                                    <div className="mb-1 flex flex-wrap items-center gap-1.5 overflow-hidden">
                                      {cardAbovePriceBadges.map((badge) => renderPreviewSystemBadge(badge, { compact: true }))}
                                      {customCardAbovePriceBadges.map((badge) => renderPreviewCustomBadge(badge, { compact: true }))}
                                    </div>
                                  )}
                                  {productCardMessages.length > 0 && (() => {
                                    const previewMessage = productCardMessages[0];
                                    const PreviewIcon = getProductCardMessageIcon(previewMessage.icon);
                                    return (
                                      <div className="mb-0.5 flex min-h-[26px] items-center">
                                        <span
                                          className="product-card-message inline-flex max-w-full items-center gap-1 text-[12px] font-semibold leading-[1.3] tracking-[0.01em]"
                                          style={getProductCardMessageStyle(previewMessage)}
                                          title={previewMessage.text}
                                        >
                                          {PreviewIcon && (
                                            <span
                                              className="product-card-message__icon inline-flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-full"
                                              aria-hidden
                                            >
                                              <PreviewIcon className="h-[12px] w-[12px]" strokeWidth={2.5} />
                                            </span>
                                          )}
                                          <span className="truncate">{previewMessage.text}</span>
                                        </span>
                                      </div>
                                    );
                                  })()}
                                  <div className="flex min-w-0 items-end justify-between gap-2 border-t border-stone-100 pt-1">
                                    <div className="min-w-0">
                                      {formData.oldPrice > formData.price && (
                                        <div className="mb-0.5 whitespace-nowrap text-[12px] font-medium leading-none tabular-nums text-stone-500 line-through">
                                          {Number(formData.oldPrice).toLocaleString('tr-TR')} ₺
                                        </div>
                                      )}
                                      <div className="whitespace-nowrap text-[20px] font-semibold leading-tight tabular-nums text-stone-950">
                                        {Number(formData.price || 0).toLocaleString('tr-TR')} ₺
                                      </div>
                                    </div>
                                    <span
                                      className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#0A261D] p-1 text-white shadow-sm shadow-stone-950/10"
                                      aria-hidden="true"
                                    >
                                      <ShoppingBag className="h-[22px] w-[22px] shrink-0" />
                                    </span>
                                  </div>
                                </div>
                              </div>
                            </div>
                          </div>

                          <div className="rounded-2xl border border-stone-200 bg-white p-4">
                            <div className="mb-3">
                              <p className="text-sm font-bold text-stone-900">Ürün kartı fiyat üstü yazıları</p>
                              <p className="mt-0.5 text-xs text-stone-500">Birden fazla seçilirse kartta dikey slider olarak sırayla görünür.</p>
                            </div>
                            <div className="flex flex-wrap content-start gap-2">
                              {renderProductCardMessageSelector()}
                            </div>
                          </div>

                        </div>
                      );
                    })()}

                    {/* SEKMİ: SEO */}
                    {formTab === 'seo' && (
                      <AdminProductSeoFields
                        formData={formData}
                        setFormData={setFormData}
                        isEditing={isEditing}
                      />
                    )}

                  </div>

                  {/* Form Butonlar */}
                  <div className="px-5 pb-5 flex gap-2">
                    <button
                      type="submit"
                      disabled={uploading}
                      className="flex-1 flex items-center justify-center gap-2 bg-[#0a261d] text-white py-2.5 rounded-xl font-bold hover:bg-[#D4AF37] hover:text-[#0a261d] transition-colors disabled:opacity-50 text-sm shadow-sm"
                    >
                      {uploading ? (
                        <>
                          <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                          Yükleniyor...
                        </>
                      ) : (
                        isEditing ? 'Güncelle' : 'Ürünü Ekle'
                      )}
                    </button>
                    {isEditing && (
                      <button type="button" onClick={resetForm} className="px-4 bg-stone-100 text-stone-600 rounded-xl font-bold hover:bg-stone-200 transition-colors text-sm">
                        İptal
                      </button>
                    )}
                  </div>
                </form>
              </div>

              <AdminProductCategoryManager
                categories={categories}
                products={products}
                draggedCategoryIdx={draggedCategoryIdx}
                newCategoryName={newCategoryName}
                onNewCategoryNameChange={setNewCategoryName}
                onAddCategory={handleAddCategory}
                onDragStart={handleCategoryDragStart}
                onDragOver={handleCategoryDragOver}
                onDropItem={handleCategoryDropItem}
                onMoveCategory={handleMoveCategory}
                onDeleteCategory={handleDeleteCategory}
                onUpdateCategory={handleUpdateCategory}
                onRenameCategory={handleRenameCategory}
              />

              <AdminProductColorManager
                colors={productColors}
                products={products}
                newColorName={newColorName}
                newColorHex={newColorHex}
                onNewColorNameChange={setNewColorName}
                onNewColorHexChange={setNewColorHex}
                onAddColor={handleAddColor}
                onMoveColor={handleMoveColor}
                onDeleteColor={handleDeleteColor}
              />
            </div>

            {/* Sağ sütun: ürün listesi (yeni ürün ekleme formunun yanında). */}
            <div className="xl:col-span-3">
              <AdminProductListPanel
                products={products}
                categories={categories}
                adminFilter={adminFilter}
                onFilterChange={setAdminFilter}
                onEditProduct={handleEditProductFromList}
                onDuplicateProduct={handleDuplicate}
                onDeleteProduct={handleDelete}
                onToggleProductActive={handleToggleProductActive}
              />
            </div>

            {/* Alt: anasayfa vitrin & ürün sıralaması (katlanabilir akordeon). */}
            <div className="xl:col-span-5">
              <AdminHomeSectionOrder
                products={products}
                onPersisted={syncHomepageProductSnapshot}
              />
            </div>

          </div>
        </div>
      )}
    </div>
  );
}
