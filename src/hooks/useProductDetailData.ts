import React from 'react';
import type { Product } from '../types';
// PERF ( urun rotasi First Load JS): `productQueries` modul basinda
// `firebase/firestore/lite` + app-check import ediyor. Statik import edilirse bu
// agir chunk, urun zaten build snapshot'tan TAM render edildigi halde yalnizca
// arka plan tazeleme icin rotanin ILK yukune giriyordu. Dinamik import'a alindi:
// firebase artik yalnizca mount sonrasi (kritik-paint sonrasi) in-er, route-initial
// chunk'tan cikar. Desen kod tabaninda yaygin (homepageSnapshot.ts, blogQueries.ts).
import {
  fetchPublicHomepageSnapshotFile,
  readCachedHomepageSnapshot,
  type HomepageSnapshot,
} from '../services/homepageSnapshot';
import { writeJsonLocalStorageIfChanged } from '../utils/localStorage';
import { runAfterCriticalPaint } from '../utils/runAfterCriticalPaint';

// Firestore (AppCheck/izin) basarisiz olursa urunu snapshot'tan bul.
// Boylece AppCheck 403 / gecici hata durumunda bile urun detay calisir.
const findProductInSnapshot = (
  snapshot: HomepageSnapshot | null | undefined,
  id: string
): Product | null => {
  const all = snapshot?.allProducts;
  if (!Array.isArray(all)) return null;
  return all.find((p) => p?.id === id || (p as { seoSlug?: string })?.seoSlug === id) ?? null;
};

// Once cache'ten, yoksa public /homepage-snapshot.json dosyasindan urunu getir.
const fetchProductFromSnapshot = async (id: string): Promise<Product | null> => {
  const cached = findProductInSnapshot(readCachedHomepageSnapshot(), id);
  if (cached) return cached;
  try {
    const file = await fetchPublicHomepageSnapshotFile();
    return findProductInSnapshot(file, id);
  } catch {
    return null;
  }
};

const rememberRecentlyViewedProduct = (productId: string) => {
  try {
    const saved = localStorage.getItem('recentlyViewed');
    const parsed = saved ? JSON.parse(saved) : [];
    const viewedIds = Array.isArray(parsed)
      ? parsed.filter((id): id is string => typeof id === 'string' && id !== productId)
      : [];

    viewedIds.unshift(productId);
    writeJsonLocalStorageIfChanged('recentlyViewed', viewedIds.slice(0, 10));
  } catch (err) {
    console.error('Recently viewed error:', err);
  }
};

export const SIMILAR_PRODUCTS_DISPLAY_LIMIT = 6;
const SIMILAR_PRODUCTS_CANDIDATE_LIMIT = SIMILAR_PRODUCTS_DISPLAY_LIMIT * 3;

const getStableProductOffset = (productId: string, productCount: number) => {
  if (productCount <= 1) return 0;

  let hash = 0;
  for (let index = 0; index < productId.length; index += 1) {
    hash = (hash * 31 + productId.charCodeAt(index)) >>> 0;
  }

  return hash % productCount;
};

const rotateSimilarProducts = (products: Product[], currentProductId: string) => {
  if (products.length <= SIMILAR_PRODUCTS_DISPLAY_LIMIT) return products;

  const offset = getStableProductOffset(currentProductId, products.length);
  return [...products.slice(offset), ...products.slice(0, offset)];
};

export const useProductDetailData = (
  id?: string,
  initialSimilarProducts?: Product[],
  initialProduct?: Product | null
) => {
  // Bundle snapshot'tan gelen baslangic benzer urunleri (varsa) ilk render'da
  // hemen goster; arka plandaki taze fetch gelene kadar bos/spinner gostermeyiz.
  const hasInitialSimilar = (initialSimilarProducts?.length ?? 0) > 0;
  // Server, bu slug/id icin urunu snapshot'tan zaten biliyorsa onu ilk render'da
  // hemen goster (spinner yerine). Firestore'dan gelen taze veri arka planda
  // urunu gunceller. initialSimilarProducts deseninin urunun kendisine genisi.
  const hasInitialProduct = !!initialProduct && (initialProduct.id === id || initialProduct.seoSlug === id);
  const [similarProducts, setSimilarProducts] = React.useState<Product[]>(initialSimilarProducts ?? []);
  const [isLoadingSimilar, setIsLoadingSimilar] = React.useState(!hasInitialSimilar);
  const [product, setProduct] = React.useState<Product | null>(hasInitialProduct ? initialProduct! : null);
  const [isLoadingProduct, setIsLoadingProduct] = React.useState(!hasInitialProduct);

  React.useEffect(() => {
    let isMounted = true;
    let cancelSimilarLoad: (() => void) | undefined;

    if (!id) {
      setProduct(null);
      setSimilarProducts([]);
      setIsLoadingSimilar(false);
      setIsLoadingProduct(false);
      return () => {
        isMounted = false;
      };
    }

    // Baslangic urunu varsa spinner gosterme; arka planda Firestore ile tazele.
    // Yoksa yukleme durumuna gecip urunu temizle.
    if (hasInitialProduct) {
      setProduct(initialProduct!);
      setIsLoadingProduct(false);
    } else {
      setIsLoadingProduct(true);
      setProduct(null);
    }
    // Baslangic benzer urunleri varsa onlari koru (bos'a cekip flash yaratma);
    // yoksa temizleyip yukleme durumuna gec.
    if (!hasInitialSimilar) {
      setSimilarProducts([]);
      setIsLoadingSimilar(true);
    }

    // Firestore tazeleme/cekme isi: `productQueries` (ve onun cektigi
    // firebase/firestore/lite + app-check) DINAMIK import edilir -> bu agir chunk
    // urun rotasinin initial bundle'indan cikar, yalnizca burada (mount sonrasi)
    // in-er. Once snapshot urunu zaten gosterildigi (hasInitialProduct) durumda
    // bu is tamamen kritik-paint sonrasina ertelenir; snapshot'ta urun YOKSA
    // (nadir) spinner'i uzatmamak icin hemen calisir.
    const runProductRefresh = async () => {
      try {
        const { fetchActiveProductById, fetchSimilarProducts } = await import('../services/productQueries');
        const foundProduct = await fetchActiveProductById(id);
        if (!isMounted) return;

        // Firestore urunu bulamazsa (null) snapshot fallback'ine dus.
        // AppCheck 403 / izin sorunlarinda urun yine de gosterilir.
        const resolvedProduct = foundProduct ?? (await fetchProductFromSnapshot(id));
        if (!isMounted) return;

        setProduct(resolvedProduct);
        setIsLoadingProduct(false);

        if (!resolvedProduct) {
          setIsLoadingSimilar(false);
          return;
        }
        runAfterCriticalPaint(() => rememberRecentlyViewedProduct(resolvedProduct.id));

        // FLASH FIX: Bundle snapshot'tan gelen baslangic benzer urunleri zaten
        // dolu ve TAZE (public/homepage-snapshot.json her yayinda yeniden uretilir)
        // ise, Firestore'dan TEKRAR cekip listeyi degistirmeyiz. Aksi halde ilk
        // paint'te snapshot listesi, ~120ms sonra Firestore listesi gosterilip
        // "Ilginizi Cekebilecek" alani goz onunde hizlica degisiyordu (icerik
        // kaymasi). Snapshot bos kaldiysa (urun snapshot'ta yok) eskisi gibi
        // Firestore'dan doldururuz.
        if (hasInitialSimilar) {
          setIsLoadingSimilar(false);
          return;
        }

        const similarItems = await fetchSimilarProducts(resolvedProduct, SIMILAR_PRODUCTS_CANDIDATE_LIMIT);
        if (isMounted) {
          // DISPLAY_LIMIT'e burada KIRPMA: tum aday havuzu komponente gider;
          // ProductDetailSimilarProducts renk round-robin'i ile cesitlendirip
          // gosterim limitini kendisi uygular. Erken kirpmak havuzu 2 renge
          // dusurebiliyordu.
          setSimilarProducts(rotateSimilarProducts(similarItems, resolvedProduct.id));
          setIsLoadingSimilar(false);
        }
      } catch (err) {
        console.error('Urun detay urunleri cekilirken hata:', err);
        // Firestore hatasi (AppCheck 403 dahil) -> snapshot fallback.
        const fallbackProduct = await fetchProductFromSnapshot(id);
        if (!isMounted) return;
        setProduct(fallbackProduct);
        // Bundle'dan gelen baslangic benzer urunleri varsa onlari KORU; gecici
        // Firestore hatasinda zaten gosterilen vitrini silip bos birakmayalim.
        if (!hasInitialSimilar) {
          setSimilarProducts([]);
        }
        setIsLoadingSimilar(false);
        setIsLoadingProduct(false);
        if (fallbackProduct) {
          runAfterCriticalPaint(() => rememberRecentlyViewedProduct(fallbackProduct.id));
        }
      }
    };

    if (hasInitialProduct) {
      // Urun ZATEN ekranda (snapshot). Tazelemeyi tamamen kritik-paint sonrasina
      // ertele -> firebase indirme/parse LCP+TBT hattindan cikar.
      cancelSimilarLoad = runAfterCriticalPaint(() => {
        void runProductRefresh();
      });
    } else {
      // Snapshot'ta urun yok (nadir): spinner'i uzatmamak icin hemen cek.
      void runProductRefresh();
    }

    return () => {
      isMounted = false;
      cancelSimilarLoad?.();
    };
    // id degisince calisir; hasInitialSimilar/hasInitialProduct ayni slug icin
    // sabit (bundle'dan senkron turetilir) oldugundan deps'e eklemeye gerek yok.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  return {
    isLoadingProduct,
    product,
    similarProducts,
    isLoadingSimilar,
  };
};
