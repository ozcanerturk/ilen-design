'use client';

import ProductionProcess from '@/src/legacy-pages/ProductionProcess';

// SSR ETKIN: onceden dynamic(..., { ssr: false }) idi. ProductionProcess'in ilk
// render'i zaten DETERMINISTIK (images=[], settings bos, loading=true; veri
// useEffect'te mount sonrasi cekiliyor) -> hydration-safe. ssr:false'i kaldirinca
// 'use client' bilesen SSR edilir; hero + tanitim metni (DEFAULT_INTRO) ham
// HTML'de gelir. Atolye fotograflari/video build snapshot'ta YOK, bu yuzden eskisi
// gibi mount sonrasi client fetch ile gelir (galeri, ekran alti).
export default function ProductionProcessClient() {
  return <ProductionProcess />;
}
