export type ProductDimensionValue = string | number | null | undefined;

export const formatProductDimension = (value: ProductDimensionValue) => {
  if (typeof value === 'number') {
    return Number.isFinite(value) && value > 0 ? `${value} cm` : '';
  }

  if (typeof value !== 'string') return '';

  const normalizedValue = value.trim().replace(/\s+/g, ' ');
  if (!normalizedValue) return '';

  return /\bcm\b/iu.test(normalizedValue) ? normalizedValue : `${normalizedValue} cm`;
};

export const hasProductDimensionValue = (value: ProductDimensionValue) =>
  formatProductDimension(value).length > 0;
