import { fetchPriorityAttr } from '@/src/utils/fetchPriorityAttr';

// Hero (header) arka plan gorselini SSG <head>'ine preload ettirir. Bu sayfalar
// (PORTFOLYO/HAKKIMIZDA/YORUMLAR/SSS/ILETISIM/favoriler/uretim-surecimiz) hero
// gorseli ayri bir istek oldugu icin ilk paint'te yesil bg (#0a261d) gorunup
// gorsel sonradan "pop" ediyordu. App Router, component icindeki <link>'i
// <head>'e hoist eder -> tarayici gorseli HTML parse edilirken, paint'ten ONCE
// indirir. AVIF tercih edilir (modern, kucuk); webp fallback'i <picture> saglar.
//
// NOT: Onceden ReactDOM.preload({ fetchPriority }) kullaniliyordu; ancak React 19
// bu API'de fetchPriority'yi GECERSIZ camelCase attribute olarak yaziyor (lowercase
// key'i ise hic tanimiyor) -> fetchpriority sinyali kayboluyordu. Duz JSX <link> +
// fetchPriorityAttr ile gecerli lowercase `fetchpriority` uretilir.
//
// imageBase ornek: "/header-bg-1" -> /header-bg-1.avif preload edilir.
export default function HeroImagePreload({ imageBase }: { imageBase: string }) {
  return (
    <link
      rel="preload"
      as="image"
      href={`${imageBase}.avif`}
      type="image/avif"
      {...fetchPriorityAttr('high')}
    />
  );
}
