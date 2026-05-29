'use client';

import dynamic from 'next/dynamic';
import type { ComponentType } from 'react';

// Legacy (Vite/React Router) sayfalarini Next.js icinden client-only render eder.
// Faz 3+'da gercek SSG'ye gecirilene kadar Firestore'dan client-side veri ceken
// sayfalar bu wrapper ile dogrudan kullanilir.
//
// Kullanim:
//   const LegacyAbout = mountLegacyPage(() => import('@/src/legacy-pages/About'));
//   export default function AboutPage() { return <LegacyAbout />; }

export function mountLegacyPage<P extends object = Record<string, never>>(
  importer: () => Promise<{ default: ComponentType<P> }>
) {
  return dynamic(importer, {
    ssr: false,
    loading: () => (
      <div className="min-h-screen pt-[calc(var(--app-header-height,6rem)+2rem)] text-center">
        <span className="inline-block h-8 w-8 rounded-full border-4 border-[#D4AF37] border-t-transparent animate-spin" aria-hidden="true" />
      </div>
    ),
  });
}
