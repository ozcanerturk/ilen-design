import React, { useState, useEffect } from 'react';
import { db } from '../../services/firebaseDb';
import { collection, getDoc, getDocs, deleteDoc, doc, setDoc, serverTimestamp, addDoc, writeBatch } from 'firebase/firestore';
import type {
  Product,
  ProductCategory,
  ProductCustomBadge,
  ProductCustomBadgeCardPlacement,
  ProductCustomBadgeDetailPlacement,
  ProductSystemBadgeKey,
  ProductSystemBadgeSettings,
} from '../../types';
import { Trash2, Edit2, Plus, Image as ImageIcon, X, ArrowUp, ArrowDown, CheckCircle, ChevronDown, ChevronUp, TrendingDown, Clock, Percent, Sparkles } from 'lucide-react';
import { uploadResponsiveImageToCloudflareR2, uploadToCloudflareR2 } from '../../utils/imageUpload';
import { PRODUCT_VARIANTS, type ResponsiveImageVariant } from '../../utils/imageVariants';
import { buildProductSearchTerms } from '../../utils/productSearch';
import { SITE_URL, getProductPath, slugifySeo, truncateSeoDescription } from '../../utils/seo';
import { writeHomepageProductSnapshot } from '../../services/homepageSnapshotAdmin';
import { requestSeoDeploy } from '../../services/seoDeploy';
import { invalidateCategoryCache } from '../../services/categoryCache';
import {
  getCustomProductBadgeStyle,
  getCustomProductBadgeText,
  getProductSystemBadgeSettings,
  getProductSystemBadgeStyle,
  getProductSystemBadgeText,
  getVisibleCustomProductBadges,
  normalizeSystemBadgeSettings,
  normalizeProductBadgeFontWeight,
} from '../../utils/productCustomBadges';

interface AdminProductsProps {
  openSections: { [key: string]: boolean };
  toggleSection: (section: string) => void;
}

type FormTab = 'temel' | 'gorsel' | 'etiket' | 'seo';
type CardBadgeVisibility = NonNullable<Product['cardBadgeVisibility']>;
type SystemBadgeSettings = NonNullable<Product['systemBadgeSettings']>;
type BadgeVisibilityTarget = 'card' | 'detail';
type ProductBadgeFormFlag = 'isPriceDropped' | 'isNewArrival' | 'isBestSeller' | 'isLowStock';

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
  fontSize: '10',
  fontWeight: '700',
  borderRadius: '999',
  paddingX: '10',
  paddingY: '4',
  uppercase: true,
  showDot: false,
  ...overrides,
});

const normalizeCustomBadges = (badges: ProductCustomBadge[] = []) =>
  badges
    .filter((badge) => typeof badge.label === 'string' && badge.label.trim())
    .map((badge) => createCustomBadge({
      ...badge,
      id: badge.id || createCustomBadgeId(),
      label: badge.label.trim(),
      shortLabel: badge.shortLabel?.trim() || '',
      cardPlacement: badge.cardPlacement || 'info-under-title',
      detailPlacement: badge.detailPlacement || 'title-under',
      fontWeight: normalizeProductBadgeFontWeight(badge.fontWeight),
    }));

const getCustomBadgeLibraryKey = (badge: ProductCustomBadge) =>
  badge.id || [
    badge.label.trim().toLocaleLowerCase('tr-TR'),
    badge.shortLabel?.trim().toLocaleLowerCase('tr-TR') || '',
    badge.bgColor || '',
    badge.textColor || '',
    badge.borderColor || '',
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

const normalizeCategoryNameForCompare = (value: string) =>
  value.trim().toLocaleLowerCase('tr-TR');

const getNextCategoryOrder = (items: ProductCategory[]) =>
  items.reduce((maxOrder, category) => (
    typeof category.order === 'number' && Number.isFinite(category.order)
      ? Math.max(maxOrder, category.order)
      : maxOrder
  ), -1) + 1;

const createLocalTimestampLike = (): NonNullable<Product['createdAt']> => ({
  seconds: Math.floor(Date.now() / 1000),
  nanoseconds: 0,
});

const toLocalProductData = (data: Record<string, unknown>) => {
  const localData = { ...data };
  delete localData.createdAt;
  delete localData.updatedAt;
  return localData;
};

const uploadGalleryFilesWithLimit = async (files: File[], concurrency = 2) => {
  const results = new Array<string>(files.length);
  let nextIndex = 0;

  const workers = Array.from({ length: Math.min(concurrency, files.length) }, async () => {
    while (nextIndex < files.length) {
      const currentIndex = nextIndex;
      nextIndex += 1;
      results[currentIndex] = await uploadToCloudflareR2(files[currentIndex], { variants: PRODUCT_VARIANTS });
    }
  });

  await Promise.all(workers);
  return results;
};

const CARD_BADGE_VISIBILITY_OPTIONS: {
  key: ProductSystemBadgeKey;
  label: string;
  sub: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  {
    key: 'discount',
    label: 'İndirim',
    sub: 'İndirim yüzdesi rozeti',
    icon: Percent,
  },
  {
    key: 'priceDropped',
    label: 'Fiyat Düştü',
    sub: 'Fiyat düştü rozeti',
    icon: TrendingDown,
  },
  {
    key: 'newArrival',
    label: 'Yeni',
    sub: 'Yeni ürün rozeti',
    icon: Sparkles,
  },
  {
    key: 'bestSeller',
    label: 'Popüler',
    sub: 'Popüler/çok satan rozeti',
    icon: CheckCircle,
  },
  {
    key: 'lowStock',
    label: 'Az Kaldı',
    sub: 'Düşük stok rozeti',
    icon: Clock,
  },
];

type AdminProductBadge = {
  key: ProductSystemBadgeKey;
  label: string;
  shortLabel?: string;
  icon: React.ComponentType<{ className?: string }>;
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
  return [
    discountValue && {
      key: 'discount',
      label: `%${discountValue} İndirim`,
      shortLabel: `%${discountValue}`,
      icon: Percent,
      settings: getProductSystemBadgeSettings(product, 'discount'),
    },
    product.isPriceDropped && {
      key: 'priceDropped',
      label: 'Fiyat Düştü',
      shortLabel: 'Düştü',
      icon: TrendingDown,
      settings: getProductSystemBadgeSettings(product, 'priceDropped'),
    },
    product.isNewArrival && {
      key: 'newArrival',
      label: 'Yeni',
      icon: Sparkles,
      settings: getProductSystemBadgeSettings(product, 'newArrival'),
    },
    product.isBestSeller && {
      key: 'bestSeller',
      label: 'Popüler',
      icon: CheckCircle,
      settings: getProductSystemBadgeSettings(product, 'bestSeller'),
    },
    product.isLowStock && {
      key: 'lowStock',
      label: 'Az Kaldı',
      shortLabel: 'Az',
      icon: Clock,
      settings: getProductSystemBadgeSettings(product, 'lowStock'),
    },
  ].filter(Boolean) as AdminProductBadge[];
};

export default function AdminProducts({
  openSections,
  toggleSection,
}: AdminProductsProps) {
  const [draggedCategoryIdx, setDraggedCategoryIdx] = useState<number | null>(null);

  const handleDragStart = (e: React.DragEvent, idx: number) => {
    e.dataTransfer.setData('text/plain', idx.toString());
    setDraggedCategoryIdx(idx);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
  };

  const handleDropItem = async (e: React.DragEvent, dropIdx: number) => {
    e.preventDefault();
    const draggedIdxStr = e.dataTransfer.getData('text/plain');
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
    const updatedList = newList.map((b, i) => ({ ...b, order: i }));
    setCategories(updatedList);
    try {
      const batch = writeBatch(db);
      updatedList.forEach((category, index) => {
        batch.set(doc(db, 'categories', category.id), { order: index }, { merge: true });
      });
      await batch.commit();
      invalidateCategoryCache();
    } catch (err: any) { alert('Sıralama güncellenemedi: ' + err.message); }
  };
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<ProductCategory[]>([]);
  const [isEditing, setIsEditing] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [isSeoDeploying, setIsSeoDeploying] = useState(false);
  const [seoDeployMessage, setSeoDeployMessage] = useState('');
  const [adminFilter, setAdminFilter] = useState('');
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [galleryFiles, setGalleryFiles] = useState<File[]>([]);
  const [imagePreviewUrl, setImagePreviewUrl] = useState('');
  const [newCategoryName, setNewCategoryName] = useState('');
  const [formTab, setFormTab] = useState<FormTab>('temel');
  const [formData, setFormData] = useState<{
    id: string; name: string; description: string; price: number; oldPrice: number; discount: string;
    imageUrl: string; imageVariants: ResponsiveImageVariant[]; category: string; gallery: string[]; isBestSeller: boolean; isNewArrival: boolean;
    youtubeUrl: string; seoTitle?: string; seoDescription?: string; seoSlug?: string; seoImageAlt?: string; seoKeywords?: string; seoNoIndex?: boolean; sku?: string; brand?: string; isAvailable?: boolean;
    dimensions?: { width?: string, depth?: string, height?: string };
    isLowStock?: boolean; isActive?: boolean; isPriceDropped?: boolean;
    cardBadgeVisibility: CardBadgeVisibility;
    systemBadgeSettings: SystemBadgeSettings;
    customBadges: ProductCustomBadge[];
    youtubePosition?: 'gallery' | 'description'; order?: number;
  }>({
    id: '', name: '', description: '', price: 0, oldPrice: 0, discount: '', imageUrl: '', imageVariants: [],
    category: '', gallery: [], isBestSeller: false, isNewArrival: false, youtubeUrl: '',
    seoTitle: '', seoDescription: '', seoSlug: '', seoImageAlt: '', seoKeywords: '', seoNoIndex: false, sku: '', brand: 'ilen Design', isAvailable: true, dimensions: { width: '', depth: '', height: '' },
    isLowStock: false, isActive: true, isPriceDropped: false,
    cardBadgeVisibility: DEFAULT_CARD_BADGE_VISIBILITY,
    systemBadgeSettings: DEFAULT_SYSTEM_BADGE_SETTINGS,
    customBadges: [],
    youtubePosition: 'description', order: 9999
  });
  const [globalSystemBadgeSettings, setGlobalSystemBadgeSettings] = useState<SystemBadgeSettings>(DEFAULT_SYSTEM_BADGE_SETTINGS);
  const [globalCustomBadges, setGlobalCustomBadges] = useState<ProductCustomBadge[]>([]);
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
        prods.push({ id: d.id, ...d.data() } as Product);
      });
      setProducts(prods);
      return prods;
    } catch (err: any) {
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
        cats.push({ id: docSnap.id, name: d.name, order: typeof d.order === 'number' ? d.order : 9999 });
      });
      cats.sort((a, b) => a.order - b.order);
      setCategories(cats);
    } catch (err: any) {
      console.error(err);
    }
  }, []);

  const loadProductBadgeSettings = React.useCallback(async () => {
    try {
      const snapshot = await getDoc(doc(db, 'settings', 'productBadges'));
      const data = snapshot.exists() ? snapshot.data() : {};
      const nextSystemSettings = normalizeSystemBadgeSettings((data as any).systemBadgeSettings);
      const nextCustomBadges = normalizeCustomBadges((data as any).customBadges || []);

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

  const triggerSeoDeployAfterProductChange = async (source: string, reason: string) => {
    setIsSeoDeploying(true);
    setSeoDeployMessage('SEO yayını hazırlanıyor...');

    try {
      const result = await requestSeoDeploy({ source, reason, skipOnLocalhost: true });
      if (result.triggered) {
        setSeoDeployMessage('SEO yayını tetiklendi. Sitemap ve ürün HTML çıktıları Cloudflare build bitince yenilenecek.');
      } else if (result.throttled) {
        setSeoDeployMessage(`SEO yayını zaten sırada. Yaklaşık ${result.retryAfterSeconds || 120} sn içinde tekrar istenebilir.`);
      } else {
        setSeoDeployMessage(result.message || 'SEO yayını isteği alındı.');
      }
    } catch (err: any) {
      setSeoDeployMessage(`SEO yayını tetiklenemedi: ${err.message || 'Bilinmeyen hata'}`);
    } finally {
      setIsSeoDeploying(false);
    }
  };

  const syncHomepageProductSnapshot = async (nextProducts: Product[]) => {
    setProducts(nextProducts);
    await writeHomepageProductSnapshot(nextProducts);
  };

  useEffect(() => {
    loadProducts();
    loadCategories();
    loadProductBadgeSettings();
  }, [loadCategories, loadProductBadgeSettings, loadProducts]);

  useEffect(() => {
    const handleProductBadgesUpdated = () => {
      loadProductBadgeSettings();
      loadProducts();
    };

    window.addEventListener('productBadgesUpdated', handleProductBadgesUpdated);
    return () => window.removeEventListener('productBadgesUpdated', handleProductBadgesUpdated);
  }, [loadProductBadgeSettings, loadProducts]);

  useEffect(() => {
    if (!imageFile) {
      setImagePreviewUrl('');
      return;
    }

    const objectUrl = URL.createObjectURL(imageFile);
    setImagePreviewUrl(objectUrl);
    return () => URL.revokeObjectURL(objectUrl);
  }, [imageFile]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name || !formData.price || !formData.id) return;
    if (!formData.imageUrl && !imageFile) {
      alert("Lütfen bir görsel yükleyin veya URL girin.");
      return;
    }
    setUploading(true);
    try {
      let finalImageUrl = formData.imageUrl;
      let finalImageVariants = formData.imageVariants || [];
      if (imageFile) {
        const uploadedImage = await uploadResponsiveImageToCloudflareR2(imageFile, PRODUCT_VARIANTS);
        finalImageUrl = uploadedImage.url;
        finalImageVariants = uploadedImage.variants;
      }

      const finalGalleryUrls = [...(formData.gallery || [])];
      if (galleryFiles.length > 0) {
        finalGalleryUrls.push(...await uploadGalleryFilesWithLimit(galleryFiles));
      }

      const finalSeoSlug = normalizeProductSlug(formData.seoSlug || formData.name, formData.id);
      const selectedCategory = categories.find((category) => category.name === formData.category);
      const categoryName = selectedCategory?.name || formData.category;
      const docRef = doc(db, 'products', formData.id);
      const docData: any = {
        id: formData.id,
        name: formData.name,
        description: formData.description,
        price: Number(formData.price),
        oldPrice: (Number(formData.oldPrice) && Number(formData.oldPrice) !== Number(formData.price)) ? Number(formData.oldPrice) : null,
        discount: (Number(formData.oldPrice) && Number(formData.oldPrice) > Number(formData.price)) ? formData.discount : null,
        imageUrl: finalImageUrl,
        imageVariants: finalImageVariants,
        gallery: finalGalleryUrls,
        category: categoryName,
        categoryId: selectedCategory?.id || null,
        categoryName,
        searchTerms: buildProductSearchTerms({
          name: formData.name,
          category: categoryName,
          description: formData.description,
          seoKeywords: formData.seoKeywords,
        }),
        isBestSeller: formData.isBestSeller,
        isNewArrival: formData.isNewArrival,
        youtubeUrl: formData.youtubeUrl || "",
        youtubePosition: formData.youtubePosition || 'description',
        seoTitle: formData.seoTitle || "",
        seoDescription: formData.seoDescription || "",
        seoSlug: finalSeoSlug,
        seoImageAlt: formData.seoImageAlt || "",
        seoKeywords: formData.seoKeywords || "",
        seoNoIndex: formData.seoNoIndex || false,
        sku: formData.sku || formData.id,
        brand: formData.brand || "ilen Design",
        isAvailable: formData.isAvailable !== false,
        dimensions: formData.dimensions || { width: "", depth: "", height: "" },
        isLowStock: formData.isLowStock || false,
        isActive: formData.isActive !== false,
        isPriceDropped: formData.isPriceDropped || false,
        cardBadgeVisibility: {
          ...DEFAULT_CARD_BADGE_VISIBILITY,
          ...(formData.cardBadgeVisibility || {}),
        },
        systemBadgeSettings: normalizeSystemBadgeSettings(formData.systemBadgeSettings),
        customBadges: normalizeCustomBadges(formData.customBadges),
        order: typeof formData.order === 'number' ? formData.order : 9999,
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
          imageVariants: [], category: categories[0]?.name || 'Saksı', gallery: [], isBestSeller: false, isNewArrival: false,
          youtubeUrl: '', seoTitle: '', seoDescription: '', seoSlug: '', seoImageAlt: '', seoKeywords: '', seoNoIndex: false, sku: '', brand: 'ilen Design', isAvailable: true,
          dimensions: { width: '', depth: '', height: '' },
          isLowStock: false, isActive: true, isPriceDropped: false,
          cardBadgeVisibility: DEFAULT_CARD_BADGE_VISIBILITY,
          systemBadgeSettings: globalSystemBadgeSettings,
          customBadges: [],
          youtubePosition: 'description', order: 9999
        });
      } else {
        setFormData(prev => ({
          ...prev,
          imageUrl: finalImageUrl || prev.imageUrl,
          imageVariants: finalImageVariants,
          gallery: finalGalleryUrls
        }));
      }
      await syncHomepageProductSnapshot(nextProducts);
      void triggerSeoDeployAfterProductChange(
        isEditing ? 'admin:product-updated' : 'admin:product-created',
        `${formData.id} urunu kaydedildi`
      );
    } catch (err: any) {
      console.error(err);
      setUploading(false);
      alert("Kaydedilemedi: " + err.message);
    }
  };

  const handleDelete = async (id: string) => {
    if (confirm("Bu ürünü silmek istediğinize emin misiniz?")) {
      try {
        await deleteDoc(doc(db, 'products', id));
        const nextProducts = products.filter((product) => product.id !== id);
        await syncHomepageProductSnapshot(nextProducts);
        void triggerSeoDeployAfterProductChange('admin:product-deleted', `${id} urunu silindi`);
      } catch (err: any) {
        alert("Silinemedi: " + err.message);
      }
    }
  };

  const editProduct = (p: Product) => {
    setFormData({
      id: p.id,
      name: p.name,
      description: p.description,
      price: p.price,
      oldPrice: p.oldPrice || 0,
      discount: p.discount || "",
      imageUrl: p.imageUrl,
      imageVariants: p.imageVariants || [],
      gallery: p.gallery || [],
      category: p.categoryName || p.category,
      isBestSeller: p.isBestSeller || false,
      isNewArrival: p.isNewArrival || false,
      youtubeUrl: p.youtubeUrl || "",
      seoTitle: p.seoTitle || "",
      seoDescription: p.seoDescription || "",
      seoSlug: p.seoSlug || "",
      seoImageAlt: p.seoImageAlt || "",
      seoKeywords: p.seoKeywords || "",
      seoNoIndex: p.seoNoIndex || false,
      sku: p.sku || p.id,
      brand: p.brand || "ilen Design",
      isAvailable: p.isAvailable !== false,
      dimensions: p.dimensions || { width: "", depth: "", height: "" },
      isLowStock: p.isLowStock || false,
      isActive: p.isActive !== false,
      isPriceDropped: p.isPriceDropped || false,
      cardBadgeVisibility: {
        ...DEFAULT_CARD_BADGE_VISIBILITY,
        ...(p.cardBadgeVisibility || {}),
      },
      systemBadgeSettings: normalizeSystemBadgeSettings(p.systemBadgeSettings || globalSystemBadgeSettings),
      customBadges: normalizeCustomBadges(p.customBadges || []),
      youtubePosition: p.youtubePosition || 'description',
      order: typeof p.order === 'number' ? p.order : 9999,
    });
    setIsEditing(true);
    setImageFile(null);
    setGalleryFiles([]);
    setFormTab('temel');
  };

  const removeGalleryImage = (idx: number) => {
    const newGallery = [...formData.gallery];
    newGallery.splice(idx, 1);
    setFormData({ ...formData, gallery: newGallery });
  };

  const handleDuplicate = async (p: Product) => {
    const newId = `${p.id}-kopya-${Date.now()}`;
    const copiedName = `${p.name} (Kopya)`;
    const copyableProduct = { ...p } as Product & { updatedAt?: unknown };
    delete copyableProduct.createdAt;
    delete copyableProduct.updatedAt;

      const newData = {
        ...copyableProduct,
        id: newId,
        name: copiedName,
        isActive: false,
        categoryId: p.categoryId || null,
        categoryName: p.categoryName || p.category,
        searchTerms: buildProductSearchTerms({
          name: copiedName,
          category: p.categoryName || p.category,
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
      alert(`"${p.name}" kopyalandı. Düzenleyebilirsiniz.`);
    } catch (err: any) { alert('Kopyalanamadı: ' + err.message); }
  };

  const resetForm = () => {
    setIsEditing(false);
    setImageFile(null);
    setGalleryFiles([]);
    setFormTab('temel');
    setFormData({
      id: '', name: '', description: '', price: 0, oldPrice: 0, discount: '', imageUrl: '',
      imageVariants: [], category: categories[0]?.name || 'Saksı', gallery: [], isBestSeller: false, isNewArrival: false,
      youtubeUrl: '', seoTitle: '', seoDescription: '', seoSlug: '', seoImageAlt: '', seoKeywords: '', seoNoIndex: false, sku: '', brand: 'ilen Design', isAvailable: true,
      dimensions: { width: '', depth: '', height: '' },
      isLowStock: false, isActive: true, isPriceDropped: false,
      cardBadgeVisibility: DEFAULT_CARD_BADGE_VISIBILITY,
      systemBadgeSettings: globalSystemBadgeSettings,
      customBadges: [],
      youtubePosition: 'description', order: 9999
    });
  };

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
        (nextFormData as any)[flagKey] = checked
          ? true
          : nextSettings.cardPlacement !== 'hidden' || nextSettings.detailPlacement !== 'hidden'
            ? (prev as any)[flagKey]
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

  const handleAddCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    const categoryName = newCategoryName.trim();
    if (!categoryName) return;
    const normalizedCategoryName = normalizeCategoryNameForCompare(categoryName);
    if (categories.some((category) => normalizeCategoryNameForCompare(category.name) === normalizedCategoryName)) {
      alert('Bu kategori zaten var.');
      return;
    }
    try {
      const order = getNextCategoryOrder(categories);
      await addDoc(collection(db, 'categories'), { name: categoryName, order });
      invalidateCategoryCache();
      setNewCategoryName('');
      loadCategories();
    } catch (err: any) {
      alert("Kategori eklenemedi: " + err.message);
    }
  };

  const handleMoveCategory = async (index: number, direction: 'up' | 'down') => {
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
      invalidateCategoryCache();
      loadCategories();
    } catch (err: any) {
      alert('Sıralama güncellenemedi: ' + err.message);
    }
  };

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

          {seoDeployMessage && (
            <div className={`mb-5 rounded-xl border px-4 py-3 text-sm font-medium ${
              seoDeployMessage.startsWith('SEO yayını tetiklenemedi')
                ? 'border-red-200 bg-red-50 text-red-700'
                : 'border-emerald-200 bg-emerald-50 text-emerald-700'
            }`}>
              {isSeoDeploying ? 'SEO yayını tetikleniyor...' : seoDeployMessage}
            </div>
          )}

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
                              const previousAutoAlt = formData.name ? `${formData.name} - ilen Design` : '';
                              const shouldAutoImageAlt = !formData.seoImageAlt || formData.seoImageAlt === previousAutoAlt;
                              setFormData({
                                ...formData,
                                name,
                                id: isEditing ? formData.id : autoId,
                                seoSlug: shouldAutoSeoSlug ? autoId : formData.seoSlug,
                                seoImageAlt: shouldAutoImageAlt ? `${name} - ilen Design` : formData.seoImageAlt,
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
                        <div className="grid grid-cols-2 gap-3">
                          <div>
                            <label className="block text-xs font-semibold text-stone-600 uppercase tracking-wider mb-1.5">Kategori <span className="text-red-500">*</span></label>
                            <select
                              required
                              value={formData.category}
                              onChange={e => setFormData({ ...formData, category: e.target.value })}
                              className="w-full border border-stone-200 px-3 py-2.5 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#0a261d]/20 focus:border-[#0a261d] transition"
                            >
                              <option value="">Seçiniz...</option>
                              {categories.filter(c => c.name !== 'İndirimli Ürünler').map(c => (
                                <option key={c.id} value={c.name}>{c.name}</option>
                              ))}
                              {categories.filter(c => c.name !== 'İndirimli Ürünler').length === 0 && <option value="Saksı">Saksı</option>}
                            </select>
                          </div>
                          <div>
                            <label className="block text-xs font-semibold text-stone-600 uppercase tracking-wider mb-1.5">Sıra No</label>
                            <input
                              type="number"
                              min="0"
                              value={formData.order === 9999 ? '' : formData.order}
                              onChange={e => setFormData({ ...formData, order: e.target.value === '' ? 9999 : Number(e.target.value) })}
                              placeholder="Varsayılan"
                              title="Daha küçük sayı öne gelir"
                              className="w-full border border-stone-200 px-3 py-2.5 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#0a261d]/20 focus:border-[#0a261d] transition"
                            />
                          </div>
                        </div>
                        <div className="pt-2 border-t border-stone-100 space-y-3">
                          <label className="block text-xs font-semibold text-stone-600 uppercase tracking-wider">Boyutlar (cm)</label>
                          <div className="grid grid-cols-3 gap-2">
                            {[
                              { label: 'Yükseklik', key: 'height' },
                              { label: 'En', key: 'width' },
                              { label: 'Uzunluk', key: 'depth' },
                            ].map(dim => (
                              <div key={dim.key}>
                                <label className="block text-[10px] text-stone-400 mb-1">{dim.label}</label>
                                <input
                                  type="text"
                                  value={(formData.dimensions as any)?.[dim.key] || ''}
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
                      </>
                    )}

                    {/* SEKMİ: GÖRSEL */}
                    {formTab === 'gorsel' && (
                      <>
                        <div>
                          <label className="block text-xs font-semibold text-stone-600 uppercase tracking-wider mb-2">Ana Kapak Görseli</label>
                          {(formData.imageUrl && !imageFile) && (
                            <div className="relative group mb-2 rounded-xl overflow-hidden border border-stone-200">
                              <img src={formData.imageUrl} className="w-full h-40 object-cover" alt="Mevcut görsel" />
                              <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                                <span className="text-white text-xs font-semibold bg-black/50 px-3 py-1.5 rounded-lg">Değiştirmek için seçin</span>
                              </div>
                            </div>
                          )}
                          {imageFile && (
                            <div className="relative mb-2 rounded-xl overflow-hidden border-2 border-green-400">
                              <img src={imagePreviewUrl} className="w-full h-40 object-cover" alt="Yeni görsel" />
                              <span className="absolute top-2 right-2 bg-green-500 text-white text-xs font-bold px-2.5 py-1 rounded-full shadow">Yeni</span>
                              <button type="button" onClick={() => setImageFile(null)} className="absolute top-2 left-2 bg-white/90 text-red-500 text-xs font-bold px-2.5 py-1 rounded-full shadow hover:bg-red-50 transition-colors">
                                x— İptal
                              </button>
                            </div>
                          )}
                          <label className="flex items-center justify-center gap-2 cursor-pointer w-full border-2 border-dashed border-stone-300 hover:border-[#c09d2f] py-3 px-4 rounded-xl text-sm text-stone-500 hover:text-[#c09d2f] transition-colors bg-stone-50 hover:bg-amber-50/30">
                            <ImageIcon className="w-4 h-4" />
                            {formData.imageUrl ? 'Görseli Değiştir' : 'Ana Görsel Seç'}
                            <input type="file" accept="image/*" className="hidden" onChange={e => {
                              if (e.target.files && e.target.files[0]) setImageFile(e.target.files[0]);
                            }} />
                          </label>
                        </div>

                        <div className="pt-3 border-t border-stone-100">
                          <div className="flex items-center justify-between mb-2">
                            <label className="block text-xs font-semibold text-stone-600 uppercase tracking-wider">Galeri Görselleri</label>
                            {formData.gallery && formData.gallery.length > 0 && (
                              <span className="text-xs text-stone-400">{formData.gallery.length} görsel</span>
                            )}
                          </div>
                          {formData.gallery && formData.gallery.length > 0 && (
                            <div className="grid grid-cols-4 gap-2 mb-3">
                              {formData.gallery.map((gUrl, idx) => (
                                <div key={idx} className="relative group rounded-lg overflow-hidden border border-stone-200 aspect-square">
                                  <img src={gUrl} alt="gallery" className="w-full h-full object-cover" />
                                  <button
                                    type="button"
                                    onClick={() => removeGalleryImage(idx)}
                                    className="absolute inset-0 bg-red-500/80 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white"
                                  >
                                    <X className="w-4 h-4" />
                                  </button>
                                </div>
                              ))}
                            </div>
                          )}
                          <label className="flex items-center justify-center gap-2 cursor-pointer w-full border-2 border-dashed border-stone-300 hover:border-[#c09d2f] py-3 px-4 rounded-xl text-sm text-stone-500 hover:text-[#c09d2f] transition-colors bg-stone-50 hover:bg-amber-50/30">
                            <ImageIcon className="w-4 h-4" />
                            Galeri Görseli Ekle (Çoklu)
                            <input type="file" accept="image/*" multiple className="hidden" onChange={e => {
                              if (e.target.files) setGalleryFiles(prev => [...prev, ...Array.from(e.target.files!)]);
                            }} />
                          </label>
                          {galleryFiles.length > 0 && (
                            <div className="mt-2 flex items-center justify-between bg-green-50 border border-green-200 rounded-lg px-3 py-2">
                              <span className="text-xs text-green-700 font-medium">{galleryFiles.length} yeni dosya seçildi</span>
                              <button type="button" onClick={() => setGalleryFiles([])} className="text-xs text-red-500 hover:text-red-700">Temizle</button>
                            </div>
                          )}
                        </div>
                      </>
                    )}

                    {/* SEKMİ: ROZET */}
                    {formTab === 'etiket' && (() => {
                      const previewBadges = getAdminProductBadges(formData);
                      const cardImageLeftBadges = previewBadges.filter((badge) => badge.settings.cardPlacement === 'image-top-left');
                      const cardImageRightBadges = previewBadges.filter((badge) => badge.settings.cardPlacement === 'image-top-right');
                      const cardUnderTitleBadges = previewBadges.filter((badge) => badge.settings.cardPlacement === 'info-under-title');
                      const cardAbovePriceBadges = previewBadges.filter((badge) => badge.settings.cardPlacement === 'info-above-price');
                      const customBadges = getVisibleCustomProductBadges(formData.customBadges);
                      const customCardImageLeftBadges = customBadges.filter((badge) => badge.cardPlacement === 'image-top-left');
                      const customCardImageRightBadges = customBadges.filter((badge) => badge.cardPlacement === 'image-top-right');
                      const customCardUnderTitleBadges = customBadges.filter((badge) => badge.cardPlacement === 'info-under-title');
                      const customCardAbovePriceBadges = customBadges.filter((badge) => badge.cardPlacement === 'info-above-price');
                      const managedBadgeOptions = getManagedBadgeOptions(formData.customBadges || [], customBadgeLibrary);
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
                            className="inline-flex max-w-full shrink-0 items-center gap-1 whitespace-nowrap border leading-none"
                            style={getProductSystemBadgeStyle(badge.key, badge.settings, options)}
                            title={getProductSystemBadgeText(badge.settings, badge.label, badge.shortLabel)}
                          >
                            {badge.settings.showDot && <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-current opacity-70" aria-hidden="true" />}
                            {badge.settings.showIcon !== false && <BadgeIcon className="h-3 w-3 shrink-0" />}
                            <span className="min-w-0 truncate">
                              {getProductSystemBadgeText(badge.settings, badge.label, badge.shortLabel, options.compact)}
                            </span>
                          </span>
                        );
                      };
                      const isSystemBadgeSelected = (badgeKey: ProductSystemBadgeKey, target: BadgeVisibilityTarget) => {
                        const settings = getProductSystemBadgeSettings(formData, badgeKey);
                        const flagKey = SYSTEM_BADGE_FORM_FLAGS[badgeKey];
                        const isBadgeEnabled = flagKey ? Boolean((formData as any)[flagKey]) : true;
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
                      const renderSystemBadgeSelector = (target: BadgeVisibilityTarget) => (
                        CARD_BADGE_VISIBILITY_OPTIONS.map((item) => {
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
                                className="inline-flex min-w-0 max-w-full shrink items-center gap-1 whitespace-nowrap border leading-none"
                                style={getProductSystemBadgeStyle(item.key, currentSettings, { compact: true })}
                                title={getProductSystemBadgeText(currentSettings, item.label, undefined)}
                              >
                                {currentSettings.showDot && <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-current opacity-70" aria-hidden="true" />}
                                {currentSettings.showIcon !== false && <Icon className="h-3 w-3 shrink-0" />}
                                <span className="truncate">{getProductSystemBadgeText(currentSettings, item.label, undefined, true)}</span>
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

                            <div className="overflow-hidden rounded-2xl border border-stone-100 bg-white shadow-sm">
                              <div className="relative aspect-[5/4] bg-stone-100">
                                {(imagePreviewUrl || formData.imageUrl) ? (
                                  <img src={imagePreviewUrl || formData.imageUrl} alt={formData.name || 'Ürün önizleme'} className="h-full w-full object-cover" />
                                ) : (
                                  <div className="flex h-full w-full flex-col items-center justify-center gap-2 text-stone-300">
                                    <ImageIcon className="h-8 w-8" />
                                    <span className="text-xs font-semibold">Kapak görseli</span>
                                  </div>
                                )}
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
                                  <div className="absolute right-3 top-12 flex max-w-[calc(100%-5rem)] flex-col items-end gap-1.5">
                                    {cardImageRightBadges.map((badge) => renderPreviewSystemBadge(badge, { compact: true, floating: true }))}
                                    {customCardImageRightBadges.map((badge) => renderPreviewCustomBadge(badge, { compact: true, floating: true }))}
                                  </div>
                                )}
                              </div>
                              <div className="space-y-2.5 p-4">
                                <p className="text-[9px] font-bold uppercase tracking-[0.2em] text-stone-400">{formData.category || 'Kategori'}</p>
                                <p className="text-base font-bold leading-snug text-stone-950">{formData.name || 'Ürün adı'}</p>
                                {(cardUnderTitleBadges.length > 0 || customCardUnderTitleBadges.length > 0) && (
                                  <div className="flex min-h-6 gap-1.5 overflow-x-auto pb-0.5 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                                    {cardUnderTitleBadges.map((badge) => renderPreviewSystemBadge(badge, { compact: true }))}
                                    {customCardUnderTitleBadges.map((badge) => renderPreviewCustomBadge(badge, { compact: true }))}
                                  </div>
                                )}
                                {(cardAbovePriceBadges.length > 0 || customCardAbovePriceBadges.length > 0) && (
                                  <div className="flex min-h-6 gap-1.5 overflow-x-auto pb-0.5 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                                    {cardAbovePriceBadges.map((badge) => renderPreviewSystemBadge(badge, { compact: true }))}
                                    {customCardAbovePriceBadges.map((badge) => renderPreviewCustomBadge(badge, { compact: true }))}
                                  </div>
                                )}
                                <div className="flex items-end justify-between gap-3">
                                  <div>
                                    <span className="text-xl font-bold text-emerald-900">{Number(formData.price || 0).toLocaleString('tr-TR')}</span>
                                    <span className="ml-1 text-[10px] font-bold uppercase text-emerald-700">TL</span>
                                    {formData.oldPrice > formData.price && (
                                      <span className="block text-xs font-medium text-stone-400 line-through">{Number(formData.oldPrice).toLocaleString('tr-TR')} TL</span>
                                    )}
                                  </div>
                                  {formData.oldPrice > formData.price && (
                                    <span className="rounded-full bg-emerald-50 px-2 py-1 text-[10px] font-bold text-emerald-700">
                                      Kazanç {Math.round(((formData.oldPrice - formData.price) / formData.oldPrice) * 100)}%
                                    </span>
                                  )}
                                </div>
                              </div>
                            </div>
                          </div>

                          <div className="rounded-2xl border border-stone-200 bg-stone-50/70 p-4">
                            <div className="mb-3">
                              <p className="text-sm font-bold text-stone-900">Ürün kartında gözükecek rozetler</p>
                            </div>
                            <div className="flex flex-wrap content-start gap-2">
                              {renderSystemBadgeSelector('card')}
                              {renderManagedBadgeSelector('card')}
                              {managedBadgeOptions.length === 0 && (
                                <p className="w-full rounded-xl border border-dashed border-stone-200 bg-white px-3 py-4 text-center text-xs font-bold text-stone-400">
                                  Ek rozetleri Rozet Yönetimi alanından oluşturabilirsin.
                                </p>
                              )}
                            </div>
                          </div>

                          <div className="rounded-2xl border border-stone-200 bg-white p-4">
                            <div className="mb-3">
                              <p className="text-sm font-bold text-stone-900">Ürün detay sayfasında gözükecek rozetler</p>
                            </div>
                            <div className="flex flex-wrap content-start gap-2">
                              {renderSystemBadgeSelector('detail')}
                              {renderManagedBadgeSelector('detail')}
                              {managedBadgeOptions.length === 0 && (
                                <p className="w-full rounded-xl border border-dashed border-stone-200 bg-stone-50 px-3 py-4 text-center text-xs font-bold text-stone-400">
                                  Ek rozetleri Rozet Yönetimi alanından oluşturabilirsin.
                                </p>
                              )}
                            </div>
                          </div>

                        </div>
                      );
                    })()}

                    {/* SEKMİ: SEO */}
                    {formTab === 'seo' && (
                      <div className="space-y-4">
                        <div className="bg-stone-50 border border-stone-200 rounded-xl p-3 text-xs text-stone-500 leading-relaxed">
                          Bu alanlar ürün detayının canonical URL, Product schema, görsel alt metni ve sitemap çıktısında kullanılır. Boş bırakılan alanlarda ürün adı ve açıklaması otomatik yedek olur.
                        </div>
                        <div>
                          <div className="flex items-center justify-between mb-1.5">
                            <label className="block text-xs font-semibold text-stone-600 uppercase tracking-wider">SEO URL Slug</label>
                            <button
                              type="button"
                              onClick={() => setFormData({ ...formData, seoSlug: normalizeProductSlug(formData.name, formData.id || 'urun') })}
                              className="text-[10px] font-bold text-[#0a261d] hover:text-[#D4AF37] transition-colors"
                            >
                              Ürün adından oluştur
                            </button>
                          </div>
                          <input
                            type="text"
                            value={formData.seoSlug || ''}
                            onChange={e => setFormData({ ...formData, seoSlug: normalizeProductSlug(e.target.value, formData.id || 'urun') })}
                            placeholder="ahsap-bahce-saksisi"
                            maxLength={80}
                            className="w-full border border-stone-200 px-3 py-2.5 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#0a261d]/20 focus:border-[#0a261d] transition"
                          />
                          <p className="mt-1.5 text-[11px] text-stone-400 break-all">
                            Canonical: {SITE_URL.replace(/^https?:\/\//, '')}{buildFormProductPath(formData)}
                          </p>
                        </div>
                        <div>
                          <div className="flex items-center justify-between mb-1.5">
                            <label className="block text-xs font-semibold text-stone-600 uppercase tracking-wider">SEO Başlığı</label>
                            <span className={`text-[10px] font-mono ${(formData.seoTitle?.length || 0) > 55 ? 'text-red-500' : 'text-stone-400'}`}>
                              {formData.seoTitle?.length || 0}/60
                            </span>
                          </div>
                          <input
                            type="text"
                            value={formData.seoTitle || ''}
                            onChange={e => setFormData({ ...formData, seoTitle: e.target.value })}
                            placeholder="Google'da görünecek başlık"
                            maxLength={60}
                            className="w-full border border-stone-200 px-3 py-2.5 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#0a261d]/20 focus:border-[#0a261d] transition"
                          />
                        </div>
                        <div>
                          <div className="flex items-center justify-between mb-1.5">
                            <label className="block text-xs font-semibold text-stone-600 uppercase tracking-wider">SEO Açıklaması</label>
                            <span className={`text-[10px] font-mono ${(formData.seoDescription?.length || 0) > 145 ? 'text-red-500' : 'text-stone-400'}`}>
                              {formData.seoDescription?.length || 0}/160
                            </span>
                          </div>
                          <textarea
                            value={formData.seoDescription || ''}
                            onChange={e => setFormData({ ...formData, seoDescription: e.target.value })}
                            placeholder="Google'da görünecek açıklama"
                            maxLength={160}
                            className="w-full border border-stone-200 px-3 py-2.5 rounded-lg text-sm h-24 resize-none focus:outline-none focus:ring-2 focus:ring-[#0a261d]/20 focus:border-[#0a261d] transition"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-semibold text-stone-600 uppercase tracking-wider mb-1.5">Görsel Alt Metni</label>
                          <input
                            type="text"
                            value={formData.seoImageAlt || ''}
                            onChange={e => setFormData({ ...formData, seoImageAlt: e.target.value })}
                            placeholder={`${formData.name || 'Ürün adı'} - ilen Design`}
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
                            placeholder="ahşap saksı, bahçe çiti, özel ölçü"
                            maxLength={180}
                            className="w-full border border-stone-200 px-3 py-2.5 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#0a261d]/20 focus:border-[#0a261d] transition"
                          />
                          <p className="mt-1 text-[11px] text-stone-400">Google meta keywords için değil, ürün iç araması ve editör notu için kullanılır.</p>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <div>
                            <label className="block text-xs font-semibold text-stone-600 uppercase tracking-wider mb-1.5">SKU / Ürün Kodu</label>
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
                              <span className="block text-xs font-bold text-stone-700">Google index açık</span>
                              <span className="block text-[11px] text-stone-400 mt-0.5">Kapalıysa sitemap dışı kalır.</span>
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
                              <span className="block text-[11px] text-stone-400 mt-0.5">Product Offer availability alanı.</span>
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
                            <p className="text-[10px] font-bold text-stone-400 uppercase tracking-wider mb-2">Google Önizlemesi</p>
                            <p className="text-[#1a0dab] text-sm font-medium leading-tight truncate">{formData.seoTitle || formData.name}</p>
                            <p className="text-[#006621] text-xs mt-0.5 break-all">{SITE_URL.replace(/^https?:\/\//, '')}{buildFormProductPath(formData)}</p>
                            <p className="text-stone-500 text-xs mt-1 line-clamp-2 leading-relaxed">{getSeoDescriptionPreview(formData.seoDescription, formData.description)}</p>
                          </div>
                        )}
                      </div>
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

              {/* Kategori Yönetimi */}
              <div className="bg-white rounded-xl border border-stone-200 shadow-sm overflow-hidden">
                <div className="px-5 py-4 border-b border-stone-100 bg-stone-50">
                  <h3 className="font-bold text-stone-900 text-sm">Kategori Yönetimi</h3>
                </div>
                <div className="p-4 space-y-3">
                  <form onSubmit={handleAddCategory} className="flex gap-2">
                    <input
                      type="text"
                      placeholder="Yeni kategori adı..."
                      value={newCategoryName}
                      onChange={e => setNewCategoryName(e.target.value)}
                      className="flex-1 border border-stone-200 px-3 py-2 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#0a261d]/20 focus:border-[#0a261d] transition"
                    />
                    <button type="submit" className="bg-[#0a261d] text-white px-4 py-2 rounded-lg text-sm font-bold hover:bg-[#D4AF37] hover:text-[#0a261d] transition-colors">
                      Ekle
                    </button>
                  </form>
                  <div className="flex flex-col gap-1 max-h-64 overflow-y-auto pr-1">
                    {categories.filter(c => c.name !== 'İndirimli Ürünler').map((c) => {
                      const idx = categories.indexOf(c);
                      const visibleList = categories.filter(x => x.name !== 'İndirimli Ürünler');
                      const visibleIdx = visibleList.indexOf(c);
                      return (
                        <div
                          key={c.id}
                          draggable
                          onDragStart={(e) => handleDragStart(e, visibleIdx)}
                          onDragOver={handleDragOver}
                          onDrop={(e) => handleDropItem(e, visibleIdx)}
                          className={`flex items-center gap-2 bg-stone-50 border border-stone-200 rounded-lg px-3 py-2 cursor-grab active:cursor-grabbing hover:border-stone-300 transition-colors ${draggedCategoryIdx === visibleIdx ? 'opacity-50 scale-95' : ''}`}
                        >
                          <div className="flex flex-col gap-0.5 shrink-0">
                            <button type="button" onClick={() => handleMoveCategory(idx, 'up')} disabled={visibleIdx === 0} className="text-stone-300 hover:text-stone-700 disabled:opacity-20 transition-colors">
                              <ArrowUp className="w-3 h-3" />
                            </button>
                            <button type="button" onClick={() => handleMoveCategory(idx, 'down')} disabled={visibleIdx === visibleList.length - 1} className="text-stone-300 hover:text-stone-700 disabled:opacity-20 transition-colors">
                              <ArrowDown className="w-3 h-3" />
                            </button>
                          </div>
                          <span className="flex-1 text-sm text-stone-700 font-medium truncate">{c.name}</span>
                          <span className="text-[10px] text-stone-400 shrink-0">
                            {products.filter(p => p.categoryId === c.id || p.categoryName === c.name || p.category === c.name).length} ürün
                          </span>
                          <button
                            type="button"
                            onClick={async () => {
                              if (confirm(`"${c.name}" kategorisini silmek istiyor musunuz?`)) {
                                try {
                                  await deleteDoc(doc(db, 'categories', c.id));
                                  invalidateCategoryCache();
                                  loadCategories();
                                } catch (err: any) {
                                  alert('Silinemedi: ' + err.message);
                                }
                              }
                            }}
                            className="text-stone-300 hover:text-red-500 transition-colors shrink-0 p-1"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      );
                    })}
                    {categories.filter(c => c.name !== 'İndirimli Ürünler').length === 0 && (
                      <p className="text-xs text-stone-400 text-center py-3">Henüz kategori yok.</p>
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* ÜRÜN LİSTESİ - Sağ sütun */}
            <div className="xl:col-span-3 space-y-4">
              {/* Arama & Filtre Satırı */}
              <div className="bg-white rounded-xl border border-stone-200 p-4 shadow-sm">
                <div className="flex flex-wrap gap-3 items-center">
                  <div className="relative flex-1 min-w-[180px]">
                    <input
                      type="text"
                      placeholder="Ürün adı ara..."
                      onChange={e => {
                        const val = e.target.value;
                        if (val) setAdminFilter(`SEARCH:${val}`);
                        else setAdminFilter('');
                      }}
                      className="w-full border border-stone-200 pl-9 pr-3 py-2.5 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#0a261d]/20 focus:border-[#0a261d] transition"
                    />
                    <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-stone-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" /></svg>
                  </div>
                  <select
                    value={adminFilter.startsWith('SEARCH:') ? '' : adminFilter}
                    onChange={e => setAdminFilter(e.target.value)}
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
                      {categories.filter(c => c.name !== 'İndirimli Ürünler').map(c => (
                        <option key={c.id} value={c.name}>{c.name}</option>
                      ))}
                    </optgroup>
                  </select>
                  {adminFilter && (
                    <button onClick={() => setAdminFilter('')} className="text-xs text-stone-400 hover:text-stone-700 flex items-center gap-1 whitespace-nowrap">
                      <X className="w-3.5 h-3.5" /> Filtreyi Temizle
                    </button>
                  )}
                </div>
              </div>

              {/* Ürün Tablosu */}
              {(() => {
                const filtered = products.filter(p => {
                  if (!adminFilter) return true;
                  if (adminFilter === 'ACTIVE') return p.isActive !== false;
                  if (adminFilter === 'PASSIVE') return p.isActive === false;
                  if (adminFilter === 'BEST_SELLER') return p.isBestSeller;
                  if (adminFilter === 'NEW_ARRIVAL') return p.isNewArrival;
                  if (adminFilter === 'LOW_STOCK') return (p as any).isLowStock;
                  if (adminFilter === 'PRICE_DROPPED') return !!(p as any).isPriceDropped;
                  if (adminFilter === 'SPECIAL_DISCOUNTED') return !!(p.oldPrice && Number(p.oldPrice) > 0) || !!(p.discount && p.discount !== '');
                  if (adminFilter.startsWith('SEARCH:')) {
                    const search = adminFilter.replace('SEARCH:', '').toLowerCase();
                    return p.name.toLowerCase().includes(search) || p.description.toLowerCase().includes(search);
                  }
                  return p.category === adminFilter;
                });

                if (products.length === 0) return (
                  <div className="bg-white rounded-xl border border-stone-200 p-12 text-center">
                    <div className="w-14 h-14 bg-stone-100 rounded-2xl flex items-center justify-center mx-auto mb-4">
                      <Plus className="w-7 h-7 text-stone-400" />
                    </div>
                    <p className="text-stone-500 font-medium mb-1">Henüz ürün eklenmemiş</p>
                    <p className="text-stone-400 text-sm">Sol formu kullanarak ilk ürününüzü ekleyin.</p>
                  </div>
                );

                if (filtered.length === 0) return (
                  <div className="bg-white rounded-xl border border-stone-200 p-10 text-center">
                    <p className="text-stone-400 text-sm">Bu filtreyle eşleşen ürün bulunamadı.</p>
                    <button onClick={() => setAdminFilter('')} className="mt-3 text-xs text-[#0a261d] font-bold underline">Filtreyi Temizle</button>
                  </div>
                );

                return (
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
                          {filtered.map(p => {
                            const badges = getAdminProductBadges(p);
                            const customBadges = getVisibleCustomProductBadges(p.customBadges);
                            return (
                            <tr key={p.id} className={`hover:bg-stone-50/60 transition-colors group ${p.isActive === false ? 'opacity-60' : ''}`}>
                              <td className="px-4 py-3">
                                <div className="flex items-center gap-3">
                                  <div className="relative w-12 h-12 shrink-0 rounded-xl overflow-hidden border border-stone-200 bg-stone-100">
                                    <img src={p.imageUrl} alt={p.name} className={`w-full h-full object-cover ${p.isActive === false ? 'grayscale' : ''}`} />
                                    {p.isActive === false && (
                                      <div className="absolute inset-0 bg-black/50 flex items-center justify-center">
                                        <span className="text-[7px] text-white font-bold uppercase tracking-widest">Pasif</span>
                                      </div>
                                    )}
                                  </div>
                                  <div className="min-w-0">
                                    <p className="font-semibold text-stone-900 text-sm truncate max-w-[160px]">{p.name}</p>
                                    <p className="text-[10px] text-stone-400 font-mono truncate">{p.id}</p>
                                  </div>
                                </div>
                              </td>
                              <td className="px-4 py-3">
                                <span className="bg-stone-100 text-stone-600 text-xs font-medium px-2 py-1 rounded-lg whitespace-nowrap">{p.category}</span>
                              </td>
                              <td className="px-4 py-3">
                                <div className="flex flex-col gap-0.5">
                                  <span className="font-bold text-stone-900 whitespace-nowrap">{p.price.toLocaleString('tr-TR')} TL</span>
                                  {p.oldPrice && p.oldPrice > p.price && (
                                    <span className="text-[10px] text-stone-400 line-through">{p.oldPrice.toLocaleString('tr-TR')} TL</span>
                                  )}
                                </div>
                              </td>
                              <td className="px-4 py-3">
                                <div className="flex max-w-[240px] flex-wrap gap-1.5">
                                  {p.isActive === false && <span className="inline-flex h-6 items-center rounded-full border border-stone-200 bg-stone-100 px-2 text-[9px] font-bold uppercase tracking-[0.06em] text-stone-500">Pasif</span>}
                                  {(badges.length > 0 || customBadges.length > 0) ? badges.map((badge) => {
                                    const BadgeIcon = badge.icon;
                                    return (
                                      <span
                                        key={badge.key}
                                        className="inline-flex h-6 max-w-[110px] shrink-0 items-center gap-1 whitespace-nowrap border leading-none"
                                        style={getProductSystemBadgeStyle(badge.key, badge.settings, { compact: true })}
                                        title={getProductSystemBadgeText(badge.settings, badge.label, badge.shortLabel)}
                                      >
                                        {badge.settings.showDot && <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-current opacity-70" aria-hidden="true" />}
                                        {badge.settings.showIcon !== false && <BadgeIcon className="h-3 w-3 shrink-0" />}
                                        <span className="truncate">{getProductSystemBadgeText(badge.settings, badge.label, badge.shortLabel, true)}</span>
                                      </span>
                                    );
                                  }) : (
                                    <span className="text-xs text-stone-300">Rozet yok</span>
                                  )}
                                  {customBadges.slice(0, 3).map((badge) => (
                                    <span
                                      key={badge.id}
                                      className="inline-flex h-6 max-w-[110px] shrink-0 items-center gap-1 whitespace-nowrap border leading-none"
                                      style={getCustomProductBadgeStyle(badge, { compact: true })}
                                      title={badge.label}
                                    >
                                      {badge.showDot && <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-current opacity-70" aria-hidden="true" />}
                                      <span className="truncate">{getCustomProductBadgeText(badge, true)}</span>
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
                                    onClick={async () => {
                                      const nextIsActive = p.isActive === false;
                                      await setDoc(doc(db, 'products', p.id), { isActive: nextIsActive }, { merge: true });
                                      const nextProducts = products.map((product) =>
                                        product.id === p.id ? { ...product, isActive: nextIsActive } : product
                                      );
                                      await syncHomepageProductSnapshot(nextProducts);
                                      void triggerSeoDeployAfterProductChange(
                                        'admin:product-status',
                                        `${p.id} urunu ${p.isActive === false ? 'aktif' : 'pasif'} yapildi`
                                      );
                                    }}
                                    title={p.isActive === false ? 'Aktifleştir' : 'Pasifleştir'}
                                    className={`p-2 rounded-lg transition-colors ${p.isActive === false ? 'text-green-500 hover:bg-green-50' : 'text-stone-400 hover:text-amber-500 hover:bg-amber-50'}`}
                                  >
                                    {p.isActive === false ? <CheckCircle className="w-4 h-4" /> : <X className="w-4 h-4" />}
                                  </button>
                                  <button
                                    onClick={() => { editProduct(p); document.getElementById('product-form-section')?.scrollIntoView({ behavior: 'smooth', block: 'start' }); }}
                                    title="Düzenle"
                                    className="p-2 rounded-lg text-stone-400 hover:text-[#0a261d] hover:bg-[#0a261d]/5 transition-colors"
                                  >
                                    <Edit2 className="w-4 h-4" />
                                  </button>
                                  <button
                                    onClick={() => handleDuplicate(p)}
                                    title="Kopyala"
                                    className="p-2 rounded-lg text-stone-400 hover:text-sky-600 hover:bg-sky-50 transition-colors"
                                  >
                                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" /></svg>
                                  </button>
                                  <button
                                    onClick={() => handleDelete(p.id)}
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
                );
              })()}
            </div>

          </div>
        </div>
      )}
    </div>
  );
}
