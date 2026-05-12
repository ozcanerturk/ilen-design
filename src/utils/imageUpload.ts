import { auth } from '../services/firebaseAuth';
import type { ResponsiveImageVariant, VariantConfig } from './imageVariants';

const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_SOURCE_IMAGE_SIZE_MB = 25;
const MAX_UPLOAD_IMAGE_SIZE_MB = 5;
const UPLOAD_TIMEOUT_MS = 30_000;
const IMAGE_DECODE_ERROR_MESSAGE =
  'Gorsel dosyasi tarayicida okunamadi. Lutfen JPEG, PNG veya WebP formatinda baska bir dosya deneyin.';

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

const canEncodeWebp = () => {
  const testCanvas = document.createElement('canvas');
  testCanvas.width = 1;
  testCanvas.height = 1;
  try {
    return testCanvas.toDataURL('image/webp').startsWith('data:image/webp');
  } finally {
    resetCanvas(testCanvas);
  }
};

const getImageBaseName = (file: File) => file.name.replace(/\.[^/.]+$/, '') || 'image';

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
      const bitmap = await createImageBitmap(file);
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

const canvasToWebpFile = (canvas: HTMLCanvasElement, fileName: string, quality: number): Promise<File> => {
  return new Promise((resolve, reject) => {
    try {
      canvas.toBlob(
        (blob) => {
          if (!blob) {
            reject(new Error('Canvas WebP ciktisi uretilemedi.'));
            return;
          }

          resolve(new File([blob], fileName, { type: 'image/webp' }));
        },
        'image/webp',
        quality
      );
    } catch (error) {
      reject(new Error('Canvas WebP ciktisi uretilemedi.', { cause: error }));
    }
  });
};

const createUploadTimeoutSignal = () => {
  if (typeof AbortSignal.timeout === 'function') {
    return {
      signal: AbortSignal.timeout(UPLOAD_TIMEOUT_MS),
      cleanup: () => {},
    };
  }

  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => {
    controller.abort();
  }, UPLOAD_TIMEOUT_MS);

  return {
    signal: controller.signal,
    cleanup: () => window.clearTimeout(timeoutId),
  };
};

const isUploadTimeoutError = (error: unknown) =>
  error instanceof DOMException && (error.name === 'AbortError' || error.name === 'TimeoutError');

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

const resizePreparedImage = (
  prepared: PreparedImage,
  width: number,
  quality = 0.82
): Promise<File> => {
  if (prepared.width <= width || prepared.width === 0) {
    return Promise.resolve(prepared.file);
  }

  const height = Math.round((prepared.height * width) / prepared.width);
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    resetCanvas(canvas);
    warnImageProcessingFallback(`${width}w varyant icin canvas 2D context olusturulamadi. Ana gorsel kullaniliyor.`);
    return Promise.resolve(prepared.file);
  }

  ctx.drawImage(prepared.source, 0, 0, width, height);

  return canvasToWebpFile(canvas, `${getImageBaseName(prepared.file)}-${width}w.webp`, quality)
    .catch((error) => {
      warnImageProcessingFallback(`${width}w WebP varyant uretilemedi. Ana gorsel kullaniliyor.`, error);
      return prepared.file;
    })
    .finally(() => {
      resetCanvas(canvas);
    });
};

const uploadFileToCloudflareR2 = async (file: File, signal?: AbortSignal): Promise<string> => {
  if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
    throw new Error('Sadece JPEG, PNG ve WebP gorseller desteklenir.');
  }

  const token = await auth.currentUser?.getIdToken(true);
  if (!token) {
    throw new Error('Oturum suresi dolmus. Lutfen tekrar giris yapin.');
  }

  const uploaderUrl = import.meta.env.VITE_IMAGE_UPLOADER_URL;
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
      headers: { Authorization: `Bearer ${token}` },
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

export const uploadToCloudflareR2 = async (
  file: File,
  _options?: { variants?: VariantConfig[] },
  signal?: AbortSignal
): Promise<string> => {
  if (file.size > MAX_SOURCE_IMAGE_SIZE_MB * 1024 * 1024) {
    throw new Error(`Gorsel ${MAX_SOURCE_IMAGE_SIZE_MB} MB sinirini asiyor.`);
  }

  const compressed = await compressImage(file);
  if (compressed.size > MAX_UPLOAD_IMAGE_SIZE_MB * 1024 * 1024) {
    throw new Error(`Sikistirilmis gorsel ${MAX_UPLOAD_IMAGE_SIZE_MB} MB sinirini asiyor.`);
  }

  return uploadFileToCloudflareR2(compressed, signal);
};

export const uploadResponsiveImageToCloudflareR2 = async (
  file: File,
  variants: VariantConfig[],
  signal?: AbortSignal
): Promise<{ url: string; variants: ResponsiveImageVariant[] }> => {
  if (file.size > MAX_SOURCE_IMAGE_SIZE_MB * 1024 * 1024) {
    throw new Error(`Gorsel ${MAX_SOURCE_IMAGE_SIZE_MB} MB sinirini asiyor.`);
  }

  const maxVariantWidth = variants.reduce((maxWidth, variant) => Math.max(maxWidth, variant.width), 0);
  const prepared = await prepareCompressedImage(file, 0.84, Math.max(1600, maxVariantWidth));
  if (prepared.file.size > MAX_UPLOAD_IMAGE_SIZE_MB * 1024 * 1024) {
    prepared.cleanup();
    throw new Error(`Sikistirilmis gorsel ${MAX_UPLOAD_IMAGE_SIZE_MB} MB sinirini asiyor.`);
  }

  const variantFiles: Array<{ width: number; file: File }> = [];
  try {
    for (const variant of variants) {
      variantFiles.push({
        width: variant.width,
        file: await resizePreparedImage(prepared, variant.width, variant.quality ?? 0.82),
      });
    }
  } finally {
    prepared.cleanup();
  }

  const uploadRequests = new Map<File, Promise<string>>();
  const uploadFileOnce = (nextFile: File) => {
    const existingRequest = uploadRequests.get(nextFile);
    if (existingRequest) return existingRequest;

    const nextRequest = uploadFileToCloudflareR2(nextFile, signal);
    uploadRequests.set(nextFile, nextRequest);
    return nextRequest;
  };

  const [url, uploadedVariants] = await Promise.all([
    uploadFileOnce(prepared.file),
    Promise.all(
      variantFiles.map(async (variant) => ({
        width: variant.width,
        url: await uploadFileOnce(variant.file),
      }))
    ),
  ]);

  return { url, variants: uploadedVariants };
};
