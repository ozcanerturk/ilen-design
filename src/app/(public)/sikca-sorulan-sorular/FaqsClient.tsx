'use client';

import type { PublicFaq } from '@/src/services/publicContentQueries';
import Faqs from '@/src/legacy-pages/Faqs';

// SSR ETKIN: onceden dynamic(..., { ssr: false }) ile client-only mount
// ediliyordu (icerik HTML'de gelmiyordu). Artik page.tsx (server) build
// snapshot'tan SSS'leri okuyup initialFaqs ile besler; bu 'use client' bileseni
// Next tarafindan SSR edilir -> sorular/cevaplar ham HTML'de gelir (SEO + LCP),
// hydration sonrasi ayni instance interaktif olur (acilir-kapanir + canli tazeleme).
// initialFaqs ilk render'i deterministik kildigi icin hydration mismatch yok.
export default function FaqsClient({ initialFaqs }: { initialFaqs?: PublicFaq[] | null }) {
  return <Faqs initialFaqs={initialFaqs} />;
}
