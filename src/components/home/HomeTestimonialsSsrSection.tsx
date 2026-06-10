'use client';

import type { PublicTestimonial } from '@/src/services/publicContentQueries';
import TestimonialsSection from './TestimonialsSection';

type HomeTestimonialsSsrSectionProps = {
  initialTestimonials: PublicTestimonial[];
};

// Musteri yorumlari, build-time snapshot ile SERVER-render edilir (legacy Home'un
// IntersectionObserver gate + lazy chunk zinciri beklenmez); TestimonialsSection
// mount sonrasi fetchPublicTestimonials ile kendini tazeler.
export default function HomeTestimonialsSsrSection({ initialTestimonials }: HomeTestimonialsSsrSectionProps) {
  return (
    <div className="home-page-surface transition-colors duration-300">
      <TestimonialsSection initialTestimonials={initialTestimonials} />
    </div>
  );
}
