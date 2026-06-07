// OpenNext Cloudflare worker'ini saran OZEL entrypoint.
//
// Iki amac:
//
// 1) VARY KALDIRMA (HTML): Next.js App Router, RSC navigasyonu icin tum sayfa
//    yanitlarina `Vary: rsc, next-router-*` ekliyor. Cloudflare, Accept-Encoding
//    disinda Vary degeri olan yanitlari cache'lemez. text/html yanitlardan Vary'yi
//    kaldiriyoruz (RSC text/x-component yanitlarina DOKUNMUYORUZ).
//
// 2) WORKER ICI HTML CACHE (Cache API): OpenNext mimarisinde Worker, Cloudflare
//    CDN cache'inin ONUNDE calisir -> Cache Rule'lar Worker-rendered HTML'e
//    UYGULANMAZ (cf-cache-status hep bos). Bu yuzden HTML'i Worker'in KENDISI
//    caches.default ile cache'liyor: ilk istek origin'den (prerender) gelir + cache'e
//    yazilir; sonraki istekler edge'den ANINDA doner (TTFB ~0.3s -> ~0.02s).
//
// GUVENLIK (kritik kosullar — hepsi saglanmali, aksi halde cache'lenmez):
//   - method GET
//   - yanit content-type text/html (RSC text/x-component HARIC -> yanlis payload
//     servis edilip sayfa bozulmasin)
//   - istekte `_rsc` query YOK (Next prefetch HARIC)
//   - cookie YOK (login/admin oturumu olan kullaniciya public cache servis edilmesin)
//   - yanit status 200
// Cache TTL kisa tutulur (CACHE_TTL): admin "Canliya Yayinla" sonrasi icerik en gec
// bu surede yenilenir (caches.default deploy zone-purge'unden ayri yasayabilir).
//
// DEPLOY: wrangler.jsonc `main` bu dosyayi gosterir; .open-next/worker.js'i import
// eder (once opennext build calismali). OpenNext'in Durable Object export'lari
// AYNEN re-export edilir; aksi halde deploy "missing Durable Object class" ile patlar.

// @ts-expect-error: .open-next/worker.js opennext build sonrasi olusur (gitignore'da).
import openNextHandler, {
  DOQueueHandler,
  DOShardedTagCache,
  BucketCachePurge,
} from './.open-next/worker.js';

// OpenNext Durable Object'lerini AYNEN dis dunyaya ac (binding'ler bunlari bekler).
export { DOQueueHandler, DOShardedTagCache, BucketCachePurge };

// Worker-ici HTML cache suresi (saniye). Kisa: icerik tazeligi (admin yayini) ile
// hiz arasinda denge. 1 saat -> tekrar ziyaretler aninda, icerik en gec 1 saatte taze.
const CACHE_TTL = 3600;

// Yalnizca bu public sayfa path'leri Worker-ici cache'e alinir. /admin, /api,
// asset'ler vb. ASLA cache'lenmez (dinamik / oturumlu / zaten asset-cache'li).
const isCacheablePath = (pathname: string): boolean =>
  pathname === '/' ||
  pathname.startsWith('/urun/') ||
  pathname.startsWith('/urunler') ||
  pathname.startsWith('/blog') ||
  pathname.startsWith('/hakkimizda') ||
  pathname.startsWith('/iletisim') ||
  pathname.startsWith('/musteri-yorumlari') ||
  pathname.startsWith('/sikca-sorulan-sorular') ||
  pathname.startsWith('/uretim-surecimiz') ||
  pathname.startsWith('/calismalarimiz');

const stripVary = (response: Response): Response => {
  const contentType = response.headers.get('content-type') || '';
  if (!contentType.includes('text/html')) return response;
  const next = new Response(response.body, response);
  next.headers.delete('Vary');
  return next;
};

const wrapped = {
  async fetch(request: Request, env: unknown, ctx: unknown): Promise<Response> {
    const url = new URL(request.url);
    const callOrigin = () =>
      (openNextHandler as {
        fetch: (r: Request, e: unknown, c: unknown) => Promise<Response>;
      }).fetch(request, env, ctx);

    // Worker-ici cache UYGUNLUK on-kontrolu (istek tarafi). Uymuyorsa cache'e hic
    // dokunmadan origin'e gec (Vary yine de text/html'den temizlenir).
    const eligibleRequest =
      request.method === 'GET' &&
      isCacheablePath(url.pathname) &&
      !url.searchParams.has('_rsc') &&
      !request.headers.has('cookie');

    if (!eligibleRequest) {
      return stripVary(await callOrigin());
    }

    // Cache key: tam URL (query dahil). _rsc zaten elendi; public sayfalar query'ye
    // bagli icerik uretmedigi icin bu guvenli ve basit.
    const cache = (globalThis as { caches: { default: Cache } }).caches.default;
    const cacheKey = new Request(url.toString(), { method: 'GET' });

    const cached = await cache.match(cacheKey);
    if (cached) return cached;

    const response = await callOrigin();
    const contentType = response.headers.get('content-type') || '';

    // Yanit tarafi UYGUNLUK: yalnizca 200 + text/html (RSC/yonlendirme/hata cache'lenmez).
    if (response.status === 200 && contentType.includes('text/html')) {
      const toCache = new Response(response.body, response);
      toCache.headers.delete('Vary');
      // Cache API'nin saklama suresi: kisa, kontrollu TTL (origin'in s-maxage=1yil
      // degerini EZER) -> icerik tazeligi korunur.
      toCache.headers.set('Cache-Control', `public, max-age=${CACHE_TTL}`);

      // Yaniti hem cache'e yaz (arka planda) hem kullaniciya don. Body bir kez
      // okunabildigi icin clone gerekir.
      (ctx as { waitUntil: (p: Promise<unknown>) => void }).waitUntil(
        cache.put(cacheKey, toCache.clone())
      );
      return toCache;
    }

    return stripVary(response);
  },
};

export default wrapped;
