'use client';

import type { PublicTestimonial } from '@/src/services/publicContentQueries';
import Testimonials from '@/src/legacy-pages/Testimonials';

// SSR ETKIN: onceden dynamic(..., { ssr: false }) idi (yorumlar HTML'de
// gelmiyordu). Artik page.tsx (server) build snapshot'tan yorumlari okuyup
// initialTestimonials ile besler; bu 'use client' bileseni SSR edilir -> yorum
// kartlari ham HTML'de gelir (SEO + LCP), hydration sonrasi canli tazeleme devam eder.
export default function TestimonialsClient({ initialTestimonials }: { initialTestimonials?: PublicTestimonial[] | null }) {
  return <Testimonials initialTestimonials={initialTestimonials} />;
}
