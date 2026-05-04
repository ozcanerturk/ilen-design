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
  const dimensionProperties = [
    product?.dimensions?.height && { '@type': 'PropertyValue', name: 'Yükseklik', value: `${product.dimensions.height} cm` },
    product?.dimensions?.width && { '@type': 'PropertyValue', name: 'En', value: `${product.dimensions.width} cm` },
    product?.dimensions?.depth && { '@type': 'PropertyValue', name: 'Uzunluk', value: `${product.dimensions.depth} cm` },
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
