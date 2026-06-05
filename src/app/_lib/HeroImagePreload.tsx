import ReactDOM from 'react-dom';

// Hero (header) arka plan gorselini SSG <head>'ine preload ettirir. Bu sayfalar
// (PORTFOLYO/HAKKIMIZDA/YORUMLAR/SSS/ILETISIM/favoriler/uretim-surecimiz) hero
// gorseli ayri bir istek oldugu icin ilk paint'te yesil bg (#0a261d) gorunup
// gorsel sonradan "pop" ediyordu. ReactDOM.preload, App Router SSG render'inda
// <head>'e <link rel="preload" as="image"> ekler -> tarayici gorseli HTML parse
// edilirken, paint'ten ONCE indirir. AVIF tercih edilir (modern, kucuk); webp
// fallback'i <picture> zaten saglar.
//
// imageBase ornek: "/header-bg-1" -> /header-bg-1.avif preload edilir.
export default function HeroImagePreload({ imageBase }: { imageBase: string }) {
  ReactDOM.preload(`${imageBase}.avif`, {
    as: 'image',
    type: 'image/avif',
    fetchPriority: 'high',
  });
  return null;
}
