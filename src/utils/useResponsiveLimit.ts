import React from 'react';

export const useResponsiveLimit = (mobileLimit: number, desktopLimit: number, breakpointPx = 768) => {
  const [limit, setLimit] = React.useState(() => {
    if (typeof window === 'undefined') return desktopLimit;
    return window.matchMedia(`(max-width: ${breakpointPx - 1}px)`).matches
      ? mobileLimit
      : desktopLimit;
  });

  React.useEffect(() => {
    if (typeof window === 'undefined') return;

    const mediaQuery = window.matchMedia(`(max-width: ${breakpointPx - 1}px)`);
    const updateLimit = () => setLimit(mediaQuery.matches ? mobileLimit : desktopLimit);
    updateLimit();

    mediaQuery.addEventListener('change', updateLimit);
    return () => mediaQuery.removeEventListener('change', updateLimit);
  }, [breakpointPx, desktopLimit, mobileLimit]);

  return limit;
};
