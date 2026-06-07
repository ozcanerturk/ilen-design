// Cloudflare Image Resizing (/cdn-cgi/image/) ile MEVCUT gorselleri yeniden
// yuklemeden, ON-THE-FLY kucultme.
//
// SORUN: Urun gorsellerinin AVIF varyantlari upload aninda yuksek kaliteyle
// (eski AVIF_QUALITY_CAP=0.88) uretilmis -> 600w AVIF ~150KB. Yavas baglantida
// LCP gorseli gec geliyordu. Yeni dusuk kalite config'i yalnizca YENI upload'lara
// etki ediyor; ~30 mevcut urunu yeniden yuklemek pratik degil.
//
// COZUM: Cloudflare Transformations (zone'da "Resize from any origin" acik).
// Gorsel URL'leri /cdn-cgi/image/<options>/<source> ile sarmalanir; Cloudflare
// kaynagi indirip istenen boyut+kalitede yeniden encode eder ve edge'de cache'ler.
//
// KRITIK (input format): Cloudflare Image Resizing AVIF'i GIRDI olarak KABUL ETMEZ
// (HTTP 415). Bu yuzden kaynak olarak WEBP varyantini kullaniriz (kabul edilir) ve
// `format=auto` ile cikti tarayiciya gore AVIF (destekliyorsa) veya WebP olur ->
// AVIF destekli tarayicilar yine AVIF alir ama ~150KB yerine ~40KB.
//
// Olcum: 600w WebP kaynak -> /cdn-cgi/image/width=600,quality=55,format=auto/
//   ~37KB (image/avif). Orijinal 600w AVIF 150KB idi -> ~%75 kuculme.

// Yalnizca kendi gorsel origin'lerimizi sarmala (guvenlik: rastgele URL proxy'lemeyiz).
const RESIZABLE_HOSTS = [
  'image-uploader.ilendesignn.workers.dev',
  'images.ilendesign.com',
];

// Varsayilan kalite. AVIF/WebP cikti icin 55 gozle fark edilmeyen kalitede
// belirgin kucuk dosya verir.
const DEFAULT_QUALITY = 55;

const isResizableUrl = (url: string): boolean => {
  if (!url || !url.startsWith('https://')) return false;
  // /cdn-cgi/image zaten sarmalanmis URL'i tekrar sarmalamayalim.
  if (url.includes('/cdn-cgi/image/')) return false;
  try {
    return RESIZABLE_HOSTS.includes(new URL(url).hostname);
  } catch {
    return false;
  }
};

export interface ImageResizeOptions {
  width?: number;
  quality?: number;
  // 'auto' (onerilen): tarayiciya gore AVIF/WebP. Belirli format gerekirse override.
  format?: 'auto' | 'avif' | 'webp';
}

// Tek bir gorsel URL'ini Cloudflare Image Resizing ile sarmalar. Sarmalanamayan
// (farkli host / zaten sarmalanmis / gecersiz) URL'leri AYNEN doner -> guvenli no-op.
export const resizeImageUrl = (url: string, options: ImageResizeOptions = {}): string => {
  if (!isResizableUrl(url)) return url;
  const opts: string[] = [];
  if (options.width && options.width > 0) opts.push(`width=${Math.round(options.width)}`);
  opts.push(`quality=${options.quality ?? DEFAULT_QUALITY}`);
  opts.push(`format=${options.format ?? 'auto'}`);
  // /cdn-cgi/image ANA domainden calisir (kaynak tam URL olarak eklenir).
  return `/cdn-cgi/image/${opts.join(',')}/${url}`;
};
