'use client';

import dynamic from 'next/dynamic';

// Legacy BlogPost komponenti react-router'in useParams ile slug okur.
// next.config.mjs alias'i react-router-dom'u Next shim'e yonlendirdigi icin
// useParams artik Next route params'ini doner; slug dogru gelir.
// MemoryRouter/Routes sarmaya gerek yok.
const BlogPost = dynamic(() => import('@/src/legacy-pages/BlogPost'), {
  ssr: false,
  loading: () => (
    <div className="min-h-screen pt-[calc(var(--app-header-height,6rem)+2rem)] text-center">
      <span className="inline-block h-8 w-8 rounded-full border-4 border-[#D4AF37] border-t-transparent animate-spin" aria-hidden="true" />
    </div>
  ),
});

export default function BlogPostClient() {
  return <BlogPost />;
}
