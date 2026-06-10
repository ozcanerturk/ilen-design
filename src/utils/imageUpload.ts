import type { ImageVariantFormat, ResponsiveImageVariant, VariantConfig } from './imageVariants';

const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/avif'];
// AVIF kalite tavani. Detay/fullscreen netligi icin 0.88'e cekildi (onceki 0.80).
// Tek nokta: canvasToAvifFile encode'u ve createResponsiveVariantFiles cagrisi
// ayni tavani kullanir.
// PERF: 0.88 cok yuksekti -> AVIF dosyalari gereksiz buyuyordu (600w ~146KB) ve
// mobil/yavas baglantida LCP gorseli gec geliyordu. AVIF, WebP'den belirgin daha
// verimli oldugundan 0.65 tavani gozle fark edilmeyen kalitede ~2-3x kucuk dosya
// uretir. (Yalnizca yeni yuklenen/yeniden kaydedilen urunlere uygulanir.)
const AVIF_QUALITY_CAP = 0.65;
const MAX_SOURCE_IMAGE_SIZE_MB = 25;
const MAX_UPLOAD_IMAGE_SIZE_MB = 5;
const UPLOAD_TIMEOUT_MS = 30_000;
const IMAGE_DECODE_ERROR_MESSAGE =
  'Gorsel dosyasi tarayicida okunamadi. Lutfen JPEG, PNG, WebP veya AVIF formatinda baska bir dosya deneyin.';

const TURKISH_FILENAME_CHAR_MAP: Record<string, string> = {
  'ç': 'c',
  'ğ': 'g',
  'ı': 'i',
  'ö': 'o',
  'ş': 's',
  'ü': 'u',
};

const slugifyImageNameHint = (value: string): string => {
  const normalized = value
    .trim()
    .toLocaleLowerCase('tr-TR')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[çğıöşü]/g, (char) => TURKISH_FILENAME_CHAR_MAP[char] || char)
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);
  return normalized || 'gorsel';
};

const renameFileWithHint = (file: File, hint: string | undefined, fallbackName?: string): File => {
  if (!hint || !hint.trim()) {
    if (fallbackName && fallbackName !== file.name) {
      return new File([file], fallbackName, { type: file.type });
    }
    return file;
  }

  const slug = slugifyImageNameHint(hint);
  const dotIndex = file.name.lastIndexOf('.');
  const extension = dotIndex >= 0 ? file.name.slice(dotIndex) : '';
  const finalName = `${slug}${extension}`;
  if (finalName === file.name) return file;
  return new File([file], finalName, { type: file.type });
};

export interface UploadOptions {
  /**
   * SEO-friendly file name hint. Converted to a kebab-case slug and used as the
   * base file name before upload, so the resulting R2 URL contains the slug
   * (e.g. "ahsap-saksi-70x30x100.webp") instead of the raw UUID-only filename
   * the worker generates by default.
   */
  nameHint?: string;
}

type LoadedImage = {
  image: HTMLImageElement | ImageBitmap;
  width: number;
  height: number;
  cleanup: () => void;
};

type PreparedImage = {
  file: File;
  source: CanvasImageSource;
  width: number;
  height: number;
  cleanup: () => void;
};

const canEncodeImageType = (mimeType: string) => {
  const testCanvas = document.createElement('canvas');
  testCanvas.width = 1;
  testCanvas.height = 1;
  try {
    return testCanvas.toDataURL(mimeType).startsWith(`data:${mimeType}`);
  } finally {
    resetCanvas(testCanvas);
  }
};

let canEncodeWebpCache: boolean | null = null;

const canEncodeWebp = () => {
  if (canEncodeWebpCache !== null) return canEncodeWebpCache;
  canEncodeWebpCache = canEncodeImageType('image/webp');
  return canEncodeWebpCache;
};

const getImageBaseName = (file: File) => file.name.replace(/\.[^/.]+$/, '') || 'image';

let avifEncoderPromise: Promise<(imageData: ImageData, options: { quality: number; speed: number }) => Promise<ArrayBuffer>> | null = null;

const getAvifEncoder = () => {
  avifEncoderPromise ??= import('@jsquash/avif/encode').then((module) => module.default);
  return avifEncoderPromise;
};

const mapWithConcurrency = async <T, R>(
  items: T[],
  concurrency: number,
  mapper: (item: T, index: number) => Promise<R>
): Promise<R[]> => {
  if (items.length === 0) return [];

  const results = new Array<R>(items.length);
  let nextIndex = 0;
  const workerCount = Math.min(Math.max(1, Math.floor(concurrency)), items.length);

  await Promise.all(Array.from({ length: workerCount }, async () => {
    while (nextIndex < items.length) {
      const index = nextIndex;
      nextIndex += 1;
      results[index] = await mapper(items[index], index);
    }
  }));

  return results;
};

const resetCanvas = (canvas: HTMLCanvasElement) => {
  canvas.width = 0;
  canvas.height = 0;
};

const warnImageProcessingFallback = (message: string, error?: unknown) => {
  console.warn(`[imageUpload] ${message}`, error);
};

const loadImage = async (file: File): Promise<LoadedImage | null> => {
  try {
    if (typeof createImageBitmap !== 'undefined') {
      // imageOrientation: 'from-image' -> telefon fotograflarinin EXIF yonelimini
      // piksellere uygular. Boylece yan/ters donmus gorseller crop + upload sirasinda
      // dik islenir; cikti WebP/AVIF'te EXIF tasinmadigi icin cift donme olmaz.
      const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' });
      return {
        image: bitmap as unknown as HTMLImageElement, // Mock to satisfy signature where used with drawImage
        width: bitmap.width,
        height: bitmap.height,
        cleanup: () => {
          bitmap.close();
        },
      };
    }
  } catch (error) {
    warnImageProcessingFallback('createImageBitmap basarisiz. Fallback new Image() kullaniliyor.', error);
  }

  return new Promise((resolve) => {
    const img = new Image();
    const objectUrl = URL.createObjectURL(file);

    const cleanup = () => {
      img.onload = null;
      img.onerror = null;
      img.removeAttribute('src');
    };

    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      resolve({
        image: img,
        width: img.width,
        height: img.height,
        cleanup,
      });
    };

    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      cleanup();
      resolve(null);
    };

    img.src = objectUrl;
  });
};

const canvasToImageFile = (
  canvas: HTMLCanvasElement,
  fileName: string,
  mimeType: `image/${ImageVariantFormat}`,
  quality: number
): Promise<File> => {
  return new Promise((resolve, reject) => {
    try {
      canvas.toBlob(
        (blob) => {
          if (!blob) {
            reject(new Error(`Canvas ${mimeType} ciktisi uretilemedi.`));
            return;
          }

          resolve(new File([blob], fileName, { type: mimeType }));
        },
        mimeType,
        quality
      );
    } catch (error) {
      reject(new Error(`Canvas ${mimeType} ciktisi uretilemedi.`, { cause: error }));
    }
  });
};

const canvasToWebpFile = (canvas: HTMLCanvasElement, fileName: string, quality: number): Promise<File> =>
  canvasToImageFile(canvas, fileName, 'image/webp', quality);

const canvasToAvifFile = async (canvas: HTMLCanvasElement, fileName: string, quality: number): Promise<File> => {
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Canvas 2D context olusturulamadi.');
  }

  const encode = await getAvifEncoder();
  const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const avifBuffer = await encode(imageData, {
    // AVIF kalite tavani 0.88: onceki 0.80 detay/fullscreen'de hafif yumusama
    // birakıyordu. Her varyant AYRI dosya olarak yuklendiginden (5MB/limit dosya
    // basina) tek bir 1600w AVIF bu kalitede limite yaklasmiyor; bu yuzden tavan
    // netlik lehine yukseltildi. AVIF_QUALITY_CAP tek noktadan kontrol edilir.
    quality: Math.round(Math.min(quality, AVIF_QUALITY_CAP) * 100),
    speed: 7,
  });

  return new File([avifBuffer], fileName, { type: 'image/avif' });
};

const createTimeoutSignal = (timeoutMs: number) => {
  if (typeof AbortSignal.timeout === 'function') {
    return {
      signal: AbortSignal.timeout(timeoutMs),
      cleanup: () => {},
    };
  }

  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => {
    controller.abort();
  }, timeoutMs);

  return {
    signal: controller.signal,
    cleanup: () => window.clearTimeout(timeoutId),
  };
};

const createUploadTimeoutSignal = () => createTimeoutSignal(UPLOAD_TIMEOUT_MS);

const isUploadTimeoutError = (error: unknown) =>
  error instanceof DOMException && (error.name === 'AbortError' || error.name === 'TimeoutError');

const isUnsupportedAvifUploadError = (error: unknown) =>
  error instanceof Error &&
  error.message.includes('Sunucu hatasi (415)') &&
  error.message.toLowerCase().includes('avif') === false &&
  error.message.includes('WebP');

const getFirebaseIdToken = async () => {
  const { auth } = await import('../services/firebaseAuth');
  const token = await auth.currentUser?.getIdToken();
  if (!token) {
    throw new Error('Oturum suresi dolmus. Lutfen tekrar giris yapin.');
  }
  return token;
};

const prepareCompressedImage = async (
  file: File,
  quality = 0.85,
  maxDimension = 2048
): Promise<PreparedImage> => {
  const loaded = await loadImage(file);
  if (!loaded) {
    throw new Error(IMAGE_DECODE_ERROR_MESSAGE);
  }

  if (!canEncodeWebp()) {
    return {
      file,
      source: loaded.image,
      width: loaded.width,
      height: loaded.height,
      cleanup: loaded.cleanup,
    };
  }

  let { width, height } = loaded;
  if (width > maxDimension || height > maxDimension) {
    if (width > height) {
      height = Math.round((height * maxDimension) / width);
      width = maxDimension;
    } else {
      width = Math.round((width * maxDimension) / height);
      height = maxDimension;
    }
  }

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    resetCanvas(canvas);
    warnImageProcessingFallback('Canvas 2D context olusturulamadi. Orijinal gorsel kullaniliyor.');
    return {
      file,
      source: loaded.image,
      width: loaded.width,
      height: loaded.height,
      cleanup: loaded.cleanup,
    };
  }

  ctx.drawImage(loaded.image, 0, 0, width, height);

  let compressed: File;
  try {
    compressed = await canvasToWebpFile(canvas, `${getImageBaseName(file)}.webp`, quality);
  } catch (error) {
    resetCanvas(canvas);
    warnImageProcessingFallback('WebP sikistirma basarisiz oldu. Orijinal gorsel kullaniliyor.', error);
    return {
      file,
      source: loaded.image,
      width: loaded.width,
      height: loaded.height,
      cleanup: loaded.cleanup,
    };
  }

  if (compressed.size > file.size) {
    resetCanvas(canvas);
    return {
      file,
      source: loaded.image,
      width: loaded.width,
      height: loaded.height,
      cleanup: loaded.cleanup,
    };
  }

  loaded.cleanup();
  return {
    file: compressed,
    source: canvas,
    width,
    height,
    cleanup: () => {
      resetCanvas(canvas);
    },
  };
};

export const compressImage = (
  file: File,
  quality = 0.85,
  maxDimension = 2048
): Promise<File> => {
  return prepareCompressedImage(file, quality, maxDimension).then((prepared) => {
    prepared.cleanup();
    return prepared.file;
  });
};

const canvasToPngFile = (canvas: HTMLCanvasElement, fileName: string): Promise<File> =>
  new Promise((resolve, reject) => {
    try {
      canvas.toBlob(
        (blob) => {
          if (!blob) {
            reject(new Error('Canvas PNG ciktisi uretilemedi.'));
            return;
          }
          resolve(new File([blob], fileName, { type: 'image/png' }));
        },
        'image/png'
      );
    } catch (error) {
      reject(new Error('Canvas PNG ciktisi uretilemedi.', { cause: error }));
    }
  });

export interface CropRect {
  sx: number;
  sy: number;
  sWidth: number;
  sHeight: number;
}

// Kaynak dikdortgenin nereye cizilecegini (cikti canvas'i icindeki hedef
// dikdortgen) ve cizimden once doldurulacak arka plani belirleyen opsiyonel ek.
// Uzaklastirma (zoom-out) modunda gorsel cerceveyi tam kaplamayinca, gorsel daha
// kucuk bir hedef dikdortgene cizilir ve etrafta `background` ile letterbox
// (bar) olusur. Verilmezse gorsel tum canvas'i kaplar (eski cover davranisi).
export interface CropDestination {
  dx: number;
  dy: number;
  dWidth: number;
  dHeight: number;
  /** Letterbox bar rengi. Orn. '#ffffff'. Verilmezse seffaf (alpha) kalir. */
  background?: string;
}

// Crop adimi: ImageCropModal'in sectigi kaynak dikdortgenini (CropRect) verilen cikti
// boyutuna canvas'a cizip yeni bir File uretir. Cikti, downstream upload hattina (yine
// burada 0.92 ile yeniden sikistiran prepareCompressedImage) KAYNAK olur; bu yuzden
// near-lossless WebP (~0.95) ile yazilir ve KUCULTULMEZ (max varyant 1600w'in altina
// inilmez) - aksi halde cift sikistirma artefakti olusur. WebP encode edilemezse PNG
// fallback (ikisi de ALLOWED_IMAGE_TYPES icinde).
export const cropImageToFile = async (
  file: File,
  crop: CropRect,
  outputWidth: number,
  outputHeight: number,
  destination?: CropDestination
): Promise<File> => {
  const safeWidth = Math.max(1, Math.round(outputWidth));
  const safeHeight = Math.max(1, Math.round(outputHeight));

  const loaded = await loadImage(file);
  if (!loaded) {
    throw new Error(IMAGE_DECODE_ERROR_MESSAGE);
  }

  const canvas = document.createElement('canvas');
  canvas.width = safeWidth;
  canvas.height = safeHeight;

  try {
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Canvas 2D context olusturulamadi.');
    }

    if (destination) {
      // Letterbox modu: once arka plani doldur, sonra gorseli hedef dikdortgene ciz.
      if (destination.background) {
        ctx.fillStyle = destination.background;
        ctx.fillRect(0, 0, safeWidth, safeHeight);
      }
      ctx.drawImage(
        loaded.image,
        crop.sx,
        crop.sy,
        crop.sWidth,
        crop.sHeight,
        destination.dx,
        destination.dy,
        destination.dWidth,
        destination.dHeight
      );
    } else {
      ctx.drawImage(
        loaded.image,
        crop.sx,
        crop.sy,
        crop.sWidth,
        crop.sHeight,
        0,
        0,
        safeWidth,
        safeHeight
      );
    }

    const baseName = getImageBaseName(file);
    if (canEncodeWebp()) {
      try {
        return await canvasToWebpFile(canvas, `${baseName}.webp`, 0.95);
      } catch (error) {
        warnImageProcessingFallback('Crop WebP encode basarisiz. PNG fallback kullaniliyor.', error);
      }
    }
    return await canvasToPngFile(canvas, `${baseName}.png`);
  } finally {
    loaded.cleanup();
    resetCanvas(canvas);
  }
};

const createVariantCanvas = (
  prepared: PreparedImage,
  width: number
) => {
  const height = Math.round((prepared.height * width) / prepared.width);
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    resetCanvas(canvas);
    warnImageProcessingFallback(`${width}w varyant icin canvas 2D context olusturulamadi. Ana gorsel kullaniliyor.`);
    return null;
  }

  ctx.drawImage(prepared.source, 0, 0, width, height);
  return canvas;
};

const createResponsiveVariantFiles = async (
  prepared: PreparedImage,
  width: number,
  quality = 0.82
): Promise<Array<{ width: number; file: File; format: ImageVariantFormat }>> => {
  if (prepared.width <= 0 || width <= 0 || width > prepared.width) {
    return [];
  }

  const canvas = createVariantCanvas(prepared, width);
  const files: Array<{ width: number; file: File; format: ImageVariantFormat }> = [];
  if (!canvas) return files;
  const baseName = getImageBaseName(prepared.file);

  try {
    const webpFile = await canvasToWebpFile(canvas, `${baseName}-${width}w.webp`, quality);
    if (webpFile.size > 0) {
      files.push({ width, file: webpFile, format: 'webp' });
    }
  } catch (error) {
    warnImageProcessingFallback(`${width}w WebP varyant uretilemedi. Ana gorsel fallback kullanilacak.`, error);
  }

  try {
    const avifFile = await canvasToAvifFile(canvas, `${baseName}-${width}w.avif`, Math.min(quality, AVIF_QUALITY_CAP));
    if (avifFile.size > 0) {
      files.unshift({ width, file: avifFile, format: 'avif' });
    }
  } catch (error) {
    warnImageProcessingFallback(`${width}w AVIF varyant uretilemedi. WebP fallback kullaniliyor.`, error);
  } finally {
    resetCanvas(canvas);
  }

  return files;
};

const getEffectiveVariantConfigs = (variants: VariantConfig[], sourceWidth: number): VariantConfig[] => {
  if (sourceWidth <= 0) return [];

  const sortedVariants = [...variants]
    .filter((variant) => variant.width > 0)
    .sort((a, b) => a.width - b.width);
  const uniqueVariants = new Map<number, VariantConfig>();

  sortedVariants
    .filter((variant) => variant.width <= sourceWidth)
    .forEach((variant) => {
      uniqueVariants.set(variant.width, variant);
    });

  const maxRequestedWidth = sortedVariants.reduce((maxWidth, variant) => Math.max(maxWidth, variant.width), 0);
  const roundedSourceWidth = Math.round(sourceWidth);
  if (roundedSourceWidth > 0 && roundedSourceWidth < maxRequestedWidth && !uniqueVariants.has(roundedSourceWidth)) {
    const closestVariant =
      sortedVariants.find((variant) => variant.width >= roundedSourceWidth) ||
      sortedVariants[sortedVariants.length - 1];
    uniqueVariants.set(roundedSourceWidth, {
      width: roundedSourceWidth,
      suffix: `${roundedSourceWidth}w`,
      quality: closestVariant?.quality,
    });
  }

  return [...uniqueVariants.values()].sort((a, b) => a.width - b.width);
};

const uploadFileToCloudflareR2 = async (file: File, signal?: AbortSignal, token?: string): Promise<string> => {
  if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
    throw new Error('Sadece JPEG, PNG, WebP ve AVIF gorseller desteklenir.');
  }

  const uploadToken = token || await getFirebaseIdToken();

  const uploaderUrl = process.env.NEXT_PUBLIC_IMAGE_UPLOADER_URL;
  if (!uploaderUrl) {
    throw new Error('Gorsel yukleme servisi tanimli degil.');
  }

  const uploadForm = new FormData();
  uploadForm.append('image', file);

  const timeout = createUploadTimeoutSignal();
  const fetchSignal = signal ? AbortSignal.any([timeout.signal, signal]) : timeout.signal;
  let res: Response;
  try {
    res = await fetch(uploaderUrl, {
      method: 'POST',
      headers: { Authorization: `Bearer ${uploadToken}` },
      body: uploadForm,
      signal: fetchSignal,
    });
  } catch (error) {
    if (isUploadTimeoutError(error)) {
      throw new Error('Gorsel yukleme zaman asimina ugradi. Lutfen tekrar deneyin.', { cause: error });
    }
    throw error;
  } finally {
    timeout.cleanup();
  }

  if (!res.ok) {
    const errorText = await res.text();
    throw new Error(`Sunucu hatasi (${res.status}): ${errorText}`);
  }

  const data = await res.json();
  if (!data.success || typeof data.url !== 'string') {
    throw new Error(data.error || 'Yukleme basarisiz');
  }

  return data.url;
};

// Bir gorsel URL'inden R2 obje key'ini (dosya adi) cikarir. Yalnizca bizim gorsel
// host'larimizdan gelen URL'ler icin; baskasi icin null (yanlislikla silme onlenir).
const R2_DELETABLE_HOSTS = new Set([
  'image-uploader.ilendesignn.workers.dev',
  'images.ilendesign.com',
]);

const extractR2Key = (url: string): string | null => {
  if (!url || typeof url !== 'string') return null;
  try {
    const parsed = new URL(url);
    if (!R2_DELETABLE_HOSTS.has(parsed.hostname)) return null;
    // /cdn-cgi/image/... sarmali URL'lerde gercek kaynak en sondaki tam URL'dir;
    // ama silme icin DAIMA dogrudan worker URL'i kullanilmali (bu fonksiyona zaten
    // ham variant.url gelir). Key = pathname'in son segmenti.
    const key = parsed.pathname.replace(/^\/+/, '');
    if (!key || key.includes('/')) return null; // alt klasor yok; duz dosya adi bekleriz
    return key;
  } catch {
    return null;
  }
};

// Bir urunun TUM gorsel URL'lerini toplar: ana gorsel + ana varyantlar (avif+webp,
// tum genislikler) + galeri gorselleri + galeri varyantlari. R2 silme icin kullanilir.
export const collectProductImageUrls = (product: {
  imageUrl?: string;
  imageVariants?: ResponsiveImageVariant[];
  gallery?: string[];
  galleryImageVariants?: Record<string, ResponsiveImageVariant[]>;
}): string[] => {
  const urls: string[] = [];
  if (product.imageUrl) urls.push(product.imageUrl);
  (product.imageVariants || []).forEach((v) => v?.url && urls.push(v.url));
  (product.gallery || []).forEach((g) => g && urls.push(g));
  Object.values(product.galleryImageVariants || {}).forEach((variants) =>
    (variants || []).forEach((v) => v?.url && urls.push(v.url))
  );
  return [...new Set(urls)];
};

// Bir objedeki (Firestore dokumani) TUM gorsel URL'lerini ALAN ADINDAN BAGIMSIZ,
// DERINLEMESINE tarayarak bulur. Yetim temizligi whitelist'i icin kritik: farkli
// koleksiyonlar farkli alan adlari kullaniyor (products: imageUrl/gallery,
// blogPosts: coverImageUrl, heroBanners: backgroundImage, vb.). Sabit alan listesi
// yerine, deger bizim gorsel host'larimizdan bir URL string'i ise topla -> hicbir
// gorsel kaynagini KACIRMAZ (eksik whitelist = gercek gorseli yetim sanip silme riski).
export const collectImageUrlsDeep = (value: unknown, acc: Set<string> = new Set()): Set<string> => {
  if (typeof value === 'string') {
    // Bizim gorsel host'larimizdan gelen URL'leri topla. /cdn-cgi/image sarmali da
    // olabilir; extractR2Key zaten host kontrolu yapip key cikariyor (degilse null).
    if (value.includes('http') && (value.includes('ilendesign') || value.includes('workers.dev'))) {
      acc.add(value);
    }
    return acc;
  }
  if (Array.isArray(value)) {
    for (const item of value) collectImageUrlsDeep(item, acc);
    return acc;
  }
  if (value && typeof value === 'object') {
    for (const v of Object.values(value as Record<string, unknown>)) collectImageUrlsDeep(v, acc);
  }
  return acc;
};

// Verilen gorsel URL'lerinin R2 obje key'lerini siler (admin auth). Worker
// `DELETE /admin/delete` JSON body {keys:[...]} bekler. Best-effort: hata firlatmaz,
// silinen sayiyi doner (urun silme akisini R2 hatasi bloklamasin).
export const deleteImagesFromR2 = async (urls: string[]): Promise<number> => {
  const uploaderUrl = process.env.NEXT_PUBLIC_IMAGE_UPLOADER_URL;
  if (!uploaderUrl) return 0;

  const keys = [...new Set(
    urls.map(extractR2Key).filter((k): k is string => k !== null)
  )];
  if (keys.length === 0) return 0;

  let token: string;
  try {
    token = await getFirebaseIdToken();
  } catch {
    return 0;
  }

  const endpoint = uploaderUrl.replace(/\/+$/, '') + '/admin/delete';
  // Worker istek basina 200 key sinirliyor -> partiler halinde gonder.
  let deleted = 0;
  for (let i = 0; i < keys.length; i += 200) {
    const batch = keys.slice(i, i + 200);
    try {
      const res = await fetch(endpoint, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ keys: batch }),
      });
      const data = await res.json().catch(() => null);
      if (res.ok && data?.success) deleted += typeof data.deleted === 'number' ? data.deleted : batch.length;
    } catch {
      // Best-effort: sessizce gec (urun zaten Firestore'dan silindi).
    }
  }
  return deleted;
};

export interface OrphanGcResult {
  totalScanned: number;
  orphanCount: number;
  deleted: number;
  dryRun: boolean;
  sampleOrphans: string[];
}

// MEVCUT yetim (orphan) R2 dosyalarini temizler. Cagiran TUM kullanilan gorsel
// URL'lerini (whitelist) verir; worker R2'yi listeleyip listede OLMAYAN dosyalari
// bulur. dryRun=true (varsayilan): yalnizca sayar, SILMEZ -> once kontrol et.
// dryRun=false: gercekten siler.
//
// GUVENLIK: usedUrls'ten cikan gecerli key sayisi worker tarafinda da kontrol edilir
// (cok azsa silme iptal). Cagiran her zaman once dryRun yapip sayiyi gormeli.
export const garbageCollectOrphanImages = async (
  usedUrls: string[],
  dryRun: boolean
): Promise<OrphanGcResult> => {
  const uploaderUrl = process.env.NEXT_PUBLIC_IMAGE_UPLOADER_URL;
  if (!uploaderUrl) throw new Error('Gorsel servisi tanimli degil.');

  const usedKeys = [...new Set(
    usedUrls.map(extractR2Key).filter((k): k is string => k !== null)
  )];
  if (usedKeys.length < 5) {
    throw new Error(`Guvenlik: kullanilan gorsel sayisi cok az (${usedKeys.length}). Once urunlerin yuklendiginden emin ol.`);
  }

  const token = await getFirebaseIdToken();
  const endpoint = uploaderUrl.replace(/\/+$/, '') + '/admin/gc';
  const res = await fetch(endpoint, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ usedKeys, dryRun }),
  });
  const data = await res.json().catch(() => null);
  if (!res.ok || !data?.success) {
    throw new Error(data?.error || `Yetim temizleme basarisiz (HTTP ${res.status}).`);
  }
  return {
    totalScanned: data.totalScanned ?? 0,
    orphanCount: data.orphanCount ?? 0,
    deleted: data.deleted ?? 0,
    dryRun: data.dryRun !== false,
    sampleOrphans: Array.isArray(data.sampleOrphans) ? data.sampleOrphans : [],
  };
};

export const uploadToCloudflareR2 = async (
  file: File,
  options?: { variants?: VariantConfig[] } & UploadOptions,
  signal?: AbortSignal
): Promise<string> => {
  if (file.size > MAX_SOURCE_IMAGE_SIZE_MB * 1024 * 1024) {
    throw new Error(`Gorsel ${MAX_SOURCE_IMAGE_SIZE_MB} MB sinirini asiyor.`);
  }

  const compressed = await compressImage(file);
  const renamed = renameFileWithHint(compressed, options?.nameHint);
  if (renamed.size > MAX_UPLOAD_IMAGE_SIZE_MB * 1024 * 1024) {
    throw new Error(`Sikistirilmis gorsel ${MAX_UPLOAD_IMAGE_SIZE_MB} MB sinirini asiyor.`);
  }

  return uploadFileToCloudflareR2(renamed, signal);
};

export const uploadResponsiveImageToCloudflareR2 = async (
  file: File,
  variants: VariantConfig[],
  options?: UploadOptions,
  signal?: AbortSignal
): Promise<{ url: string; variants: ResponsiveImageVariant[] }> => {
  if (file.size > MAX_SOURCE_IMAGE_SIZE_MB * 1024 * 1024) {
    throw new Error(`Gorsel ${MAX_SOURCE_IMAGE_SIZE_MB} MB sinirini asiyor.`);
  }

  const maxVariantWidth = variants.reduce((maxWidth, variant) => Math.max(maxWidth, variant.width), 0);
  // Ara/kaynak gorsel kalitesi yuksek tutuluyor (0.92): bu dosya tum varyantlara
  // (resize + AVIF/WebP) KAYNAK olur; dusuk tutulursa cift sikistirma artefakti
  // her varyanta tasinir ve detay/fullscreen'de bulaniklik/blok artar. Nihai
  // varyant boyutlari zaten PRODUCT_VARIANTS quality'leri ile kontrol ediliyor.
  const prepared = await prepareCompressedImage(file, 0.92, Math.max(1600, maxVariantWidth));
  if (prepared.file.size > MAX_UPLOAD_IMAGE_SIZE_MB * 1024 * 1024) {
    prepared.cleanup();
    throw new Error(`Sikistirilmis gorsel ${MAX_UPLOAD_IMAGE_SIZE_MB} MB sinirini asiyor.`);
  }

  const renamedPrepared: PreparedImage = {
    ...prepared,
    file: renameFileWithHint(prepared.file, options?.nameHint),
  };

  const variantFiles: Array<{ width: number; file: File; format: ImageVariantFormat }> = [];
  try {
    const effectiveVariants = getEffectiveVariantConfigs(variants, renamedPrepared.width);
    const variantFileGroups = await mapWithConcurrency(
      effectiveVariants,
      2,
      (variant) => createResponsiveVariantFiles(renamedPrepared, variant.width, variant.quality ?? 0.82)
    );
    variantFiles.push(...variantFileGroups.flat());
  } finally {
    prepared.cleanup();
  }

  const token = await getFirebaseIdToken();
  const uploadRequests = new Map<File, Promise<string>>();
  const uploadFileOnce = (nextFile: File) => {
    const existingRequest = uploadRequests.get(nextFile);
    if (existingRequest) return existingRequest;

    const nextRequest = uploadFileToCloudflareR2(nextFile, signal, token);
    uploadRequests.set(nextFile, nextRequest);
    return nextRequest;
  };

  const [url, uploadedVariants] = await Promise.all([
    uploadFileOnce(renamedPrepared.file),
    Promise.all(
      variantFiles.map(async (variant): Promise<ResponsiveImageVariant | null> => {
        try {
          return {
            width: variant.width,
            format: variant.format,
            url: await uploadFileOnce(variant.file),
          };
        } catch (error) {
          if (variant.format === 'avif' && isUnsupportedAvifUploadError(error)) {
            warnImageProcessingFallback(`${variant.width}w AVIF yukleme servisi tarafindan desteklenmiyor. WebP fallback kullaniliyor.`, error);
            return null;
          }
          throw error;
        }
      })
    ),
  ]);

  return { url, variants: uploadedVariants.filter((variant): variant is ResponsiveImageVariant => variant !== null) };
};

export const uploadResponsiveImagesToCloudflareR2 = async (
  files: File[],
  variants: VariantConfig[],
  options?: UploadOptions & {
    concurrency?: number;
    nameHintForFile?: (file: File, index: number) => string | undefined;
  },
  signal?: AbortSignal
): Promise<Array<{ url: string; variants: ResponsiveImageVariant[] }>> => {
  const concurrency = options?.concurrency ?? 2;

  return mapWithConcurrency(files, concurrency, (file, index) =>
    uploadResponsiveImageToCloudflareR2(
      file,
      variants,
      { nameHint: options?.nameHintForFile?.(file, index) ?? options?.nameHint },
      signal
    )
  );
};
