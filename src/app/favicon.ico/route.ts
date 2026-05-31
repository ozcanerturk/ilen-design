export const dynamic = 'force-static';

// /favicon.ico -> /favicon/favicon.svg
// KRITIK: Location'i GORECELI (path-only) tutuyoruz. Onceki kod
// `new URL('/favicon/favicon.svg', request.url)` ile MUTLAK URL uretiyordu;
// Cloudflare Worker (OpenNext) ortaminda request.url'in host'u internal
// `localhost:3000` olabiliyor ve force-static prerender'da bu host gomuluyordu
// -> canli sayfada favicon `https://localhost:3000/favicon/favicon.svg`'ye
// gidip ERR_CONNECTION_REFUSED veriyordu. Goreceli Location'i tarayici her
// zaman mevcut origin'e (canli domain) gore cozer; host hic sabitlenmez.
export function GET() {
  return new Response(null, {
    status: 308,
    headers: { Location: '/favicon/favicon.svg' },
  });
}
