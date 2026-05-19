// Tek bir ResizeObserver instance'i ile birden cok element izleme.
// Her ProductCarousel/komponent kendi RO'sunu kurmak yerine ortak observer
// dispatch eder; boylece tarayicinin observer havuzu uzerinde daha az yuk olusur.

type ResizeCallback = (entry: ResizeObserverEntry) => void;

let sharedObserver: ResizeObserver | null = null;
const callbacks = new WeakMap<Element, ResizeCallback>();

const getObserver = () => {
  if (sharedObserver) return sharedObserver;
  if (typeof ResizeObserver === 'undefined') return null;

  sharedObserver = new ResizeObserver((entries) => {
    entries.forEach((entry) => {
      const callback = callbacks.get(entry.target);
      if (callback) callback(entry);
    });
  });
  return sharedObserver;
};

export const observeResize = (element: Element, callback: ResizeCallback): (() => void) => {
  const observer = getObserver();
  if (!observer) return () => undefined;

  callbacks.set(element, callback);
  observer.observe(element);

  return () => {
    callbacks.delete(element);
    observer.unobserve(element);
  };
};
