import type { HeroBanner } from '../admin/AdminHeroBanners';

export type HeroBannerDesignTemplateKey =
  | 'split-showcase'
  | 'luxury-card'
  | 'product-spotlight'
  | 'video-split'
  | 'brand-story-card'
  | 'nature-card'
  | 'nature-split'
  | 'elegant-craftsmanship'
  | 'craftsmanship-grid';

export interface HeroBannerThemeTokens {
  rootBgClass: string;
  contentBgClass: string;
  titleClass: string;
  subtitleClass: string;
  badgeClass: string;
  buttonClass: string;
  secondaryButtonClass: string;
  overlayClass: string;
  accentDotClass: string;
  accentTextClass: string;
}

export const HERO_TITLE_FONT_FAMILY = 'Georgia, "Times New Roman", serif';

const baseTitle = 'whitespace-pre-line break-words';
const baseSubtitle = 'whitespace-pre-line break-words leading-relaxed';
const baseBadge =
  'inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-[11px] font-bold uppercase tracking-[0.18em]';
const baseButton =
  'inline-flex items-center justify-center gap-2 rounded-full font-bold tracking-wide transition-all duration-300 hover:scale-[1.03] hover:shadow-xl';
const baseSecondary =
  'inline-flex items-center justify-center gap-2 rounded-full font-bold tracking-wide border-2 transition-colors duration-300';

const LUXURY: HeroBannerThemeTokens = {
  rootBgClass: 'bg-[#061016]',
  contentBgClass: '',
  titleClass: `${baseTitle} text-white text-[clamp(40px,7vw,86px)] font-normal leading-[0.98] drop-shadow-[0_18px_42px_rgba(0,0,0,0.35)]`,
  subtitleClass: `${baseSubtitle} text-stone-100 text-[clamp(15px,1.4vw,18px)] font-medium`,
  badgeClass: `${baseBadge} bg-white/15 text-white border border-white/30 backdrop-blur-sm shadow-sm`,
  buttonClass: `${baseButton} bg-white text-stone-900 px-8 py-4 text-[13px] shadow-[0_18px_38px_rgba(0,0,0,0.28)]`,
  secondaryButtonClass: `${baseSecondary} border-white/60 text-white px-8 py-4 text-[13px] hover:bg-white hover:text-stone-900`,
  overlayClass: 'bg-gradient-to-r from-black/80 via-black/45 to-black/10',
  accentDotClass: 'bg-white',
  accentTextClass: 'text-white/80',
};

const SPLIT: HeroBannerThemeTokens = {
  rootBgClass: 'bg-stone-900',
  contentBgClass: 'bg-stone-900',
  titleClass: `${baseTitle} text-white text-[clamp(28px,4vw,52px)] font-semibold leading-[1.05]`,
  subtitleClass: `${baseSubtitle} text-stone-300 text-[clamp(14px,1.4vw,17px)]`,
  badgeClass: `${baseBadge} bg-[#D4AF37] text-[#0a261d]`,
  buttonClass: `${baseButton} bg-[#D4AF37] text-[#0a261d] px-7 py-3.5 text-sm shadow-lg`,
  secondaryButtonClass: `${baseSecondary} border-white text-white px-7 py-3.5 text-sm hover:bg-white hover:text-stone-900`,
  overlayClass: 'bg-black/25',
  accentDotClass: 'bg-[#D4AF37]',
  accentTextClass: 'text-[#D4AF37]',
};

const VIDEO_SPLIT: HeroBannerThemeTokens = {
  rootBgClass: 'bg-[#0a261d]',
  contentBgClass: 'bg-[#0a261d]',
  titleClass: `${baseTitle} text-white text-[clamp(28px,4vw,52px)] font-semibold leading-[1.05]`,
  subtitleClass: `${baseSubtitle} text-stone-200 text-[clamp(14px,1.4vw,17px)]`,
  badgeClass: `${baseBadge} bg-[#D4AF37] text-[#0a261d]`,
  buttonClass: `${baseButton} bg-[#D4AF37] text-[#0a261d] px-7 py-3.5 text-sm shadow-lg`,
  secondaryButtonClass: `${baseSecondary} border-[#D4AF37] text-[#D4AF37] px-7 py-3.5 text-sm hover:bg-[#D4AF37] hover:text-[#0a261d]`,
  overlayClass: 'bg-black/30',
  accentDotClass: 'bg-[#D4AF37]',
  accentTextClass: 'text-[#D4AF37]',
};

const BRAND_STORY: HeroBannerThemeTokens = {
  rootBgClass: 'bg-[#FDFBF7]',
  contentBgClass: 'bg-[#FDFBF7]',
  titleClass: `${baseTitle} text-[#0a261d] text-[clamp(28px,4.5vw,56px)] font-normal leading-[1.1]`,
  subtitleClass: `${baseSubtitle} text-stone-600 text-[clamp(13px,1.1vw,16px)] font-normal`,
  badgeClass: `${baseBadge} bg-[#F2ECD9] text-[#0a261d] border border-[#E6DCB8]`,
  // Strong contrast (deep forest green on cream) + a physical "press lift" on hover:
  // moves up 2px, shadow deepens. transition-transform separately so the lift feels
  // springy while the shadow eases longer.
  buttonClass: [
    'inline-flex items-center justify-center gap-2 rounded-full font-bold tracking-wide',
    'bg-[#0a261d] text-white px-6 py-3 text-[13px] sm:px-8 sm:py-4 sm:text-sm',
    'shadow-[0_6px_18px_rgba(10,38,29,0.28)]',
    'transition-[transform,box-shadow,background-color] duration-300 ease-out',
    'hover:-translate-y-1 hover:bg-[#0d2f24]',
    'hover:shadow-[0_18px_36px_rgba(10,38,29,0.4)]',
    'active:translate-y-0 active:shadow-[0_6px_18px_rgba(10,38,29,0.28)]',
  ].join(' '),
  secondaryButtonClass: `${baseSecondary} border-stone-300 text-[#0a261d] px-8 py-4 text-sm hover:bg-[#0a261d] hover:text-white`,
  overlayClass: 'bg-black/15',
  accentDotClass: 'bg-[#D4AF37]',
  accentTextClass: 'text-[#D4AF37]',
};

const SPOTLIGHT: HeroBannerThemeTokens = {
  rootBgClass: 'bg-[#0a261d]',
  contentBgClass: '',
  titleClass: `${baseTitle} text-white text-[clamp(32px,5vw,60px)] font-semibold uppercase leading-[0.98]`,
  subtitleClass: `${baseSubtitle} text-[#F3E6C0] text-[clamp(12px,1.1vw,15px)] font-medium`,
  badgeClass: `${baseBadge} !rounded-sm bg-[#D4AF37] text-[#0a261d]`,
  buttonClass: `${baseButton} !rounded-sm bg-[#D4AF37] text-[#0a261d] px-6 py-3 text-[13px] font-extrabold`,
  secondaryButtonClass: `${baseSecondary} !rounded-sm border-[#D4AF37] text-[#D4AF37] px-6 py-3 text-[13px] font-extrabold hover:bg-[#D4AF37] hover:text-[#0a261d]`,
  overlayClass: 'bg-black/25',
  accentDotClass: 'bg-[#D4AF37]',
  accentTextClass: 'text-[#D4AF37]',
};

const STANDARD: HeroBannerThemeTokens = {
  rootBgClass: 'bg-[#0a261d]',
  contentBgClass: '',
  titleClass: `${baseTitle} text-white text-[clamp(28px,4.6vw,56px)] font-semibold leading-tight`,
  subtitleClass: `${baseSubtitle} text-stone-200 text-[clamp(14px,1.3vw,18px)]`,
  badgeClass: `${baseBadge} bg-[#D4AF37] text-[#0a261d]`,
  buttonClass: `${baseButton} bg-[#D4AF37] text-[#0a261d] px-7 py-3.5 text-sm shadow-lg`,
  secondaryButtonClass: `${baseSecondary} border-white text-white px-7 py-3.5 text-sm hover:bg-white hover:text-[#0a261d]`,
  overlayClass: 'bg-black/30',
  accentDotClass: 'bg-[#D4AF37]',
  accentTextClass: 'text-[#D4AF37]',
};

const NATURE_CARD: HeroBannerThemeTokens = {
  rootBgClass: 'bg-[#0b1f13]',
  contentBgClass: '',
  titleClass: `${baseTitle} text-white text-[clamp(32px,5vw,60px)] font-serif leading-[1.05] drop-shadow-md`,
  subtitleClass: `${baseSubtitle} text-[#d9dfd6] text-[clamp(14px,1.4vw,17px)] font-medium`,
  badgeClass: `${baseBadge} bg-[#193224] text-[#D4AF37] border border-[#D4AF37]/30`,
  buttonClass: `${baseButton} bg-[#D4AF37] text-[#0a261d] px-8 py-3.5 text-sm shadow-lg`,
  secondaryButtonClass: `${baseSecondary} border-[#D4AF37] text-white px-8 py-3.5 text-sm hover:bg-[#D4AF37] hover:text-[#0a261d]`,
  overlayClass: 'bg-gradient-to-r from-[#07130c]/90 via-[#07130c]/60 to-transparent',
  accentDotClass: 'bg-[#D4AF37]',
  accentTextClass: 'text-[#D4AF37]',
};

const NATURE_SPLIT: HeroBannerThemeTokens = {
  rootBgClass: 'bg-[#0a261d]',
  contentBgClass: 'bg-[#0a261d]',
  titleClass: `${baseTitle} text-white text-[clamp(28px,4vw,52px)] font-semibold leading-[1.05]`,
  subtitleClass: `${baseSubtitle} text-stone-200 text-[clamp(14px,1.4vw,17px)]`,
  badgeClass: `${baseBadge} bg-[#D4AF37]/10 text-[#D4AF37] border border-[#D4AF37]/30`,
  buttonClass: `${baseButton} bg-[#D4AF37] text-[#0a261d] px-7 py-3.5 text-sm shadow-lg`,
  secondaryButtonClass: `${baseSecondary} border-white/60 text-white px-7 py-3.5 text-sm hover:bg-white hover:text-[#0a261d]`,
  overlayClass: 'bg-black/10',
  accentDotClass: 'bg-[#D4AF37]',
  accentTextClass: 'text-[#D4AF37]',
};

const ELEGANT_CRAFTSMANSHIP: HeroBannerThemeTokens = {
  rootBgClass: 'bg-[#18181b]',
  contentBgClass: '',
  titleClass: `${baseTitle} text-white text-[clamp(40px,7vw,86px)] font-serif leading-[1.1]`,
  subtitleClass: `${baseSubtitle} text-stone-200 text-[clamp(15px,1.4vw,18px)] font-medium`,
  badgeClass: `${baseBadge} text-[#eab308] tracking-[0.2em]`,
  buttonClass: `${baseButton} bg-[#eab308] text-black px-8 py-4 text-[14px] shadow-lg`,
  secondaryButtonClass: `${baseSecondary} border-white/20 text-white px-8 py-4 text-[14px] bg-black/40 hover:bg-white/10`,
  overlayClass: 'bg-gradient-to-b from-black/60 via-black/30 to-[#18181b]',
  accentDotClass: 'bg-[#eab308]',
  accentTextClass: 'text-[#eab308]',
};

const CRAFTSMANSHIP_GRID: HeroBannerThemeTokens = {
  rootBgClass: 'bg-[#0a1c12]',
  contentBgClass: '',
  titleClass: `${baseTitle} text-white text-[clamp(40px,7vw,72px)] font-serif leading-[1.05] tracking-tight`,
  subtitleClass: `${baseSubtitle} text-[#b4c5bc] text-[clamp(15px,1.4vw,17px)] font-normal`,
  badgeClass: `${baseBadge} text-[#d4af37] tracking-[0.2em]`,
  buttonClass: `${baseButton} bg-[#d4af37] text-[#0a1c12] px-8 py-4 text-[14px] shadow-lg`,
  secondaryButtonClass: `${baseSecondary} border-[#d4af37] text-[#d4af37] px-8 py-4 text-[14px] hover:bg-[#d4af37]/10`,
  overlayClass: '',
  accentDotClass: 'bg-[#d4af37]',
  accentTextClass: 'text-[#d4af37]',
};

const THEME_REGISTRY: Record<HeroBannerDesignTemplateKey, HeroBannerThemeTokens> = {
  'luxury-card': LUXURY,
  'split-showcase': SPLIT,
  'video-split': VIDEO_SPLIT,
  'brand-story-card': BRAND_STORY,
  'product-spotlight': SPOTLIGHT,
  'nature-card': NATURE_CARD,
  'nature-split': NATURE_SPLIT,
  'elegant-craftsmanship': ELEGANT_CRAFTSMANSHIP,
  'craftsmanship-grid': CRAFTSMANSHIP_GRID,
};

export const HERO_BANNER_TEMPLATES: Array<{
  value: HeroBannerDesignTemplateKey;
  label: string;
  description: string;
}> = [
  { value: 'luxury-card', label: 'Lüks Kart', description: 'Tam ekran görsel, sol metin paneli, koyu zemin.' },
  { value: 'split-showcase', label: 'Ürünlü Vitrin', description: 'Koyu metin paneli, ürün görseli, altın aksan.' },
  { value: 'video-split', label: 'Video + Yazı', description: 'YouTube videosu ve yan metin, yeşil zemin.' },
  { value: 'brand-story-card', label: 'Marka Hikayesi', description: 'Krem zemin, video kart, koyu yeşil yazı, altın aksan.' },
  { value: 'product-spotlight', label: 'Ürün Spotu', description: 'Yeşil zemin, sağ büyük ürün, sol kısa anons.' },
  { value: 'nature-card', label: 'Doğa Kartı', description: 'Koyu doğa temalı zemin, sol altın/beyaz metin, sağda yarı şeffaf kart.' },
  { value: 'nature-split', label: 'Doğa Bölünmüş', description: 'Sol büyük görsel, sağ metin paneli, koyu yeşil zemin.' },
  { value: 'elegant-craftsmanship', label: 'Zarif İşçilik', description: 'Büyük görsel, serif başlık, alt bilgi barı, lüks hissi.' },
  { value: 'craftsmanship-grid', label: 'Izgara İşçilik', description: 'Koyu yeşil zemin, sol metin paneli, sağ 4 parçalı görsel ızgarası.' },
];

export const getHeroBannerTheme = (
  template: HeroBannerDesignTemplateKey | string | undefined,
): HeroBannerThemeTokens => {
  if (template && template in THEME_REGISTRY) {
    return THEME_REGISTRY[template as HeroBannerDesignTemplateKey];
  }
  return STANDARD;
};

export const resolveBannerTemplate = (
  banner: Pick<HeroBanner, 'designTemplate'>,
): HeroBannerDesignTemplateKey | 'standard' => {
  const t = banner.designTemplate;
  if (
    t === 'luxury-card' ||
    t === 'split-showcase' ||
    t === 'video-split' ||
    t === 'brand-story-card' ||
    t === 'product-spotlight' ||
    t === 'nature-card' ||
    t === 'nature-split' ||
    t === 'elegant-craftsmanship' ||
    t === 'craftsmanship-grid'
  ) {
    return t;
  }
  return 'standard';
};

export { STANDARD as STANDARD_THEME };
