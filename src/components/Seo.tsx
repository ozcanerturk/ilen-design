import { useEffect, useMemo } from 'react';

interface SeoProps {
  title: string;
  description?: string;
  canonical?: string;
  robots?: string;
  ogTitle?: string;
  ogDescription?: string;
  ogImage?: string;
  ogImageAlt?: string;
  ogType?: string;
  ogLocale?: string;
  ogSiteName?: string;
  ogUrl?: string;
  twitterCard?: string;
  twitterTitle?: string;
  twitterDescription?: string;
  twitterImage?: string;
  twitterImageAlt?: string;
  structuredData?: Record<string, unknown> | Record<string, unknown>[];
}

type StructuredDataItem = Record<string, unknown>;
type SeoElement = HTMLMetaElement | HTMLLinkElement | HTMLScriptElement;
type IdleWindow = Window & {
  requestIdleCallback?: (callback: IdleRequestCallback, options?: IdleRequestOptions) => number;
  cancelIdleCallback?: (handle: number) => void;
};

type SeoHeadIndex = {
  elementsByKey: Map<string, SeoElement[]>;
  prerenderStructuredData: StructuredDataItem[];
  structuredDataScripts: HTMLScriptElement[];
};

const normalizeStructuredDataItems = (value: unknown): StructuredDataItem[] => {
  if (!value) return [];
  if (Array.isArray(value)) return value.flatMap(normalizeStructuredDataItems);
  if (typeof value === 'object') return [value as StructuredDataItem];
  return [];
};

const claimSeoElement = (el: HTMLElement) => {
  if (el.getAttribute('data-seo') !== 'true') {
    el.setAttribute('data-seo', 'true');
  }
  if (el.hasAttribute('data-prerender-seo')) {
    el.removeAttribute('data-prerender-seo');
  }
};

const hashString = (value: string) => {
  let hash = 2166136261;

  for (let i = 0; i < value.length; i++) {
    hash ^= value.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }

  return (hash >>> 0).toString(36);
};

const getStructuredDataMergeKey = (item: StructuredDataItem) => {
  const id = item['@id'];
  if (typeof id === 'string' && id.trim()) return `id:${id.trim()}`;

  const type = item['@type'];
  const url = item.url;
  if (typeof type === 'string' && typeof url === 'string' && url.trim()) {
    return `type-url:${type}:${url.trim()}`;
  }

  return `json:${hashString(JSON.stringify(item))}`;
};

const mergeStructuredData = (
  prerenderItems: StructuredDataItem[],
  clientItems: StructuredDataItem[]
) => {
  const clientKeys = new Set(clientItems.map(getStructuredDataMergeKey));
  const mergedItems = prerenderItems.filter((item) => !clientKeys.has(getStructuredDataMergeKey(item)));
  const seenKeys = new Set<string>();

  return [...mergedItems, ...clientItems].filter((item) => {
    const key = getStructuredDataMergeKey(item);
    if (seenKeys.has(key)) return false;
    seenKeys.add(key);
    return true;
  });
};

const getMetaNameKey = (name: string) => `meta:name:${name.toLowerCase()}`;
const getMetaPropertyKey = (property: string) => `meta:property:${property.toLowerCase()}`;
const CANONICAL_KEY = 'link:canonical';

const isManagedSeoElement = (el: HTMLElement) =>
  el.getAttribute('data-seo') === 'true' || el.getAttribute('data-prerender-seo') === 'true';

const addIndexedElement = (index: SeoHeadIndex, key: string, el: SeoElement) => {
  const elements = index.elementsByKey.get(key);
  if (elements) {
    elements.push(el);
    return;
  }

  index.elementsByKey.set(key, [el]);
};

const indexSeoHead = (): SeoHeadIndex => {
  const index: SeoHeadIndex = {
    elementsByKey: new Map(),
    prerenderStructuredData: [],
    structuredDataScripts: [],
  };

  Array.from(document.head.children).forEach((el) => {
    if (el instanceof HTMLMetaElement) {
      const name = el.getAttribute('name');
      const property = el.getAttribute('property');
      if (name) addIndexedElement(index, getMetaNameKey(name), el);
      if (property) addIndexedElement(index, getMetaPropertyKey(property), el);
      return;
    }

    if (el instanceof HTMLLinkElement && el.rel.toLowerCase() === 'canonical') {
      addIndexedElement(index, CANONICAL_KEY, el);
      return;
    }

    if (el instanceof HTMLScriptElement && el.type.toLowerCase() === 'application/ld+json') {
      index.structuredDataScripts.push(el);
      if (el.getAttribute('data-prerender-seo') === 'true') {
        try {
          index.prerenderStructuredData.push(...normalizeStructuredDataItems(JSON.parse(el.textContent || 'null')));
        } catch {
          // Bad JSON-LD should not block client-side metadata updates.
        }
      }
    }
  });

  return index;
};

const removeManagedElements = (index: SeoHeadIndex, key: string) => {
  index.elementsByKey.get(key)?.forEach((el) => {
    if (isManagedSeoElement(el)) el.remove();
  });
};

const getClaimedElement = <T extends SeoElement>(
  index: SeoHeadIndex,
  key: string,
  createElement: () => T
): T => {
  const elements = index.elementsByKey.get(key) || [];
  const managedElements = elements.filter(isManagedSeoElement);
  const el = (managedElements[0] || elements[0] || createElement()) as T;

  managedElements.slice(1).forEach((duplicate) => duplicate.remove());
  claimSeoElement(el);

  return el;
};

const upsertMeta = (
  index: SeoHeadIndex,
  key: string,
  attrs: Record<string, string>
) => {
  const el = getClaimedElement(index, key, () => {
    const meta = document.createElement('meta');
    document.head.appendChild(meta);
    return meta;
  });

  Object.entries(attrs).forEach(([attr, value]) => {
    if (el.getAttribute(attr) !== value) {
      el.setAttribute(attr, value);
    }
  });
};

const upsertCanonical = (index: SeoHeadIndex, href: string) => {
  const el = getClaimedElement(index, CANONICAL_KEY, () => {
    const link = document.createElement('link');
    document.head.appendChild(link);
    return link;
  });

  if (el.getAttribute('rel') !== 'canonical') {
    el.setAttribute('rel', 'canonical');
  }
  if (el.getAttribute('href') !== href) {
    el.setAttribute('href', href);
  }
};

const removeManagedStructuredData = (index: SeoHeadIndex) => {
  index.structuredDataScripts.forEach((el) => {
    if (isManagedSeoElement(el)) el.remove();
  });
};

const upsertStructuredData = (index: SeoHeadIndex, clientStructuredDataJson: string) => {
  const clientItems = normalizeStructuredDataItems(JSON.parse(clientStructuredDataJson));
  const mergedJson = JSON.stringify(mergeStructuredData(index.prerenderStructuredData, clientItems));
  const nextHash = hashString(mergedJson);
  const managedScripts = index.structuredDataScripts.filter(isManagedSeoElement);

  if (managedScripts.length === 1 && managedScripts[0].dataset.seoHash === nextHash) return;

  removeManagedStructuredData(index);

  const el = document.createElement('script');
  el.type = 'application/ld+json';
  el.setAttribute('data-seo', 'true');
  el.setAttribute('data-seo-jsonld', 'combined');
  el.setAttribute('data-seo-hash', nextHash);
  el.textContent = mergedJson;
  document.head.appendChild(el);
};

const scheduleIdleTask = (callback: () => void) => {
  const idleWindow = window as IdleWindow;
  if (typeof idleWindow.requestIdleCallback === 'function') {
    const handle = idleWindow.requestIdleCallback(callback, { timeout: 1500 });
    return () => idleWindow.cancelIdleCallback?.(handle);
  }

  const handle = window.setTimeout(callback, 250);
  return () => window.clearTimeout(handle);
};

export default function Seo({
  title,
  description,
  canonical,
  robots,
  ogTitle,
  ogDescription,
  ogImage,
  ogImageAlt,
  ogType = 'website',
  ogLocale,
  ogSiteName,
  ogUrl,
  twitterCard,
  twitterTitle,
  twitterDescription,
  twitterImage,
  twitterImageAlt,
  structuredData,
}: SeoProps) {
  const structuredDataJson = useMemo(() => {
    const items = normalizeStructuredDataItems(structuredData);
    return items.length > 0 ? JSON.stringify(items) : '';
  }, [structuredData]);

  useEffect(() => {
    // Next.js environment'inda no-op: Next'in metadata API'si <head>'i kontrol ediyor.
    // legacy <Seo> calistirilirsa cift meta etiketi yazar.
    // Root layout'ta <html data-next="1"> set ediliyor.
    if (typeof document !== 'undefined' && document.documentElement.dataset.next === '1') {
      return;
    }

    document.title = title;

    const criticalIndex = indexSeoHead();
    if (description) {
      upsertMeta(criticalIndex, getMetaNameKey('description'), { name: 'description', content: description });
    } else {
      removeManagedElements(criticalIndex, getMetaNameKey('description'));
    }

    if (robots) {
      upsertMeta(criticalIndex, getMetaNameKey('robots'), { name: 'robots', content: robots });
    } else {
      removeManagedElements(criticalIndex, getMetaNameKey('robots'));
    }

    if (canonical) {
      upsertCanonical(criticalIndex, canonical);
    } else {
      removeManagedElements(criticalIndex, CANONICAL_KEY);
    }

    return scheduleIdleTask(() => {
      const deferredIndex = indexSeoHead();

      if (ogTitle) {
        upsertMeta(deferredIndex, getMetaPropertyKey('og:title'), { property: 'og:title', content: ogTitle });
      } else {
        removeManagedElements(deferredIndex, getMetaPropertyKey('og:title'));
      }
      if (ogDescription) {
        upsertMeta(deferredIndex, getMetaPropertyKey('og:description'), { property: 'og:description', content: ogDescription });
      } else {
        removeManagedElements(deferredIndex, getMetaPropertyKey('og:description'));
      }
      if (ogImage) {
        upsertMeta(deferredIndex, getMetaPropertyKey('og:image'), { property: 'og:image', content: ogImage });
      } else {
        removeManagedElements(deferredIndex, getMetaPropertyKey('og:image'));
      }
      if (ogImageAlt) {
        upsertMeta(deferredIndex, getMetaPropertyKey('og:image:alt'), { property: 'og:image:alt', content: ogImageAlt });
      } else {
        removeManagedElements(deferredIndex, getMetaPropertyKey('og:image:alt'));
      }
      if (ogType) {
        upsertMeta(deferredIndex, getMetaPropertyKey('og:type'), { property: 'og:type', content: ogType });
      } else {
        removeManagedElements(deferredIndex, getMetaPropertyKey('og:type'));
      }
      if (ogLocale) {
        upsertMeta(deferredIndex, getMetaPropertyKey('og:locale'), { property: 'og:locale', content: ogLocale });
      } else {
        removeManagedElements(deferredIndex, getMetaPropertyKey('og:locale'));
      }
      if (ogSiteName) {
        upsertMeta(deferredIndex, getMetaPropertyKey('og:site_name'), { property: 'og:site_name', content: ogSiteName });
      } else {
        removeManagedElements(deferredIndex, getMetaPropertyKey('og:site_name'));
      }
      if (ogUrl) {
        upsertMeta(deferredIndex, getMetaPropertyKey('og:url'), { property: 'og:url', content: ogUrl });
      } else {
        removeManagedElements(deferredIndex, getMetaPropertyKey('og:url'));
      }

      if (twitterCard) {
        upsertMeta(deferredIndex, getMetaNameKey('twitter:card'), { name: 'twitter:card', content: twitterCard });
        upsertMeta(deferredIndex, getMetaNameKey('twitter:title'), { name: 'twitter:title', content: twitterTitle || ogTitle || title });
        if (twitterDescription || ogDescription || description) {
          upsertMeta(deferredIndex, getMetaNameKey('twitter:description'), {
            name: 'twitter:description',
            content: twitterDescription || ogDescription || description || '',
          });
        } else {
          removeManagedElements(deferredIndex, getMetaNameKey('twitter:description'));
        }
        if (twitterImage || ogImage) {
          upsertMeta(deferredIndex, getMetaNameKey('twitter:image'), { name: 'twitter:image', content: twitterImage || ogImage || '' });
        } else {
          removeManagedElements(deferredIndex, getMetaNameKey('twitter:image'));
        }
      } else {
        removeManagedElements(deferredIndex, getMetaNameKey('twitter:card'));
        removeManagedElements(deferredIndex, getMetaNameKey('twitter:title'));
        removeManagedElements(deferredIndex, getMetaNameKey('twitter:description'));
        removeManagedElements(deferredIndex, getMetaNameKey('twitter:image'));
      }

      if (twitterImageAlt) {
        upsertMeta(deferredIndex, getMetaNameKey('twitter:image:alt'), { name: 'twitter:image:alt', content: twitterImageAlt });
      } else {
        removeManagedElements(deferredIndex, getMetaNameKey('twitter:image:alt'));
      }

      if (structuredDataJson) {
        upsertStructuredData(deferredIndex, structuredDataJson);
      } else {
        removeManagedStructuredData(deferredIndex);
      }
    });
  }, [canonical, description, ogDescription, ogImage, ogImageAlt, ogLocale, ogSiteName, ogTitle, ogType, ogUrl, robots, structuredDataJson, title, twitterCard, twitterDescription, twitterImage, twitterImageAlt, twitterTitle]);

  return null;
}
