'use client';

import { useParams } from 'next/navigation';
import dynamic from 'next/dynamic';
import { MemoryRouter, Routes, Route } from 'react-router-dom';

// Legacy BlogPost komponenti react-router'in useParams ile slug okur.
// Next params'tan slug'i alip iceri yerel bir MemoryRouter ile bagliyoruz;
// hata verecek bir external navigate olursa MemoryRouter shadow eder.
const BlogPost = dynamic(() => import('@/src/legacy-pages/BlogPost'), {
  ssr: false,
  loading: () => (
    <div className="min-h-screen pt-[calc(var(--app-header-height,6rem)+2rem)] text-center">
      <span className="inline-block h-8 w-8 rounded-full border-4 border-[#D4AF37] border-t-transparent animate-spin" aria-hidden="true" />
    </div>
  ),
});

export default function BlogPostClient() {
  const params = useParams<{ slug: string }>();
  const slug = params?.slug ?? '';

  return (
    <MemoryRouter initialEntries={[`/blog/${slug}`]}>
      <Routes>
        <Route path="/blog/:slug" element={<BlogPost />} />
      </Routes>
    </MemoryRouter>
  );
}
