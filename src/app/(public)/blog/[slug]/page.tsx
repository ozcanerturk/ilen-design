import type { Metadata } from 'next';
import BlogPostClient from './BlogPostClient';

interface BlogPostPageProps {
  params: Promise<{ slug: string }>;
}

// Slug bazli SEO metadata, Faz 9'da Firestore REST API ile build-time fetch'e
// gecirilecek. Su an sadece title'a slug'i ekliyoruz.
export async function generateMetadata({ params }: BlogPostPageProps): Promise<Metadata> {
  const { slug } = await params;
  const readableTitle = slug
    .split('-')
    .map((s) => s.charAt(0).toUpperCase() + s.slice(1))
    .join(' ');
  return {
    title: `${readableTitle} | İlen Design Blog`,
    description: 'İlen Design blog yazisi - ahsap saksi, bahce citi ve dis mekan tasarimlari hakkinda.',
  };
}

export default function BlogPostPage() {
  return <BlogPostClient />;
}
