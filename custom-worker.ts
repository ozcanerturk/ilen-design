// OpenNext Cloudflare worker'ini saran OZEL entrypoint.
//
// AMAC (HTML edge cache): Next.js App Router, RSC navigasyonu icin tum sayfa
// yanitlarina `Vary: rsc, next-router-state-tree, next-router-prefetch,
// next-router-segment-prefetch` header'i ekliyor. Cloudflare, Accept-Encoding
// disinda bir Vary degeri olan yanitlari EDGE'DE CACHE'LEMEZ -> her HTML istegi
// Worker'da yeniden render ediliyordu (~0.3-0.5s TTFB). Cloudflare dashboard'da
// bu header'i kaldiracak custom Transform Rule mevcut planda yok; bu yuzden
// Worker seviyesinde kaldiriyoruz.
//
// GUVENLIK (kritik): Vary YALNIZCA `text/html` yanitlardan kaldirilir. RSC
// prefetch yanitlari `text/x-component` doner ve AYNI URL'den gelir; eger onlardan
// da Vary kaldirilip cache'lenseydi, bir RSC payload'u tam-HTML istegine servis
// edilip sayfayi BOZARDI. content-type kontrolu bu karisimi onler. Ayrica
// Cloudflare Cache Rule'u `_rsc` query'li istekleri zaten cache disi birakir
// (iki katmanli koruma).
//
// DEPLOY: wrangler.jsonc `main` bu dosyayi gosterir. Bu dosya, opennext build'in
// urettigi .open-next/worker.js'i import eder (o yuzden once `opennextjs-cloudflare
// build` calismali). OpenNext'in tum named export'lari (Durable Object'ler)
// asagida AYNEN re-export edilir; aksi halde deploy "missing Durable Object class"
// ile patlar.

// @ts-expect-error: .open-next/worker.js opennext build sonrasi olusur (gitignore'da).
import openNextHandler, {
  DOQueueHandler,
  DOShardedTagCache,
  BucketCachePurge,
} from './.open-next/worker.js';

// OpenNext Durable Object'lerini AYNEN dis dunyaya ac (binding'ler bunlari bekler).
export { DOQueueHandler, DOShardedTagCache, BucketCachePurge };

const wrapped = {
  async fetch(request: Request, env: unknown, ctx: unknown): Promise<Response> {
    const response = await (openNextHandler as {
      fetch: (r: Request, e: unknown, c: unknown) => Promise<Response>;
    }).fetch(request, env, ctx);

    const contentType = response.headers.get('content-type') || '';
    // Yalnizca tam sayfa HTML yanitlarinda Vary'yi kaldir -> Cloudflare edge cache
    // devreye girebilir. RSC (text/x-component), JSON, asset vb. yanitlara DOKUNMA.
    if (contentType.includes('text/html')) {
      const newResponse = new Response(response.body, response);
      newResponse.headers.delete('Vary');
      return newResponse;
    }

    return response;
  },
};

export default wrapped;
