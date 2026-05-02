import { useEffect } from 'react';

interface SeoProps {
  title: string;
  description?: string;
  canonical?: string;
  ogTitle?: string;
  ogDescription?: string;
  ogImage?: string;
  ogLocale?: string;
  ogSiteName?: string;
  ogUrl?: string;
  twitterCard?: string;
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
  const el = document.head.querySelector<HTMLElement>(`${selector}[data-seo="true"]`);
  el?.remove();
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

export default function Seo({
  title,
  description,
  canonical,
  ogTitle,
  ogDescription,
  ogImage,
  ogLocale,
  ogSiteName,
  ogUrl,
  twitterCard,
}: SeoProps) {
  useEffect(() => {
    document.title = title;

    if (description) {
      upsertMeta('meta[name="description"]', { name: 'description', content: description });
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
    } else {
      removeManagedTag('meta[name="twitter:card"]');
    }
    if (canonical) {
      upsertCanonical(canonical);
    } else {
      removeManagedTag('link[rel="canonical"]');
    }
  }, [canonical, description, ogDescription, ogImage, ogLocale, ogSiteName, ogTitle, ogUrl, title, twitterCard]);

  return null;
}
