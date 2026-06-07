// React 19, camelCase `fetchPriority` JSX prop'unu HTML'e AYNEN `fetchPriority`
// (camelCase) attribute'u olarak yaziyor. Oysa gecerli/standart HTML attribute'u
// lowercase `fetchpriority`'dir; tarayicilar camelCase varyantini TANIMAZ. Sonuc:
// `<img fetchPriority="high">` yazan tum LCP gorselleri (anasayfa hero, urun
// kartlari, urun detay ana gorseli, blog) aslinda yuksek oncelik ALMIYORDU ->
// gorseller gec yukleniyordu.
//
// React lowercase `fetchpriority`'yi DOGRU cikarir (uretimde uyarisiz; dev'de
// yalnizca kozmetik bir konsol uyarisi). Bu yardimci, JSX'te yazilan camelCase
// degeri render'a verilmeden once gecerli lowercase attribute'a cevirir.
//
// Kullanim:
//   <img {...fetchPriorityAttr('high')} ... />
//   <img {...fetchPriorityAttr(isLcp ? 'high' : 'auto')} ... />
// 'auto' icin de attribute uretilir (tarayici varsayilani ile ayni; zararsiz).
export type FetchPriorityValue = 'high' | 'low' | 'auto';

export const fetchPriorityAttr = (
  value?: FetchPriorityValue
): { fetchpriority?: FetchPriorityValue } =>
  value ? { fetchpriority: value } : {};

// Ayni React 19 attribute-casing sorunu `<link rel="preload" as="image">`
// uzerindeki responsive prop'larda da var: camelCase `imageSrcSet`/`imageSizes`
// HTML'e AYNEN camelCase yaziliyor; gecerli/standart attribute lowercase
// `imagesrcset`/`imagesizes` (taryici camelCase'i tanimaz -> responsive preload
// CALISMIYOR, en kucuk varyant href'i preload edilip srcset yok sayiliyordu).
// Bu yardimci, link preload icin gecerli lowercase attribute'lari uretir.
export const imagePreloadAttrs = (opts: {
  imageSrcSet?: string;
  imageSizes?: string;
}): { imagesrcset?: string; imagesizes?: string } => ({
  ...(opts.imageSrcSet ? { imagesrcset: opts.imageSrcSet } : {}),
  ...(opts.imageSizes ? { imagesizes: opts.imageSizes } : {}),
});
