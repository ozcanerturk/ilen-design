import React from 'react';
import type { Product } from '../types';
import { fetchActiveProductById, fetchSimilarProducts } from '../services/productQueries';
import { writeJsonLocalStorageIfChanged } from '../utils/localStorage';
import { runAfterCriticalPaint } from '../utils/runAfterCriticalPaint';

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

export const useProductDetailData = (id?: string) => {
  const [similarProducts, setSimilarProducts] = React.useState<Product[]>([]);
  const [product, setProduct] = React.useState<Product | null>(null);
  const [isLoadingProduct, setIsLoadingProduct] = React.useState(true);

  React.useEffect(() => {
    let isMounted = true;
    let cancelSimilarLoad: (() => void) | undefined;

    if (!id) {
      setProduct(null);
      setSimilarProducts([]);
      setIsLoadingProduct(false);
      return () => {
        isMounted = false;
      };
    }

    setIsLoadingProduct(true);
    setProduct(null);
    setSimilarProducts([]);

    fetchActiveProductById(id)
      .then((foundProduct) => {
        if (!isMounted) return;

        setProduct(foundProduct);
        setIsLoadingProduct(false);

        if (!foundProduct) return;
        runAfterCriticalPaint(() => rememberRecentlyViewedProduct(foundProduct.id));

        cancelSimilarLoad = runAfterCriticalPaint(() => {
          if (!isMounted) return;

          fetchSimilarProducts(foundProduct, SIMILAR_PRODUCTS_CANDIDATE_LIMIT)
            .then((items) => {
              if (isMounted) {
                setSimilarProducts(
                  rotateSimilarProducts(items, foundProduct.id).slice(0, SIMILAR_PRODUCTS_DISPLAY_LIMIT)
                );
              }
            })
            .catch((err) => {
              console.error('Benzer urunler cekilirken hata:', err);
              if (isMounted) setSimilarProducts([]);
            });
        }, 1200);
      })
      .catch((err) => {
        console.error('Urun detay urunleri cekilirken hata:', err);
        if (isMounted) {
          setProduct(null);
          setSimilarProducts([]);
          setIsLoadingProduct(false);
        }
      });

    return () => {
      isMounted = false;
      cancelSimilarLoad?.();
    };
  }, [id]);

  return {
    isLoadingProduct,
    product,
    similarProducts,
  };
};
