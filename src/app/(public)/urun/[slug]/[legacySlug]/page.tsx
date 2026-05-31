import type { Metadata } from 'next';
import { notFound, permanentRedirect } from 'next/navigation';
import { getCanonicalProductSlugByAnySegment } from '../../../../_lib/productSnapshot';

interface LegacyProductRedirectPageProps {
  params: Promise<{ slug: string; legacySlug: string }>;
}

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  robots: { index: false, follow: true },
};

export default async function LegacyProductRedirectPage({ params }: LegacyProductRedirectPageProps) {
  const { slug, legacySlug } = await params;
  const canonicalSlug = getCanonicalProductSlugByAnySegment(slug, legacySlug);

  if (!canonicalSlug) {
    notFound();
  }

  permanentRedirect(`/urun/${encodeURIComponent(canonicalSlug)}`);
}
