import { existsSync, readFileSync } from 'node:fs';
import { extname, join, normalize } from 'node:path';
import { pathToFileURL } from 'node:url';

const localAssetExtensions = new Set([
  '.avif',
  '.gif',
  '.jpg',
  '.jpeg',
  '.png',
  '.svg',
  '.webp',
]);

const isRecord = (value) =>
  value !== null && typeof value === 'object' && !Array.isArray(value);

const placeholderTextValues = new Set([
  'baslik',
  'başlık',
  'alt metin',
  'alt yazı',
  'alt yazi',
  'buton yazısı',
  'buton yazisi',
  'kucuk etiket',
  'küçük etiket',
  'logo/metin',
  'rozet',
  'tarih rozeti',
]);

const normalizeSnapshotText = (value) =>
  String(value).trim().replace(/\s+/g, ' ').toLocaleLowerCase('tr-TR');

const isPlaceholderText = (value) => {
  if (typeof value !== 'string') return false;
  const normalized = normalizeSnapshotText(value);
  if (!normalized) return false;
  if (placeholderTextValues.has(normalized)) return true;

  const repeatedAltYazi = normalized
    .split(' ')
    .every((part, index) => (
      index % 2 === 0
        ? part === 'alt'
        : part === 'yazı' || part === 'yazi'
    ));

  return repeatedAltYazi && normalized.split(' ').length >= 4;
};

const isWeakSeoImageAlt = (product) => {
  if (!isRecord(product)) return false;
  if (typeof product.name !== 'string' || !product.name.trim()) return false;

  const alt = typeof product.seoImageAlt === 'string' ? product.seoImageAlt.trim() : '';
  return !alt || alt === '- İlen Design' || alt === 'İlen Design' || alt === '- ilen Design' || alt === 'ilen Design';
};

const isRemoteUrl = (url) =>
  typeof url === 'string' && /^https?:\/\//i.test(url);

const collectPlaceholderTextIssues = (snapshot) => {
  const checks = [
    {
      path: 'heroBanners',
      fields: ['title', 'subtitle', 'buttonText', 'badge'],
    },
    {
      path: 'promoPosters',
      fields: ['title', 'subtitle', 'eyebrow', 'dateLabel', 'logoText'],
    },
  ];
  const issues = [];

  checks.forEach(({ path, fields }) => {
    const items = Array.isArray(snapshot?.[path]) ? snapshot[path] : [];
    items.forEach((item, index) => {
      if (!isRecord(item) || item.isActive === false) return;
      fields.forEach((field) => {
        if (isPlaceholderText(item[field])) {
          issues.push(`${path}[${index}].${field}: ${item[field]}`);
        }
      });
    });
  });

  return issues;
};

const collectWeakSeoImageAltIssues = (snapshot) => {
  const productLists = [
    ['allProducts', snapshot?.allProducts],
    ['homeProducts.deals', snapshot?.homeProducts?.deals],
    ['homeProducts.bestSellers', snapshot?.homeProducts?.bestSellers],
    ['homeProducts.newArrivals', snapshot?.homeProducts?.newArrivals],
  ];
  const issues = [];

  productLists.forEach(([path, products]) => {
    if (!Array.isArray(products)) return;
    products.forEach((product, index) => {
      if (isWeakSeoImageAlt(product)) {
        issues.push(`${path}[${index}].seoImageAlt: ${product.seoImageAlt || '(bos)'}`);
      }
    });
  });

  return issues;
};

const collectRemotePromoPosterVariantIssues = (snapshot) => {
  const posters = Array.isArray(snapshot?.promoPosters) ? snapshot.promoPosters : [];
  const issues = [];

  posters.forEach((poster, posterIndex) => {
    if (!isRecord(poster) || poster.isActive === false) return;
    ['imageVariants', 'secondImageVariants'].forEach((field) => {
      const variants = Array.isArray(poster[field]) ? poster[field] : [];
      variants.forEach((variant, variantIndex) => {
        if (isRecord(variant) && isRemoteUrl(variant.url)) {
          issues.push(`promoPosters[${posterIndex}].${field}[${variantIndex}].url: ${variant.url}`);
        }
      });
    });
  });

  return issues;
};

const hasPositiveReviewAggregate = (product) => {
  if (!isRecord(product?.reviewAggregate)) return false;
  return (
    typeof product.reviewAggregate.ratingCount === 'number' &&
    product.reviewAggregate.ratingCount > 0 &&
    typeof product.reviewAggregate.ratingAverage === 'number' &&
    product.reviewAggregate.ratingAverage > 0
  );
};

const hasEmbeddedReviews = (product) =>
  Array.isArray(product?.reviews) && product.reviews.length > 0;

const collectReviewAggregateWithoutReviewsIssues = (snapshot) => {
  const productLists = [
    ['allProducts', snapshot?.allProducts],
    ['homeProducts.deals', snapshot?.homeProducts?.deals],
    ['homeProducts.bestSellers', snapshot?.homeProducts?.bestSellers],
    ['homeProducts.newArrivals', snapshot?.homeProducts?.newArrivals],
  ];
  const issues = [];

  productLists.forEach(([path, products]) => {
    if (!Array.isArray(products)) return;
    products.forEach((product, index) => {
      if (!isRecord(product) || !hasPositiveReviewAggregate(product) || hasEmbeddedReviews(product)) return;
      const id = typeof product.id === 'string' && product.id.trim()
        ? product.id.trim()
        : `index-${index}`;
      issues.push(`${path}[${index}](${id}): reviewAggregate var ama reviews bos`);
    });
  });

  return issues;
};

export const collectLocalAssetUrls = (value, urls = new Set()) => {
  if (typeof value === 'string') {
    const trimmed = value.trim();
    const [pathname] = trimmed.split(/[?#]/);
    if (
      pathname.startsWith('/') &&
      !pathname.startsWith('//') &&
      localAssetExtensions.has(extname(pathname).toLowerCase())
    ) {
      urls.add(pathname);
    }
    return urls;
  }

  if (Array.isArray(value)) {
    value.forEach((item) => collectLocalAssetUrls(item, urls));
    return urls;
  }

  if (isRecord(value)) {
    Object.values(value).forEach((item) => collectLocalAssetUrls(item, urls));
  }

  return urls;
};

export const validateHomepageSnapshotAssets = ({
  rootDir = process.cwd(),
  snapshotRelativePath = 'public/homepage-snapshot.json',
} = {}) => {
  const publicDir = join(rootDir, 'public');
  const snapshotPath = join(rootDir, snapshotRelativePath);

  if (!existsSync(snapshotPath)) {
    return {
      skipped: true,
      missingAssets: [],
    };
  }

  let snapshot;
  try {
    snapshot = JSON.parse(readFileSync(snapshotPath, 'utf8'));
  } catch (err) {
    throw new Error(`Homepage snapshot okunamadi: ${err.message}`, { cause: err });
  }

  const normalizedPublicDir = normalize(publicDir);
  const missingAssets = Array.from(collectLocalAssetUrls(snapshot))
    .filter((url) => {
      const relativePath = url.replace(/^\/+/, '');
      const assetPath = normalize(join(publicDir, relativePath));
      return !assetPath.startsWith(normalizedPublicDir) || !existsSync(assetPath);
    });
  const placeholderTextIssues = collectPlaceholderTextIssues(snapshot);
  const weakSeoImageAltIssues = collectWeakSeoImageAltIssues(snapshot);
  const remotePromoPosterVariantIssues = collectRemotePromoPosterVariantIssues(snapshot);
  const reviewAggregateWithoutReviewsIssues = collectReviewAggregateWithoutReviewsIssues(snapshot);

  return {
    skipped: false,
    missingAssets,
    placeholderTextIssues,
    weakSeoImageAltIssues,
    remotePromoPosterVariantIssues,
    reviewAggregateWithoutReviewsIssues,
  };
};

const runCli = () => {
  let result;
  try {
    result = validateHomepageSnapshotAssets();
  } catch (err) {
    console.error(err.message);
    process.exit(1);
  }

  if (result.skipped) {
    console.log('Homepage snapshot bulunamadi; asset dogrulamasi atlandi.');
    return;
  }

  if (result.missingAssets.length > 0) {
    console.error('Homepage snapshot eksik lokal asset referanslari iceriyor:');
    result.missingAssets.forEach((url) => console.error(`- ${url}`));
    process.exit(1);
  }

  if (result.placeholderTextIssues.length > 0) {
    console.error('Homepage snapshot placeholder vitrin metinleri iceriyor:');
    result.placeholderTextIssues.forEach((issue) => console.error(`- ${issue}`));
    process.exit(1);
  }

  if (result.weakSeoImageAltIssues.length > 0) {
    console.error('Homepage snapshot zayif urun gorsel alt metinleri iceriyor:');
    result.weakSeoImageAltIssues.forEach((issue) => console.error(`- ${issue}`));
    process.exit(1);
  }

  if (result.remotePromoPosterVariantIssues.length > 0) {
    console.error('Homepage snapshot promo poster icin uzak srcset varyantlari iceriyor:');
    result.remotePromoPosterVariantIssues.forEach((issue) => console.error(`- ${issue}`));
    process.exit(1);
  }

  if (result.reviewAggregateWithoutReviewsIssues.length > 0) {
    console.error('Homepage snapshot yorum ozetine sahip ama tekil yorumlari eksik urunler iceriyor:');
    result.reviewAggregateWithoutReviewsIssues.forEach((issue) => console.error(`- ${issue}`));
    process.exit(1);
  }

  console.log('Homepage snapshot asset referanslari dogrulandi.');
};

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  runCli();
}
