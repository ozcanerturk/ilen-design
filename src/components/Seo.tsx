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

const normalizeStructuredDataItems = (value: unknown): StructuredDataItem[] => {
  if (!value) return [];
  if (Array.isArray(value)) return value.flatMap(normalizeStructuredDataItems);
  if (typeof value === 'object') return [value as StructuredDataItem];
  return [];
};

const readPrerenderStructuredData = () => {
  const scripts = document.head.querySelectorAll<HTMLScriptElement>(
    'script[type="application/ld+json"][data-prerender-seo="true"]'
  );

  return Array.from(scripts).flatMap((script) => {
    try {
      return normalizeStructuredDataItems(JSON.parse(script.textContent || 'null'));
    } catch {
      return [];
    }
  });
};

const getManagedSelector = (selector: string) =>
  `${selector}[data-seo="true"], ${selector}[data-prerender-seo="true"]`;

const claimSeoElement = (el: HTMLElement) => {
  if (el.getAttribute('data-seo') !== 'true') {
    el.setAttribute('data-seo', 'true');
  }
  if (el.hasAttribute('data-prerender-seo')) {
    el.removeAttribute('data-prerender-seo');
  }
};

const upsertMeta = (selector: string, attrs: Record<string, string>) => {
  const managedEls = Array.from(document.head.querySelectorAll<HTMLMetaElement>(getManagedSelector(selector)));
  let el = managedEls[0] || document.head.querySelector<HTMLMetaElement>(selector);
  if (!el) {
    el = document.createElement('meta');
    document.head.appendChild(el);
  }

  managedEls.slice(1).forEach((duplicate) => duplicate.remove());
  claimSeoElement(el);
  Object.entries(attrs).forEach(([key, value]) => {
    if (el?.getAttribute(key) !== value) {
      el?.setAttribute(key, value);
    }
  });
};

const removeManagedTag = (selector: string) => {
  document.head
    .querySelectorAll<HTMLElement>(getManagedSelector(selector))
    .forEach((el) => el.remove());
};

const removeManagedStructuredData = () => {
  document.head
    .querySelectorAll<HTMLScriptElement>(
      'script[type="application/ld+json"][data-seo="true"], script[type="application/ld+json"][data-prerender-seo="true"]'
    )
    .forEach((el) => el.remove());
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

const upsertCanonical = (href: string) => {
  const managedEls = Array.from(document.head.querySelectorAll<HTMLLinkElement>(getManagedSelector('link[rel="canonical"]')));
  let el = managedEls[0] || document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  if (!el) {
    el = document.createElement('link');
    el.setAttribute('rel', 'canonical');
    document.head.appendChild(el);
  }

  managedEls.slice(1).forEach((duplicate) => duplicate.remove());
  claimSeoElement(el);
  if (el.getAttribute('rel') !== 'canonical') {
    el.setAttribute('rel', 'canonical');
  }
  if (el.getAttribute('href') !== href) {
    el.setAttribute('href', href);
  }
};

const upsertStructuredData = (json: string) => {
  const nextHash = hashString(json);
  const currentScripts = Array.from(
    document.head.querySelectorAll<HTMLScriptElement>(
      'script[type="application/ld+json"][data-seo="true"], script[type="application/ld+json"][data-prerender-seo="true"]'
    )
  );
  if (currentScripts.length === 1 && currentScripts[0].dataset.seoHash === nextHash) return;

  removeManagedStructuredData();

  const el = document.createElement('script');
  el.type = 'application/ld+json';
  el.setAttribute('data-seo', 'true');
  el.setAttribute('data-seo-jsonld', 'combined');
  el.setAttribute('data-seo-hash', nextHash);
  el.textContent = json;
  document.head.appendChild(el);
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
  const structuredDataItems = useMemo(() => normalizeStructuredDataItems(structuredData), [structuredData]);
  const structuredDataJson = useMemo(() => {
    if (structuredDataItems.length === 0) return null;
    return JSON.stringify(structuredDataItems);
  }, [structuredDataItems]);

  useEffect(() => {
    const prerenderStructuredData = structuredDataItems.length > 0 ? readPrerenderStructuredData() : [];
    document.title = title;

    if (description) {
      upsertMeta('meta[name="description"]', { name: 'description', content: description });
    } else {
      removeManagedTag('meta[name="description"]');
    }
    if (robots) {
      upsertMeta('meta[name="robots"]', { name: 'robots', content: robots });
    } else {
      removeManagedTag('meta[name="robots"]');
    }
    if (ogTitle) {
      upsertMeta('meta[property="og:title"]', { property: 'og:title', content: ogTitle });
    } else {
      removeManagedTag('meta[property="og:title"]');
    }
    if (ogDescription) {
      upsertMeta('meta[property="og:description"]', { property: 'og:description', content: ogDescription });
    } else {
      removeManagedTag('meta[property="og:description"]');
    }
    if (ogImage) {
      upsertMeta('meta[property="og:image"]', { property: 'og:image', content: ogImage });
    } else {
      removeManagedTag('meta[property="og:image"]');
    }
    if (ogImageAlt) {
      upsertMeta('meta[property="og:image:alt"]', { property: 'og:image:alt', content: ogImageAlt });
    } else {
      removeManagedTag('meta[property="og:image:alt"]');
    }
    if (ogType) {
      upsertMeta('meta[property="og:type"]', { property: 'og:type', content: ogType });
    } else {
      removeManagedTag('meta[property="og:type"]');
    }
    if (ogLocale) {
      upsertMeta('meta[property="og:locale"]', { property: 'og:locale', content: ogLocale });
    } else {
      removeManagedTag('meta[property="og:locale"]');
    }
    if (ogSiteName) {
      upsertMeta('meta[property="og:site_name"]', { property: 'og:site_name', content: ogSiteName });
    } else {
      removeManagedTag('meta[property="og:site_name"]');
    }
    if (ogUrl) {
      upsertMeta('meta[property="og:url"]', { property: 'og:url', content: ogUrl });
    } else {
      removeManagedTag('meta[property="og:url"]');
    }
    if (twitterCard) {
      upsertMeta('meta[name="twitter:card"]', { name: 'twitter:card', content: twitterCard });
      upsertMeta('meta[name="twitter:title"]', { name: 'twitter:title', content: twitterTitle || ogTitle || title });
      if (twitterDescription || ogDescription || description) {
        upsertMeta('meta[name="twitter:description"]', {
          name: 'twitter:description',
          content: twitterDescription || ogDescription || description || '',
        });
      } else {
        removeManagedTag('meta[name="twitter:description"]');
      }
      if (twitterImage || ogImage) {
        upsertMeta('meta[name="twitter:image"]', { name: 'twitter:image', content: twitterImage || ogImage || '' });
      } else {
        removeManagedTag('meta[name="twitter:image"]');
      }
    } else {
      removeManagedTag('meta[name="twitter:card"]');
      removeManagedTag('meta[name="twitter:title"]');
      removeManagedTag('meta[name="twitter:description"]');
      removeManagedTag('meta[name="twitter:image"]');
    }
    if (twitterImageAlt) {
      upsertMeta('meta[name="twitter:image:alt"]', { name: 'twitter:image:alt', content: twitterImageAlt });
    } else {
      removeManagedTag('meta[name="twitter:image:alt"]');
    }
    if (canonical) {
      upsertCanonical(canonical);
    } else {
      removeManagedTag('link[rel="canonical"]');
    }
    if (structuredDataItems.length > 0) {
      upsertStructuredData(JSON.stringify(mergeStructuredData(prerenderStructuredData, structuredDataItems)));
    } else {
      removeManagedStructuredData();
    }
  }, [canonical, description, ogDescription, ogImage, ogImageAlt, ogLocale, ogSiteName, ogTitle, ogType, ogUrl, robots, structuredDataItems, structuredDataJson, title, twitterCard, twitterDescription, twitterImage, twitterImageAlt, twitterTitle]);

  return null;
}
