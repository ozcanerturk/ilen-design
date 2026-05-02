import React from 'react';

export const useIntersectionLoader = <T extends HTMLElement = HTMLElement>(rootMargin = '600px') => {
  const [shouldLoad, setShouldLoad] = React.useState(false);
  const ref = React.useRef<T | null>(null);

  React.useEffect(() => {
    if (shouldLoad) return;
    if (typeof IntersectionObserver === 'undefined') {
      setShouldLoad(true);
      return;
    }

    const current = ref.current;
    if (!current) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setShouldLoad(true);
          observer.disconnect();
        }
      },
      { rootMargin }
    );

    observer.observe(current);
    return () => observer.disconnect();
  }, [rootMargin, shouldLoad]);

  return [ref, shouldLoad] as const;
};
