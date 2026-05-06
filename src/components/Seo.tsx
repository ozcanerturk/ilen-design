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

const upsertMeta = (selector: string, attrs: Record<string, string>) => {
  let el = document.head.querySelector<HTMLMetaElement>(selector);
  if (!el) {
    el = document.createElement('meta');
    document.head.appendChild(el);
  }

  el.setAttribute('data-seo', 'true');
  Object.entries(attrs).forEach(([key, value]) => {
    el?.setAttribute(key, value);
  });
};

const removeManagedTag = (selector: string) => {
  document.head
    .querySelectorAll<HTMLElement>(`${selector}[data-seo="true"], ${selector}[data-prerender-seo="true"]`)
    .forEach((el) => el.remove());
};

const removeManagedStructuredData = () => {
  document.head
    .querySelectorAll<HTMLScriptElement>(
      'script[type="application/ld+json"][data-seo="true"], script[type="application/ld+json"][data-prerender-seo="true"]'
    )
    .forEach((el) => el.remove());
};

const removeAllManagedSeoTags = () => {
  document.head
    .querySelectorAll<HTMLElement>(
      [
        'meta[data-seo="true"]',
        'meta[data-prerender-seo="true"]',
        'link[rel="canonical"][data-seo="true"]',
        'link[rel="canonical"][data-prerender-seo="true"]',
        'script[type="application/ld+json"][data-seo="true"]',
        'script[type="application/ld+json"][data-prerender-seo="true"]',
      ].join(', ')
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

const upsertCanonical = (href: string) => {
  let el = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  if (!el) {
    el = document.createElement('link');
    el.setAttribute('rel', 'canonical');
    document.head.appendChild(el);
  }
  el.setAttribute('data-seo', 'true');
  el.setAttribute('href', href);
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
  const structuredDataJson = useMemo(() => {
    if (!structuredData) return null;
    return JSON.stringify(Array.isArray(structuredData) ? structuredData : [structuredData]);
  }, [structuredData]);

  useEffect(() => {
    document.title = title;
    removeAllManagedSeoTags();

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
    }
    if (ogDescription) {
      upsertMeta('meta[property="og:description"]', { property: 'og:description', content: ogDescription });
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
    }
    if (ogSiteName) {
      upsertMeta('meta[property="og:site_name"]', { property: 'og:site_name', content: ogSiteName });
    }
    if (ogUrl) {
      upsertMeta('meta[property="og:url"]', { property: 'og:url', content: ogUrl });
    }
    if (twitterCard) {
      upsertMeta('meta[name="twitter:card"]', { name: 'twitter:card', content: twitterCard });
      upsertMeta('meta[name="twitter:title"]', { name: 'twitter:title', content: twitterTitle || ogTitle || title });
      if (twitterDescription || ogDescription || description) {
        upsertMeta('meta[name="twitter:description"]', {
          name: 'twitter:description',
          content: twitterDescription || ogDescription || description || '',
        });
      }
      if (twitterImage || ogImage) {
        upsertMeta('meta[name="twitter:image"]', { name: 'twitter:image', content: twitterImage || ogImage || '' });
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
    if (structuredDataJson) {
      upsertStructuredData(structuredDataJson);
    } else {
      removeManagedStructuredData();
    }
  }, [canonical, description, ogDescription, ogImage, ogImageAlt, ogLocale, ogSiteName, ogTitle, ogType, ogUrl, robots, structuredDataJson, title, twitterCard, twitterDescription, twitterImage, twitterImageAlt, twitterTitle]);

  return null;
}
