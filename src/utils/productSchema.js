// @ts-check

/**
 * @typedef {object} AggregateRatingInput
 * @property {number} ratingCount
 * @property {number} ratingAverage
 */

/**
 * @typedef {object} ReviewInput
 * @property {string} authorName
 * @property {number} rating
 * @property {string} comment
 * @property {string} [title]
 * @property {string} [datePublished]
 */

/**
 * @typedef {object} ReturnPolicyInput
 * @property {number} merchantReturnDays
 * @property {string} country
 */

/**
 * @typedef {object} ProductSchemaInput
 * @property {Record<string, any>} product
 * @property {string} productUrl
 * @property {string} description
 * @property {string[]} imageUrls
 * @property {string} siteName
 * @property {string} defaultImage
 * @property {AggregateRatingInput | null | undefined} [aggregateRating]
 * @property {ReviewInput[] | null | undefined} [reviews]
 * @property {string | null | undefined} [dateModified]
 * @property {ReturnPolicyInput | null | undefined} [returnPolicy]
 * @property {string | null | undefined} [videoUploadDate]
 */

/**
 * Iade politikasi dugumu (Offer.hasMerchantReturnPolicy). Google Merchant
 * Listings icin onerilen alan; eksikse Rich Results "hasMerchantReturnPolicy
 * alani eksik (istege bagli)" uyarisi verir. Degerler is karariyla: 14 gun
 * cayma hakki, musteri kaynakli iadelerde kargo aliciya ait (firma kaynakli
 * sorunlarda gorunur formda ucretsiz degisim belirtilir; bu schema dugumu
 * standart musteri-iadesi senaryosunu temsil eder).
 * @param {ReturnPolicyInput | null | undefined} policy
 */
const buildReturnPolicyNode = (policy) => {
  if (!policy) return null;
  const days = Math.floor(Number(policy.merchantReturnDays) || 0);
  if (days <= 0) return null;
  return {
    '@type': 'MerchantReturnPolicy',
    applicableCountry: policy.country || 'TR',
    returnPolicyCategory: 'https://schema.org/MerchantReturnFiniteReturnWindow',
    merchantReturnDays: days,
    returnMethod: 'https://schema.org/ReturnByMail',
    // DIKKAT: schema.org ReturnFeesEnumeration uyeleri: FreeReturn,
    // OriginalShippingFees, RestockingFees, ReturnFeesCustomerResponsibility,
    // ReturnShippingFees. Tarihce: (1) "ReturnShippingFeesCustomerResponsibility"
    // GECERSIZ enum'du (GSC "returnFees gecersiz enum"); (2) "ReturnShippingFees"
    // gecerli AMA Google yaninda returnShippingFeesAmount (sabit iade kargo
    // TUTARI) zorunlu kiliyor -> tutar degisken oldugu icin GSC'de 22 urunde
    // "returnShippingFeesAmount eksik" uyarisi cikti. Dogru deger:
    // ReturnFeesCustomerResponsibility = "iade kargosunu musteri oder, tutar
    // gercek kargo maliyetidir" — tutar alani GEREKTIRMEZ ve niyetimizle birebir.
    returnFees: 'https://schema.org/ReturnFeesCustomerResponsibility',
  };
};

/**
 * Kargo bilgisi dugumu (Offer.shippingDetails). Kargo ucreti urune/bolgeye gore
 * degistigi icin SABIT shippingRate YAZILMAZ (yaniltici olur; Search Console
 * "shippingRate eksik" uyarisi kabul edilen bilincli tercih). Buna karsilik
 * teslimat suresi (deliveryTime) verilir: hazirlik (handlingTime) 1-3 is gunu +
 * kargo (transitTime) 1-3 is gunu. Bu, "deliveryTime eksik" uyarisini giderir ve
 * Google'a teslimat kapsamini + suresini bildirir.
 * @param {string} country
 */
const buildShippingDetailsNode = (country) => ({
  '@type': 'OfferShippingDetails',
  shippingDestination: {
    '@type': 'DefinedRegion',
    addressCountry: country || 'TR',
  },
  deliveryTime: {
    '@type': 'ShippingDeliveryTime',
    handlingTime: {
      '@type': 'QuantitativeValue',
      minValue: 1,
      maxValue: 3,
      unitCode: 'DAY',
    },
    transitTime: {
      '@type': 'QuantitativeValue',
      minValue: 1,
      maxValue: 3,
      unitCode: 'DAY',
    },
  },
});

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
 * ISO tarih dizesini dogrula; gecersizse undefined dondur (schema'ya yazilmaz).
 * GELECEK tarihli deger BUGUNE kisilir: canli denetimde (Haziran 2026) bir urunun
 * dateModified'i 2026-08-04 cikti — Firestore'da ileri tarihli girilmis bir yorum
 * kaydi latestReviewAt'e sizmisti. Google gelecek tarihli dateModified/uploadDate'i
 * tutarsiz sinyal sayar; veri duzeltilse bile bir sonraki yanlis giriste schema
 * yine bozulmasin diye burada savunmaci kisitlama yapilir.
 * @param {string | null | undefined} value
 */
const normalizeDateModified = (value) => {
  if (typeof value !== 'string') return undefined;
  const trimmed = value.trim();
  if (!trimmed) return undefined;
  const ms = new Date(trimmed).getTime();
  if (!Number.isFinite(ms)) return undefined;
  return new Date(Math.min(ms, Date.now())).toISOString();
};

/**
 * @param {AggregateRatingInput | null | undefined} aggregate
 */
const buildAggregateRatingNode = (aggregate) => {
  if (!aggregate) return null;
  const count = Math.floor(Number(aggregate.ratingCount) || 0);
  const average = Number(aggregate.ratingAverage);
  if (count <= 0 || !Number.isFinite(average) || average <= 0) return null;
  return {
    '@type': 'AggregateRating',
    ratingValue: Math.round(average * 10) / 10,
    bestRating: 5,
    worstRating: 1,
    ratingCount: count,
    reviewCount: count,
  };
};

/**
 * @param {ReviewInput[] | null | undefined} reviews
 * @param {string} productUrl
 */
const buildReviewNodes = (reviews, productUrl) => {
  if (!Array.isArray(reviews) || reviews.length === 0) return null;
  const nodes = reviews
    .filter((review) =>
      review &&
      typeof review.authorName === 'string' &&
      review.authorName.trim() &&
      typeof review.comment === 'string' &&
      review.comment.trim() &&
      Number.isFinite(Number(review.rating))
    )
    .slice(0, 12)
    .map((review, index) => {
      const ratingValue = Math.max(1, Math.min(5, Math.round(Number(review.rating))));
      /** @type {Record<string, unknown>} */
      const node = {
        '@type': 'Review',
        '@id': `${productUrl}#review-${index + 1}`,
        author: { '@type': 'Person', name: String(review.authorName).trim() },
        reviewBody: String(review.comment).trim(),
        reviewRating: {
          '@type': 'Rating',
          ratingValue,
          bestRating: 5,
          worstRating: 1,
        },
      };
      if (review.title) node.name = String(review.title).trim();
      if (review.datePublished) node.datePublished = review.datePublished;
      return node;
    });
  return nodes.length > 0 ? nodes : null;
};

// YouTube URL'inden video kimligini cikarir (watch?v=, youtu.be/, embed/,
// shorts/...). utils/youtube.ts ile ayni desen; bu dosya (.js, importsuz) kendi
// kendine yeter kalsin diye inline.
/**
 * @param {string | null | undefined} url
 * @returns {string | null}
 */
const extractYoutubeIdForSchema = (url) => {
  if (typeof url !== 'string' || !url.trim()) return null;
  const match = url.match(
    /(?:youtu\.be\/|(?:www\.|m\.)?youtube(?:-nocookie)?\.com\/(?:embed\/|v\/|shorts\/|live\/|watch\?v=|watch\?.+&v=))([^&?/]+)/iu
  );
  const id = match && match[1] ? match[1].trim() : '';
  // YouTube video kimligi 11 karakter, URL-safe.
  return /^[a-zA-Z0-9_-]{11}$/u.test(id) ? id : null;
};

// VideoObject: urunun YouTube videosu varsa schema'ya eklenir. Google video rich
// result (kucuk video onizlemesi) gosterebilir -> CTR artar. thumbnailUrl YouTube'un
// statik onizleme adresinden uretilir; contentUrl/embedUrl gercek video baglantilari.
/**
 * @param {Record<string, any>} product
 * @param {string} productUrl
 * @param {string | null | undefined} uploadDate
 * @returns {Record<string, any> | null}
 */
const buildVideoObjectNode = (product, productUrl, uploadDate) => {
  const videoId = extractYoutubeIdForSchema(product?.youtubeUrl);
  if (!videoId) return null;

  // uploadDate Google icin ZORUNLU alandir. Gercek YouTube yukleme tarihini
  // bilmiyoruz; "bu icerigin sitede yayinlandigi tarih" (snapshot generatedAt /
  // urun dateModified) gecerli ve dogru bir vekildir. Hic tarih yoksa video
  // schema'sini EKLEMEYIZ (uploadDate'siz VideoObject Rich Results hatasi verir).
  const normalizedUploadDate = normalizeDateModified(uploadDate);
  if (!normalizedUploadDate) return null;

  const productName = typeof product?.name === 'string' ? product.name.trim() : 'Ürün';
  return {
    '@type': 'VideoObject',
    '@id': `${productUrl}#video`,
    name: `${productName} tanıtım videosu`,
    description: `${productName} ürününün İlen Design atölyesinden tanıtım/uygulama videosu.`,
    thumbnailUrl: [`https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`],
    contentUrl: `https://www.youtube.com/watch?v=${videoId}`,
    embedUrl: `https://www.youtube-nocookie.com/embed/${videoId}`,
    uploadDate: normalizedUploadDate,
  };
};

// Bilinen renk adlari (urun katalogu). Schema'daki `color` alani icin urun
// adindan/colorName'den GUVENILIR cikarim yapilir: serbest tahmin DEGIL, bu
// sabit listeyle eslesme. colorName alani bos oldugunda (snapshot'ta colorId
// var ama colorName yok) renk urun adinin icinde gomulu ("...Antrasit...");
// adi bu listeyle tarayip ilk eslesen rengi don.
const KNOWN_COLORS = [
  { match: /antrasit/iu, name: 'Antrasit' },
  { match: /\bbal\b/iu, name: 'Bal' },
  { match: /beyaz/iu, name: 'Beyaz' },
  { match: /\bham\b/iu, name: 'Ham' },
  { match: /mavi/iu, name: 'Mavi' },
  { match: /\bsar[ıi]\b/iu, name: 'Sarı' },
  { match: /turuncu/iu, name: 'Turuncu' },
];

/**
 * Urunun rengini cozer: once acik colorName alani, yoksa urun adindan bilinen
 * renk listesiyle eslesme. Hicbiri yoksa undefined (schema'ya color yazilmaz).
 * @param {Record<string, any>} product
 */
const resolveProductColor = (product) => {
  const explicit = typeof product?.colorName === 'string' ? product.colorName.trim() : '';
  if (explicit) return explicit;
  const name = typeof product?.name === 'string' ? product.name : '';
  const hit = KNOWN_COLORS.find((c) => c.match.test(name));
  return hit ? hit.name : undefined;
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
  aggregateRating,
  reviews,
  dateModified,
  returnPolicy,
  videoUploadDate,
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

  const aggregateNode = buildAggregateRatingNode(aggregateRating);
  const reviewNodes = buildReviewNodes(reviews, productUrl);
  // Video uploadDate vekili: urunun dateModified'i (rating tazeligi) varsa onu,
  // yoksa snapshot generatedAt (videoUploadDate) -> "icerik yayin tarihi".
  const videoNode = buildVideoObjectNode(product, productUrl, dateModified || videoUploadDate);
  const returnPolicyNode = buildReturnPolicyNode(returnPolicy);
  const shippingDetailsNode = returnPolicy
    ? buildShippingDetailsNode(returnPolicy.country)
    : null;
  // dateModified yalnizca gercek bir rating varken anlamlidir (yorum tazeligini
  // bildirir). Rating yoksa tarih yazmayiz -> tutarli/dogru sinyal.
  const normalizedDateModified = aggregateNode ? normalizeDateModified(dateModified) : undefined;
  const color = resolveProductColor(product);
  // priceValidUntil: Google fiyat zenginlestirmesi icin onerilen alan. Sabit
  // tarih bayatlardi; her build'de "siradaki yil sonu" (31 Aralik) hesaplanir
  // -> fiyatin gecerlilik suresi her zaman gelecekte kalir.
  const priceValidUntil = `${new Date().getUTCFullYear() + 1}-12-31`;

  return {
    '@context': 'https://schema.org',
    '@type': 'Product',
    '@id': `${productUrl}#product`,
    name: product?.name,
    description,
    image: productImages,
    category: product?.categoryName || product?.category,
    // Tum urunler ahsap; "ahşap saksı" sorgusuyla dogrudan eslesen kalici sinyal.
    material: 'Ahşap',
    ...(color ? { color } : {}),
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
      priceValidUntil,
      availability: product?.isAvailable === false ? 'https://schema.org/OutOfStock' : 'https://schema.org/InStock',
      itemCondition: 'https://schema.org/NewCondition',
      ...(shippingDetailsNode ? { shippingDetails: shippingDetailsNode } : {}),
      ...(returnPolicyNode ? { hasMerchantReturnPolicy: returnPolicyNode } : {}),
    },
    ...(normalizedDateModified ? { dateModified: normalizedDateModified } : {}),
    ...(aggregateNode ? { aggregateRating: aggregateNode } : {}),
    ...(reviewNodes ? { review: reviewNodes } : {}),
    ...(videoNode ? { video: videoNode } : {}),
  };
};
