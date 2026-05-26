import { slugifySeo } from './utils/seoPath.js';

const SITE_URL = 'https://www.ilendesign.com';

const getCurrentPath = () =>
  window.location.pathname.replace(/\/+$/, '') || '/';

const getCanonicalRoutePath = (path: string) =>
  path === '/' ? '/' : `${path.replace(/\/+$/, '')}/`;

const getCanonicalPath = (path: string) => {
  const params = new URLSearchParams(window.location.search);
  if (path !== '/urunler' || !params.has('kategori')) return path;

  const category = params.get('kategori') || '';
  return category === 'indirimli'
    ? '/urunler/indirimli'
    : `/urunler/${encodeURIComponent(slugifySeo(category, 'kategori'))}`;
};

const isKnownPublicPath = (path: string) =>
  path === '/' ||
  path === '/urunler' ||
  path.startsWith('/urunler/') ||
  path.startsWith('/urun/') ||
  path === '/calismalarimiz' ||
  path === '/hakkimizda' ||
  path === '/iletisim' ||
  path === '/kullanim-sartlari' ||
  path === '/cerez-politikasi';

const path = getCurrentPath();
const canonical = document.querySelector<HTMLLinkElement>('link[rel="canonical"]');
if (canonical) {
  canonical.href = `${SITE_URL}${getCanonicalRoutePath(getCanonicalPath(path))}`;
}

if (path === '/admin' || path === '/favoriler' || !isKnownPublicPath(path)) {
  const robots = document.querySelector<HTMLMetaElement>('meta[name="robots"]');
  if (robots) {
    robots.content = 'noindex,nofollow,noarchive';
  }
}
