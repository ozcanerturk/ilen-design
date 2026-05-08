// @ts-check

/**
 * @typedef {object} ProductSchemaInput
 * @property {Record<string, any>} product
 * @property {string} productUrl
 * @property {string} description
 * @property {string[]} imageUrls
 * @property {string} siteName
 * @property {string} defaultImage
 */

/**
 * @param {unknown} value
 */
const formatDimensionValue = (value) => {
  if (typeof value === 'number') {
    return Number.isFinite(value) && value > 0 ? `${value} cm` : '';
  }

  if (typeof value !== 'string') return '';

  const normalizedValue = value.trim().replace(/\s+/g, ' ');
  if (!normalizedValue) return '';

  return /\bcm\b/iu.test(normalizedValue) ? normalizedValue : `${normalizedValue} cm`;
};

/**
 * Shared ESM helper used by the Vite app and Node prerender script. Keep this
 * file as .js unless those callers are moved to a compiled shared package.
 *
 * @param {ProductSchemaInput} input
 */
export const buildProductSchemaData = ({
  product,
  productUrl,
  description,
  imageUrls,
  siteName,
  defaultImage,
}) => {
  const productImages = Array.isArray(imageUrls) && imageUrls.length > 0
    ? imageUrls
    : [defaultImage];
  const formattedHeight = formatDimensionValue(product?.dimensions?.height);
  const formattedWidth = formatDimensionValue(product?.dimensions?.width);
  const formattedDepth = formatDimensionValue(product?.dimensions?.depth);
  const dimensionProperties = [
    formattedHeight && { '@type': 'PropertyValue', name: 'Yükseklik', value: formattedHeight },
    formattedWidth && { '@type': 'PropertyValue', name: 'En', value: formattedWidth },
    formattedDepth && { '@type': 'PropertyValue', name: 'Uzunluk', value: formattedDepth },
  ].filter(Boolean);

  return {
    '@context': 'https://schema.org',
    '@type': 'Product',
    '@id': `${productUrl}#product`,
    name: product?.name,
    description,
    image: productImages,
    category: product?.categoryName || product?.category,
    sku: product?.sku || product?.id,
    productID: product?.id,
    brand: {
      '@type': 'Brand',
      name: product?.brand || siteName,
    },
    ...(dimensionProperties.length > 0 ? { additionalProperty: dimensionProperties } : {}),
    offers: {
      '@type': 'Offer',
      url: productUrl,
      priceCurrency: 'TRY',
      price: Number(product?.price || 0),
      availability: product?.isAvailable === false ? 'https://schema.org/OutOfStock' : 'https://schema.org/InStock',
      itemCondition: 'https://schema.org/NewCondition',
    },
  };
};
