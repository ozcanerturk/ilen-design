'use client';

import type { PublicFaq } from '@/src/services/publicContentQueries';
import FaqsSection from './FaqsSection';

type HomeFaqsSsrSectionProps = {
  initialFaqs: PublicFaq[];
};

// SSS bolumu, build-time snapshot ile SERVER-render edilir (legacy Home'un
// IntersectionObserver gate + lazy chunk zinciri beklenmez); FaqsSection mount
// sonrasi fetchPublicFaqs ile kendini tazeler.
export default function HomeFaqsSsrSection({ initialFaqs }: HomeFaqsSsrSectionProps) {
  return (
    <div className="home-page-surface transition-colors duration-300">
      <FaqsSection initialFaqs={initialFaqs} />
    </div>
  );
}
