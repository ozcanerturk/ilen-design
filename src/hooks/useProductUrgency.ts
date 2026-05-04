import React from 'react';

const getDailyRandomNumber = (productId: string, seedSuffix: string, min: number, max: number) => {
  const today = new Date().toISOString().split('T')[0];
  const seedString = `${productId}-${today}-${seedSuffix}`;
  let hash = 0;

  for (let i = 0; i < seedString.length; i++) {
    hash = ((hash << 5) - hash) + seedString.charCodeAt(i);
    hash |= 0;
  }

  const random = Math.abs(hash) / 2147483648;
  return Math.floor(random * (max - min + 1)) + min;
};

export const useProductUrgency = (productId?: string) => {
  const [activeUrgencyIndex, setActiveUrgencyIndex] = React.useState(0);
  const [isPageVisible, setIsPageVisible] = React.useState(() =>
    typeof document === 'undefined' || document.visibilityState === 'visible'
  );

  React.useEffect(() => {
    const handleVisibilityChange = () => {
      setIsPageVisible(document.visibilityState === 'visible');
    };

    handleVisibilityChange();
    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => document.removeEventListener('visibilitychange', handleVisibilityChange);
  }, []);

  React.useEffect(() => {
    if (!isPageVisible) return;

    const interval = window.setInterval(() => {
      if (document.visibilityState !== 'visible') return;
      setActiveUrgencyIndex((prev) => (prev === 0 ? 1 : 0));
    }, 4000);

    return () => window.clearInterval(interval);
  }, [isPageVisible]);

  return {
    activeUrgencyIndex,
    viewsCount: productId ? getDailyRandomNumber(productId, 'views', 300, 1000) : 0,
    inCartCount: productId ? getDailyRandomNumber(productId, 'cart', 100, 150) : 0,
  };
};
