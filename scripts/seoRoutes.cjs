const aboutImage = 'https://image-uploader.ilendesignn.workers.dev/bbb42237-d6c2-47b1-ba8b-d04ca7b4a174-whatsapp-image-2026-04-30-at-19-18-12-800w.webp';

const staticSeoRoutes = Object.freeze([
  {
    path: '/',
    title: 'İlen Design | Ahşap Saksı ve Bahçe Çiti Tasarımları',
    description: 'İlen Design; el işçiliği ahşap saksı, bahçe çiti ve doğal dış mekan tasarımlarını özel ölçü seçenekleriyle sunar.',
    type: 'website',
  },
  {
    path: '/urunler',
    title: 'Tüm Ürünler | İlen Design',
    description: 'Koleksiyonumuzdaki tüm el işçiliği ahşap saksı, bahçe çiti ve dekoratif tasarımları keşfedin.',
    type: 'website',
  },
  {
    path: '/calismalarimiz',
    title: 'Çalışmalarımız | İlen Design',
    description: 'İlen Design tarafından tamamlanan ahşap saksı, bahçe çiti ve dış mekan tasarım çalışmalarını inceleyin.',
    type: 'website',
  },
  {
    path: '/blog',
    title: 'Blog | İlen Design',
    description: 'Ahşap saksı seçimi, bahçe çiti bakımı, dış mekan ahşap tasarımları ve daha fazlası — İlen Design rehber yazıları.',
    type: 'website',
    schemaType: 'CollectionPage',
  },
  {
    path: '/musteri-yorumlari',
    title: 'Müşteri Yorumları | İlen Design',
    description: 'İlen Design müşterilerinin ahşap saksı, bahçe çiti ve özel dış mekan tasarımları hakkındaki yorumlarını inceleyin.',
    type: 'website',
    schemaType: 'CollectionPage',
  },
  {
    path: '/sikca-sorulan-sorular',
    title: 'Sıkça Sorulan Sorular | İlen Design',
    description: 'İlen Design ürünleri, özel ölçü üretim, teslimat ve bakım süreci hakkında sıkça sorulan soruların yanıtlarını inceleyin.',
    type: 'website',
    schemaType: 'FAQPage',
  },
  {
    path: '/hakkimizda',
    title: 'Hakkımızda | İlen Design',
    description: 'İlen Design ekibini, doğal ahşap tasarım yaklaşımını ve üretim sürecini yakından tanıyın.',
    type: 'website',
    image: aboutImage,
  },
  {
    path: '/uretim-surecimiz',
    title: 'Üretim Sürecimiz | İlen Design',
    description: 'İlen Design atölyesinde el işçiliğiyle üretilen ahşap saksı ve bahçe çiti tasarımlarının üretim sürecini fotoğraf ve videoyla keşfedin.',
    type: 'website',
  },
  {
    path: '/iletisim',
    title: 'İletişim | İlen Design',
    description: 'Özel ölçü ahşap saksı, bahçe çiti ve dekoratif dış mekan ürünleri için İlen Design ile iletişime geçin.',
    type: 'website',
  },
  {
    path: '/kullanim-sartlari',
    title: 'Kullanım Şartları | İlen Design',
    description: 'İlen Design kullanım şartları, ürün bilgileri, sipariş süreci ve iletişim kanalları hakkında bilgilendirme metni.',
    type: 'website',
  },
  {
    path: '/cerez-politikasi',
    title: 'Çerez Politikası | İlen Design',
    description: 'İlen Design çerez kullanımı ve gizlilik tercihleri hakkında bilgi alın.',
    type: 'website',
  },
  // Cloudflare fallback returns 404, so these direct routes still need prerendered files.
  // Their noindex robots directive keeps them out of the sitemap.
  {
    path: '/favoriler',
    title: 'Favorilerim | İlen Design',
    description: 'İlen Design favori urun listenizi goruntuleyin.',
    type: 'website',
    robots: 'noindex,nofollow,noarchive',
  },
  {
    path: '/admin',
    title: 'Admin Paneli | İlen Design',
    description: 'İlen Design yonetim paneli.',
    type: 'website',
    robots: 'noindex,nofollow,noarchive',
  },
]);

const hasNoIndexRobots = (route) =>
  typeof route.robots === 'string' &&
  route.robots
    .split(',')
    .map((directive) => directive.trim().toLowerCase())
    .includes('noindex');

const staticSitemapRoutes = Object.freeze(
  staticSeoRoutes
    .filter((route) => route.includeInSitemap !== false && !hasNoIndexRobots(route))
    .map((route) => Object.freeze({ path: route.path }))
);

module.exports = {
  aboutImage,
  staticSeoRoutes,
  staticSitemapRoutes,
};
