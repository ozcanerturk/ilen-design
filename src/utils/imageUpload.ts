import { auth } from '../services/firebaseAuth';
import type { ResponsiveImageVariant, VariantConfig } from './imageVariants';

const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_SOURCE_IMAGE_SIZE_MB = 25;
const MAX_UPLOAD_IMAGE_SIZE_MB = 5;

export const compressImage = (
  file: File,
  quality = 0.85,
  maxDimension = 2048
): Promise<File> => {
  return new Promise((resolve) => {
    const testCanvas = document.createElement('canvas');
    testCanvas.width = 1;
    testCanvas.height = 1;

    if (!testCanvas.toDataURL('image/webp').startsWith('data:image/webp')) {
      resolve(file);
      return;
    }

    const img = new Image();
    const objectUrl = URL.createObjectURL(file);

    img.onload = () => {
      URL.revokeObjectURL(objectUrl);

      let { width, height } = img;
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
        resolve(file);
        return;
      }

      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, width, height);
      ctx.drawImage(img, 0, 0, width, height);

      canvas.toBlob(
        (blob) => {
          if (!blob) {
            resolve(file);
            return;
          }

          const baseName = file.name.replace(/\.[^/.]+$/, '') || 'image';
          const compressed = new File([blob], `${baseName}.webp`, { type: 'image/webp' });

          resolve(blob.size > file.size * 3 ? file : compressed);
        },
        'image/webp',
        quality
      );
    };

    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(file);
    };

    img.src = objectUrl;
  });
};

const resizeImage = (
  file: File,
  width: number,
  quality = 0.82
): Promise<File> => {
  return new Promise((resolve) => {
    const img = new Image();
    const objectUrl = URL.createObjectURL(file);

    img.onload = () => {
      URL.revokeObjectURL(objectUrl);

      if (img.width <= width) {
        resolve(file);
        return;
      }

      const height = Math.round((img.height * width) / img.width);
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;

      const ctx = canvas.getContext('2d');
      if (!ctx) {
        resolve(file);
        return;
      }

      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, width, height);
      ctx.drawImage(img, 0, 0, width, height);

      canvas.toBlob(
        (blob) => {
          if (!blob) {
            resolve(file);
            return;
          }

          const baseName = file.name.replace(/\.[^/.]+$/, '') || 'image';
          resolve(new File([blob], `${baseName}-${width}w.webp`, { type: 'image/webp' }));
        },
        'image/webp',
        quality
      );
    };

    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(file);
    };

    img.src = objectUrl;
  });
};

const uploadFileToCloudflareR2 = async (file: File): Promise<string> => {
  if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
    throw new Error('Sadece JPEG, PNG ve WebP gorseller desteklenir.');
  }

  const token = await auth.currentUser?.getIdToken();
  if (!token) {
    throw new Error('Oturum suresi dolmus. Lutfen tekrar giris yapin.');
  }

  const uploaderUrl = import.meta.env.VITE_IMAGE_UPLOADER_URL;
  if (!uploaderUrl) {
    throw new Error('Gorsel yukleme servisi tanimli degil.');
  }

  const uploadForm = new FormData();
  uploadForm.append('image', file);

  const res = await fetch(uploaderUrl, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
    body: uploadForm,
  });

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
  _options?: { variants?: VariantConfig[] }
): Promise<string> => {
  if (file.size > MAX_SOURCE_IMAGE_SIZE_MB * 1024 * 1024) {
    throw new Error(`Gorsel ${MAX_SOURCE_IMAGE_SIZE_MB} MB sinirini asiyor.`);
  }

  const compressed = await compressImage(file);
  if (compressed.size > MAX_UPLOAD_IMAGE_SIZE_MB * 1024 * 1024) {
    throw new Error(`Sikistirilmis gorsel ${MAX_UPLOAD_IMAGE_SIZE_MB} MB sinirini asiyor.`);
  }

  return uploadFileToCloudflareR2(compressed);
};

export const uploadResponsiveImageToCloudflareR2 = async (
  file: File,
  variants: VariantConfig[]
): Promise<{ url: string; variants: ResponsiveImageVariant[] }> => {
  if (file.size > MAX_SOURCE_IMAGE_SIZE_MB * 1024 * 1024) {
    throw new Error(`Gorsel ${MAX_SOURCE_IMAGE_SIZE_MB} MB sinirini asiyor.`);
  }

  const compressed = await compressImage(file, 0.84, 1600);
  if (compressed.size > MAX_UPLOAD_IMAGE_SIZE_MB * 1024 * 1024) {
    throw new Error(`Sikistirilmis gorsel ${MAX_UPLOAD_IMAGE_SIZE_MB} MB sinirini asiyor.`);
  }

  const variantFiles = await Promise.all(
    variants.map(async (variant) => ({
      width: variant.width,
      file: await resizeImage(compressed, variant.width, variant.quality ?? 0.82),
    }))
  );

  const [url, uploadedVariants] = await Promise.all([
    uploadFileToCloudflareR2(compressed),
    Promise.all(
      variantFiles.map(async (variant) => ({
        width: variant.width,
        url: await uploadFileToCloudflareR2(variant.file),
      }))
    ),
  ]);

  return { url, variants: uploadedVariants };
};
