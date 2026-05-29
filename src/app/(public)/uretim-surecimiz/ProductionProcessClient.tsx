'use client';

import dynamic from 'next/dynamic';

const ProductionProcess = dynamic(() => import('@/src/legacy-pages/ProductionProcess'), {
  ssr: false,
  loading: () => (
    <div className="min-h-screen pt-[calc(var(--app-header-height,6rem)+2rem)] text-center">
      <span className="inline-block h-8 w-8 rounded-full border-4 border-[#D4AF37] border-t-transparent animate-spin" aria-hidden="true" />
    </div>
  ),
});

export default function ProductionProcessClient() {
  return <ProductionProcess />;
}
