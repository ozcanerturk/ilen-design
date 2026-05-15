import type { HeroBanner } from '../admin/AdminHeroBanners';

export type HeroBannerDesignTemplateKey =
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
const baseSubtitle = 'whitespace-pre-line break-words font-light text-[12px] sm:text-sm md:text-base lg:text-xl leading-[1.45] sm:leading-[1.5] lg:leading-relaxed';
const baseBadge =
  'inline-flex items-center gap-1.5 sm:gap-2 rounded-full px-2.5 py-1 sm:px-3 sm:py-1 sm:text-[10px] lg:px-4 lg:py-1.5 text-[9px] lg:text-[11px] font-bold uppercase tracking-[0.12em] sm:tracking-[0.14em] lg:tracking-[0.18em] leading-none';
const baseButton =
  'hero-banner-button inline-flex items-center justify-center gap-1 sm:gap-2 rounded-full font-medium lg:font-bold tracking-wide transition-all duration-300 hover:scale-[1.03] hover:shadow-xl';
const baseSecondary =
  'hero-banner-button inline-flex items-center justify-center gap-1 sm:gap-2 rounded-full font-medium lg:font-bold tracking-wide border-2 transition-colors duration-300';

const VIDEO_SPLIT: HeroBannerThemeTokens = {
  rootBgClass: 'bg-[#0a261d]',
  contentBgClass: 'bg-[#0a261d]',
  titleClass: `${baseTitle} text-[#D4AF37] md:text-white text-[21px] sm:text-[clamp(22px,3vw,46px)] font-semibold leading-[1.16] sm:leading-[1.12] md:leading-[1.06]`,
  subtitleClass: `${baseSubtitle} text-stone-200`,
  badgeClass: `${baseBadge} bg-[#D4AF37] text-[#0a261d]`,
  buttonClass: `${baseButton} bg-[#D4AF37] text-[#0a261d] px-3 py-1.5 text-[10px] sm:px-4 sm:py-2 sm:text-xs lg:px-7 lg:py-3.5 lg:text-sm shadow-lg`,
  secondaryButtonClass: `${baseSecondary} border-[#D4AF37] text-[#D4AF37] px-3 py-1.5 text-[10px] sm:px-4 sm:py-2 sm:text-xs lg:px-7 lg:py-3.5 lg:text-sm hover:bg-[#D4AF37] hover:text-[#0a261d]`,
  overlayClass: 'bg-black/30',
  accentDotClass: 'bg-[#D4AF37]',
  accentTextClass: 'text-[#D4AF37]',
};

const BRAND_STORY: HeroBannerThemeTokens = {
  rootBgClass: 'bg-[#FDFBF7]',
  contentBgClass: 'bg-[#FDFBF7]',
  titleClass: `${baseTitle} text-[#D4AF37] md:text-[#0a261d] text-[21px] sm:text-[clamp(23px,3.2vw,50px)] font-normal leading-[1.16] sm:leading-[1.12] md:leading-[1.08]`,
  subtitleClass: `${baseSubtitle} text-gray-500`,
  badgeClass: `${baseBadge} bg-[#F2ECD9] text-[#0a261d] border border-[#E6DCB8]`,
  buttonClass: `${baseButton} bg-[#0a261d] text-white px-3 py-1.5 text-[10px] sm:px-4 sm:py-2 sm:text-xs shadow-[0_6px_18px_rgba(10,38,29,0.28)] hover:bg-[#0d2f24] lg:px-8 lg:py-4 lg:text-sm`,
  secondaryButtonClass: `${baseSecondary} border-stone-300 text-[#0a261d] px-3 py-1.5 text-[10px] sm:px-4 sm:py-2 sm:text-xs lg:px-8 lg:py-4 lg:text-sm hover:bg-[#0a261d] hover:text-white`,
  overlayClass: 'bg-black/15',
  accentDotClass: 'bg-[#D4AF37]',
  accentTextClass: 'text-[#D4AF37]',
};

const STANDARD: HeroBannerThemeTokens = {
  rootBgClass: 'bg-[#0a261d]',
  contentBgClass: '',
  titleClass: `${baseTitle} text-[#D4AF37] md:text-white text-[22px] sm:text-[clamp(24px,3.5vw,50px)] font-semibold leading-[1.15] sm:leading-tight`,
  subtitleClass: `${baseSubtitle} text-stone-200`,
  badgeClass: `${baseBadge} bg-[#D4AF37] text-[#0a261d]`,
  buttonClass: `${baseButton} bg-[#D4AF37] text-[#0a261d] px-3 py-1.5 text-[10px] sm:px-4 sm:py-2 sm:text-xs lg:px-7 lg:py-3.5 lg:text-sm shadow-lg`,
  secondaryButtonClass: `${baseSecondary} border-white text-white px-3 py-1.5 text-[10px] sm:px-4 sm:py-2 sm:text-xs lg:px-7 lg:py-3.5 lg:text-sm hover:bg-white hover:text-[#0a261d]`,
  overlayClass: 'bg-black/30',
  accentDotClass: 'bg-[#D4AF37]',
  accentTextClass: 'text-[#D4AF37]',
};

const NATURE_CARD: HeroBannerThemeTokens = {
  rootBgClass: 'bg-[#0b1f13]',
  contentBgClass: '',
  titleClass: `${baseTitle} text-[#D4AF37] md:text-white text-[21px] sm:text-[clamp(23px,3.2vw,54px)] font-serif leading-[1.16] sm:leading-[1.12] md:leading-[1.05] drop-shadow-md`,
  subtitleClass: `${baseSubtitle} text-[#d9dfd6]`,
  badgeClass: `${baseBadge} bg-[#193224] text-[#D4AF37] border border-[#D4AF37]/30`,
  buttonClass: `${baseButton} bg-[#D4AF37] text-[#0a261d] px-3 py-1.5 text-[10px] sm:px-4 sm:py-2 sm:text-xs lg:px-8 lg:py-3.5 lg:text-sm shadow-lg`,
  secondaryButtonClass: `${baseSecondary} border-[#D4AF37] text-white px-3 py-1.5 text-[10px] sm:px-4 sm:py-2 sm:text-xs lg:px-8 lg:py-3.5 lg:text-sm hover:bg-[#D4AF37] hover:text-[#0a261d]`,
  overlayClass: 'bg-gradient-to-r from-[#07130c]/90 via-[#07130c]/60 to-transparent',
  accentDotClass: 'bg-[#D4AF37]',
  accentTextClass: 'text-[#D4AF37]',
};

const NATURE_SPLIT: HeroBannerThemeTokens = {
  rootBgClass: 'bg-[#0a261d]',
  contentBgClass: 'bg-[#0a261d]',
  titleClass: `${baseTitle} text-[#D4AF37] md:text-white text-[21px] sm:text-[clamp(23px,3.4vw,54px)] font-normal leading-[1.16] sm:leading-[1.12] md:leading-[1.06]`,
  subtitleClass: `${baseSubtitle} text-stone-200`,
  badgeClass: `${baseBadge} bg-[#D4AF37]/10 text-[#D4AF37] border border-[#D4AF37]/30`,
  buttonClass: `${baseButton} bg-[#D4AF37] text-[#0a261d] px-3 py-1.5 text-[10px] sm:px-4 sm:py-2 sm:text-xs lg:px-7 lg:py-3.5 lg:text-sm shadow-lg`,
  secondaryButtonClass: `${baseSecondary} border-white/60 text-white px-3 py-1.5 text-[10px] sm:px-4 sm:py-2 sm:text-xs lg:px-7 lg:py-3.5 lg:text-sm hover:bg-white hover:text-[#0a261d]`,
  overlayClass: 'bg-black/10',
  accentDotClass: 'bg-[#D4AF37]',
  accentTextClass: 'text-[#D4AF37]',
};

const ELEGANT_CRAFTSMANSHIP: HeroBannerThemeTokens = {
  rootBgClass: 'bg-[#18181b]',
  contentBgClass: '',
  titleClass: `${baseTitle} text-[#D4AF37] md:text-white text-[24px] sm:text-[clamp(27px,4.5vw,64px)] font-serif leading-[1.12] sm:leading-[1.08]`,
  subtitleClass: `${baseSubtitle} text-stone-200`,
  badgeClass: `${baseBadge} text-[#eab308] tracking-[0.18em] sm:tracking-[0.2em]`,
  buttonClass: `${baseButton} bg-[#eab308] text-black px-3 py-1.5 text-[10px] sm:px-4 sm:py-2 sm:text-xs lg:px-8 lg:py-4 lg:text-[14px] shadow-lg`,
  secondaryButtonClass: `${baseSecondary} border-white/20 text-white px-3 py-1.5 text-[10px] sm:px-4 sm:py-2 sm:text-xs lg:px-8 lg:py-4 lg:text-[14px] bg-black/40 hover:bg-white/10`,
  overlayClass: 'bg-gradient-to-b from-black/60 via-black/30 to-[#18181b]',
  accentDotClass: 'bg-[#eab308]',
  accentTextClass: 'text-[#eab308]',
};

const CRAFTSMANSHIP_GRID: HeroBannerThemeTokens = {
  rootBgClass: 'bg-[#0a1c12]',
  contentBgClass: '',
  titleClass: `${baseTitle} text-[#d4af37] md:text-white text-[23px] sm:text-[clamp(25px,4.2vw,56px)] font-serif leading-[1.12] sm:leading-[1.08] tracking-tight`,
  subtitleClass: `${baseSubtitle} text-[#b4c5bc]`,
  badgeClass: `${baseBadge} text-[#d4af37] tracking-[0.18em] sm:tracking-[0.2em]`,
  buttonClass: `${baseButton} bg-[#d4af37] text-[#0a1c12] px-3 py-1.5 text-[10px] sm:px-4 sm:py-2 sm:text-xs lg:px-8 lg:py-4 lg:text-[14px] shadow-lg`,
  secondaryButtonClass: `${baseSecondary} border-[#d4af37] text-[#d4af37] px-3 py-1.5 text-[10px] sm:px-4 sm:py-2 sm:text-xs lg:px-8 lg:py-4 lg:text-[14px] hover:bg-[#d4af37]/10`,
  overlayClass: '',
  accentDotClass: 'bg-[#d4af37]',
  accentTextClass: 'text-[#d4af37]',
};

const THEME_REGISTRY: Record<HeroBannerDesignTemplateKey, HeroBannerThemeTokens> = {
  'video-split': VIDEO_SPLIT,
  'brand-story-card': BRAND_STORY,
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
  { value: 'video-split', label: 'Video + Yazı', description: 'YouTube videosu ve yan metin, yeşil zemin.' },
  { value: 'brand-story-card', label: 'Marka Hikayesi', description: 'Krem zemin, video kart, koyu yeşil yazı, altın aksan.' },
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
    t === 'video-split' ||
    t === 'brand-story-card' ||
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
