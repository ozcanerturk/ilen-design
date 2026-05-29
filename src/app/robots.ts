import type { MetadataRoute } from 'next';
import { canonicalUrl } from '@/src/utils/seo';

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
        disallow: ['/admin', '/admin/', '/*?*'],
      },
    ],
    sitemap: canonicalUrl('/sitemap.xml'),
  };
}
