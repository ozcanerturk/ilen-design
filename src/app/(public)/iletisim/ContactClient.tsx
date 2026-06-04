'use client';

import Contact from '@/src/legacy-pages/Contact';

// SSR ETKIN: onceden dynamic(..., { ssr: false }) idi. Contact'in ilk render'i
// DETERMINISTIK (status='idle', kvkkAccepted=false; window/reCAPTCHA erisimi
// SADECE event handler/async submit icinde, render'da degil) -> hydration-safe.
// ssr:false kaldirilinca 'use client' bilesen SSR edilir; iletisim formu +
// iletisim bilgileri ham HTML'de gelir (page.tsx'teki sr-only blok + JSON-LD'ye
// ek olarak gercek gorunur form da). Form gonderimi mount sonrasi calismaya devam eder.
export default function ContactClient() {
  return <Contact />;
}
