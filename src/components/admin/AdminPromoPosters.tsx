import React, { useEffect, useMemo, useState } from 'react';
import { addDoc, collection, deleteDoc, doc, getDocs, serverTimestamp, setDoc, writeBatch } from 'firebase/firestore/lite';
import { ChevronDown, ChevronUp, Pencil, Plus, Save, Trash2, X } from 'lucide-react';
import { db } from '../../services/firebaseDb';
import { writeHomepagePromoPosterSnapshot } from '../../services/homepageSnapshotAdmin';
import type { PromoPoster } from '../../services/homepageSnapshot';
import { BANNER_VARIANTS, type ResponsiveImageVariant } from '../../utils/imageVariants';
import { uploadResponsiveImageToCloudflareR2 } from '../../utils/imageUpload';
import { useObjectUrl } from '../../hooks/useObjectUrls';
import { showAdminToast } from '../ui/AdminToast';

interface AdminPromoPostersProps {
  openSections: { [key: string]: boolean };
  toggleSection: (section: string) => void;
}

type PosterLayout = NonNullable<PromoPoster['layout']>;
type PosterWidth = NonNullable<PromoPoster['width']>;

const defaultPosterForm = {
  title: '',
  subtitle: '',
  eyebrow: '',
  dateLabel: '',
  logoText: '',
  link: '',
  imageUrl: '',
  imageVariants: [] as ResponsiveImageVariant[],
  secondImageUrl: '',
  secondImageVariants: [] as ResponsiveImageVariant[],
  bgColor: '#159447',
  textColor: '#ffffff',
  accentColor: '#0b6b2e',
  layout: 'image-left' as PosterLayout,
  width: '1/3' as PosterWidth,
  posterHeight: '152',
  borderRadius: '12',
  overlayOpacity: '34',
  imageObjectPosition: 'center',
  textAlign: 'center' as NonNullable<PromoPoster['textAlign']>,
  badgePosition: 'top-edge' as NonNullable<PromoPoster['badgePosition']>,
  titleSize: '24',
  subtitleSize: '16',
  eyebrowSize: '12',
  dateSize: '11',
  logoSize: '20',
  isActive: true,
};

const sortPostersByOrder = (items: PromoPoster[]) =>
  [...items].sort((a, b) => (typeof a.order === 'number' ? a.order : 9999) - (typeof b.order === 'number' ? b.order : 9999));

const getErrorMessage = (error: unknown) =>
  error instanceof Error ? error.message : typeof error === 'string' ? error : 'Bilinmeyen hata';

const Field = ({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) => (
  <label className="block">
    <span className="mb-1 block text-[10px] font-bold uppercase tracking-wider text-stone-500">{label}</span>
    {children}
  </label>
);

const textInputClass = 'h-10 w-full rounded-xl border border-stone-200 bg-stone-50 px-3 text-sm outline-none transition-colors focus:border-[#D4AF37] focus:bg-white';

const POSTER_WIDTH_OPTIONS: Array<{ value: PosterWidth; label: string; desc: string }> = [
  { value: '1/4', label: '1/4', desc: '4 poster / satir' },
  { value: '1/3', label: '1/3', desc: '3 poster / satir' },
  { value: '1/2', label: '1/2', desc: '2 poster / satir' },
  { value: '2/3', label: '2/3', desc: 'Genis poster' },
  { value: 'full', label: 'Tam', desc: '1 poster / satir' },
];

const POSTER_TEMPLATES: Array<{
  value: PosterLayout;
  label: string;
  desc: string;
  patch: Partial<typeof defaultPosterForm>;
}> = [
  {
    value: 'image-left',
    label: 'Klasik',
    desc: 'Gorsel solda, metin ortada',
    patch: { layout: 'image-left', width: '1/3', bgColor: '#159447', textColor: '#ffffff', accentColor: '#0b6b2e', textAlign: 'center', badgePosition: 'top-edge', posterHeight: '152', borderRadius: '12' },
  },
  {
    value: 'image-right',
    label: 'Sagda Gorsel',
    desc: 'Solda metin, sagda gorsel',
    patch: { layout: 'image-right', width: '1/2', bgColor: '#0a261d', textColor: '#ffffff', accentColor: '#D4AF37', textAlign: 'left', badgePosition: 'text-top', posterHeight: '170', borderRadius: '16' },
  },
  {
    value: 'product-cutout',
    label: 'Urun Odakli',
    desc: 'Saydam PNG, cercevesiz urun hissi',
    patch: { layout: 'product-cutout', width: '1/2', bgColor: '#18a957', textColor: '#ffffff', accentColor: '#0b6b2e', textAlign: 'left', badgePosition: 'top-edge', posterHeight: '190', borderRadius: '18', titleSize: '30', subtitleSize: '15', dateSize: '12', imageObjectPosition: 'bottom' },
  },
  {
    value: 'catalog-center',
    label: 'Katalog Stili',
    desc: 'Iki gorsel yanlarda, metin ortada',
    patch: { layout: 'catalog-center', width: '2/3', bgColor: '#f1e4c3', textColor: '#17251e', accentColor: '#D4AF37', textAlign: 'center', badgePosition: 'text-top', posterHeight: '190', borderRadius: '16', titleSize: '28', subtitleSize: '15' },
  },
  {
    value: 'two-images-left',
    label: 'Ikili Gorsel',
    desc: 'Iki urun gorseli solda',
    patch: { layout: 'two-images-left', width: '1/2', bgColor: '#e0b72f', textColor: '#12261f', accentColor: '#0a261d', textAlign: 'center', badgePosition: 'top-edge', posterHeight: '170', borderRadius: '14' },
  },
  {
    value: 'logo-top',
    label: 'Marka',
    desc: 'Logo ustte, metin sagda',
    patch: { layout: 'logo-top', width: '1/3', bgColor: '#f3efe7', textColor: '#1c1a17', accentColor: '#D4AF37', textAlign: 'right', badgePosition: 'top-right', posterHeight: '152', borderRadius: '12' },
  },
  {
    value: 'background-cover',
    label: 'Kapak Gorsel',
    desc: 'Tam gorsel uzeri metin',
    patch: { layout: 'background-cover', width: '2/3', bgColor: '#111111', textColor: '#ffffff', accentColor: '#D4AF37', textAlign: 'left', badgePosition: 'text-top', posterHeight: '220', borderRadius: '18', overlayOpacity: '44' },
  },
  {
    value: 'text-banner',
    label: 'Sade Metin',
    desc: 'Gorselsiz kampanya bandi',
    patch: { layout: 'text-banner', width: 'full', bgColor: '#0a261d', textColor: '#ffffff', accentColor: '#D4AF37', textAlign: 'center', badgePosition: 'text-top', posterHeight: '128', borderRadius: '10' },
  },
  {
    value: 'typography',
    label: 'Sadece Tipografi',
    desc: 'Gorselsiz, buyuk baslik ve tarih rozeti',
    patch: { layout: 'typography', width: '1/2', bgColor: '#d82727', textColor: '#ffffff', accentColor: '#111111', textAlign: 'center', badgePosition: 'text-top', posterHeight: '190', borderRadius: '16', titleSize: '44', subtitleSize: '18', eyebrowSize: '13', dateSize: '18' },
  },
];

const posterWidthClass = (width?: PromoPoster['width']) => {
  if (width === '1/4') return 'lg:w-[calc(25%-9px)]';
  if (width === '1/3') return 'lg:w-[calc(33.333333%-8px)]';
  if (width === '1/2') return 'lg:w-[calc(50%-6px)]';
  if (width === '2/3') return 'lg:w-[calc(66.666667%-4px)]';
  if (width === 'full') return 'lg:w-full';
  return 'lg:w-[calc(33.333333%-8px)]';
};

const fontSizeStyle = (value?: string, fallback = 16): React.CSSProperties => {
  const next = Number(value);
  return { fontSize: `${Number.isFinite(next) ? next : fallback}px` };
};

const posterHeightStyle = (value?: string, fallback = 150): React.CSSProperties => {
  const next = Number(value);
  const height = Number.isFinite(next) ? Math.max(96, Math.min(360, next)) : fallback;
  return { height: `${height}px` };
};

const PosterPreview = ({
  poster,
  imagePreviewUrl,
  secondImagePreviewUrl,
}: {
  poster: typeof defaultPosterForm;
  imagePreviewUrl?: string;
  secondImagePreviewUrl?: string;
}) => {
  const mainImage = imagePreviewUrl || poster.imageUrl;
  const secondImage = secondImagePreviewUrl || poster.secondImageUrl;
  const layout = poster.layout || 'image-left';
  const width = poster.width || '1/3';
  const isCompact = width === '1/4' || width === '1/3';
  const isBackground = layout === 'background-cover';
  const isProductCutout = layout === 'product-cutout';
  const isCatalog = layout === 'catalog-center';
  const isTypography = layout === 'typography';
  const isTextOnly = layout === 'text-banner' || isTypography;
  const isImageRight = layout === 'image-right';
  const heightStyle = posterHeightStyle(poster.posterHeight, isCompact ? 132 : 150);
  const radius = `${Number(poster.borderRadius) || 12}px`;
  const textAlignClass = poster.textAlign === 'left'
    ? 'items-start text-left'
    : poster.textAlign === 'right'
      ? 'items-end text-right'
      : 'items-center text-center';
  const imageWidthClass = layout === 'two-images-left'
    ? isCompact ? 'grid-cols-2 w-[50%]' : 'grid-cols-2 w-[46%]'
    : isCompact ? 'w-[42%]' : 'w-[46%]';
  const dateSpacerWidthClass = layout === 'two-images-left'
    ? isCompact ? 'w-[50%]' : 'w-[46%]'
    : isCompact ? 'w-[42%]' : 'w-[46%]';

  const badge = poster.dateLabel && poster.badgePosition !== 'hidden' ? (
    <div
      className={`${poster.badgePosition === 'text-top' ? isTypography ? 'mb-4 rounded-xl' : 'mb-3' : 'w-fit rounded-b-md rounded-t-none'} ${isTypography ? 'px-6 py-2' : 'px-4 py-1'} text-[11px] font-semibold leading-none shadow-sm`}
      style={{ backgroundColor: poster.accentColor || '#0b6b2e', color: poster.textColor || '#ffffff', ...fontSizeStyle(poster.dateSize, isTypography ? 18 : 11) }}
    >
      {poster.dateLabel}
    </div>
  ) : null;

  const textBlock = (
    <div className={`relative z-20 flex min-w-0 flex-1 self-stretch flex-col justify-center ${layout === 'logo-top' ? 'items-end text-right pr-6' : textAlignClass}`}>
      {poster.badgePosition === 'text-top' && badge}
      {poster.eyebrow && <p className="mb-2 font-bold uppercase tracking-widest opacity-80" style={fontSizeStyle(poster.eyebrowSize, 12)}>{poster.eyebrow}</p>}
      {poster.title && <h3 className={`${isTypography ? 'max-w-[420px] uppercase tracking-wide' : 'max-w-[280px]'} font-black leading-tight`} style={fontSizeStyle(poster.titleSize, isTypography ? 44 : isCompact ? 18 : 24)}>{poster.title}</h3>}
      {poster.subtitle && <p className="mt-2 max-w-[280px] font-medium leading-snug opacity-90" style={fontSizeStyle(poster.subtitleSize, isCompact ? 12 : 16)}>{poster.subtitle}</p>}
    </div>
  );

  const cutoutPositionClass = poster.imageObjectPosition === 'center'
    ? 'left-1/2 top-1/2 max-h-[92%] w-[52%] -translate-x-1/2 -translate-y-1/2'
    : poster.imageObjectPosition === 'right'
      ? 'right-4 top-1/2 max-h-[88%] w-[48%] -translate-y-1/2'
      : 'bottom-[-6%] right-4 max-h-[102%] w-[50%]';

  return (
    <div
      className={`relative flex overflow-hidden shadow-sm ${isCompact ? 'p-2.5' : 'p-3'} ${isBackground ? 'items-stretch' : ''}`}
      style={{ ...heightStyle, borderRadius: radius, backgroundColor: poster.bgColor || '#159447', color: poster.textColor || '#ffffff' }}
    >
      {isBackground && mainImage && (
        <>
          <img src={mainImage} alt="" className="absolute inset-0 h-full w-full object-cover" style={{ objectPosition: poster.imageObjectPosition || 'center' }} />
          <div className="absolute inset-0 z-10 bg-black" style={{ opacity: Math.max(0, Math.min(90, Number(poster.overlayOpacity) || 0)) / 100 }} />
        </>
      )}
      {layout === 'logo-top' && poster.logoText && (
        <div className="absolute left-1/2 top-4 z-20 -translate-x-1/2 rounded bg-white px-4 py-2 text-center font-black text-stone-900 shadow-sm"
          style={fontSizeStyle(poster.logoSize, 20)}>
          {poster.logoText}
        </div>
      )}
      {isProductCutout && mainImage && (
        <img
          src={mainImage}
          alt=""
          className={`absolute z-10 object-contain drop-shadow-[0_22px_28px_rgba(0,0,0,0.32)] ${cutoutPositionClass}`}
          style={{ objectPosition: poster.imageObjectPosition || 'bottom' }}
        />
      )}
      {badge && poster.badgePosition !== 'text-top' && (
        <div className={`pointer-events-none absolute inset-x-0 top-0 z-20 flex ${layout === 'logo-top' ? 'justify-end pr-9' : ''}`}>
          {poster.badgePosition !== 'top-right' && layout !== 'logo-top' && !isBackground && !isTextOnly && !isImageRight && !isProductCutout && !isCatalog && <div className={`shrink-0 ${dateSpacerWidthClass}`} />}
          {poster.badgePosition !== 'top-right' && layout !== 'logo-top' && !isBackground && !isTextOnly && !isImageRight && !isProductCutout && !isCatalog && <div className="w-4 shrink-0" />}
          <div className={`flex min-w-0 flex-1 ${poster.badgePosition === 'top-right' || layout === 'logo-top' ? 'justify-end pr-4' : 'justify-center'}`}>
            {badge}
          </div>
        </div>
      )}

      <div className={`relative z-20 flex w-full items-center gap-4 ${layout === 'logo-top' ? 'justify-end pt-10' : ''} ${isImageRight ? 'flex-row-reverse' : ''} ${isBackground || isTextOnly || isProductCutout ? 'px-4' : ''}`}>
        {isCatalog && (
          <div className="grid w-full grid-cols-[1fr_minmax(120px,0.9fr)_1fr] items-center gap-3">
            {mainImage ? (
              <img src={mainImage} alt="" className={`${isCompact ? 'h-[108px]' : 'h-[132px]'} w-full rounded-xl border-4 border-white/80 object-cover shadow-sm`} style={{ objectPosition: poster.imageObjectPosition || 'center' }} />
            ) : (
              <div className={`${isCompact ? 'h-[108px]' : 'h-[132px]'} flex items-center justify-center rounded-xl border-2 border-dashed border-white/60 text-xs font-bold text-white/80`}>Gorsel</div>
            )}
            {textBlock}
            {secondImage ? (
              <img src={secondImage} alt="" className={`${isCompact ? 'h-[108px]' : 'h-[132px]'} w-full rounded-xl border-4 border-white/80 object-cover shadow-sm`} />
            ) : (
              <div className={`${isCompact ? 'h-[108px]' : 'h-[132px]'} flex items-center justify-center rounded-xl border-2 border-dashed border-white/60 text-xs font-bold text-white/80`}>2. gorsel</div>
            )}
          </div>
        )}
        {!isCatalog && !isBackground && !isTextOnly && !isProductCutout && layout !== 'logo-top' && (
          <div className={`grid shrink-0 gap-2 ${imageWidthClass}`}>
            {mainImage ? (
              <img src={mainImage} alt="" className={`${isCompact ? 'h-[108px]' : 'h-[126px]'} w-full rounded-lg border-4 border-white/80 object-cover shadow-sm`} style={{ objectPosition: poster.imageObjectPosition || 'center' }} />
            ) : (
              <div className={`${isCompact ? 'h-[108px]' : 'h-[126px]'} flex items-center justify-center rounded-lg border-2 border-dashed border-white/60 text-xs font-bold text-white/80`}>
                Gorsel
              </div>
            )}
            {layout === 'two-images-left' && (
              secondImage ? (
                <img src={secondImage} alt="" className={`${isCompact ? 'h-[108px]' : 'h-[126px]'} w-full rounded-lg border-4 border-white/80 object-cover shadow-sm`} />
              ) : (
                <div className={`${isCompact ? 'h-[108px]' : 'h-[126px]'} flex items-center justify-center rounded-lg border-2 border-dashed border-white/60 text-xs font-bold text-white/80`}>
                  2. gorsel
                </div>
              )
            )}
          </div>
        )}

        {!isCatalog && textBlock}
      </div>
    </div>
  );
};

export default function AdminPromoPosters({ openSections, toggleSection }: AdminPromoPostersProps) {
  const [posters, setPosters] = useState<PromoPoster[]>([]);
  const [editingPosterId, setEditingPosterId] = useState<string | null>(null);
  const [posterForm, setPosterForm] = useState({ ...defaultPosterForm });
  const [mainFile, setMainFile] = useState<File | null>(null);
  const [secondFile, setSecondFile] = useState<File | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const mainPreviewUrl = useObjectUrl(mainFile);
  const secondPreviewUrl = useObjectUrl(secondFile);

  const activePosterCount = useMemo(() => posters.filter((poster) => poster.isActive !== false).length, [posters]);

  const loadPosters = async () => {
    const snapshot = await getDocs(collection(db, 'promoPosters'));
    const items = snapshot.docs.map((docSnap) => ({ id: docSnap.id, ...docSnap.data() } as PromoPoster));
    const sorted = sortPostersByOrder(items);
    setPosters(sorted);
    return sorted;
  };

  useEffect(() => {
    void loadPosters().catch((err) => console.error('Posterler yuklenemedi:', err));
  }, []);

  const syncSnapshot = async (items: PromoPoster[]) => {
    await writeHomepagePromoPosterSnapshot(sortPostersByOrder(items));
  };

  const resetForm = () => {
    setEditingPosterId(null);
    setPosterForm({ ...defaultPosterForm });
    setMainFile(null);
    setSecondFile(null);
  };

  const openNewForm = () => {
    setEditingPosterId('new');
    setPosterForm({ ...defaultPosterForm });
    setMainFile(null);
    setSecondFile(null);
  };

  const openEditForm = (poster: PromoPoster) => {
    setEditingPosterId(poster.id);
    setPosterForm({
      ...defaultPosterForm,
      ...poster,
      isActive: poster.isActive !== false,
      layout: poster.layout || 'image-left',
      width: poster.width || '1/3',
      titleSize: poster.titleSize || defaultPosterForm.titleSize,
      subtitleSize: poster.subtitleSize || defaultPosterForm.subtitleSize,
      eyebrowSize: poster.eyebrowSize || defaultPosterForm.eyebrowSize,
      dateSize: poster.dateSize || defaultPosterForm.dateSize,
      logoSize: poster.logoSize || defaultPosterForm.logoSize,
      posterHeight: poster.posterHeight || defaultPosterForm.posterHeight,
      borderRadius: poster.borderRadius || defaultPosterForm.borderRadius,
      overlayOpacity: poster.overlayOpacity || defaultPosterForm.overlayOpacity,
      imageObjectPosition: poster.imageObjectPosition || defaultPosterForm.imageObjectPosition,
      textAlign: poster.textAlign || defaultPosterForm.textAlign,
      badgePosition: poster.badgePosition || defaultPosterForm.badgePosition,
      imageVariants: poster.imageVariants || [],
      secondImageVariants: poster.secondImageVariants || [],
    });
    setMainFile(null);
    setSecondFile(null);
  };

  const updateField = (name: string, value: string | boolean) => {
    setPosterForm((prev) => ({ ...prev, [name]: value }));
  };

  const applyTemplate = (template: typeof POSTER_TEMPLATES[number]) => {
    setPosterForm((prev) => ({
      ...prev,
      ...template.patch,
      layout: template.value,
    }));
  };

  const handleSavePoster = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!editingPosterId || isSaving) return;

    setIsSaving(true);
    try {
      let imageUrl = posterForm.imageUrl;
      let imageVariants = posterForm.imageVariants || [];
      let secondImageUrl = posterForm.secondImageUrl;
      let secondImageVariants = posterForm.secondImageVariants || [];

      if (mainFile) {
        const uploaded = await uploadResponsiveImageToCloudflareR2(mainFile, BANNER_VARIANTS);
        imageUrl = uploaded.url;
        imageVariants = uploaded.variants;
      }

      if (secondFile) {
        const uploaded = await uploadResponsiveImageToCloudflareR2(secondFile, BANNER_VARIANTS);
        secondImageUrl = uploaded.url;
        secondImageVariants = uploaded.variants;
      }

      const payload = {
        title: posterForm.title.trim(),
        subtitle: posterForm.subtitle.trim(),
        eyebrow: posterForm.eyebrow.trim(),
        dateLabel: posterForm.dateLabel.trim(),
        logoText: posterForm.logoText.trim(),
        link: posterForm.link.trim(),
        imageUrl,
        imageVariants,
        secondImageUrl,
        secondImageVariants,
        bgColor: posterForm.bgColor || '#159447',
        textColor: posterForm.textColor || '#ffffff',
        accentColor: posterForm.accentColor || '#0b6b2e',
        layout: posterForm.layout,
        width: posterForm.width,
        posterHeight: posterForm.posterHeight,
        borderRadius: posterForm.borderRadius,
        overlayOpacity: posterForm.overlayOpacity,
        imageObjectPosition: posterForm.imageObjectPosition,
        textAlign: posterForm.textAlign,
        badgePosition: posterForm.badgePosition,
        titleSize: posterForm.titleSize,
        subtitleSize: posterForm.subtitleSize,
        eyebrowSize: posterForm.eyebrowSize,
        dateSize: posterForm.dateSize,
        logoSize: posterForm.logoSize,
        isActive: posterForm.isActive !== false,
        updatedAt: serverTimestamp(),
      };

      if (editingPosterId === 'new') {
        const order = posters.reduce((max, poster) => Math.max(max, typeof poster.order === 'number' ? poster.order : -1), -1) + 1;
        await addDoc(collection(db, 'promoPosters'), { ...payload, order, createdAt: serverTimestamp() });
      } else {
        const existing = posters.find((poster) => poster.id === editingPosterId);
        await setDoc(doc(db, 'promoPosters', editingPosterId), { ...payload, order: existing?.order ?? 0 }, { merge: true });
      }

      resetForm();
      const latest = await loadPosters();
      await syncSnapshot(latest);
    } catch (err: unknown) {
      showAdminToast('Poster kaydedilemedi: ' + getErrorMessage(err));
    } finally {
      setIsSaving(false);
    }
  };

  const handleDeletePoster = async (posterId: string) => {
    if (!window.confirm('Bu posteri silmek istediginize emin misiniz?')) return;
    try {
      await deleteDoc(doc(db, 'promoPosters', posterId));
      const latest = posters.filter((poster) => poster.id !== posterId);
      setPosters(latest);
      await syncSnapshot(latest);
    } catch (err: unknown) {
      showAdminToast('Poster silinemedi: ' + getErrorMessage(err));
    }
  };

  const handleMovePoster = async (index: number, direction: 'up' | 'down') => {
    if ((direction === 'up' && index === 0) || (direction === 'down' && index === posters.length - 1)) return;
    const swapIndex = direction === 'up' ? index - 1 : index + 1;
    const reordered = [...posters];
    [reordered[index], reordered[swapIndex]] = [reordered[swapIndex], reordered[index]];
    const updated = reordered.map((poster, order) => ({ ...poster, order }));
    const previous = posters;
    setPosters(updated);

    try {
      const batch = writeBatch(db);
      updated.forEach((poster) => {
        batch.set(doc(db, 'promoPosters', poster.id), { order: poster.order }, { merge: true });
      });
      await batch.commit();
      await syncSnapshot(updated);
    } catch (err: unknown) {
      setPosters(previous);
      showAdminToast('Siralama guncellenemedi: ' + getErrorMessage(err));
    }
  };

  return (
    <div className="mb-6 overflow-hidden rounded-xl border border-stone-100 bg-white shadow-sm">
      <button
        type="button"
        onClick={() => toggleSection('posters')}
        className="flex w-full items-center justify-between gap-4 bg-stone-50 p-6 transition-colors hover:bg-stone-100"
      >
        <div className="flex min-w-0 items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-cyan-100 text-cyan-700">
            <Pencil className="h-5 w-5" />
          </div>
          <div className="text-left">
            <h2 className="text-xl font-bold text-stone-900">Poster Yonetimi</h2>
            <p className="text-sm font-normal text-stone-500">Kampanya ve kategori posterlerini anasayfaya ekleyin.</p>
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-3">
          <span className="rounded-full bg-cyan-100 px-2.5 py-1 text-xs font-bold text-cyan-700">
            {activePosterCount} aktif
          </span>
          {openSections.posters ? <ChevronUp className="h-5 w-5 text-stone-500" /> : <ChevronDown className="h-5 w-5 text-stone-500" />}
        </div>
      </button>

      {openSections.posters && (
        <div className="space-y-5 border-t border-stone-100 p-6">
          <div className="flex items-center justify-between gap-4">
            <p className="text-sm text-stone-500">Karaca ornegindeki gibi yatay, renkli poster kartlari olusturabilirsiniz.</p>
            <button
              type="button"
              onClick={openNewForm}
              className="inline-flex items-center gap-2 rounded-xl bg-[#0a261d] px-4 py-2.5 text-sm font-bold text-white transition-colors hover:bg-[#D4AF37] hover:text-[#0a261d]"
            >
              <Plus className="h-4 w-4" />
              Yeni Poster
            </button>
          </div>

          {editingPosterId && (
            <form onSubmit={handleSavePoster} className="grid gap-5 rounded-2xl border border-stone-200 bg-stone-50 p-4">
              <div className="space-y-4 rounded-xl bg-white p-4 shadow-sm">
                <div className="flex items-center justify-between gap-3">
                  <h3 className="text-sm font-bold text-stone-900">{editingPosterId === 'new' ? 'Yeni poster' : 'Poster duzenle'}</h3>
                  <button type="button" onClick={resetForm} className="rounded-lg p-2 text-stone-400 hover:bg-stone-100 hover:text-stone-900">
                    <X className="h-4 w-4" />
                  </button>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <Field label="Baslik">
                    <input value={posterForm.title} onChange={(e) => updateField('title', e.target.value)} className={textInputClass} placeholder="Mobilyada bahar hazirligi" />
                  </Field>
                  <Field label="Alt metin">
                    <input value={posterForm.subtitle} onChange={(e) => updateField('subtitle', e.target.value)} className={textInputClass} placeholder="Avantajli urunler" />
                  </Field>
                  <Field label="Kucuk etiket">
                    <input value={posterForm.eyebrow} onChange={(e) => updateField('eyebrow', e.target.value)} className={textInputClass} placeholder="Yeni sezon" />
                  </Field>
                  <Field label="Tarih rozeti">
                    <input value={posterForm.dateLabel} onChange={(e) => updateField('dateLabel', e.target.value)} className={textInputClass} placeholder="1 Nisan - 31 Agustos" />
                  </Field>
                  <Field label="Logo/metin">
                    <input value={posterForm.logoText} onChange={(e) => updateField('logoText', e.target.value)} className={textInputClass} placeholder="ilen" />
                  </Field>
                  <Field label="Link">
                    <input value={posterForm.link} onChange={(e) => updateField('link', e.target.value)} className={textInputClass} placeholder="/urunler" />
                  </Field>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <Field label="Arka plan">
                    <input type="color" value={posterForm.bgColor} onChange={(e) => updateField('bgColor', e.target.value)} className="h-10 w-full rounded-xl border border-stone-200 bg-white p-1" />
                  </Field>
                  <Field label="Yazi rengi">
                    <input type="color" value={posterForm.textColor} onChange={(e) => updateField('textColor', e.target.value)} className="h-10 w-full rounded-xl border border-stone-200 bg-white p-1" />
                  </Field>
                  <Field label="Rozet rengi">
                    <input type="color" value={posterForm.accentColor} onChange={(e) => updateField('accentColor', e.target.value)} className="h-10 w-full rounded-xl border border-stone-200 bg-white p-1" />
                  </Field>
                </div>

                <div>
                  <span className="mb-2 block text-[10px] font-bold uppercase tracking-wider text-stone-500">Taslaklar</span>
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {POSTER_TEMPLATES.map((template) => (
                      <button
                        key={template.value}
                        type="button"
                        onClick={() => applyTemplate(template)}
                        className={`rounded-xl border-2 px-3 py-2 text-left transition-colors ${posterForm.layout === template.value ? 'border-[#0a261d] bg-[#0a261d] text-white' : 'border-stone-200 bg-white text-stone-600 hover:border-stone-300'}`}
                      >
                        <span className="block text-sm font-black">{template.label}</span>
                        <span className={`block text-[10px] ${posterForm.layout === template.value ? 'text-white/70' : 'text-stone-400'}`}>{template.desc}</span>
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <span className="mb-2 block text-[10px] font-bold uppercase tracking-wider text-stone-500">Satirda kaplayacagi alan</span>
                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
                    {POSTER_WIDTH_OPTIONS.map((option) => (
                      <button
                        key={option.value}
                        type="button"
                        onClick={() => updateField('width', option.value)}
                        className={`rounded-xl border-2 px-2 py-2 text-left transition-colors ${posterForm.width === option.value ? 'border-[#0a261d] bg-[#0a261d] text-white' : 'border-stone-200 bg-white text-stone-600 hover:border-stone-300'}`}
                      >
                        <span className="block text-sm font-black">{option.label}</span>
                        <span className={`block text-[10px] ${posterForm.width === option.value ? 'text-white/70' : 'text-stone-400'}`}>{option.desc}</span>
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <span className="mb-2 block text-[10px] font-bold uppercase tracking-wider text-stone-500">Yazi boyutlari</span>
                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
                    <Field label="Baslik">
                      <input type="number" min={10} max={64} value={posterForm.titleSize} onChange={(e) => updateField('titleSize', e.target.value)} className={textInputClass} />
                    </Field>
                    <Field label="Alt metin">
                      <input type="number" min={8} max={40} value={posterForm.subtitleSize} onChange={(e) => updateField('subtitleSize', e.target.value)} className={textInputClass} />
                    </Field>
                    <Field label="Kucuk etiket">
                      <input type="number" min={8} max={28} value={posterForm.eyebrowSize} onChange={(e) => updateField('eyebrowSize', e.target.value)} className={textInputClass} />
                    </Field>
                    <Field label="Tarih">
                      <input type="number" min={8} max={28} value={posterForm.dateSize} onChange={(e) => updateField('dateSize', e.target.value)} className={textInputClass} />
                    </Field>
                    <Field label="Logo">
                      <input type="number" min={10} max={56} value={posterForm.logoSize} onChange={(e) => updateField('logoSize', e.target.value)} className={textInputClass} />
                    </Field>
                  </div>
                </div>

                <div>
                  <span className="mb-2 block text-[10px] font-bold uppercase tracking-wider text-stone-500">Tasarim ayarlari</span>
                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                    <Field label="Yukseklik">
                      <input type="number" min={96} max={360} value={posterForm.posterHeight} onChange={(e) => updateField('posterHeight', e.target.value)} className={textInputClass} />
                    </Field>
                    <Field label="Radius">
                      <input type="number" min={0} max={32} value={posterForm.borderRadius} onChange={(e) => updateField('borderRadius', e.target.value)} className={textInputClass} />
                    </Field>
                    <Field label="Overlay">
                      <input type="number" min={0} max={90} value={posterForm.overlayOpacity} onChange={(e) => updateField('overlayOpacity', e.target.value)} className={textInputClass} />
                    </Field>
                    <Field label="Metin hizasi">
                      <select value={posterForm.textAlign} onChange={(e) => updateField('textAlign', e.target.value)} className={textInputClass}>
                        <option value="left">Sol</option>
                        <option value="center">Orta</option>
                        <option value="right">Sag</option>
                      </select>
                    </Field>
                    <Field label="Rozet konumu">
                      <select value={posterForm.badgePosition} onChange={(e) => updateField('badgePosition', e.target.value)} className={textInputClass}>
                        <option value="top-edge">Ust kenar</option>
                        <option value="top-right">Sag ust</option>
                        <option value="text-top">Yazilarin ustu</option>
                        <option value="hidden">Gizli</option>
                      </select>
                    </Field>
                    <Field label="Gorsel odagi">
                      <select value={posterForm.imageObjectPosition} onChange={(e) => updateField('imageObjectPosition', e.target.value)} className={textInputClass}>
                        <option value="center">Orta</option>
                        <option value="left">Sol</option>
                        <option value="right">Sag</option>
                        <option value="top">Ust</option>
                        <option value="bottom">Alt</option>
                      </select>
                    </Field>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <Field label="Ana gorsel">
                    <input type="file" accept="image/jpeg,image/png,image/webp" onChange={(e) => setMainFile(e.target.files?.[0] || null)} className="block w-full text-xs text-stone-500 file:mr-3 file:rounded-lg file:border-0 file:bg-stone-100 file:px-3 file:py-2 file:text-xs file:font-bold file:text-stone-700" />
                  </Field>
                  <Field label="Ikinci gorsel">
                    <input type="file" accept="image/jpeg,image/png,image/webp" onChange={(e) => setSecondFile(e.target.files?.[0] || null)} className="block w-full text-xs text-stone-500 file:mr-3 file:rounded-lg file:border-0 file:bg-stone-100 file:px-3 file:py-2 file:text-xs file:font-bold file:text-stone-700" />
                  </Field>
                </div>

                <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-stone-200 bg-stone-50 p-3">
                  <input type="checkbox" checked={posterForm.isActive} onChange={(e) => updateField('isActive', e.target.checked)} className="h-4 w-4 rounded border-stone-300 text-[#0a261d]" />
                  <span className="text-sm font-bold text-stone-700">Anasayfada aktif goster</span>
                </label>

                <button type="submit" disabled={isSaving} className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#0a261d] px-4 text-sm font-bold text-white transition-colors hover:bg-[#D4AF37] hover:text-[#0a261d] disabled:opacity-60">
                  <Save className="h-4 w-4" />
                  {isSaving ? 'Kaydediliyor...' : 'Posteri Kaydet'}
                </button>
              </div>

              <div className="space-y-3">
                <p className="text-xs font-bold uppercase tracking-wider text-stone-500">Canli onizleme</p>
                <div className="flex w-full flex-wrap gap-3 rounded-2xl bg-white/70 p-4 shadow-sm">
                  <div className={`w-full ${posterWidthClass(posterForm.width)}`}>
                    <PosterPreview poster={posterForm} imagePreviewUrl={mainPreviewUrl} secondImagePreviewUrl={secondPreviewUrl} />
                  </div>
                </div>
              </div>
            </form>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {posters.length === 0 ? (
              <div className="flex min-h-[120px] w-full items-center justify-center rounded-2xl border-2 border-dashed border-stone-200 bg-stone-50 text-sm font-bold text-stone-400 lg:col-span-2 xl:col-span-3">
                Henuz poster eklenmemis.
              </div>
            ) : posters.map((poster, index) => (
              <div key={poster.id} className={`group overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-sm transition-all hover:-translate-y-0.5 hover:border-stone-300 hover:shadow-md ${poster.isActive === false ? 'opacity-60' : ''}`}>
                <div className="flex h-full flex-col">
                  <div className="relative h-40 w-full shrink-0 overflow-hidden bg-stone-100" style={{ backgroundColor: poster.bgColor || '#159447' }}>
                    {poster.imageUrl ? (
                      <img src={poster.imageUrl} alt="" className="h-full w-full object-cover opacity-80" />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center text-[10px] font-bold uppercase tracking-wider text-white/80">Poster</div>
                    )}
                    <div className="absolute inset-0 bg-gradient-to-r from-black/20 to-transparent" />
                    <span className="absolute bottom-1 left-1 h-2.5 w-2.5 rounded-full border border-white/70" style={{ backgroundColor: poster.accentColor || '#D4AF37' }} />
                  </div>
                  <div className="min-w-0 flex-1 p-3">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <h3 className="truncate text-sm font-bold text-stone-900">{poster.title || 'Basliksiz poster'}</h3>
                        <p className="mt-0.5 text-xs text-stone-500">{poster.isActive === false ? 'Pasif' : 'Aktif'} poster • {poster.width || '1/3'}</p>
                      </div>
                      <span className="shrink-0 rounded-full bg-stone-100 px-2 py-1 text-[10px] font-bold text-stone-500">#{index + 1}</span>
                    </div>
                    <div className="mt-auto flex items-center gap-1.5 pt-3">
                      <button type="button" disabled={index === 0} onClick={() => handleMovePoster(index, 'up')} className="rounded-lg border border-stone-200 p-1.5 text-stone-500 hover:bg-stone-50 disabled:opacity-30" aria-label="Yukari tasi">
                        <ChevronUp className="h-3.5 w-3.5" />
                      </button>
                      <button type="button" disabled={index === posters.length - 1} onClick={() => handleMovePoster(index, 'down')} className="rounded-lg border border-stone-200 p-1.5 text-stone-500 hover:bg-stone-50 disabled:opacity-30" aria-label="Asagi tasi">
                        <ChevronDown className="h-3.5 w-3.5" />
                      </button>
                      <button type="button" onClick={() => openEditForm(poster)} className="ml-auto inline-flex items-center gap-1 rounded-lg bg-stone-100 px-2.5 py-1.5 text-xs font-bold text-stone-700 hover:bg-[#0a261d] hover:text-white">
                        <Pencil className="h-3.5 w-3.5" />
                        Duzenle
                      </button>
                      <button type="button" onClick={() => handleDeletePoster(poster.id)} className="rounded-lg bg-red-50 p-1.5 text-red-600 hover:bg-red-100" aria-label="Sil">
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
