import React from 'react';

const DEFAULT_ROOT_MARGIN = '600px';

export const useIntersectionLoader = <T extends HTMLElement = HTMLElement>(rootMargin = DEFAULT_ROOT_MARGIN) => {
  const [shouldLoad, setShouldLoad] = React.useState(false);
  const observerRef = React.useRef<IntersectionObserver | null>(null);
  const nodeRef = React.useRef<T | null>(null);
  const marginRef = React.useRef(rootMargin);

  const setRef = React.useCallback((node: T | null) => {
    if (observerRef.current) {
      observerRef.current.disconnect();
      observerRef.current = null;
    }

    nodeRef.current = node;
    if (!node) return;
    if (shouldLoad) return;

    if (typeof IntersectionObserver === 'undefined') {
      setShouldLoad(true);
      return;
    }

      const observer = new IntersectionObserver(
        ([entry]) => {
          if (entry.isIntersecting) {
            setShouldLoad(true);
            observer.disconnect();
            observerRef.current = null;
          }
        },
        { rootMargin: marginRef.current }
      );

      observer.observe(node);
      observerRef.current = observer;
    }, [shouldLoad]);

  React.useEffect(() => () => {
    if (observerRef.current) {
      observerRef.current.disconnect();
      observerRef.current = null;
    }
  }, []);

  return [setRef, shouldLoad] as const;
};
