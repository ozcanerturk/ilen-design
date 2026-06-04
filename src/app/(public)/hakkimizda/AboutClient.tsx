'use client';

import About from '@/src/legacy-pages/About';

// SSR ETKIN: onceden dynamic(..., { ssr: false }) idi. About zaten ilk render'i
// build snapshot'tan SENKRON okuyor (getAboutImages) -> deterministik; ayrica
// icerigin buyuk kismi statik metin. Bu yuzden ssr:false'a gerek yok: 'use client'
// bilesen Next tarafindan SSR edilir -> tum hikaye/degerler metni + ilk gorsel ham
// HTML'de gelir, hydration sonrasi carousel autoplay + canli tazeleme calisir.
// (Carousel/autoplay zaten useEffect icinde, mount sonrasi -> hydration-safe.)
export default function AboutClient() {
  return <About />;
}
