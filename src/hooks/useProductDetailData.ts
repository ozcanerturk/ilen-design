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

export const useProductDetailData = (id?: string) => {
  const [similarProducts, setSimilarProducts] = React.useState<Product[]>([]);
  const [product, setProduct] = React.useState<Product | null>(null);
  const [isLoadingProduct, setIsLoadingProduct] = React.useState(true);

  React.useEffect(() => {
    let isMounted = true;
    let cancelSimilarLoad: (() => void) | undefined;

    window.scrollTo(0, 0);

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
        rememberRecentlyViewedProduct(foundProduct.id);

        cancelSimilarLoad = runAfterCriticalPaint(() => {
          if (!isMounted) return;

          fetchSimilarProducts(foundProduct)
            .then((items) => {
              if (isMounted) setSimilarProducts(items);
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
