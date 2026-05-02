import React from 'react';

export const useResponsiveLimit = (mobileLimit: number, desktopLimit: number, breakpointPx = 768) => {
  const getLimit = React.useCallback(() => {
    if (typeof window === 'undefined') return desktopLimit;
    return window.matchMedia(`(max-width: ${breakpointPx - 1}px)`).matches
      ? mobileLimit
      : desktopLimit;
  }, [breakpointPx, desktopLimit, mobileLimit]);

  const [limit, setLimit] = React.useState(getLimit);

  React.useEffect(() => {
    if (typeof window === 'undefined') return;

    const mediaQuery = window.matchMedia(`(max-width: ${breakpointPx - 1}px)`);
    const updateLimit = () => setLimit(getLimit());
    updateLimit();

    mediaQuery.addEventListener('change', updateLimit);
    return () => mediaQuery.removeEventListener('change', updateLimit);
  }, [breakpointPx, getLimit]);

  return limit;
};
