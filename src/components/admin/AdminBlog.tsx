import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDocs,
  serverTimestamp,
  setDoc,
} from 'firebase/firestore/lite';
import {
  Bold,
  BookOpen,
  CheckCircle,
  ChevronDown,
  ChevronUp,
  Clock,
  Eye,
  EyeOff,
  FileText,
  Heading2,
  Heading3,
  Image as ImageIcon,
  Italic,
  Link2,
  List,
  ListOrdered,
  Pencil,
  Plus,
  Quote,
  Save,
  Search,
  Tag,
  Trash2,
  X,
} from 'lucide-react';
import { db } from '../../services/firebaseDb';
import {
  estimateReadingTimeMinutes,
  invalidateBlogCache,
  normalizeBlogPost,
  type BlogPost,
  type BlogPostStatus,
} from '../../services/blogQueries';
import { requestSeoDeploy } from '../../services/seoDeploy';
import { uploadResponsiveImageToCloudflareR2 } from '../../utils/imageUpload';
import { BANNER_VARIANTS, type ResponsiveImageVariant } from '../../utils/imageVariants';
import { useObjectUrl } from '../../hooks/useObjectUrls';
import { showAdminToast } from '../ui/AdminToast';
import { slugifySeo } from '../../utils/seoPath.js';
import { renderBlogContent } from '../../utils/blogContent';

interface AdminBlogProps {
  openSections: { [key: string]: boolean };
  toggleSection: (section: string) => void;
}

interface BlogFormState {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  content: string;
  coverImageUrl: string;
  coverImageVariants: ResponsiveImageVariant[];
  coverImageAlt: string;
  category: string;
  tagsInput: string;
  author: string;
  publishedAt: string;
  status: BlogPostStatus;
  seoTitle: string;
  seoDescription: string;
  seoKeywords: string;
  seoNoIndex: boolean;
}

const DEFAULT_FORM: BlogFormState = {
  id: '',
  slug: '',
  title: '',
  excerpt: '',
  content: '',
  coverImageUrl: '',
  coverImageVariants: [],
  coverImageAlt: '',
  category: '',
  tagsInput: '',
  author: 'İlen Design',
  publishedAt: '',
  status: 'draft',
  seoTitle: '',
  seoDescription: '',
  seoKeywords: '',
  seoNoIndex: false,
};

const POSTS_PER_PAGE = 8;

const getErrorMessage = (error: unknown) =>
  error instanceof Error ? error.message : typeof error === 'string' ? error : 'Bilinmeyen hata';

const buildSlugFromTitle = (title: string) => slugifySeo(title, 'blog');

const parseTags = (input: string): string[] =>
  input
    .split(',')
    .map((tag) => tag.trim())
    .filter((tag) => tag.length > 0)
    .slice(0, 12);

const formatTagsInput = (tags: string[] | undefined): string =>
  Array.isArray(tags) ? tags.join(', ') : '';

const todayIsoDate = () => new Date().toISOString().slice(0, 10);

const sanitizeForFirestore = <T extends Record<string, unknown>>(value: T): T => {
  return Object.fromEntries(
    Object.entries(value).filter(([, val]) => val !== undefined)
  ) as T;
};

const loadPosts = async (): Promise<BlogPost[]> => {
  const snapshot = await getDocs(collection(db, 'blogPosts'));
  const posts: BlogPost[] = [];
  snapshot.forEach((docSnap) => {
    const post = normalizeBlogPost(docSnap.id, docSnap.data() as Record<string, unknown>);
    if (post) posts.push(post);
  });
  return posts.sort((a, b) => {
    const aDate = a.publishedAt ? Date.parse(a.publishedAt) : 0;
    const bDate = b.publishedAt ? Date.parse(b.publishedAt) : 0;
    if (bDate !== aDate) return bDate - aDate;
    return a.title.localeCompare(b.title, 'tr');
  });
};

type EditorTab = 'editor' | 'preview';

export default function AdminBlog({ openSections, toggleSection }: AdminBlogProps) {
  const [posts, setPosts] = useState<BlogPost[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [editingPostId, setEditingPostId] = useState<string | null>(null);
  const [formData, setFormData] = useState<BlogFormState>(DEFAULT_FORM);
  const [coverImageFile, setCoverImageFile] = useState<File | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [autoSlug, setAutoSlug] = useState(true);
  const [page, setPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState<'all' | BlogPostStatus>('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [editorTab, setEditorTab] = useState<EditorTab>('editor');
  const contentTextareaRef = useRef<HTMLTextAreaElement | null>(null);

  const coverImagePreviewUrl = useObjectUrl(coverImageFile);
  const visibleCoverImage = coverImagePreviewUrl || formData.coverImageUrl;

  const refreshPosts = async () => {
    setIsLoading(true);
    try {
      const items = await loadPosts();
      setPosts(items);
    } catch (err) {
      showAdminToast('Blog yazilari yuklenemedi: ' + getErrorMessage(err));
    } finally {
      setIsLoading(false);
    }
  };

  const triggerBlogDeploy = (source: string, reason: string) => {
    void requestSeoDeploy({ source, reason, skipOnLocalhost: true })
      .then((result) => {
        if (result.triggered) {
          showAdminToast('Canlı yayın tetiklendi. Blog SEO çıktısı birkaç dakika içinde yenilenir.');
        } else if (result.throttled) {
          showAdminToast(`Canlı yayın zaten sırada. Yaklaşık ${result.retryAfterSeconds || 120} sn içinde tekrar istenebilir.`);
        } else if (!result.success) {
          showAdminToast(result.message || 'Canlı yayın isteği tamamlanamadı.');
        }
      })
      .catch((err) => {
        showAdminToast('Canlı yayın tetiklenemedi: ' + getErrorMessage(err));
      });
  };

  useEffect(() => {
    refreshPosts();
  }, []);

  const stats = useMemo(() => {
    let published = 0;
    let draft = 0;
    let totalReadingMinutes = 0;
    for (const post of posts) {
      if (post.status === 'published') published += 1;
      else draft += 1;
      if (post.readingTimeMinutes) totalReadingMinutes += post.readingTimeMinutes;
    }
    return { total: posts.length, published, draft, totalReadingMinutes };
  }, [posts]);

  const normalizedSearch = searchTerm.trim().toLowerCase();
  const filteredPosts = useMemo(() => {
    return posts.filter((post) => {
      if (statusFilter !== 'all' && post.status !== statusFilter) return false;
      if (!normalizedSearch) return true;
      const haystack = `${post.title} ${post.slug} ${post.category || ''} ${(post.tags || []).join(' ')}`.toLowerCase();
      return haystack.includes(normalizedSearch);
    });
  }, [posts, statusFilter, normalizedSearch]);

  const pageCount = Math.max(1, Math.ceil(filteredPosts.length / POSTS_PER_PAGE));
  const pageStart = (page - 1) * POSTS_PER_PAGE;
  const visiblePosts = filteredPosts.slice(pageStart, pageStart + POSTS_PER_PAGE);

  useEffect(() => {
    if (page > pageCount) setPage(pageCount);
  }, [page, pageCount]);

  const openNewPostForm = () => {
    setEditingPostId('new');
    setAutoSlug(true);
    setFormData({
      ...DEFAULT_FORM,
      publishedAt: todayIsoDate(),
    });
    setCoverImageFile(null);
    setEditorTab('editor');
  };

  const openEditPostForm = (post: BlogPost) => {
    setEditingPostId(post.id);
    setAutoSlug(false);
    setFormData({
      id: post.id,
      slug: post.slug,
      title: post.title,
      excerpt: post.excerpt,
      content: post.content,
      coverImageUrl: post.coverImageUrl,
      coverImageVariants: post.coverImageVariants || [],
      coverImageAlt: post.coverImageAlt || '',
      category: post.category || '',
      tagsInput: formatTagsInput(post.tags),
      author: post.author || 'İlen Design',
      publishedAt: post.publishedAt ? post.publishedAt.slice(0, 10) : todayIsoDate(),
      status: post.status,
      seoTitle: post.seoTitle || '',
      seoDescription: post.seoDescription || '',
      seoKeywords: post.seoKeywords || '',
      seoNoIndex: post.seoNoIndex === true,
    });
    setCoverImageFile(null);
    setEditorTab('editor');
  };

  const closeForm = () => {
    setEditingPostId(null);
    setFormData(DEFAULT_FORM);
    setCoverImageFile(null);
    setAutoSlug(true);
  };

  const handleTitleChange = (value: string) => {
    setFormData((prev) => ({
      ...prev,
      title: value,
      slug: autoSlug ? buildSlugFromTitle(value) : prev.slug,
    }));
  };

  const handleSlugChange = (value: string) => {
    setAutoSlug(false);
    setFormData((prev) => ({ ...prev, slug: slugifySeo(value, 'blog') }));
  };

  const insertAtCursor = (before: string, after = '', placeholder = '') => {
    const textarea = contentTextareaRef.current;
    if (!textarea) {
      setFormData((prev) => ({ ...prev, content: `${prev.content}${before}${placeholder}${after}` }));
      return;
    }
    const { selectionStart, selectionEnd, value } = textarea;
    const selected = value.slice(selectionStart, selectionEnd) || placeholder;
    const next = value.slice(0, selectionStart) + before + selected + after + value.slice(selectionEnd);
    setFormData((prev) => ({ ...prev, content: next }));
    requestAnimationFrame(() => {
      textarea.focus();
      const cursorPos = selectionStart + before.length + selected.length;
      textarea.setSelectionRange(cursorPos, cursorPos);
    });
  };

  const insertLine = (prefix: string, placeholder: string) => {
    const textarea = contentTextareaRef.current;
    if (!textarea) {
      setFormData((prev) => ({ ...prev, content: `${prev.content}\n${prefix}${placeholder}\n` }));
      return;
    }
    const { selectionStart, value } = textarea;
    const beforeCursor = value.slice(0, selectionStart);
    const afterCursor = value.slice(selectionStart);
    const needsLeadingNewline = beforeCursor.length > 0 && !beforeCursor.endsWith('\n');
    const lead = needsLeadingNewline ? '\n' : '';
    const insertion = `${lead}${prefix}${placeholder}\n`;
    const next = beforeCursor + insertion + afterCursor;
    setFormData((prev) => ({ ...prev, content: next }));
    requestAnimationFrame(() => {
      textarea.focus();
      const pos = selectionStart + lead.length + prefix.length;
      textarea.setSelectionRange(pos, pos + placeholder.length);
    });
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.title.trim()) {
      showAdminToast('Baslik gerekli.');
      return;
    }
    if (!formData.content.trim()) {
      showAdminToast('Yazi icerigi gerekli.');
      return;
    }

    setIsUploading(true);
    try {
      const slug = formData.slug.trim() || buildSlugFromTitle(formData.title);
      let coverImageUrl = formData.coverImageUrl;
      let coverImageVariants: ResponsiveImageVariant[] = formData.coverImageVariants;

      if (coverImageFile) {
        const uploaded = await uploadResponsiveImageToCloudflareR2(
          coverImageFile,
          BANNER_VARIANTS,
          { nameHint: `blog-${slug}` }
        );
        coverImageUrl = uploaded.url;
        coverImageVariants = uploaded.variants;
      }

      const tags = parseTags(formData.tagsInput);
      const readingTime = estimateReadingTimeMinutes(formData.content);
      const publishedAtIso = formData.publishedAt
        ? new Date(`${formData.publishedAt}T00:00:00`).toISOString()
        : new Date().toISOString();

      const docData = sanitizeForFirestore({
        slug,
        title: formData.title.trim(),
        excerpt: formData.excerpt.trim(),
        content: formData.content,
        coverImageUrl,
        coverImageVariants,
        coverImageAlt: formData.coverImageAlt.trim() || formData.title.trim(),
        category: formData.category.trim() || undefined,
        tags: tags.length > 0 ? tags : undefined,
        author: formData.author.trim() || 'İlen Design',
        publishedAt: publishedAtIso,
        updatedAt: new Date().toISOString(),
        status: formData.status,
        seoTitle: formData.seoTitle.trim() || undefined,
        seoDescription: formData.seoDescription.trim() || undefined,
        seoKeywords: formData.seoKeywords.trim() || undefined,
        seoNoIndex: formData.seoNoIndex === true ? true : undefined,
        readingTimeMinutes: readingTime,
      });
      const previousPost = editingPostId && editingPostId !== 'new'
        ? posts.find((post) => post.id === editingPostId)
        : null;
      const shouldDeployAfterSave = formData.status === 'published' || previousPost?.status === 'published';

      if (editingPostId && editingPostId !== 'new') {
        await setDoc(doc(db, 'blogPosts', editingPostId), docData, { merge: true });
      } else {
        await addDoc(collection(db, 'blogPosts'), { ...docData, createdAt: serverTimestamp() });
      }

      invalidateBlogCache();
      closeForm();
      await refreshPosts();
      showAdminToast('Blog yazisi kaydedildi.');
      if (shouldDeployAfterSave) {
        triggerBlogDeploy('admin:blog-saved', `${formData.title.trim()} blog yazisi kaydedildi.`);
      }
    } catch (err) {
      showAdminToast('Kaydedilemedi: ' + getErrorMessage(err));
    } finally {
      setIsUploading(false);
    }
  };

  const handleDelete = async (postId: string) => {
    if (!confirm('Bu blog yazisini silmek istediginize emin misiniz?')) return;
    const deletedPost = posts.find((post) => post.id === postId);
    try {
      await deleteDoc(doc(db, 'blogPosts', postId));
      invalidateBlogCache();
      await refreshPosts();
      showAdminToast('Blog yazisi silindi.');
      if (deletedPost?.status === 'published') {
        triggerBlogDeploy('admin:blog-deleted', `${deletedPost.title} blog yazisi silindi.`);
      }
    } catch (err) {
      showAdminToast('Silinemedi: ' + getErrorMessage(err));
    }
  };

  const handleToggleStatus = async (post: BlogPost) => {
    const nextStatus: BlogPostStatus = post.status === 'published' ? 'draft' : 'published';
    try {
      await setDoc(
        doc(db, 'blogPosts', post.id),
        sanitizeForFirestore({
          status: nextStatus,
          updatedAt: new Date().toISOString(),
        }),
        { merge: true }
      );
      invalidateBlogCache();
      await refreshPosts();
      showAdminToast(nextStatus === 'published' ? 'Blog yazisi yayinlandi.' : 'Blog yazisi taslaga alindi.');
      triggerBlogDeploy(
        'admin:blog-status',
        `${post.title} blog yazisi ${nextStatus === 'published' ? 'yayinlandi' : 'taslaga alindi'}.`
      );
    } catch (err) {
      showAdminToast('Durum guncellenemedi: ' + getErrorMessage(err));
    }
  };

  const readingTime = estimateReadingTimeMinutes(formData.content);
  const wordCount = formData.content.trim().split(/\s+/).filter(Boolean).length;

  return (
    <div className="mb-6 overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-sm">
      <button
        type="button"
        onClick={() => toggleSection('blog')}
        className="flex w-full items-center justify-between gap-4 bg-white p-5 text-left transition-colors hover:bg-stone-50"
      >
        <div className="flex min-w-0 items-center gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#0A261D]/10 text-[#0A261D]">
            <BookOpen className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <h2 className="text-lg font-bold text-stone-900">Blog Yazilari</h2>
            <p className="mt-0.5 text-sm text-stone-500">Rehber ve SEO odakli yazilari yonetin.</p>
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-3">
          <span className="hidden rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold text-emerald-700 sm:inline-flex">
            {stats.published} yayında
          </span>
          <span className="rounded-full bg-stone-100 px-3 py-1 text-xs font-bold text-stone-600">
            {stats.total} yazı
          </span>
          {openSections.blog ? <ChevronUp className="h-5 w-5 text-stone-500" /> : <ChevronDown className="h-5 w-5 text-stone-500" />}
        </div>
      </button>

      {openSections.blog && (
        <div className="border-t border-stone-100 bg-[#F8F6F0] p-4 sm:p-5">
          {editingPostId ? (
            <form onSubmit={handleSave} className="overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-100 bg-white px-5 py-4">
                <div className="min-w-0">
                  <h3 className="text-base font-bold text-stone-900">
                    {editingPostId === 'new' ? 'Yeni Blog Yazısı' : 'Blog Yazısını Düzenle'}
                  </h3>
                  <p className="mt-0.5 text-xs text-stone-500">
                    SEO için başlık, özet ve görsel alanlarını tam doldurun.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={closeForm}
                  className="flex h-9 w-9 items-center justify-center rounded-lg text-stone-400 transition-colors hover:bg-stone-100 hover:text-stone-700"
                  aria-label="Formu kapat"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <div className="grid grid-cols-1 gap-4 p-5 lg:grid-cols-[minmax(0,1fr)_340px]">
                <div className="space-y-3">
                  <div>
                    <label className="mb-1 block text-xs font-bold uppercase tracking-[0.08em] text-stone-500">Başlık</label>
                    <input
                      type="text"
                      value={formData.title}
                      onChange={(e) => handleTitleChange(e.target.value)}
                      className="h-11 w-full rounded-xl border border-stone-200 bg-stone-50 px-3 text-sm outline-none transition-colors focus:border-[#D4AF37] focus:bg-white"
                      placeholder="Ahşap saksı nasıl seçilir?"
                      required
                    />
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-bold uppercase tracking-[0.08em] text-stone-500">URL (Slug)</label>
                    <input
                      type="text"
                      value={formData.slug}
                      onChange={(e) => handleSlugChange(e.target.value)}
                      className="h-11 w-full rounded-xl border border-stone-200 bg-stone-50 px-3 font-mono text-sm outline-none transition-colors focus:border-[#D4AF37] focus:bg-white"
                      placeholder="ahsap-saksi-nasil-secilir"
                    />
                    <p className="mt-1 text-xs text-stone-500">
                      Yayınlanan adres: /blog/{formData.slug || 'slug-burada-olusur'}
                    </p>
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-bold uppercase tracking-[0.08em] text-stone-500">Özet (excerpt)</label>
                    <textarea
                      value={formData.excerpt}
                      onChange={(e) => setFormData((prev) => ({ ...prev, excerpt: e.target.value }))}
                      className="min-h-[80px] w-full resize-y rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-sm outline-none transition-colors focus:border-[#D4AF37] focus:bg-white"
                      placeholder="Blog listesinde görünecek 1-2 cümlelik özet."
                      maxLength={400}
                    />
                    <p className="mt-1 text-right text-[11px] text-stone-400">
                      {formData.excerpt.length}/400
                    </p>
                  </div>

                  <div>
                    <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                      <label className="text-xs font-bold uppercase tracking-[0.08em] text-stone-500">
                        İçerik (Markdown destekli)
                      </label>
                      <div className="inline-flex overflow-hidden rounded-lg border border-stone-200 bg-stone-50">
                        <button
                          type="button"
                          onClick={() => setEditorTab('editor')}
                          className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold uppercase tracking-[0.08em] transition-colors ${
                            editorTab === 'editor'
                              ? 'bg-white text-[#0a261d] shadow-sm'
                              : 'text-stone-500 hover:text-stone-700'
                          }`}
                        >
                          <Pencil className="h-3.5 w-3.5" />
                          Yazı
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditorTab('preview')}
                          className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold uppercase tracking-[0.08em] transition-colors ${
                            editorTab === 'preview'
                              ? 'bg-white text-[#0a261d] shadow-sm'
                              : 'text-stone-500 hover:text-stone-700'
                          }`}
                        >
                          <Eye className="h-3.5 w-3.5" />
                          Önizleme
                        </button>
                      </div>
                    </div>

                    {editorTab === 'editor' ? (
                      <div className="overflow-hidden rounded-xl border border-stone-200 bg-stone-50 focus-within:border-[#D4AF37] focus-within:bg-white">
                        <div className="flex flex-wrap items-center gap-0.5 border-b border-stone-200 bg-white px-2 py-1.5">
                          <button type="button" onClick={() => insertAtCursor('**', '**', 'kalın metin')} title="Kalın" aria-label="Kalın" className="flex h-8 w-8 items-center justify-center rounded-md text-stone-500 transition-colors hover:bg-stone-100 hover:text-[#0a261d]">
                            <Bold className="h-4 w-4" />
                          </button>
                          <button type="button" onClick={() => insertAtCursor('*', '*', 'italik metin')} title="İtalik" aria-label="İtalik" className="flex h-8 w-8 items-center justify-center rounded-md text-stone-500 transition-colors hover:bg-stone-100 hover:text-[#0a261d]">
                            <Italic className="h-4 w-4" />
                          </button>
                          <span className="mx-1 h-5 w-px bg-stone-200" aria-hidden="true" />
                          <button type="button" onClick={() => insertLine('## ', 'Başlık')} title="Başlık 2" aria-label="Başlık 2" className="flex h-8 w-8 items-center justify-center rounded-md text-stone-500 transition-colors hover:bg-stone-100 hover:text-[#0a261d]">
                            <Heading2 className="h-4 w-4" />
                          </button>
                          <button type="button" onClick={() => insertLine('### ', 'Alt Başlık')} title="Başlık 3" aria-label="Başlık 3" className="flex h-8 w-8 items-center justify-center rounded-md text-stone-500 transition-colors hover:bg-stone-100 hover:text-[#0a261d]">
                            <Heading3 className="h-4 w-4" />
                          </button>
                          <span className="mx-1 h-5 w-px bg-stone-200" aria-hidden="true" />
                          <button type="button" onClick={() => insertLine('- ', 'Liste ögesi')} title="Madde Listesi" aria-label="Madde Listesi" className="flex h-8 w-8 items-center justify-center rounded-md text-stone-500 transition-colors hover:bg-stone-100 hover:text-[#0a261d]">
                            <List className="h-4 w-4" />
                          </button>
                          <button type="button" onClick={() => insertLine('1. ', 'Sıralı öge')} title="Sıralı Liste" aria-label="Sıralı Liste" className="flex h-8 w-8 items-center justify-center rounded-md text-stone-500 transition-colors hover:bg-stone-100 hover:text-[#0a261d]">
                            <ListOrdered className="h-4 w-4" />
                          </button>
                          <span className="mx-1 h-5 w-px bg-stone-200" aria-hidden="true" />
                          <button type="button" onClick={() => insertAtCursor('[', '](https://)', 'metin')} title="Bağlantı" aria-label="Bağlantı" className="flex h-8 w-8 items-center justify-center rounded-md text-stone-500 transition-colors hover:bg-stone-100 hover:text-[#0a261d]">
                            <Link2 className="h-4 w-4" />
                          </button>
                          <button type="button" onClick={() => insertAtCursor('![', '](https://)', 'alt')} title="Görsel" aria-label="Görsel" className="flex h-8 w-8 items-center justify-center rounded-md text-stone-500 transition-colors hover:bg-stone-100 hover:text-[#0a261d]">
                            <ImageIcon className="h-4 w-4" />
                          </button>
                          <button type="button" onClick={() => insertLine('> ', 'Alıntı metni')} title="Alıntı" aria-label="Alıntı" className="flex h-8 w-8 items-center justify-center rounded-md text-stone-500 transition-colors hover:bg-stone-100 hover:text-[#0a261d]">
                            <Quote className="h-4 w-4" />
                          </button>
                        </div>
                        <textarea
                          ref={contentTextareaRef}
                          value={formData.content}
                          onChange={(e) => setFormData((prev) => ({ ...prev, content: e.target.value }))}
                          className="min-h-[460px] w-full resize-y border-0 bg-transparent px-3 py-3 font-mono text-sm leading-6 outline-none"
                          placeholder={'## Ahşap saksı nedir?\n\nAhşap saksı ...\n\n- Madde 1\n- Madde 2'}
                          required
                        />
                      </div>
                    ) : (
                      <div className="min-h-[460px] rounded-xl border border-stone-200 bg-white p-5">
                        {formData.content.trim() ? (
                          <div className="blog-post-content">{renderBlogContent(formData.content)}</div>
                        ) : (
                          <p className="flex h-full items-center justify-center py-16 text-center text-sm text-stone-400">
                            Önizleme için içerik yazın.
                          </p>
                        )}
                      </div>
                    )}

                    <div className="mt-2 flex flex-wrap items-center justify-between gap-3 text-xs text-stone-500">
                      <span className="inline-flex items-center gap-1.5">
                        <Clock className="h-3.5 w-3.5" />
                        Tahmini okuma: <strong className="text-stone-700">{readingTime} dk</strong>
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <FileText className="h-3.5 w-3.5" />
                        <strong className="text-stone-700">{wordCount}</strong> kelime
                      </span>
                    </div>
                  </div>

                  <details className="rounded-xl border border-stone-200 bg-white p-4">
                    <summary className="cursor-pointer text-sm font-bold text-stone-700">SEO Ayarları</summary>
                    <div className="mt-3 space-y-3">
                      <div>
                        <label className="mb-1 block text-xs font-bold uppercase tracking-[0.08em] text-stone-500">SEO Başlık</label>
                        <input
                          type="text"
                          value={formData.seoTitle}
                          onChange={(e) => setFormData((prev) => ({ ...prev, seoTitle: e.target.value }))}
                          className="h-11 w-full rounded-xl border border-stone-200 bg-stone-50 px-3 text-sm outline-none transition-colors focus:border-[#D4AF37] focus:bg-white"
                          placeholder="Boş bırakılırsa başlık kullanılır"
                          maxLength={200}
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-xs font-bold uppercase tracking-[0.08em] text-stone-500">SEO Açıklama (meta description)</label>
                        <textarea
                          value={formData.seoDescription}
                          onChange={(e) => setFormData((prev) => ({ ...prev, seoDescription: e.target.value }))}
                          className="min-h-[80px] w-full resize-y rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-sm outline-none transition-colors focus:border-[#D4AF37] focus:bg-white"
                          placeholder="Boş bırakılırsa özet kullanılır"
                          maxLength={300}
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-xs font-bold uppercase tracking-[0.08em] text-stone-500">Anahtar Kelimeler</label>
                        <input
                          type="text"
                          value={formData.seoKeywords}
                          onChange={(e) => setFormData((prev) => ({ ...prev, seoKeywords: e.target.value }))}
                          className="h-11 w-full rounded-xl border border-stone-200 bg-stone-50 px-3 text-sm outline-none transition-colors focus:border-[#D4AF37] focus:bg-white"
                          placeholder="ahşap saksı, bahçe saksısı, dış mekan saksı"
                          maxLength={400}
                        />
                      </div>
                      <label className="flex items-center gap-2 text-sm text-stone-700">
                        <input
                          type="checkbox"
                          checked={formData.seoNoIndex}
                          onChange={(e) => setFormData((prev) => ({ ...prev, seoNoIndex: e.target.checked }))}
                          className="h-4 w-4 rounded border-stone-300 text-[#0A261D] focus:ring-[#D4AF37]"
                        />
                        Bu yazıyı Google arama sonuçlarında gizle (noindex)
                      </label>
                    </div>
                  </details>
                </div>

                <aside className="space-y-3">
                  <div className="rounded-xl border border-stone-200 bg-white p-3">
                    <label className="mb-2 block text-xs font-bold uppercase tracking-[0.08em] text-stone-500">Kapak Görseli</label>
                    {visibleCoverImage ? (
                      <div className="relative">
                        <img
                          src={visibleCoverImage}
                          alt={formData.coverImageAlt || 'Kapak görseli'}
                          className="aspect-[16/9] w-full rounded-lg object-cover"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            setCoverImageFile(null);
                            setFormData((prev) => ({ ...prev, coverImageUrl: '', coverImageVariants: [] }));
                          }}
                          className="absolute right-2 top-2 flex h-7 w-7 items-center justify-center rounded-full bg-white/95 text-red-600 shadow hover:bg-red-50"
                          aria-label="Kapak görselini kaldır"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ) : (
                      <label className="flex aspect-[16/9] cursor-pointer flex-col items-center justify-center gap-2 rounded-lg border-2 border-dashed border-stone-300 bg-stone-50 text-stone-400 transition-colors hover:border-[#D4AF37] hover:text-[#D4AF37]">
                        <ImageIcon className="h-8 w-8" />
                        <span className="text-[11px] font-bold uppercase tracking-[0.08em]">Görsel yükle</span>
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={(e) => setCoverImageFile(e.target.files?.[0] || null)}
                        />
                      </label>
                    )}
                    <input
                      type="file"
                      accept="image/*"
                      className="mt-2 block w-full text-xs text-stone-500"
                      onChange={(e) => setCoverImageFile(e.target.files?.[0] || null)}
                    />
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-bold uppercase tracking-[0.08em] text-stone-500">Kapak Alt Metni (SEO)</label>
                    <input
                      type="text"
                      value={formData.coverImageAlt}
                      onChange={(e) => setFormData((prev) => ({ ...prev, coverImageAlt: e.target.value }))}
                      className="h-11 w-full rounded-xl border border-stone-200 bg-stone-50 px-3 text-sm outline-none transition-colors focus:border-[#D4AF37] focus:bg-white"
                      placeholder="Ahşap saksı modelleri bahçede"
                      maxLength={280}
                    />
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-bold uppercase tracking-[0.08em] text-stone-500">Kategori</label>
                    <input
                      type="text"
                      value={formData.category}
                      onChange={(e) => setFormData((prev) => ({ ...prev, category: e.target.value }))}
                      className="h-11 w-full rounded-xl border border-stone-200 bg-stone-50 px-3 text-sm outline-none transition-colors focus:border-[#D4AF37] focus:bg-white"
                      placeholder="Rehber, Bakım, DIY..."
                      maxLength={80}
                    />
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-bold uppercase tracking-[0.08em] text-stone-500">Etiketler (virgülle ayır)</label>
                    <input
                      type="text"
                      value={formData.tagsInput}
                      onChange={(e) => setFormData((prev) => ({ ...prev, tagsInput: e.target.value }))}
                      className="h-11 w-full rounded-xl border border-stone-200 bg-stone-50 px-3 text-sm outline-none transition-colors focus:border-[#D4AF37] focus:bg-white"
                      placeholder="ahşap saksı, bahçe, dış mekan"
                    />
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-bold uppercase tracking-[0.08em] text-stone-500">Yazar</label>
                    <input
                      type="text"
                      value={formData.author}
                      onChange={(e) => setFormData((prev) => ({ ...prev, author: e.target.value }))}
                      className="h-11 w-full rounded-xl border border-stone-200 bg-stone-50 px-3 text-sm outline-none transition-colors focus:border-[#D4AF37] focus:bg-white"
                      placeholder="İlen Design"
                      maxLength={120}
                    />
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-bold uppercase tracking-[0.08em] text-stone-500">Yayın Tarihi</label>
                    <input
                      type="date"
                      value={formData.publishedAt}
                      onChange={(e) => setFormData((prev) => ({ ...prev, publishedAt: e.target.value }))}
                      className="h-11 w-full rounded-xl border border-stone-200 bg-stone-50 px-3 text-sm outline-none transition-colors focus:border-[#D4AF37] focus:bg-white"
                    />
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-bold uppercase tracking-[0.08em] text-stone-500">Durum</label>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => setFormData((prev) => ({ ...prev, status: 'draft' }))}
                        className={`flex h-11 items-center justify-center gap-1.5 rounded-xl border text-xs font-bold uppercase tracking-[0.08em] transition-colors ${
                          formData.status === 'draft'
                            ? 'border-stone-300 bg-stone-100 text-stone-800'
                            : 'border-stone-200 bg-white text-stone-500 hover:bg-stone-50'
                        }`}
                      >
                        <EyeOff className="h-3.5 w-3.5" />
                        Taslak
                      </button>
                      <button
                        type="button"
                        onClick={() => setFormData((prev) => ({ ...prev, status: 'published' }))}
                        className={`flex h-11 items-center justify-center gap-1.5 rounded-xl border text-xs font-bold uppercase tracking-[0.08em] transition-colors ${
                          formData.status === 'published'
                            ? 'border-emerald-300 bg-emerald-50 text-emerald-700'
                            : 'border-stone-200 bg-white text-stone-500 hover:bg-stone-50'
                        }`}
                      >
                        <Eye className="h-3.5 w-3.5" />
                        Yayında
                      </button>
                    </div>
                    <p className="mt-1 text-[11px] text-stone-500">
                      {formData.status === 'published'
                        ? 'Yazı sitede ve sitemap’te görünecek.'
                        : 'Taslak yalnızca admin panelinde görünür.'}
                    </p>
                  </div>
                </aside>
              </div>

              <div className="sticky bottom-0 z-10 flex flex-col gap-2 border-t border-stone-100 bg-white/95 px-5 py-3 backdrop-blur sm:flex-row sm:items-center sm:justify-end">
                <button
                  type="button"
                  onClick={closeForm}
                  className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-stone-100 px-5 text-sm font-bold text-stone-700 transition-colors hover:bg-stone-200"
                >
                  <X className="h-4 w-4" />
                  İptal
                </button>
                <button
                  type="submit"
                  disabled={isUploading}
                  className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-[#0A261D] px-5 text-sm font-bold text-white transition-colors hover:bg-[#D4AF37] hover:text-[#0A261D] disabled:cursor-not-allowed disabled:opacity-60"
                >
                  <Save className="h-4 w-4" />
                  {isUploading ? 'Kaydediliyor...' : 'Kaydet'}
                </button>
              </div>
            </form>
          ) : (
            <>
              <div className="mb-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
                <div className="rounded-xl border border-stone-200 bg-white p-3">
                  <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-stone-500">Toplam</p>
                  <p className="mt-1 text-2xl font-bold text-stone-900">{stats.total}</p>
                </div>
                <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3">
                  <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-emerald-700">Yayında</p>
                  <p className="mt-1 text-2xl font-bold text-emerald-800">{stats.published}</p>
                </div>
                <div className="rounded-xl border border-stone-200 bg-white p-3">
                  <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-stone-500">Taslak</p>
                  <p className="mt-1 text-2xl font-bold text-stone-700">{stats.draft}</p>
                </div>
                <div className="rounded-xl border border-stone-200 bg-white p-3">
                  <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-stone-500">Okuma Süresi</p>
                  <p className="mt-1 text-2xl font-bold text-stone-900">
                    {stats.totalReadingMinutes}
                    <span className="ml-1 text-xs font-bold text-stone-500">dk</span>
                  </p>
                </div>
              </div>

              <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  {(['all', 'published', 'draft'] as const).map((status) => (
                    <button
                      key={status}
                      type="button"
                      onClick={() => { setStatusFilter(status); setPage(1); }}
                      className={`rounded-full px-3 py-1.5 text-xs font-bold uppercase tracking-[0.08em] transition-colors ${
                        statusFilter === status
                          ? 'bg-[#0A261D] text-white'
                          : 'bg-white text-stone-600 hover:bg-stone-100'
                      }`}
                    >
                      {status === 'all' ? 'Tümü' : status === 'published' ? 'Yayında' : 'Taslak'}
                    </button>
                  ))}
                </div>
                <div className="flex flex-1 flex-wrap items-center justify-end gap-2 sm:flex-none">
                  <div className="relative w-full sm:w-64">
                    <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
                    <input
                      type="search"
                      value={searchTerm}
                      onChange={(e) => { setSearchTerm(e.target.value); setPage(1); }}
                      placeholder="Başlık, slug, etiket ara..."
                      className="h-10 w-full rounded-xl border border-stone-200 bg-white pl-9 pr-3 text-sm outline-none transition-colors focus:border-[#D4AF37]"
                      aria-label="Yazılarda ara"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={openNewPostForm}
                    className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-[#0A261D] px-4 text-sm font-bold text-white transition-colors hover:bg-[#D4AF37] hover:text-[#0A261D]"
                  >
                    <Plus className="h-4 w-4" />
                    Yeni Yazı
                  </button>
                </div>
              </div>

              <div className="overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-sm">
                {isLoading ? (
                  <div className="flex items-center justify-center px-4 py-16 text-sm text-stone-500">
                    Yazılar yükleniyor...
                  </div>
                ) : visiblePosts.length === 0 ? (
                  <div className="flex flex-col items-center justify-center gap-2 px-4 py-16 text-center">
                    <BookOpen className="h-10 w-10 text-stone-300" />
                    <p className="text-sm font-bold text-stone-500">
                      {normalizedSearch || statusFilter !== 'all'
                        ? 'Aramaya uyan yazı bulunamadı.'
                        : 'Henüz blog yazısı yok.'}
                    </p>
                    {(normalizedSearch || statusFilter !== 'all') && (
                      <button
                        type="button"
                        onClick={() => { setSearchTerm(''); setStatusFilter('all'); }}
                        className="text-xs font-bold uppercase tracking-[0.08em] text-[#0a261d] hover:text-[#D4AF37]"
                      >
                        Filtreleri temizle
                      </button>
                    )}
                  </div>
                ) : (
                  <ul className="divide-y divide-stone-100">
                    {visiblePosts.map((post) => (
                      <li key={post.id} className="flex flex-wrap items-center gap-4 px-4 py-4 transition-colors hover:bg-stone-50 sm:flex-nowrap">
                        <div className="h-16 w-24 shrink-0 overflow-hidden rounded-lg bg-stone-100">
                          {post.coverImageUrl ? (
                            <img src={post.coverImageUrl} alt={post.coverImageAlt} className="h-full w-full object-cover" />
                          ) : (
                            <div className="flex h-full w-full items-center justify-center text-stone-300">
                              <ImageIcon className="h-6 w-6" />
                            </div>
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <h3 className="truncate text-sm font-bold text-stone-900">{post.title}</h3>
                            <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.08em] ${
                              post.status === 'published'
                                ? 'bg-emerald-100 text-emerald-700'
                                : 'bg-stone-100 text-stone-500'
                            }`}>
                              {post.status === 'published' ? 'Yayında' : 'Taslak'}
                            </span>
                            {post.seoNoIndex && (
                              <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.08em] text-amber-700">
                                noindex
                              </span>
                            )}
                          </div>
                          <p className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-stone-500">
                            <span className="font-mono">/blog/{post.slug}</span>
                            {post.category && (
                              <span className="inline-flex items-center gap-1">
                                <Tag className="h-3 w-3" />{post.category}
                              </span>
                            )}
                            {post.publishedAt && (
                              <span>{new Date(post.publishedAt).toLocaleDateString('tr-TR')}</span>
                            )}
                            {post.readingTimeMinutes && (
                              <span className="inline-flex items-center gap-1">
                                <Clock className="h-3 w-3" />{post.readingTimeMinutes} dk
                              </span>
                            )}
                          </p>
                        </div>
                        <div className="flex shrink-0 items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleToggleStatus(post)}
                            className="flex h-9 w-9 items-center justify-center rounded-lg text-stone-400 transition-colors hover:bg-emerald-50 hover:text-emerald-600"
                            title={post.status === 'published' ? 'Taslağa al' : 'Yayınla'}
                          >
                            {post.status === 'published' ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                          </button>
                          <button
                            type="button"
                            onClick={() => openEditPostForm(post)}
                            className="flex h-9 w-9 items-center justify-center rounded-lg text-stone-400 transition-colors hover:bg-[#D4AF37]/15 hover:text-[#0A261D]"
                            title="Düzenle"
                          >
                            <Pencil className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDelete(post.id)}
                            className="flex h-9 w-9 items-center justify-center rounded-lg text-stone-400 transition-colors hover:bg-red-50 hover:text-red-600"
                            title="Sil"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}

                {filteredPosts.length > POSTS_PER_PAGE && (
                  <div className="flex flex-wrap items-center justify-between gap-3 border-t border-stone-100 px-4 py-3">
                    <p className="text-xs font-bold text-stone-500">
                      {pageStart + 1}-{Math.min(pageStart + POSTS_PER_PAGE, filteredPosts.length)} / {filteredPosts.length}
                    </p>
                    <div className="flex items-center gap-1.5">
                      {Array.from({ length: pageCount }).map((_, i) => (
                        <button
                          key={i}
                          type="button"
                          onClick={() => setPage(i + 1)}
                          className={`flex h-8 min-w-8 items-center justify-center rounded-lg px-2 text-xs font-bold transition-colors ${
                            page === i + 1
                              ? 'bg-[#0A261D] text-white'
                              : 'border border-stone-200 text-stone-500 hover:bg-stone-50'
                          }`}
                        >
                          {i + 1}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {posts.length === 0 && !isLoading && (
                <div className="mt-4 flex items-center gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
                  <CheckCircle className="h-4 w-4 shrink-0" />
                  <span>
                    Henüz hiç yazı yok. Google'da "ahşap saksı" gibi anahtar kelimeler için rehber tarzı 1500+ kelimelik yazılar önerilir.
                  </span>
                </div>
              )}
            </>
          )}
        </div>
      )}
    </div>
  );
}
