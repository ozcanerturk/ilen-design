'use client';

import type { PublicAboutImage } from '@/src/services/publicContentQueries';
import About from './About';

// SSR ETKIN: onceden dynamic(..., { ssr: false }) idi. About ilk render'ini
// server'dan prop gecirilen gorsellerle yapar (deterministik); ayrica icerigin
// buyuk kismi statik metin. Bu yuzden ssr:false'a gerek yok: 'use client'
// bilesen Next tarafindan SSR edilir -> tum hikaye/degerler metni + ilk gorsel ham
// HTML'de gelir, hydration sonrasi carousel autoplay + canli tazeleme calisir.
// (Carousel/autoplay zaten useEffect icinde, mount sonrasi -> hydration-safe.)
export default function AboutClient({ initialImages }: { initialImages: PublicAboutImage[] }) {
  return <About initialImages={initialImages} />;
}
