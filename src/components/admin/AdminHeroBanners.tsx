import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { db } from '../../services/firebaseDb';
import { collection, getDocs, deleteDoc, doc, setDoc, serverTimestamp, writeBatch } from 'firebase/firestore';
import { Plus, Trash2, Image as ImageIcon, X, CheckCircle, ChevronLeft, ChevronRight, ChevronDown, ChevronUp, Type, Layers, Palette, Settings2, Move, Eye } from 'lucide-react';
import { uploadResponsiveImageToCloudflareR2, uploadToCloudflareR2 } from '../../utils/imageUpload';
import { BANNER_VARIANTS, type ResponsiveImageVariant } from '../../utils/imageVariants';
import { writeHomepageHeroSnapshot } from '../../services/homepageSnapshotAdmin';
import { extractYoutubeId } from '../../utils/youtube';

type HeroBannerType = 'image' | 'video' | 'text';
type HeroBannerTextAlign = 'left' | 'center' | 'right';
type HeroBannerTextPosition = 'top' | 'center' | 'bottom';
type HeroBannerButtonStyle = 'filled' | 'outline' | 'ghost';
type HeroBannerAnimationType = 'none' | 'fade' | 'slide-left' | 'slide-up' | 'zoom';
type HeroBannerTextTransform = 'none' | 'uppercase' | 'lowercase' | 'capitalize';
type HeroBannerButtonPosition = 'after-subtitle' | 'after-title' | 'bottom-fixed';

interface HeroBannerContentFields {
  id: string;
  title: string;
  subtitle: string;
  badge?: string;
  link: string;
  order?: number;
  type?: HeroBannerType;
}

interface HeroBannerMediaFields {
  imageUrl: string;
  imageVariants?: ResponsiveImageVariant[];
  gallery?: string[];
  youtubeUrl?: string;
  imageObjectPosition?: string;
  videoAutoplay?: boolean;
  videoMuted?: boolean;
  videoLoop?: boolean;
}

interface HeroBannerLayoutFields {
  textAlign?: HeroBannerTextAlign;
  textPosition?: HeroBannerTextPosition;
  width?: string;
  bannerHeight?: string;
  mobileHeight?: string;
  borderWidth?: string;
  borderColor?: string;
  borderRadius?: string;
  paddingX?: string;
  paddingY?: string;
  contentMaxWidth?: string;
}

interface HeroBannerTypographyFields {
  textSize?: string;
  subtitleSize?: string;
  fontFamily?: string;
  subtitleFontFamily?: string;
  textColor?: string;
  subtitleColor?: string;
  textShadow?: boolean;
  textShadowColor?: string;
  textShadowBlur?: string;
  textShadowOffsetX?: string;
  textShadowOffsetY?: string;
  letterSpacing?: string;
  lineHeight?: string;
  subtitleLetterSpacing?: string;
  fontWeight?: string;
  subtitleFontWeight?: string;
  textStroke?: boolean;
  textStrokeColor?: string;
  textStrokeWidth?: string;
  titleTransform?: HeroBannerTextTransform;
  subtitleTransform?: HeroBannerTextTransform;
}

interface HeroBannerButtonFields {
  buttonText?: string;
  buttonBgColor?: string;
  buttonTextColor?: string;
  buttonBorderColor?: string;
  buttonBorderRadius?: string;
  buttonFontSize?: string;
  buttonPaddingX?: string;
  buttonPaddingY?: string;
  buttonStyle?: HeroBannerButtonStyle;
  buttonAlign?: HeroBannerTextAlign;
  buttonPosition?: HeroBannerButtonPosition;
  buttonFontFamily?: string;
  buttonFontWeight?: string;
  buttonIconLeft?: string;
  buttonIconRight?: string;
  showSecondButton?: boolean;
  secondButtonText?: string;
  secondButtonLink?: string;
  secondButtonStyle?: HeroBannerButtonStyle;
  secondButtonBgColor?: string;
  secondButtonTextColor?: string;
  secondButtonBorderColor?: string;
}

interface HeroBannerBadgeFields {
  badgeFontFamily?: string;
  badgeColor?: string;
  badgeSize?: string;
  badgeBgColor?: string;
  badgePosition?: string;
}

interface HeroBannerVisualEffectFields {
  bgColor?: string;
  bgTransparent?: boolean;
  overlayColor?: string;
  overlayOpacity?: number;
  overlayGradient?: string;
  overlayBlendMode?: string;
  animationType?: HeroBannerAnimationType;
}

interface HeroBannerSpacingFields {
  gapBadgeTitle?: string;
  gapTitleSubtitle?: string;
  gapSubtitleButton?: string;
  badgeAlign?: string;
  badgeVAlign?: string;
  titleAlign?: string;
  titleVAlign?: string;
  subtitleAlign?: string;
  subtitleVAlign?: string;
  buttonAlignH?: string;
  buttonAlignV?: string;
  titleOffsetX?: string;
  titleOffsetY?: string;
  subtitleOffsetX?: string;
  subtitleOffsetY?: string;
  badgeOffsetX?: string;
  badgeOffsetY?: string;
  buttonOffsetX?: string;
  buttonOffsetY?: string;
}

export interface HeroBanner
  extends HeroBannerContentFields,
    HeroBannerMediaFields,
    HeroBannerLayoutFields,
    HeroBannerTypographyFields,
    HeroBannerButtonFields,
    HeroBannerBadgeFields,
    HeroBannerVisualEffectFields,
    HeroBannerSpacingFields {}

const FONT_OPTIONS = [
  { value: 'sans-serif', label: 'Varsayılan (Sans-serif)' },
  { value: 'serif', label: 'Serif' },
  { value: 'monospace', label: 'Monospace' },
  { value: 'cursive', label: 'Cursive (El yazısı)' },
  { value: "'Playfair Display', serif", label: 'Playfair Display' },
  { value: "'Montserrat', sans-serif", label: 'Montserrat' },
  { value: "'Oswald', sans-serif", label: 'Oswald' },
  { value: "'Raleway', sans-serif", label: 'Raleway' },
  { value: "'Lora', serif", label: 'Lora' },
  { value: "'Merriweather', serif", label: 'Merriweather' },
  { value: "'Nunito', sans-serif", label: 'Nunito' },
  { value: "'Poppins', sans-serif", label: 'Poppins' },
  { value: "'Roboto', sans-serif", label: 'Roboto' },
  { value: "'Caveat', cursive", label: 'Caveat' },
  { value: "'Pacifico', cursive", label: 'Pacifico' },
  { value: "'Cinzel', serif", label: 'Cinzel' },
  { value: "'Dancing Script', cursive", label: 'Dancing Script' },
  { value: "'Bebas Neue', sans-serif", label: 'Bebas Neue' },
  { value: "'Anton', sans-serif", label: 'Anton' },
  { value: "'Abril Fatface', cursive", label: 'Abril Fatface' },
];

const defaultFormData = {
  imageUrl: '', imageVariants: [] as ResponsiveImageVariant[], gallery: [] as string[], title: '', subtitle: '', badge: '', link: '',
  youtubeUrl: '', textAlign: 'center' as 'left' | 'center' | 'right',
  textPosition: 'center' as 'top' | 'center' | 'bottom',
  textSize: '48', subtitleSize: '20',
  bgColor: '#0a261d', textColor: '#FFFFFF', subtitleColor: '#CCCCCC', width: 'full',
  buttonText: '', fontFamily: 'sans-serif', subtitleFontFamily: 'sans-serif', bgTransparent: false,
  badgeFontFamily: 'sans-serif', badgeColor: '#FFFFFF', badgeSize: '12', badgeBgColor: '#DC2626', badgePosition: 'above-title',
  overlayColor: '#000000', overlayOpacity: 30, overlayGradient: 'none',
  imageObjectPosition: 'center',
  textShadow: false, textShadowColor: '#000000',
  letterSpacing: '0', lineHeight: '1.2', subtitleLetterSpacing: '0',
  fontWeight: '700', subtitleFontWeight: '400',
  textStroke: false, textStrokeColor: '#000000', textStrokeWidth: '1',
  buttonBgColor: '#D4AF37', buttonTextColor: '#0a261d', buttonBorderColor: '#D4AF37',
  buttonBorderRadius: '8', buttonFontSize: '14', buttonPaddingX: '24', buttonPaddingY: '12',
  buttonStyle: 'filled' as 'filled' | 'outline' | 'ghost',
  bannerHeight: 'auto',
  borderWidth: '0', borderColor: '#D4AF37', borderRadius: '0',
  paddingX: '48', paddingY: '48',
  contentMaxWidth: '640',
  animationType: 'none' as 'none' | 'fade' | 'slide-left' | 'slide-up' | 'zoom',
  titleTransform: 'none' as 'none' | 'uppercase' | 'lowercase' | 'capitalize',
  subtitleTransform: 'none' as 'none' | 'uppercase' | 'lowercase' | 'capitalize',
  videoAutoplay: true, videoMuted: true, videoLoop: true,
  buttonAlign: 'center' as 'left' | 'center' | 'right',
  buttonPosition: 'after-subtitle' as 'after-subtitle' | 'after-title' | 'bottom-fixed',
  buttonFontFamily: 'sans-serif',
  buttonFontWeight: '700',
  buttonIconLeft: '',
  buttonIconRight: '',
  showSecondButton: false,
  secondButtonText: '',
  secondButtonLink: '',
  secondButtonStyle: 'outline' as 'filled' | 'outline' | 'ghost',
  secondButtonBgColor: '#FFFFFF',
  secondButtonTextColor: '#0a261d',
  secondButtonBorderColor: '#FFFFFF',
  gapBadgeTitle: '12',
  gapTitleSubtitle: '12',
  gapSubtitleButton: '20',
  textShadowBlur: '8',
  textShadowOffsetX: '2',
  textShadowOffsetY: '2',
  overlayBlendMode: 'normal',
  mobileHeight: 'auto',
  badgeAlign: 'center', badgeVAlign: 'center',
  titleAlign: 'center', titleVAlign: 'center',
  subtitleAlign: 'center', subtitleVAlign: 'center',
  buttonAlignH: 'center', buttonAlignV: 'center',
  titleOffsetX: '0', titleOffsetY: '0',
  subtitleOffsetX: '0', subtitleOffsetY: '0',
  badgeOffsetX: '0', badgeOffsetY: '0',
  buttonOffsetX: '0', buttonOffsetY: '0',
};

interface AdminHeroBannersProps {
  openSections: { [key: string]: boolean };
  toggleSection: (section: string) => void;
}

const ColorRow = React.memo(({ label, value, name, onChange }: { label: string; value: string; name: string; onChange: (n: string, v: string) => void }) => (
  <div>
    {label && <label className="block text-[10px] font-bold uppercase text-stone-500 mb-1">{label}</label>}
    <div className="flex items-center gap-2">
      <input type="color" value={value || '#000000'} onChange={e => onChange(name, e.target.value)}
        className="w-9 h-9 border border-stone-200 rounded-lg cursor-pointer p-0.5 shrink-0 bg-white" />
      <input type="text" value={value || ''} onChange={e => onChange(name, e.target.value)}
        className="flex-1 min-w-0 text-xs border border-stone-300 p-2 rounded-lg outline-none focus:border-[#D4AF37] font-mono" />
    </div>
  </div>
));

const NumberRow = React.memo(({ label, value, name, onChange, min, max, unit }: {
  label: string; value: string | number; name: string; onChange: (n: string, v: string) => void;
  min?: number; max?: number; unit?: string;
}) => (
  <div>
    <label className="block text-[10px] font-bold uppercase text-stone-500 mb-1">
      {label}{unit && <span className="ml-1 font-normal text-stone-400">({unit})</span>}
    </label>
    <input type="number" value={value ?? ''} min={min} max={max} onChange={e => onChange(name, e.target.value)}
      className="w-full text-xs border border-stone-300 p-2 rounded-lg outline-none focus:border-[#D4AF37]" />
  </div>
));

const SelectRow = React.memo(({ label, value, name, onChange, options }: {
  label: string; value: string; name: string;
  onChange: (n: string, v: string) => void;
  options: { value: string; label: string }[];
}) => (
  <div>
    <label className="block text-[10px] font-bold uppercase text-stone-500 mb-1">{label}</label>
    <select value={value || ''} onChange={e => onChange(name, e.target.value)}
      className="w-full text-xs border border-stone-300 p-2 rounded-lg outline-none focus:border-[#D4AF37] bg-white">
      {options.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
    </select>
  </div>
));

const ToggleRow = React.memo(({ label, checked, name, onChange, desc }: {
  label: string; checked: boolean; name: string; onChange: (n: string, v: boolean) => void; desc?: string;
}) => (
  <label className="flex items-start gap-2 cursor-pointer">
    <div className="relative mt-0.5 shrink-0">
      <input type="checkbox" className="sr-only" checked={!!checked} onChange={e => onChange(name, e.target.checked)} />
      <div className={`w-9 h-5 rounded-full transition-colors ${checked ? 'bg-[#0a261d]' : 'bg-stone-300'}`} />
      <div className={`absolute top-0.5 left-0.5 w-4 h-4 rounded-full bg-white shadow transition-transform ${checked ? 'translate-x-4' : ''}`} />
    </div>
    <div>
      <span className="text-xs font-bold text-stone-700">{label}</span>
      {desc && <p className="text-[10px] text-stone-400">{desc}</p>}
    </div>
  </label>
));

const SectionDivider = React.memo(({ title }: { title: string }) => (
  <div className="flex items-center gap-2 pt-1">
    <span className="text-[10px] font-bold uppercase tracking-widest text-stone-400">{title}</span>
    <div className="flex-1 h-px bg-stone-200" />
  </div>
));

const V_POS_MAP: Record<string, string> = { 'top': '0%', 'top-mid': '25%', 'center': '50%', 'bottom-mid': '75%', 'bottom': '100%' };
const H_POS_MAP: Record<string, string> = { 'left': '0%', 'left-mid': '25%', 'center': '50%', 'right-mid': '75%', 'right': '100%' };
const V_TRANS: Record<string, string> = { 'top': '0%', 'top-mid': '-25%', 'center': '-50%', 'bottom-mid': '-75%', 'bottom': '-100%' };
const H_TRANS: Record<string, string> = { 'left': '0%', 'left-mid': '-25%', 'center': '-50%', 'right-mid': '-75%', 'right': '-100%' };
const TEXT_ALIGN: Record<string, any> = { 'left': 'left', 'left-mid': 'left', 'center': 'center', 'right-mid': 'right', 'right': 'right' };
const IMAGE_ACCEPT = 'image/jpeg,image/png,image/webp';
const MEDIA_TYPE_OPTIONS = [
  { value: 'image', label: '🖼️ Görsel', desc: 'Fotoğraf / galeri' },
  { value: 'video', label: '▶ Video', desc: 'YouTube linki' },
  { value: 'text', label: 'T Yazı Bandı', desc: 'Renk + metin' },
] as const;
const BANNER_EDIT_TABS = [
  { key: 'media', label: 'Medya', icon: ImageIcon },
  { key: 'content', label: 'İçerik', icon: Type },
  { key: 'typography', label: 'Yazı', icon: Layers },
  { key: 'layout', label: 'Düzen', icon: Move },
  { key: 'button', label: 'Buton', icon: Settings2 },
  { key: 'advanced', label: 'Gelişmiş', icon: Palette },
] as const;

const useObjectUrl = (file: File | null) => {
  const [url, setUrl] = useState('');

  useEffect(() => {
    if (!file) {
      setUrl('');
      return;
    }

    const objectUrl = URL.createObjectURL(file);
    setUrl(objectUrl);
    return () => URL.revokeObjectURL(objectUrl);
  }, [file]);

  return url;
};

const useObjectUrls = (files: File[]) => {
  const [urls, setUrls] = useState<string[]>([]);

  useEffect(() => {
    if (files.length === 0) {
      setUrls([]);
      return;
    }

    const objectUrls = files.map(file => URL.createObjectURL(file));
    setUrls(objectUrls);
    return () => objectUrls.forEach(url => URL.revokeObjectURL(url));
  }, [files]);

  return urls;
};

export default function AdminHeroBanners({ openSections, toggleSection }: AdminHeroBannersProps) {
  const [draggedHeroIdx, setDraggedHeroIdx] = useState<number | null>(null);
  const [heroBanners, setHeroBanners] = useState<HeroBanner[]>([]);
  const [editingBannerId, setEditingBannerId] = useState<string | null>(null);
  const [bannerFormData, setBannerFormData] = useState({ ...defaultFormData });
  const [bannerImageFile, setBannerImageFile] = useState<File | null>(null);
  const [bannerGalleryFiles, setBannerGalleryFiles] = useState<File[]>([]);
  const [bannerMediaType, setBannerMediaType] = useState<'image' | 'video' | 'text'>('image');
  const [bannerUploading, setBannerUploading] = useState(false);
  const [deletingBannerId, setDeletingBannerId] = useState<string | null>(null);
  const [bannerEditTab, setBannerEditTab] = useState<'media' | 'content' | 'typography' | 'layout' | 'button' | 'advanced'>('media');
  const [previewMode, setPreviewMode] = useState(false);
  const [selectedElement, setSelectedElement] = useState<'badge' | 'title' | 'subtitle' | 'button' | null>('title');
  const bannerImagePreviewUrl = useObjectUrl(bannerImageFile);
  const bannerGalleryPreviewUrls = useObjectUrls(bannerGalleryFiles);
  const bannerPreviewImageUrl = bannerImagePreviewUrl || bannerFormData.imageUrl;

  const set = useCallback((patch: Partial<typeof bannerFormData>) => {
    setBannerFormData(prev => ({ ...prev, ...patch }));
  }, []);

  const handleChange = useCallback((name: string, value: any) => {
    setBannerFormData(prev => ({ ...prev, [name]: value }));
  }, []);

  const closeBannerForm = useCallback(() => {
    setEditingBannerId(null);
    setBannerImageFile(null);
    setBannerGalleryFiles([]);
    setPreviewMode(false);
    setBannerEditTab('media');
    setSelectedElement('title');
  }, []);

  const handleMainImageSelect = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) setBannerImageFile(file);
    e.currentTarget.value = '';
  }, []);

  const handleGalleryFilesSelect = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files ? Array.from(e.target.files) : [];
    if (files.length > 0) setBannerGalleryFiles(prev => [...prev, ...files]);
    e.currentTarget.value = '';
  }, []);

  const saveHeroBannerOrder = useCallback(async (banners: HeroBanner[]) => {
    const batch = writeBatch(db);
    banners.forEach((banner, index) => {
      batch.set(doc(db, 'heroBanners', banner.id), { order: index }, { merge: true });
    });
    await batch.commit();
    await writeHomepageHeroSnapshot(banners.map((banner, order) => ({ ...banner, order })));
  }, []);

  const handleDragStart = (e: React.DragEvent, idx: number) => {
    e.dataTransfer.setData('text/plain', idx.toString());
    setDraggedHeroIdx(idx);
  };
  const handleDragOver = (e: React.DragEvent) => e.preventDefault();
  const handleDropItem = async (e: React.DragEvent, dropIdx: number) => {
    e.preventDefault();
    if (draggedHeroIdx === null) return;
    const draggedIdx = parseInt(e.dataTransfer.getData('text/plain'), 10);
    if (isNaN(draggedIdx) || draggedIdx === dropIdx) { setDraggedHeroIdx(null); return; }
    setDraggedHeroIdx(null);
    const newList = [...heroBanners];
    const item = newList.splice(draggedIdx, 1)[0];
    newList.splice(dropIdx, 0, item);
    const updated = newList.map((b, i) => ({ ...b, order: i }));
    setHeroBanners(updated);
    try {
      await saveHeroBannerOrder(updated);
    } catch (err: any) {
      setHeroBanners(heroBanners);
      alert('Sıralama güncellenemedi: ' + err.message);
    }
  };

  const loadHeroBanners = useCallback(async () => {
    try {
      const snapshot = await getDocs(collection(db, 'heroBanners'));
      const items: HeroBanner[] = [];
      snapshot.forEach(d => items.push({ id: d.id, ...d.data() } as HeroBanner));
      const sortedItems = items.sort((a, b) => (a.order || 0) - (b.order || 0));
      setHeroBanners(sortedItems);
      return sortedItems;
    } catch (err) {
      console.error('Banner yükleme hatası:', err);
      return [];
    }
  }, []);
  useEffect(() => { loadHeroBanners(); }, [loadHeroBanners]);

  const handleHeroBannerReorder = async (index: number, direction: 'up' | 'down') => {
    if ((direction === 'up' && index === 0) || (direction === 'down' && index === heroBanners.length - 1)) return;
    const swapIndex = direction === 'up' ? index - 1 : index + 1;
    try {
      const reordered = [...heroBanners];
      [reordered[index], reordered[swapIndex]] = [reordered[swapIndex], reordered[index]];
      const updated = reordered.map((banner, order) => ({ ...banner, order }));
      setHeroBanners(updated);
      await saveHeroBannerOrder(updated);
    } catch (err: any) {
      setHeroBanners(heroBanners);
      alert('Sıralama güncellenemedi: ' + err.message);
    }
  };

  const handleEditBanner = (banner: HeroBanner) => {
    setEditingBannerId(banner.id);
    setBannerFormData({
      ...defaultFormData,
      ...banner,
      overlayOpacity: banner.overlayOpacity ?? 30,
      videoAutoplay: banner.videoAutoplay ?? true,
      videoMuted: banner.videoMuted ?? true,
      videoLoop: banner.videoLoop ?? true,
      showSecondButton: banner.showSecondButton ?? false,
    });
    setBannerMediaType(banner.type || (banner.youtubeUrl ? 'video' : 'image'));
    setBannerImageFile(null);
    setBannerGalleryFiles([]);
    setBannerEditTab('media');
    setPreviewMode(false);
    setSelectedElement('title');
  };

  const openNewBannerForm = () => {
    setEditingBannerId('new');
    setBannerFormData({ ...defaultFormData });
    setBannerMediaType('image');
    setBannerImageFile(null);
    setBannerGalleryFiles([]);
    setBannerEditTab('media');
    setPreviewMode(false);
    setSelectedElement('title');
  };

  const calculateWidthStatus = (currentBannerId: string | null, newWidth?: string) => {
    let total = 0;
    const countWidth = (w?: string) => {
      if (w === '1/4') total += 25;
      else if (w === '1/3') total += 33.33;
      else if (w === '1/2') total += 50;
      else if (w === '2/3') total += 66.67;
      else if (w === 'full') total += 100;
    };
    heroBanners.forEach(b => { if (b.id !== currentBannerId) countWidth(b.width); });
    if (newWidth) countWidth(newWidth);
    return Math.round(total);
  };

  const handleSaveBanner = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingBannerId) return;
    const totalWidth = calculateWidthStatus(editingBannerId === 'new' ? null : editingBannerId, bannerFormData.width);
    if (totalWidth > 100) {
      alert(`Hata: Banner genişlikleri toplamı %100'ü geçiyor (şu an: %${totalWidth})`);
      return;
    }
    setBannerUploading(true);
    try {
      let finalImageUrl = bannerFormData.imageUrl;
      let finalImageVariants = bannerFormData.imageVariants || [];
      const finalGalleryUrls = [...(bannerFormData.gallery || [])];
      
      if (bannerMediaType === 'image' || bannerMediaType === 'text') {
        if (bannerImageFile) {
          const uploadedImage = await uploadResponsiveImageToCloudflareR2(bannerImageFile, BANNER_VARIANTS);
          finalImageUrl = uploadedImage.url;
          finalImageVariants = uploadedImage.variants;
        }
        if (bannerMediaType === 'image' && bannerGalleryFiles.length > 0) {
          const uploadedGalleryUrls = await Promise.all(
            bannerGalleryFiles.map(file => uploadToCloudflareR2(file))
          );
          finalGalleryUrls.push(...uploadedGalleryUrls);
        }
      }
      
      if (bannerMediaType === 'image' && !finalImageUrl && finalGalleryUrls.length === 0)
        throw new Error('Lütfen en az bir görsel seçin.');
      if (bannerMediaType === 'video' && !bannerFormData.youtubeUrl)
        throw new Error('Lütfen bir YouTube linki girin.');
      if (bannerMediaType === 'text' && !bannerFormData.title && !bannerFormData.subtitle)
        throw new Error('Lütfen en az bir başlık veya alt yazı girin.');

      const {
        animationType: _animationType,
        mobileHeight: _mobileHeight,
        videoAutoplay: _videoAutoplay,
        videoMuted: _videoMuted,
        videoLoop: _videoLoop,
        showSecondButton: _showSecondButton,
        secondButtonText: _secondButtonText,
        secondButtonLink: _secondButtonLink,
        secondButtonStyle: _secondButtonStyle,
        secondButtonBgColor: _secondButtonBgColor,
        secondButtonTextColor: _secondButtonTextColor,
        secondButtonBorderColor: _secondButtonBorderColor,
        ...persistedBannerFormData
      } = bannerFormData;

      const updateData = {
        ...persistedBannerFormData,
        imageUrl: (bannerMediaType === 'image' || bannerMediaType === 'text') ? (finalImageUrl || '') : '',
        imageVariants: (bannerMediaType === 'image' || bannerMediaType === 'text') ? finalImageVariants : [],
        gallery: bannerMediaType === 'image' ? finalGalleryUrls : [],
        youtubeUrl: bannerMediaType === 'video' ? (bannerFormData.youtubeUrl || '') : '',
        type: bannerMediaType,
        updatedAt: serverTimestamp(),
      };

      if (editingBannerId === 'new') {
        const id = `banner_${Date.now()}`;
        const order = heroBanners.length > 0 ? Math.max(...heroBanners.map(b => b.order || 0)) + 1 : 0;
        await setDoc(doc(db, 'heroBanners', id), { ...updateData, order, createdAt: serverTimestamp() });
      } else {
        const existing = heroBanners.find(b => b.id === editingBannerId);
        await setDoc(doc(db, 'heroBanners', editingBannerId), { ...updateData, order: existing?.order ?? 0 }, { merge: true });
      }

      closeBannerForm();
      const latestHeroBanners = await loadHeroBanners();
      await writeHomepageHeroSnapshot(latestHeroBanners);
    } catch (err: any) {
      alert('Kaydedilemedi: ' + err.message);
    } finally {
      setBannerUploading(false);
    }
  };

  const previewTitleStyle = useMemo((): React.CSSProperties => ({
    color: bannerFormData.textColor,
    fontFamily: bannerFormData.fontFamily,
    fontSize: bannerFormData.textSize ? `${bannerFormData.textSize}px` : '48px',
    fontWeight: bannerFormData.fontWeight || '700',
    letterSpacing: bannerFormData.letterSpacing ? `${bannerFormData.letterSpacing}px` : undefined,
    lineHeight: bannerFormData.lineHeight || '1.2',
    textTransform: bannerFormData.titleTransform !== 'none' ? bannerFormData.titleTransform as any : undefined,
    textShadow: bannerFormData.textShadow
      ? `${bannerFormData.textShadowOffsetX || 2}px ${bannerFormData.textShadowOffsetY || 2}px ${bannerFormData.textShadowBlur || 8}px ${bannerFormData.textShadowColor || '#000'}`
      : undefined,
    WebkitTextStroke: bannerFormData.textStroke ? `${bannerFormData.textStrokeWidth || 1}px ${bannerFormData.textStrokeColor || '#000'}` : undefined,
  }), [bannerFormData]);

  const previewSubtitleStyle = useMemo((): React.CSSProperties => ({
    color: bannerFormData.subtitleColor,
    fontFamily: bannerFormData.subtitleFontFamily,
    fontSize: bannerFormData.subtitleSize ? `${bannerFormData.subtitleSize}px` : '20px',
    fontWeight: bannerFormData.subtitleFontWeight || '400',
    letterSpacing: bannerFormData.subtitleLetterSpacing ? `${bannerFormData.subtitleLetterSpacing}px` : undefined,
    textTransform: bannerFormData.subtitleTransform !== 'none' ? bannerFormData.subtitleTransform as any : undefined,
  }), [bannerFormData]);

  const overlayStyle = useMemo((): React.CSSProperties => {
    const op = (bannerFormData.overlayOpacity ?? 30) / 100;
    const blend = (bannerFormData.overlayBlendMode || 'normal') as React.CSSProperties['mixBlendMode'];
    const opHex = Math.round(op * 255).toString(16).padStart(2, '0');
    
    if (bannerFormData.overlayGradient === 'left') return { background: `linear-gradient(to right, ${bannerFormData.overlayColor}${opHex}, transparent)`, mixBlendMode: blend };
    if (bannerFormData.overlayGradient === 'right') return { background: `linear-gradient(to left, ${bannerFormData.overlayColor}${opHex}, transparent)`, mixBlendMode: blend };
    if (bannerFormData.overlayGradient === 'bottom') return { background: `linear-gradient(to top, ${bannerFormData.overlayColor}${opHex}, transparent)`, mixBlendMode: blend };
    if (bannerFormData.overlayGradient === 'top') return { background: `linear-gradient(to bottom, ${bannerFormData.overlayColor}${opHex}, transparent)`, mixBlendMode: blend };
    
    const hex = bannerFormData.overlayColor || '#000000';
    let r = 0, g = 0, b = 0;
    if (hex.length === 4) { r = parseInt(hex[1]+hex[1], 16); g = parseInt(hex[2]+hex[2], 16); b = parseInt(hex[3]+hex[3], 16); }
    else if (hex.length === 7) { r = parseInt(hex.slice(1,3), 16); g = parseInt(hex.slice(3,5), 16); b = parseInt(hex.slice(5,7), 16); }
    return { backgroundColor: `rgba(${r},${g},${b},${op})`, mixBlendMode: blend };
  }, [bannerFormData.overlayOpacity, bannerFormData.overlayBlendMode, bannerFormData.overlayGradient, bannerFormData.overlayColor]);

  const buttonStyle = useMemo((): React.CSSProperties => {
    const style = bannerFormData.buttonStyle || 'filled';
    const bgColor = bannerFormData.buttonBgColor;
    const textColor = bannerFormData.buttonTextColor;
    const borderColor = bannerFormData.buttonBorderColor;
    
    const base: React.CSSProperties = {
      fontSize: `${bannerFormData.buttonFontSize || 14}px`,
      borderRadius: `${bannerFormData.buttonBorderRadius || 8}px`,
      padding: `${bannerFormData.buttonPaddingY || 12}px ${bannerFormData.buttonPaddingX || 24}px`,
      fontWeight: bannerFormData.buttonFontWeight || '700',
      fontFamily: bannerFormData.buttonFontFamily || 'sans-serif',
      cursor: 'pointer',
      border: `2px solid ${borderColor || bgColor || '#D4AF37'}`,
      display: 'inline-flex',
      alignItems: 'center',
      gap: '6px',
      transition: 'all 0.2s ease',
    };
    
    if (style === 'outline') return { ...base, backgroundColor: 'transparent', color: borderColor || '#D4AF37' };
    if (style === 'ghost') return { ...base, backgroundColor: 'transparent', border: 'none', color: textColor || '#FFFFFF' };
    return { ...base, backgroundColor: bgColor || '#D4AF37', color: textColor || '#0a261d' };
  }, [bannerFormData]);

  return (
    <div className="mb-6 bg-white rounded-xl shadow-sm border border-stone-100 overflow-hidden">
      <button
        onClick={() => toggleSection('hero')}
        className="w-full flex items-center justify-between p-6 bg-stone-50 hover:bg-stone-100 transition-colors"
      >
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#0a261d]/10 flex items-center justify-center shrink-0">
            <ImageIcon className="w-5 h-5 text-[#0a261d]" />
          </div>
          <div className="text-left">
            <h2 className="text-xl font-bold text-stone-900">Anasayfa Banner Yönetimi</h2>
            <p className="text-sm text-stone-500 font-normal">Hero bölümündeki slayt bannerlarını yönetin - görsel, video veya yazı bandı</p>
          </div>
        </div>
        <div className="flex items-center gap-3 shrink-0 ml-4">
          <span className="bg-[#0a261d]/10 text-[#0a261d] text-xs font-bold px-2.5 py-1 rounded-full">
            {heroBanners.length} banner
          </span>
          {openSections.hero ? <ChevronUp className="w-5 h-5 text-stone-500" /> : <ChevronDown className="w-5 h-5 text-stone-500" />}
        </div>
      </button>

      {openSections.hero && (
        <div className="p-6 border-t border-stone-100">
          <div className="flex items-center justify-between mb-6">
            <p className="text-sm text-stone-400">Bannerları sürükleyerek yeniden sıralayabilirsiniz.</p>
            <button type="button" onClick={openNewBannerForm}
              className="flex items-center gap-2 bg-[#0a261d] text-white px-5 py-2.5 rounded-xl font-bold hover:bg-[#D4AF37] hover:text-[#0a261d] transition-colors shadow-sm">
              <Plus className="w-4 h-4" /> Yeni Banner Ekle
            </button>
          </div>

          {heroBanners.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 border-2 border-dashed border-stone-200 rounded-xl bg-stone-50">
              <ImageIcon className="w-12 h-12 text-stone-300 mb-3" />
              <p className="text-stone-500 font-medium mb-1">Henüz banner eklenmemiş</p>
              <p className="text-stone-400 text-sm mb-5">İlk bannerınızı ekleyerek anasayfanızı özelleştirin.</p>
              <button type="button" onClick={openNewBannerForm}
                className="flex items-center gap-2 bg-[#0a261d] text-white px-5 py-2.5 rounded-xl font-bold hover:bg-[#D4AF37] hover:text-[#0a261d] transition-colors">
                <Plus className="w-4 h-4" /> İlk Bannerı Ekle
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
              {heroBanners.map((banner, idx) => (
                <div key={banner.id} draggable onDragStart={(e) => handleDragStart(e, idx)}
                  onDragOver={handleDragOver} onDrop={(e) => handleDropItem(e, idx)}
                  className={`bg-white border border-stone-200 rounded-xl overflow-hidden flex flex-col shadow-sm group ${draggedHeroIdx === idx ? 'opacity-40 scale-[0.98]' : ''}`}>
                  <div className="relative w-full aspect-video overflow-hidden bg-stone-100 shrink-0">
                    <div className={`absolute top-2 left-2 z-10 px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider shadow-sm ${banner.type === 'video' ? 'bg-red-600 text-white' : banner.type === 'text' ? 'bg-purple-600 text-white' : 'bg-[#0a261d] text-white'}`}>
                      {banner.type === 'video' ? '▶ Video' : banner.type === 'text' ? 'T Yazı' : '🖼️ Görsel'}
                    </div>
                    <div className="absolute bottom-2 left-2 z-10 bg-black/60 text-white text-[10px] px-2 py-0.5 rounded-full font-mono font-bold">
                      #{idx + 1}
                    </div>
                    <div className="absolute top-2 right-2 z-10 flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                      <button disabled={idx === 0} onClick={() => handleHeroBannerReorder(idx, 'up')}
                        className="bg-white/90 text-stone-700 p-1.5 rounded-full hover:bg-[#0a261d] hover:text-white disabled:opacity-30 disabled:cursor-not-allowed shadow-sm transition-colors">
                        <ChevronLeft className="w-3 h-3" />
                      </button>
                      <button disabled={idx === heroBanners.length - 1} onClick={() => handleHeroBannerReorder(idx, 'down')}
                        className="bg-white/90 text-stone-700 p-1.5 rounded-full hover:bg-[#0a261d] hover:text-white disabled:opacity-30 disabled:cursor-not-allowed shadow-sm transition-colors">
                        <ChevronRight className="w-3 h-3" />
                      </button>
                      <button onClick={() => setDeletingBannerId(banner.id)}
                        className="p-1.5 bg-red-500 text-white rounded-full hover:bg-red-600 shadow-sm transition-colors">
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                    {banner.type === 'video' || banner.youtubeUrl ? (
                      <>
                        <img
                          src={`https://img.youtube.com/vi/${extractYoutubeId(banner.youtubeUrl)}/maxresdefault.jpg`}
                          alt="Video Thumbnail" className="w-full h-full object-cover opacity-70"
                          onError={(e) => {
                            if (banner.youtubeUrl)
                              (e.target as HTMLImageElement).src = `https://img.youtube.com/vi/${extractYoutubeId(banner.youtubeUrl)}/hqdefault.jpg`;
                          }}
                        />
                        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                          <div className="w-9 h-9 bg-red-600/90 rounded-full flex items-center justify-center shadow-lg">
                            <div className="w-0 h-0 border-t-[6px] border-t-transparent border-l-[10px] border-l-white border-b-[6px] border-b-transparent ml-0.5" />
                          </div>
                        </div>
                      </>
                    ) : banner.type === 'text' ? (
                      <div className="w-full h-full flex flex-col items-center justify-center p-4"
                        style={{ backgroundColor: banner.bgTransparent ? 'transparent' : (banner.bgColor || '#0a261d') }}>
                        <span className="font-bold text-center break-words line-clamp-2"
                          style={{ color: banner.textColor || '#fff', fontSize: '0.9rem', fontFamily: banner.fontFamily || 'sans-serif' }}>
                          {banner.title || 'Yazı Bandı'}
                        </span>
                      </div>
                    ) : (
                      <img src={banner.imageUrl || ''} alt={banner.title} className="absolute inset-0 w-full h-full object-cover"
                        style={{ objectPosition: banner.imageObjectPosition || 'center' }} />
                    )}
                  </div>
                  <div className="p-3 flex-1 flex flex-col">
                    {banner.badge && <span className="text-[10px] font-bold text-red-600 uppercase tracking-widest mb-1">{banner.badge}</span>}
                    <h3 className="font-bold text-sm text-stone-900 leading-tight line-clamp-2 mb-1">
                      {banner.title || <span className="text-stone-400 italic font-normal">Başlık yok</span>}
                    </h3>
                    {banner.subtitle && <p className="text-xs text-stone-400 line-clamp-1 mb-2">{banner.subtitle}</p>}
                    <div className="flex flex-wrap items-center gap-1 mt-auto pt-2 border-t border-stone-100 mb-2">
                      {banner.link && (
                        <span className="text-[10px] text-green-700 bg-green-50 px-1.5 py-0.5 rounded-full truncate max-w-[80px]" title={banner.link}>
                          ðŸ”— {banner.link}
                        </span>
                      )}
                      {banner.buttonText && (
                        <span className="text-[10px] text-purple-700 bg-purple-50 px-1.5 py-0.5 rounded-full">Btn: {banner.buttonText}</span>
                      )}
                      {banner.gallery && banner.gallery.length > 0 && (
                        <span className="text-[10px] text-blue-600 bg-blue-50 px-1.5 py-0.5 rounded-full">+{banner.gallery.length} görsel</span>
                      )}
                    </div>
                    <button onClick={() => handleEditBanner(banner)}
                      className="w-full py-2 bg-stone-100 hover:bg-[#0a261d] hover:text-white transition-colors text-xs font-bold rounded-lg">
                      Düzenle
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {deletingBannerId && (
            <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[200] flex items-center justify-center p-4">
              <div className="bg-white rounded-2xl w-full max-w-sm p-6 shadow-2xl">
                <div className="w-12 h-12 rounded-full bg-red-100 flex items-center justify-center mx-auto mb-4">
                  <Trash2 className="w-6 h-6 text-red-600" />
                </div>
                <h3 className="text-lg font-bold text-stone-900 text-center mb-2">Banner'ı Sil</h3>
                <p className="text-stone-500 text-sm text-center mb-6">Bu banner kalıcı olarak silinecek. Bu işlem geri alınamaz.</p>
                <div className="flex gap-3">
                  <button onClick={() => setDeletingBannerId(null)}
                    className="flex-1 py-2.5 border border-stone-200 rounded-xl font-bold text-stone-600 hover:bg-stone-50 transition-colors">
                    İptal
                  </button>
                  <button onClick={async () => {
                    try {
                      await deleteDoc(doc(db, 'heroBanners', deletingBannerId));
                      const nextHeroBanners = heroBanners.filter(banner => banner.id !== deletingBannerId);
                      setHeroBanners(nextHeroBanners);
                      await writeHomepageHeroSnapshot(nextHeroBanners);
                      setDeletingBannerId(null);
                    } catch (e: any) { alert('Hata: ' + e.message); }
                  }} className="flex-1 py-2.5 bg-red-600 text-white rounded-xl font-bold hover:bg-red-700 transition-colors">
                    Evet, Sil
                  </button>
                </div>
              </div>
            </div>
          )}

          {editingBannerId && (
            <div className="fixed inset-0 bg-black/70 backdrop-blur-sm z-[100] flex items-center justify-center p-4">
              <div className="bg-white rounded-2xl w-full max-w-4xl max-h-[95vh] flex flex-col overflow-hidden shadow-2xl">
                <div className="px-6 py-4 border-b border-stone-100 flex justify-between items-center bg-stone-50 shrink-0">
                  <div>
                    <h3 className="font-bold text-stone-900 text-lg">
                      {editingBannerId === 'new' ? 'Yeni Banner Ekle' : 'Banner Düzenle'}
                    </h3>
                    <p className="text-xs text-stone-400 mt-0.5">Kaydet butonuna basana kadar değişiklikler yayınlanmaz.</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button type="button" onClick={() => setPreviewMode(p => !p)}
                      className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${previewMode ? 'bg-[#0a261d] text-white' : 'bg-stone-100 text-stone-600 hover:bg-stone-200'}`}>
                      <Eye className="w-3.5 h-3.5" /> Önizleme
                    </button>
                    <button onClick={closeBannerForm}
                      className="text-stone-400 hover:text-stone-900 p-2 rounded-xl hover:bg-stone-200 transition-colors">
                      <X className="w-5 h-5" />
                    </button>
                  </div>
                </div>

                <div className="px-6 pt-5 pb-3 shrink-0 border-b border-stone-100 bg-stone-50/50">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-stone-400 mb-2">Banner Tipi</p>
                  <div className="grid grid-cols-3 gap-2">
                    {MEDIA_TYPE_OPTIONS.map(opt => (
                      <button key={opt.value} type="button" onClick={() => setBannerMediaType(opt.value as any)}
                        className={`py-2.5 px-3 text-sm font-bold rounded-xl border-2 transition-all text-left ${bannerMediaType === opt.value ? 'border-[#0a261d] bg-[#0a261d] text-white' : 'border-stone-200 text-stone-600 hover:border-stone-300 bg-stone-50'}`}>
                        <span className="block">{opt.label}</span>
                        <span className={`text-[10px] font-normal mt-0.5 block ${bannerMediaType === opt.value ? 'text-white/70' : 'text-stone-400'}`}>{opt.desc}</span>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="px-6 border-b border-stone-100 flex gap-0 shrink-0 overflow-x-auto">
                  {BANNER_EDIT_TABS.map(tab => {
                    const TabIcon = tab.icon;
                    return (
                    <button key={tab.key} type="button" onClick={() => { setBannerEditTab(tab.key as any); setPreviewMode(false); }}
                      className={`flex items-center gap-1.5 px-4 py-3 text-xs font-bold border-b-2 transition-colors whitespace-nowrap ${bannerEditTab === tab.key && !previewMode ? 'border-[#D4AF37] text-[#0a261d]' : 'border-transparent text-stone-400 hover:text-stone-600 hover:border-stone-200'}`}>
                      <TabIcon className="w-3.5 h-3.5" />{tab.label}
                    </button>
                    );
                  })}
                </div>

                <form onSubmit={handleSaveBanner} className="flex flex-col flex-1 overflow-hidden">
                  <div className="flex-1 overflow-y-auto p-6">
                    {previewMode && (() => {
                      const elems = [
                        { key: 'badge' as const, label: 'Etiket', color: '#DC2626', show: !!bannerFormData.badge },
                        { key: 'title' as const, label: 'Başlık', color: '#D4AF37', show: !!bannerFormData.title },
                        { key: 'subtitle' as const, label: 'Alt Yazı', color: '#60A5FA', show: !!bannerFormData.subtitle },
                        { key: 'button' as const, label: 'Buton', color: '#A78BFA', show: !!(bannerFormData.buttonText || bannerFormData.link) },
                      ];

                      const getVAlign = (el: string) => bannerFormData[`${el === 'button' ? 'buttonAlignV' : `${el}VAlign`}` as keyof typeof bannerFormData] as string || 'center';
                      const getHAlign = (el: string) => bannerFormData[`${el === 'button' ? 'buttonAlignH' : `${el}Align`}` as keyof typeof bannerFormData] as string || 'center';
                      const getOffsetX = (el: string) => bannerFormData[`${el}OffsetX` as keyof typeof bannerFormData] as string || '0';
                      const getOffsetY = (el: string) => bannerFormData[`${el}OffsetY` as keyof typeof bannerFormData] as string || '0';
                      
                      const setElProp = (el: string, propSuffix: string, value: string) => {
                        const isButtonV = el === 'button' && propSuffix === 'VAlign';
                        const isButtonH = el === 'button' && propSuffix === 'Align';
                        const key = isButtonV ? 'buttonAlignV' : isButtonH ? 'buttonAlignH' : `${el}${propSuffix}`;
                        set({ [key]: value });
                      };

                      const vCur = selectedElement ? getVAlign(selectedElement) : 'center';
                      const hCur = selectedElement ? getHAlign(selectedElement) : 'center';
                      const selColor = elems.find(e => e.key === selectedElement)?.color || '#D4AF37';

                      const elStyle = (el: string): React.CSSProperties => {
                        const vk = getVAlign(el);
                        const hk = getHAlign(el);
                        const ox = parseInt(getOffsetX(el)) || 0;
                        const oy = parseInt(getOffsetY(el)) || 0;
                        return {
                          position: 'absolute',
                          top: `calc(${V_POS_MAP[vk] ?? '50%'} + ${oy}px)`,
                          left: `calc(${H_POS_MAP[hk] ?? '50%'} + ${ox}px)`,
                          transform: `translate(calc(${H_TRANS[hk] ?? '-50%'}), calc(${V_TRANS[vk] ?? '-50%'}))`,
                          maxWidth: `${bannerFormData.contentMaxWidth || 640}px`,
                          textAlign: TEXT_ALIGN[hk] || 'center',
                          zIndex: 30,
                        };
                      };

                      return (
                        <div className="flex gap-4">
                          <div className="w-52 shrink-0 space-y-3">
                            <p className="text-[10px] font-bold uppercase tracking-wider text-stone-400">Bileşen Seç</p>
                            <div className="space-y-1.5">
                              {elems.map(el => (
                                <button key={el.key} type="button" onClick={() => setSelectedElement(el.key)} disabled={!el.show}
                                  className={`w-full flex items-center gap-2 px-3 py-2 rounded-xl border-2 text-xs font-bold transition-all text-left ${selectedElement === el.key ? 'border-[#0a261d] bg-[#0a261d] text-white' : 'border-stone-200 text-stone-600 hover:border-stone-300'} ${!el.show ? 'opacity-30 cursor-not-allowed' : ''}`}>
                                  <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: el.color }} />
                                  {el.label}
                                  {!el.show && <span className="ml-auto text-[10px] font-normal opacity-60">boş</span>}
                                </button>
                              ))}
                            </div>

                            {selectedElement && (
                              <>
                                <div className="border-t border-stone-100 pt-3">
                                  <p className="text-[10px] font-bold uppercase tracking-wider mb-2" style={{ color: selColor }}>Izgara Konumu (5x—5)</p>
                                  <div className="grid grid-cols-5 gap-1">
                                    {(['top','top-mid','center','bottom-mid','bottom']).map(vPos =>
                                      (['left','left-mid','center','right-mid','right']).map(hPos => {
                                        const isActive = vCur === vPos && hCur === hPos;
                                        return (
                                          <button key={`${vPos}-${hPos}`} type="button"
                                            onClick={() => { setElProp(selectedElement, 'VAlign', vPos); setElProp(selectedElement, 'Align', hPos); }}
                                            className={`h-7 text-lg rounded-md border transition-all flex items-center justify-center ${isActive ? 'text-white border-transparent' : 'border-stone-200 text-stone-300 hover:border-stone-400 hover:text-stone-500 hover:bg-stone-50'}`}
                                            style={isActive ? { borderColor: selColor, backgroundColor: selColor } : {}}>
                                            {isActive ? '●' : '·'}
                                          </button>
                                        );
                                      })
                                    )}
                                  </div>
                                </div>
                                <div className="border-t border-stone-100 pt-3 space-y-2">
                                  <p className="text-[10px] font-bold uppercase tracking-wider text-stone-400">İnce Ayar (px)</p>
                                  <div className="grid grid-cols-2 gap-2">
                                    <div>
                                      <label className="text-[10px] text-stone-400 font-bold uppercase block mb-1">X Kayma</label>
                                      <div className="flex items-center gap-1">
                                        <button type="button" onClick={() => setElProp(selectedElement, 'OffsetX', String(parseInt(getOffsetX(selectedElement)) - 1))} className="w-6 h-6 rounded bg-stone-100 hover:bg-stone-200 font-bold">✕</button>
                                        <input type="number" value={getOffsetX(selectedElement)} onChange={e => setElProp(selectedElement, 'OffsetX', e.target.value)} className="w-full border border-stone-200 rounded-lg text-xs text-center py-1 outline-none" />
                                        <button type="button" onClick={() => setElProp(selectedElement, 'OffsetX', String(parseInt(getOffsetX(selectedElement)) + 1))} className="w-6 h-6 rounded bg-stone-100 hover:bg-stone-200 font-bold">+</button>
                                      </div>
                                    </div>
                                    <div>
                                      <label className="text-[10px] text-stone-400 font-bold uppercase block mb-1">Y Kayma</label>
                                      <div className="flex items-center gap-1">
                                        <button type="button" onClick={() => setElProp(selectedElement, 'OffsetY', String(parseInt(getOffsetY(selectedElement)) - 1))} className="w-6 h-6 rounded bg-stone-100 hover:bg-stone-200 font-bold">✕</button>
                                        <input type="number" value={getOffsetY(selectedElement)} onChange={e => setElProp(selectedElement, 'OffsetY', e.target.value)} className="w-full border border-stone-200 rounded-lg text-xs text-center py-1 outline-none" />
                                        <button type="button" onClick={() => setElProp(selectedElement, 'OffsetY', String(parseInt(getOffsetY(selectedElement)) + 1))} className="w-6 h-6 rounded bg-stone-100 hover:bg-stone-200 font-bold">+</button>
                                      </div>
                                    </div>
                                  </div>
                                  <button type="button" onClick={() => { setElProp(selectedElement, 'OffsetX', '0'); setElProp(selectedElement, 'OffsetY', '0'); }}
                                    className="w-full text-[10px] font-bold text-stone-400 hover:text-stone-600 py-1 border border-stone-200 rounded-lg hover:bg-stone-50">Sıfırla</button>
                                </div>
                                <div className="border-t border-stone-100 pt-3">
                                  <p className="text-[10px] font-bold uppercase tracking-wider text-stone-400 mb-1.5">Metin Hizası</p>
                                  <div className="grid grid-cols-3 gap-1">
                                    {[{ v: 'left', icon: '⇤' }, { v: 'center', icon: '↔' }, { v: 'right', icon: '⇥' }].map(opt => (
                                      <button key={opt.v} type="button" onClick={() => setElProp(selectedElement, 'Align', opt.v)}
                                        className={`py-1.5 text-sm rounded-lg border-2 font-bold ${hCur === opt.v ? 'text-white border-[#0a261d] bg-[#0a261d]' : 'border-stone-200 text-stone-400 hover:border-stone-300'}`}
                                        style={hCur === opt.v ? { borderColor: selColor, backgroundColor: selColor } : {}}>{opt.icon}</button>
                                    ))}
                                  </div>
                                </div>
                              </>
                            )}
                          </div>

                          <div className="flex-1 min-w-0">
                            <p className="text-[10px] text-stone-400 mb-2 font-medium">Önizleme</p>
                            <div className="w-full rounded-xl overflow-hidden relative border border-stone-200"
                              style={{
                                minHeight: bannerFormData.bannerHeight !== 'auto' ? `${bannerFormData.bannerHeight}px` : '320px',
                                backgroundColor: bannerFormData.bgTransparent ? 'transparent' : (bannerFormData.bgColor || '#0a261d'),
                                borderWidth: `${bannerFormData.borderWidth || 0}px`,
                                borderColor: bannerFormData.borderColor || '#D4AF37',
                                borderRadius: `${bannerFormData.borderRadius || 0}px`,
                              }}>
                              {bannerPreviewImageUrl && (
                                <img src={bannerPreviewImageUrl}
                                  className="absolute inset-0 w-full h-full object-cover" style={{ objectPosition: bannerFormData.imageObjectPosition || 'center' }} alt="bg" />
                              )}
                              {bannerPreviewImageUrl && (bannerFormData.overlayOpacity ?? 0) > 0 && (
                                <div className="absolute inset-0" style={overlayStyle} />
                              )}

                              {bannerFormData.badge && (
                                <div
                                  style={elStyle('badge')} className={`cursor-pointer select-none ${selectedElement === 'badge' ? 'ring-2 ring-offset-1 rounded' : ''}`}
                                  onClick={() => setSelectedElement('badge')}>
                                  <span className="font-bold uppercase tracking-widest inline-block"
                                    style={{ color: bannerFormData.badgeColor || '#FFFFFF', fontFamily: bannerFormData.badgeFontFamily || 'sans-serif', fontSize: `${bannerFormData.badgeSize || 12}px`, backgroundColor: bannerFormData.badgeBgColor || '#DC2626', padding: '3px 12px', borderRadius: '4px' }}
                                  >{bannerFormData.badge}</span>
                                </div>
                              )}

                              {bannerFormData.title && (
                                <div
                                  style={elStyle('title')} className={`cursor-pointer select-none whitespace-pre-line ${selectedElement === 'title' ? 'ring-2 ring-offset-1 rounded' : ''}`}
                                  onClick={() => setSelectedElement('title')}>
                                  <span style={previewTitleStyle}>{bannerFormData.title}</span>
                                </div>
                              )}

                              {bannerFormData.subtitle && (
                                <div
                                  style={elStyle('subtitle')} className={`cursor-pointer select-none whitespace-pre-line ${selectedElement === 'subtitle' ? 'ring-2 ring-offset-1 rounded' : ''}`}
                                  onClick={() => setSelectedElement('subtitle')}>
                                  <span style={previewSubtitleStyle}>{bannerFormData.subtitle}</span>
                                </div>
                              )}

                              {(bannerFormData.buttonText || bannerFormData.link) && (
                                <div
                                  style={{ ...elStyle('button'), display: 'flex', gap: '10px', flexWrap: 'wrap' }}
                                  className={`cursor-pointer select-none ${selectedElement === 'button' ? 'ring-2 ring-offset-1 rounded' : ''}`}
                                  onClick={() => setSelectedElement('button')}>
                                  <span style={buttonStyle}>
                                    {bannerFormData.buttonIconLeft && <span>{bannerFormData.buttonIconLeft}</span>}
                                    {bannerFormData.buttonText || 'Hemen İncele'}
                                    {bannerFormData.buttonIconRight && <span>{bannerFormData.buttonIconRight}</span>}
                                  </span>
                                </div>
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    })()}

                    {!previewMode && bannerEditTab === 'media' && (
                      <div className="space-y-5">
                        {bannerMediaType === 'image' && (
                          <>
                            <div>
                              <label className="block text-xs font-bold uppercase tracking-wider text-stone-500 mb-2">Ana Banner Görseli</label>
                              <div className="relative aspect-video rounded-xl overflow-hidden border-2 border-stone-200 bg-stone-100 mb-3">
                                {bannerPreviewImageUrl ? (
                                  <>
                                    <img src={bannerPreviewImageUrl}
                                      className="w-full h-full object-cover" alt="preview" style={{ objectPosition: bannerFormData.imageObjectPosition || 'center' }} />
                                    <button type="button" onClick={() => { setBannerImageFile(null); set({ imageUrl: '', imageVariants: [] }); }}
                                      className="absolute top-2 right-2 bg-red-500 text-white p-1.5 rounded-full shadow hover:bg-red-600 transition-colors">
                                      <X className="w-3.5 h-3.5" />
                                    </button>
                                  </>
                                ) : (
                                  <label className="absolute inset-0 flex flex-col items-center justify-center cursor-pointer hover:bg-stone-200/50 transition-colors">
                                    <ImageIcon className="w-10 h-10 text-stone-300 mb-2" />
                                    <span className="text-sm font-bold text-stone-400">Tıklayın veya sürükleyin</span>
                                    <span className="text-xs text-stone-400 mt-1">JPEG, PNG, WebP</span>
                                    <input type="file" accept={IMAGE_ACCEPT} className="hidden" onChange={handleMainImageSelect} />
                                  </label>
                                )}
                              </div>
                              {bannerPreviewImageUrl && (
                                <label className="flex items-center justify-center gap-2 cursor-pointer w-full border-2 border-dashed border-stone-300 hover:border-[#D4AF37] p-2.5 rounded-xl text-sm text-stone-500 hover:text-[#D4AF37] transition-all bg-stone-50">
                                  <ImageIcon className="w-4 h-4" />
                                  <span className="font-bold">Ana Görseli Değiştir</span>
                                  <input type="file" accept={IMAGE_ACCEPT} className="hidden" onChange={handleMainImageSelect} />
                                </label>
                              )}
                            </div>

                            {bannerPreviewImageUrl && (
                              <div>
                                <SectionDivider title="Görsel Odak Noktası" />
                                <p className="text-xs text-stone-400 mb-2 mt-2">Görsel küçültüldüğünde hangi bölge görünsün?</p>
                                <div className="grid grid-cols-3 gap-1.5">
                                  {[
                                    ['top left', '↖'], ['top center', '↑'], ['top right', '↗'],
                                    ['center left', '←'], ['center', '•'], ['center right', '→'],
                                    ['bottom left', '↙'], ['bottom center', '↓'], ['bottom right', '↘'],
                                  ].map(([val, icon]) => (
                                    <button key={val} type="button" onClick={() => set({ imageObjectPosition: val })}
                                      className={`py-2 text-sm rounded-lg border-2 transition-all font-bold ${bannerFormData.imageObjectPosition === val ? 'border-[#0a261d] bg-[#0a261d] text-white' : 'border-stone-200 text-stone-500 hover:border-stone-300'}`}>
                                      {icon}
                                    </button>
                                  ))}
                                </div>
                              </div>
                            )}

                            {bannerPreviewImageUrl && (
                              <div>
                                <SectionDivider title="Görsel Overlay (Renk Katmanı)" />
                                <div className="grid grid-cols-2 gap-4 mt-3">
                                  <ColorRow label="Overlay Rengi" value={bannerFormData.overlayColor || '#000000'} name="overlayColor" onChange={handleChange} />
                                  <NumberRow label="Opaklık" value={bannerFormData.overlayOpacity ?? 30} name="overlayOpacity" onChange={(n, v) => handleChange(n, parseInt(v))} min={0} max={100} unit="%" />
                                </div>
                                <div className="mt-3">
                                  <SelectRow label="Gradient Yönü" value={bannerFormData.overlayGradient || 'none'} name="overlayGradient" onChange={handleChange}
                                    options={[
                                      { value: 'none', label: 'Düz (Gradient Yok)' },
                                      { value: 'left', label: 'Soldan → Sağa (fade)' },
                                      { value: 'right', label: 'Sağdan → Sola (fade)' },
                                      { value: 'bottom', label: 'Alttan → Üste (fade)' },
                                      { value: 'top', label: 'Üstten → Alta (fade)' },
                                    ]} />
                                </div>
                                <div className="mt-3 h-16 rounded-xl overflow-hidden relative border border-stone-200">
                                  {bannerPreviewImageUrl && (
                                    <img src={bannerPreviewImageUrl} className="absolute inset-0 w-full h-full object-cover" alt="overlay preview" />
                                  )}
                                  <div className="absolute inset-0" style={overlayStyle} />
                                  <div className="absolute inset-0 flex items-center justify-center">
                                    <span className="text-white text-xs font-bold drop-shadow">Overlay Önizleme</span>
                                  </div>
                                </div>
                              </div>
                            )}

                            <div>
                              <SectionDivider title="Galeri Görselleri (Opsiyonel)" />
                              <label className="flex items-center justify-center gap-2 cursor-pointer w-full border-2 border-dashed border-stone-300 hover:border-[#D4AF37] p-3 rounded-xl text-sm text-stone-500 hover:text-[#D4AF37] transition-all bg-stone-50 mt-3 mb-3">
                                <Plus className="w-4 h-4" />
                                <span className="font-bold">Ek Görsel Ekle</span>
                                <input type="file" accept={IMAGE_ACCEPT} multiple className="hidden" onChange={handleGalleryFilesSelect} />
                              </label>
                              {((bannerFormData.gallery && bannerFormData.gallery.length > 0) || bannerGalleryFiles.length > 0) ? (
                                <div className="flex flex-wrap gap-2">
                                  {bannerFormData.gallery?.map((gUrl, gIdx) => (
                                    <div key={`old-${gIdx}`} className="relative group">
                                      <img src={gUrl} alt="gallery" className="h-16 w-16 object-cover rounded-xl border-2 border-stone-200" />
                                      <button type="button" onClick={() => { const newG = [...bannerFormData.gallery!]; newG.splice(gIdx, 1); set({ gallery: newG }); }}
                                        className="absolute -top-1.5 -right-1.5 bg-red-500 text-white rounded-full p-0.5 opacity-0 group-hover:opacity-100 transition-opacity shadow"><X className="w-3 h-3" /></button>
                                    </div>
                                  ))}
                                  {bannerGalleryFiles.map((f, gIdx) => (
                                    <div key={`new-${gIdx}`} className="relative group">
                                      <img src={bannerGalleryPreviewUrls[gIdx] || ''} alt="gallery-new" className="h-16 w-16 object-cover rounded-xl border-2 border-green-400" />
                                      <button type="button" onClick={() => setBannerGalleryFiles(prev => prev.filter((_, i) => i !== gIdx))}
                                        className="absolute -top-1.5 -right-1.5 bg-red-500 text-white rounded-full p-0.5 opacity-0 group-hover:opacity-100 transition-opacity shadow"><X className="w-3 h-3" /></button>
                                    </div>
                                  ))}
                                </div>
                              ) : (
                                <p className="text-xs text-stone-400 italic">Galeri boş - birden fazla görsel eklendiğinde banner'da otomatik geçiş yapar.</p>
                              )}
                            </div>
                          </>
                        )}

                        {bannerMediaType === 'video' && (
                          <div className="space-y-4">
                            <div>
                              <label className="block text-xs font-bold uppercase tracking-wider text-stone-500 mb-2">YouTube Video URL</label>
                              <input type="text" value={bannerFormData.youtubeUrl || ''} onChange={(e) => set({ youtubeUrl: e.target.value })}
                                className="w-full border border-stone-300 focus:border-[#D4AF37] focus:ring-2 focus:ring-[#D4AF37]/20 p-3 rounded-xl text-sm outline-none transition-all"
                                placeholder="https://www.youtube.com/watch?v=..." />
                            </div>
                            {bannerFormData.youtubeUrl && (
                              <div className="rounded-xl overflow-hidden border-2 border-stone-200">
                                <div className="relative aspect-video bg-black">
                                  <img src={`https://img.youtube.com/vi/${extractYoutubeId(bannerFormData.youtubeUrl)}/maxresdefault.jpg`}
                                    alt="Video Thumbnail" className="w-full h-full object-cover opacity-80"
                                    onError={(e) => { (e.target as HTMLImageElement).src = `https://img.youtube.com/vi/${extractYoutubeId(bannerFormData.youtubeUrl)}/hqdefault.jpg`; }} />
                                  <div className="absolute inset-0 flex items-center justify-center">
                                    <div className="w-14 h-14 bg-red-600 rounded-full flex items-center justify-center shadow-xl">
                                      <div className="w-0 h-0 border-t-8 border-t-transparent border-l-[14px] border-l-white border-b-8 border-b-transparent ml-1" />
                                    </div>
                                  </div>
                                </div>
                                <div className="bg-stone-50 px-4 py-2 flex items-center gap-2">
                                  <div className="w-2 h-2 rounded-full bg-green-500" />
                                  <span className="text-xs text-stone-600 font-medium">Video bağlantısı alındı</span>
                                </div>
                              </div>
                            )}
                          </div>
                        )}

                        {bannerMediaType === 'text' && (
                          <div className="space-y-4">
                            <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl">
                              <p className="text-sm text-amber-800 font-medium">ðŸ’¡ Yazı bandı: Arka plan rengi veya görseli üzerine büyük metin gösterir.</p>
                            </div>
                            <div className="grid grid-cols-2 gap-4">
                              <div>
                                <label className="block text-xs font-bold uppercase tracking-wider text-stone-500 mb-2">Arka Plan Rengi</label>
                                <ToggleRow label="şžeffaf" checked={bannerFormData.bgTransparent || false} name="bgTransparent" onChange={handleChange} desc="Arka plan rengi yerine sayfa arkaplanı görünür" />
                                {!bannerFormData.bgTransparent && (
                                  <div className="mt-2">
                                    <ColorRow label="" value={bannerFormData.bgColor || '#0a261d'} name="bgColor" onChange={handleChange} />
                                  </div>
                                )}
                              </div>
                              <div>
                                <ColorRow label="Başlık Rengi" value={bannerFormData.textColor || '#FFFFFF'} name="textColor" onChange={handleChange} />
                              </div>
                              <div className="col-span-2">
                                <ColorRow label="Alt Yazı Rengi" value={bannerFormData.subtitleColor || '#CCCCCC'} name="subtitleColor" onChange={handleChange} />
                              </div>
                            </div>
                            <div>
                              <label className="block text-xs font-bold uppercase tracking-wider text-stone-500 mb-2">
                                Arka Plan Görseli <span className="text-stone-400 font-normal normal-case">(opsiyonel)</span>
                              </label>
                              {bannerPreviewImageUrl ? (
                                <div className="relative w-full h-24 rounded-xl overflow-hidden border-2 border-stone-200">
                                  <img src={bannerPreviewImageUrl}
                                    className="w-full h-full object-cover" alt="preview" />
                                  <button type="button" onClick={() => { setBannerImageFile(null); set({ imageUrl: '', imageVariants: [] }); }}
                                    className="absolute top-2 right-2 bg-red-500 text-white rounded-full p-1 shadow hover:bg-red-600"><X className="w-3.5 h-3.5" /></button>
                                </div>
                              ) : (
                                <label className="flex items-center justify-center gap-2 cursor-pointer w-full border-2 border-dashed border-stone-300 hover:border-[#D4AF37] p-3 rounded-xl text-sm text-stone-500 hover:text-[#D4AF37] transition-all bg-stone-50">
                                  <ImageIcon className="w-4 h-4" />
                                  <span className="font-bold">Arka Plan Görseli Ekle</span>
                                  <input type="file" accept={IMAGE_ACCEPT} className="hidden" onChange={handleMainImageSelect} />
                                </label>
                              )}
                            </div>
                          </div>
                        )}
                      </div>
                    )}

                    {!previewMode && bannerEditTab === 'content' && (
                      <div className="space-y-4">
                        <div>
                          <label className="block text-xs font-bold uppercase tracking-wider text-stone-500 mb-1">
                            Badge / Etiket <span className="text-stone-400 font-normal normal-case">(opsiyonel)</span>
                          </label>
                          <input type="text" value={bannerFormData.badge || ''} onChange={(e) => set({ badge: e.target.value })}
                            className="w-full border border-stone-300 focus:border-[#D4AF37] focus:ring-2 focus:ring-[#D4AF37]/20 p-3 rounded-xl text-sm outline-none transition-all"
                            placeholder="Yeni Koleksiyon, %30 İndirim..." />
                        </div>
                        {bannerFormData.badge && (
                          <div className="p-4 bg-stone-50 rounded-xl border border-stone-200 space-y-4">
                            <p className="text-xs font-bold uppercase text-stone-500">Etiket Tasarımı</p>
                            <div className="grid grid-cols-2 gap-3">
                              <ColorRow label="Arka Plan Rengi" value={bannerFormData.badgeBgColor || '#DC2626'} name="badgeBgColor" onChange={handleChange} />
                              <ColorRow label="Yazı Rengi" value={bannerFormData.badgeColor || '#FFFFFF'} name="badgeColor" onChange={handleChange} />
                              <NumberRow label="Yazı Boyutu" value={bannerFormData.badgeSize || '12'} name="badgeSize" unit="px" onChange={handleChange} />
                              <SelectRow label="Font" value={bannerFormData.badgeFontFamily || 'sans-serif'} name="badgeFontFamily" onChange={handleChange} options={FONT_OPTIONS} />
                            </div>
                          </div>
                        )}
                        <div>
                          <label className="block text-xs font-bold uppercase tracking-wider text-stone-500 mb-1">
                            Başlık <span className="text-stone-400 font-normal normal-case">(opsiyonel)</span>
                          </label>
                          <textarea value={bannerFormData.title || ''} onChange={(e) => set({ title: e.target.value })}
                            className="w-full border border-stone-300 focus:border-[#D4AF37] focus:ring-2 focus:ring-[#D4AF37]/20 p-3 rounded-xl text-sm outline-none transition-all resize-none"
                            rows={3} placeholder={'Özel Üretim\nAhşap Tasarımlar'} />
                        </div>
                        <div>
                          <label className="block text-xs font-bold uppercase tracking-wider text-stone-500 mb-1">
                            Alt Yazı <span className="text-stone-400 font-normal normal-case">(opsiyonel)</span>
                          </label>
                          <textarea value={bannerFormData.subtitle || ''} onChange={(e) => set({ subtitle: e.target.value })}
                            className="w-full border border-stone-300 focus:border-[#D4AF37] focus:ring-2 focus:ring-[#D4AF37]/20 p-3 rounded-xl text-sm outline-none transition-all resize-none"
                            rows={3} placeholder="Bahçenize doğal bir dokunuş..." />
                        </div>
                        <div>
                          <label className="block text-xs font-bold uppercase tracking-wider text-stone-500 mb-1">
                            Buton Yazısı <span className="text-stone-400 font-normal normal-case">(boş = 'Hemen İncele')</span>
                          </label>
                          <input type="text" value={bannerFormData.buttonText || ''} onChange={(e) => set({ buttonText: e.target.value })}
                            className="w-full border border-stone-300 focus:border-[#D4AF37] focus:ring-2 focus:ring-[#D4AF37]/20 p-3 rounded-xl text-sm outline-none transition-all"
                            placeholder="HEMEN İNCELE" />
                        </div>
                        <div>
                          <label className="block text-xs font-bold uppercase tracking-wider text-stone-500 mb-1">
                            Link URL <span className="text-stone-400 font-normal normal-case">(opsiyonel)</span>
                          </label>
                          <input type="text" value={bannerFormData.link || ''} onChange={(e) => set({ link: e.target.value })}
                            className="w-full border border-stone-300 focus:border-[#D4AF37] focus:ring-2 focus:ring-[#D4AF37]/20 p-3 rounded-xl text-sm outline-none transition-all"
                            placeholder="/urunler veya /calismalarimiz" />
                        </div>
                      </div>
                    )}

                    {!previewMode && bannerEditTab === 'typography' && (
                      <div className="space-y-5">
                        <SectionDivider title="Başlık Yazı Ayarları" />
                        <div className="grid grid-cols-2 gap-4">
                          <ColorRow label="Renk" value={bannerFormData.textColor || '#FFFFFF'} name="textColor" onChange={handleChange} />
                          <NumberRow label="Boyut" value={bannerFormData.textSize || '48'} name="textSize" unit="px" onChange={handleChange} min={8} max={200} />
                          <SelectRow label="Font" value={bannerFormData.fontFamily || 'sans-serif'} name="fontFamily" onChange={handleChange} options={FONT_OPTIONS} />
                          <SelectRow label="Kalınlık" value={bannerFormData.fontWeight || '700'} name="fontWeight" onChange={handleChange}
                            options={[
                              { value: '300', label: '300 - Light' }, { value: '400', label: '400 - Normal' },
                              { value: '500', label: '500 - Medium' }, { value: '600', label: '600 - Semibold' },
                              { value: '700', label: '700 - Bold' }, { value: '800', label: '800 - Extrabold' },
                              { value: '900', label: '900 - Black' },
                            ]} />
                          <NumberRow label="Harf Aralığı" value={bannerFormData.letterSpacing || '0'} name="letterSpacing" unit="px" onChange={handleChange} min={-5} max={30} />
                          <NumberRow label="Satır Yüksekliği" value={bannerFormData.lineHeight || '1.2'} name="lineHeight" onChange={handleChange} min={0.5} max={4} />
                          <SelectRow label="Büyük/Küçük Harf" value={bannerFormData.titleTransform || 'none'} name="titleTransform" onChange={handleChange}
                            options={[
                              { value: 'none', label: 'Orijinal' }, { value: 'uppercase', label: 'BÜYÜK HARF' },
                              { value: 'lowercase', label: 'küçük harf' }, { value: 'capitalize', label: 'İlk Harf Büyük' },
                            ]} />
                        </div>

                        <div className="p-3 bg-stone-50 rounded-xl border border-stone-200 space-y-3">
                          <ToggleRow label="Metin Gölgesi" checked={bannerFormData.textShadow || false} name="textShadow" onChange={handleChange} desc="Başlık metnine gölge ekler (okunabilirliği artırır)" />
                          {bannerFormData.textShadow && (
                            <ColorRow label="Gölge Rengi" value={bannerFormData.textShadowColor || '#000000'} name="textShadowColor" onChange={handleChange} />
                          )}
                        </div>

                        <div className="p-3 bg-stone-50 rounded-xl border border-stone-200 space-y-3">
                          <ToggleRow label="Metin Çerçevesi (Stroke)" checked={bannerFormData.textStroke || false} name="textStroke" onChange={handleChange} desc="Başlık metnine renkli kenar çizgisi ekler" />
                          {bannerFormData.textStroke && (
                            <div className="grid grid-cols-2 gap-3">
                              <ColorRow label="Çerçeve Rengi" value={bannerFormData.textStrokeColor || '#000000'} name="textStrokeColor" onChange={handleChange} />
                              <NumberRow label="Kalınlık" value={bannerFormData.textStrokeWidth || '1'} name="textStrokeWidth" unit="px" onChange={handleChange} min={1} max={10} />
                            </div>
                          )}
                        </div>

                        <SectionDivider title="Alt Yazı Ayarları" />
                        <div className="grid grid-cols-2 gap-4">
                          <ColorRow label="Renk" value={bannerFormData.subtitleColor || '#CCCCCC'} name="subtitleColor" onChange={handleChange} />
                          <NumberRow label="Boyut" value={bannerFormData.subtitleSize || '20'} name="subtitleSize" unit="px" onChange={handleChange} min={8} max={100} />
                          <SelectRow label="Font" value={bannerFormData.subtitleFontFamily || 'sans-serif'} name="subtitleFontFamily" onChange={handleChange} options={FONT_OPTIONS} />
                          <SelectRow label="Kalınlık" value={bannerFormData.subtitleFontWeight || '400'} name="subtitleFontWeight" onChange={handleChange}
                            options={[
                              { value: '300', label: '300 - Light' }, { value: '400', label: '400 - Normal' },
                              { value: '500', label: '500 - Medium' }, { value: '600', label: '600 - Semibold' },
                              { value: '700', label: '700 - Bold' },
                            ]} />
                          <NumberRow label="Harf Aralığı" value={bannerFormData.subtitleLetterSpacing || '0'} name="subtitleLetterSpacing" unit="px" onChange={handleChange} min={-5} max={30} />
                          <SelectRow label="Büyük/Küçük Harf" value={bannerFormData.subtitleTransform || 'none'} name="subtitleTransform" onChange={handleChange}
                            options={[
                              { value: 'none', label: 'Orijinal' }, { value: 'uppercase', label: 'BÜYÜK HARF' },
                              { value: 'lowercase', label: 'küçük harf' }, { value: 'capitalize', label: 'İlk Harf Büyük' },
                            ]} />
                        </div>

                        <div>
                          <p className="text-[10px] font-bold uppercase tracking-widest text-stone-400 mb-2">Yazı Önizlemesi</p>
                          <div className="rounded-xl p-5 flex flex-col gap-2 border border-stone-200" style={{ backgroundColor: bannerFormData.bgColor || '#0a261d' }}>
                            <div style={previewTitleStyle} className="whitespace-pre-line">{bannerFormData.title || 'Başlık Metni Örneği'}</div>
                            <div style={previewSubtitleStyle} className="whitespace-pre-line">{bannerFormData.subtitle || 'Alt yazı metni örneği gösterilmektedir.'}</div>
                          </div>
                        </div>
                      </div>
                    )}

                    {!previewMode && bannerEditTab === 'layout' && (
                      <div className="space-y-5">
                        <SectionDivider title="Banner Boyutu" />
                        <div className="grid grid-cols-2 gap-4">
                          <div>
                            <label className="block text-xs font-bold uppercase tracking-wider text-stone-500 mb-2">Genişlik</label>
                            <div className="grid grid-cols-3 gap-1.5">
                              {[{ value: '1/4', label: '%25' }, { value: '1/3', label: '%33' }, { value: '1/2', label: '%50' }, { value: '2/3', label: '%66' }, { value: 'full', label: '%100' }, { value: 'auto', label: 'Oto' }].map(opt => (
                                <button key={opt.value} type="button" onClick={() => set({ width: opt.value })}
                                  className={`py-2 text-xs font-bold rounded-xl border-2 ${bannerFormData.width === opt.value ? 'border-[#0a261d] bg-[#0a261d] text-white' : 'border-stone-200 text-stone-500 hover:border-stone-300'}`}>
                                  {opt.label}
                                </button>
                              ))}
                            </div>
                          </div>
                          <SelectRow label="Yükseklik" value={bannerFormData.bannerHeight || 'auto'} name="bannerHeight" onChange={handleChange}
                            options={[
                              { value: 'auto', label: 'Otomatik (İçeriğe Göre)' }, { value: '300', label: '300px' }, { value: '400', label: '400px' },
                              { value: '500', label: '500px' }, { value: '600', label: '600px - Büyük' }, { value: '700', label: '700px - Tam Ekran Yakını' }, { value: '800', label: '800px' },
                            ]} />
                        </div>

                        <SectionDivider title="İçerik Boşlukları" />
                        <div className="grid grid-cols-2 gap-4">
                          <NumberRow label="Yatay Padding" value={bannerFormData.paddingX || '48'} name="paddingX" unit="px" onChange={handleChange} min={0} max={200} />
                          <NumberRow label="Dikey Padding" value={bannerFormData.paddingY || '48'} name="paddingY" unit="px" onChange={handleChange} min={0} max={200} />
                          <div className="col-span-2">
                            <NumberRow label="İçerik Maks. Genişliği" value={bannerFormData.contentMaxWidth || '640'} name="contentMaxWidth" unit="px" onChange={handleChange} min={200} max={2000} />
                          </div>
                        </div>
                      </div>
                    )}

                    {!previewMode && bannerEditTab === 'button' && (
                      <div className="space-y-5">
                        <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl mb-4">
                          <p className="text-xs text-amber-800">
                            <strong>Not:</strong> Buton konumunu <strong>Önizleme</strong> sekmesindeki sol panelden değiştirebilirsiniz.
                          </p>
                        </div>

                        <SectionDivider title="Ana Buton Stili" />
                        <div className="grid grid-cols-3 gap-2">
                          {[
                            { value: 'filled', label: 'Dolu' },
                            { value: 'outline', label: 'Çerçeveli' },
                            { value: 'ghost', label: 'şžeffaf' },
                          ].map(opt => (
                            <button key={opt.value} type="button" onClick={() => set({ buttonStyle: opt.value as any })}
                              className={`py-3 rounded-xl border-2 text-sm font-bold transition-all ${bannerFormData.buttonStyle === opt.value ? 'border-[#0a261d] bg-[#0a261d] text-white' : 'border-stone-200 text-stone-600 hover:border-stone-300'}`}>
                              {opt.label}
                            </button>
                          ))}
                        </div>

                        <div className="grid grid-cols-2 gap-4">
                          <ColorRow label="Arka Plan Rengi" value={bannerFormData.buttonBgColor || '#D4AF37'} name="buttonBgColor" onChange={handleChange} />
                          <ColorRow label="Yazı Rengi" value={bannerFormData.buttonTextColor || '#0a261d'} name="buttonTextColor" onChange={handleChange} />
                          <ColorRow label="Kenarlık Rengi" value={bannerFormData.buttonBorderColor || '#D4AF37'} name="buttonBorderColor" onChange={handleChange} />
                          <NumberRow label="Kenarlık Yarıçapı" value={bannerFormData.buttonBorderRadius || '8'} name="buttonBorderRadius" unit="px" onChange={handleChange} min={0} max={50} />
                          <NumberRow label="Yazı Boyutu" value={bannerFormData.buttonFontSize || '14'} name="buttonFontSize" unit="px" onChange={handleChange} min={8} max={32} />
                          <SelectRow label="Font Ağırlığı" value={bannerFormData.buttonFontWeight || '700'} name="buttonFontWeight" onChange={handleChange}
                            options={[{ value: '400', label: '400 - Normal' }, { value: '500', label: '500 - Medium' }, { value: '600', label: '600 - Semibold' }, { value: '700', label: '700 - Bold' }, { value: '800', label: '800 - Extrabold' }]} />
                          <SelectRow label="Font Ailesi" value={bannerFormData.buttonFontFamily || 'sans-serif'} name="buttonFontFamily" onChange={handleChange} options={FONT_OPTIONS} />
                          <NumberRow label="Yatay Dolgu" value={bannerFormData.buttonPaddingX || '24'} name="buttonPaddingX" unit="px" onChange={handleChange} min={0} max={80} />
                          <NumberRow label="Dikey Dolgu" value={bannerFormData.buttonPaddingY || '12'} name="buttonPaddingY" unit="px" onChange={handleChange} min={0} max={40} />
                        </div>

                        <SectionDivider title="Buton İkonları" />
                        <div className="grid grid-cols-2 gap-4">
                          <div>
                            <label className="block text-xs font-bold uppercase tracking-wider text-stone-500 mb-1">Sol İkon / Emoji</label>
                            <input type="text" value={bannerFormData.buttonIconLeft || ''} onChange={e => set({ buttonIconLeft: e.target.value })} className="w-full border border-stone-300 focus:border-[#D4AF37] focus:ring-2 focus:ring-[#D4AF37]/20 p-2.5 rounded-xl text-sm outline-none" placeholder="→ veya ðŸ›ï¸" />
                          </div>
                          <div>
                            <label className="block text-xs font-bold uppercase tracking-wider text-stone-500 mb-1">Sağ İkon / Emoji</label>
                            <input type="text" value={bannerFormData.buttonIconRight || ''} onChange={e => set({ buttonIconRight: e.target.value })} className="w-full border border-stone-300 focus:border-[#D4AF37] focus:ring-2 focus:ring-[#D4AF37]/20 p-2.5 rounded-xl text-sm outline-none" placeholder="→ veya ✨" />
                          </div>
                        </div>

                        <div>
                          <p className="text-[10px] font-bold uppercase tracking-widest text-stone-400 mb-2">Ana Buton Önizlemesi</p>
                          <div className="bg-stone-800 rounded-xl p-6 flex items-center justify-center gap-4 flex-wrap">
                            <span style={buttonStyle}>
                              {bannerFormData.buttonIconLeft && <span>{bannerFormData.buttonIconLeft}</span>}
                              {bannerFormData.buttonText || 'Hemen İncele'}
                              {bannerFormData.buttonIconRight && <span>{bannerFormData.buttonIconRight}</span>}
                            </span>
                          </div>
                        </div>

                      </div>
                    )}

                    {!previewMode && bannerEditTab === 'advanced' && (
                      <div className="space-y-5">
                        <SectionDivider title="Banner Kenarlığı" />
                        <div className="grid grid-cols-2 gap-4">
                          <NumberRow label="Kenarlık Kalınlığı" value={bannerFormData.borderWidth || '0'} name="borderWidth" unit="px" onChange={handleChange} min={0} max={20} />
                          <ColorRow label="Kenarlık Rengi" value={bannerFormData.borderColor || '#D4AF37'} name="borderColor" onChange={handleChange} />
                          <div className="col-span-2">
                            <NumberRow label="Köşe Yuvarlama" value={bannerFormData.borderRadius || '0'} name="borderRadius" unit="px" onChange={handleChange} min={0} max={48} />
                          </div>
                        </div>

                        {bannerMediaType === 'text' && (
                          <>
                            <SectionDivider title="Yazı Bandı - Ek Renkler" />
                            <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl">
                              <p className="text-xs text-amber-800">Görsel bannerlardaki renk ve overlay ayarları için Medya sekmesine bakın.</p>
                            </div>
                          </>
                        )}

                        {bannerMediaType === 'image' && (
                          <>
                            <SectionDivider title="Görsel Banner - Metin Renkleri" />
                            <div className="grid grid-cols-2 gap-4">
                              <ColorRow label="Başlık Rengi" value={bannerFormData.textColor || '#FFFFFF'} name="textColor" onChange={handleChange} />
                              <ColorRow label="Alt Yazı Rengi" value={bannerFormData.subtitleColor || '#CCCCCC'} name="subtitleColor" onChange={handleChange} />
                            </div>
                          </>
                        )}

                        <SectionDivider title="Metin Gölgesi Detayları" />
                        <div className="p-4 bg-stone-50 rounded-xl border border-stone-200 space-y-3">
                          <p className="text-xs text-stone-400">Yazı sekmesinde metin gölgesi açıksa aşağıdaki parametreler uygulanır.</p>
                          <div className="grid grid-cols-3 gap-3">
                            <NumberRow label="X Kayması" value={bannerFormData.textShadowOffsetX || '2'} name="textShadowOffsetX" unit="px" onChange={handleChange} min={-20} max={20} />
                            <NumberRow label="Y Kayması" value={bannerFormData.textShadowOffsetY || '2'} name="textShadowOffsetY" unit="px" onChange={handleChange} min={-20} max={20} />
                            <NumberRow label="Blur" value={bannerFormData.textShadowBlur || '8'} name="textShadowBlur" unit="px" onChange={handleChange} min={0} max={40} />
                          </div>
                        </div>

                        <SectionDivider title="Overlay Blend Modu" />
                        <SelectRow label="Karıştırma Modu" value={bannerFormData.overlayBlendMode || 'normal'} name="overlayBlendMode" onChange={handleChange}
                          options={[
                            { value: 'normal', label: 'Normal' }, { value: 'multiply', label: 'Multiply (Çarpma)' }, { value: 'screen', label: 'Screen (Ekran)' },
                            { value: 'overlay', label: 'Overlay' }, { value: 'darken', label: 'Darken (Koyulaştır)' }, { value: 'lighten', label: 'Lighten (Aydınlat)' },
                            { value: 'color-dodge', label: 'Color Dodge' }, { value: 'color-burn', label: 'Color Burn' }, { value: 'soft-light', label: 'Soft Light' },
                            { value: 'hard-light', label: 'Hard Light' }, { value: 'difference', label: 'Difference' }, { value: 'hue', label: 'Hue (Renk Tonu)' },
                            { value: 'saturation', label: 'Saturation' }, { value: 'color', label: 'Color (Renk)' }, { value: 'luminosity', label: 'Luminosity' },
                          ]} />

                      </div>
                    )}
                  </div>

                  <div className="px-6 py-4 border-t border-stone-100 flex gap-3 shrink-0 bg-stone-50">
                    <button type="button" onClick={closeBannerForm}
                      className="flex-1 py-3 border border-stone-200 rounded-xl font-bold text-stone-600 hover:bg-stone-100 transition-colors">
                      İptal
                    </button>
                    <button type="submit" disabled={bannerUploading}
                      className="flex-[2] py-3 bg-[#0a261d] text-white rounded-xl font-bold hover:bg-[#D4AF37] hover:text-[#0a261d] transition-all disabled:opacity-50 flex items-center justify-center gap-2">
                      {bannerUploading ? (
                        <>
                          <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                          Yükleniyor...
                        </>
                      ) : (
                        <>
                          <CheckCircle className="w-4 h-4" />
                          Değişiklikleri Kaydet
                        </>
                      )}
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
