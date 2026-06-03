import type { HeroBanner } from '../admin/AdminHeroBanners';

export type HeroBannerDesignTemplateKey =
  | 'video-split'
  | 'brand-story-card'
  | 'nature-card'
  | 'nature-split'
  | 'elegant-craftsmanship'
  | 'craftsmanship-grid'
  | 'editorial-magazine'
  | 'mosaic-showcase'
  | 'mobile-fullscreen'
  | 'mobile-polaroid'
  | 'mobile-diagonal'
  | 'mobile-stacked-card'
  | 'mobile-spotlight-arch';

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

const baseTitle = 'hero-banner-title whitespace-pre-line break-words';
const baseSubtitle = 'hero-banner-subtitle whitespace-pre-line break-words';
const baseBadge =
  'inline-flex items-center gap-1 sm:gap-2 rounded-full px-2 py-0.5 sm:px-3 sm:py-1 sm:text-[10px] lg:px-4 lg:py-1.5 text-[8px] lg:text-[11px] font-bold uppercase tracking-[0.1em] sm:tracking-[0.14em] lg:tracking-[0.18em] leading-none';
const baseButton =
  'hero-banner-button app-cta hover:scale-[1.03] hover:shadow-xl';
const baseSecondary =
  'hero-banner-button app-cta';

const VIDEO_SPLIT: HeroBannerThemeTokens = {
  rootBgClass: 'bg-[#0a261d]',
  contentBgClass: 'bg-[#0a261d]',
  titleClass: `${baseTitle} text-[#D4AF37] md:text-white`,
  subtitleClass: `${baseSubtitle} text-stone-200`,
  badgeClass: `${baseBadge} bg-[#D4AF37] text-[#0a261d]`,
  buttonClass: `${baseButton} app-cta--gold`,
  secondaryButtonClass: `${baseSecondary} app-cta--ghost-light border-[#D4AF37] text-[#D4AF37] hover:bg-[#D4AF37] hover:text-[#0a261d]`,
  overlayClass: 'bg-black/30',
  accentDotClass: 'bg-[#D4AF37]',
  accentTextClass: 'text-[#D4AF37]',
};

const BRAND_STORY: HeroBannerThemeTokens = {
  rootBgClass: 'bg-[#FDFBF7]',
  contentBgClass: 'bg-[#FDFBF7]',
  titleClass: `${baseTitle} text-[#D4AF37] md:text-[#0a261d]`,
  subtitleClass: `${baseSubtitle} text-gray-500`,
  badgeClass: `${baseBadge} bg-[#F2ECD9] text-[#0a261d] border border-[#E6DCB8]`,
  buttonClass: `${baseButton} app-cta--gold`,
  secondaryButtonClass: `${baseSecondary} app-cta--outline-gold`,
  overlayClass: 'bg-black/15',
  accentDotClass: 'bg-[#D4AF37]',
  accentTextClass: 'text-[#D4AF37]',
};

const STANDARD: HeroBannerThemeTokens = {
  rootBgClass: 'bg-[#0a261d]',
  contentBgClass: '',
  titleClass: `${baseTitle} text-[#D4AF37] md:text-white`,
  subtitleClass: `${baseSubtitle} text-stone-200`,
  badgeClass: `${baseBadge} bg-[#D4AF37] text-[#0a261d]`,
  buttonClass: `${baseButton} app-cta--gold`,
  secondaryButtonClass: `${baseSecondary} app-cta--ghost-light border-white text-white hover:bg-white hover:text-[#0a261d]`,
  overlayClass: 'bg-black/30',
  accentDotClass: 'bg-[#D4AF37]',
  accentTextClass: 'text-[#D4AF37]',
};

const NATURE_CARD: HeroBannerThemeTokens = {
  rootBgClass: 'bg-[#0b1f13]',
  contentBgClass: '',
  titleClass: `${baseTitle} text-[#D4AF37] md:text-white sm:font-serif drop-shadow-md`,
  subtitleClass: `${baseSubtitle} text-[#d9dfd6]`,
  badgeClass: 'hero-nature-badge inline-flex items-center gap-2 sm:gap-3 px-3 py-1.5 sm:px-4 sm:py-2 text-[9px] sm:text-[11px] lg:text-[12px] font-bold uppercase tracking-[0.22em] sm:tracking-[0.28em] leading-none text-[#D4AF37] bg-[#D4AF37]/[0.08] backdrop-blur-sm border border-[#D4AF37]/40 rounded-full shadow-[0_0_0_4px_rgba(212,175,55,0.06)] before:content-[\'\'] before:inline-block before:w-1.5 before:h-1.5 before:rounded-full before:bg-[#D4AF37] before:shadow-[0_0_8px_rgba(212,175,55,0.8)]',
  buttonClass: `${baseButton} app-cta--gold`,
  secondaryButtonClass: `${baseSecondary} app-cta--outline-gold`,
  overlayClass: 'bg-black/35',
  accentDotClass: 'bg-[#D4AF37]',
  accentTextClass: 'text-[#D4AF37]',
};

const NATURE_SPLIT: HeroBannerThemeTokens = {
  rootBgClass: 'bg-[#0a261d]',
  contentBgClass: 'bg-[#0a261d]',
  titleClass: `${baseTitle} text-[#D4AF37] md:text-white`,
  subtitleClass: `${baseSubtitle} text-stone-200`,
  badgeClass: `${baseBadge} bg-[#D4AF37]/10 text-[#D4AF37] border border-[#D4AF37]/30`,
  buttonClass: `${baseButton} app-cta--gold`,
  secondaryButtonClass: `${baseSecondary} app-cta--ghost-light border-white/60 text-white hover:bg-white hover:text-[#0a261d]`,
  overlayClass: 'bg-black/10',
  accentDotClass: 'bg-[#D4AF37]',
  accentTextClass: 'text-[#D4AF37]',
};

const ELEGANT_CRAFTSMANSHIP: HeroBannerThemeTokens = {
  rootBgClass: 'bg-[#18181b]',
  contentBgClass: '',
  titleClass: `${baseTitle} text-[#D4AF37] md:text-white sm:font-serif`,
  subtitleClass: `${baseSubtitle} text-stone-200`,
  badgeClass: `${baseBadge} text-[#eab308] tracking-[0.18em] sm:tracking-[0.2em]`,
  buttonClass: `${baseButton} app-cta--gold bg-[#eab308] border-[#eab308] text-black`,
  secondaryButtonClass: `${baseSecondary} app-cta--ghost-light border-white/20 text-white bg-black/40 hover:bg-white/10`,
  overlayClass: 'bg-gradient-to-b from-black/60 via-black/30 to-[#18181b]',
  accentDotClass: 'bg-[#eab308]',
  accentTextClass: 'text-[#eab308]',
};

const CRAFTSMANSHIP_GRID: HeroBannerThemeTokens = {
  rootBgClass: 'bg-[#0a1c12]',
  contentBgClass: '',
  titleClass: `${baseTitle} text-[#d4af37] md:text-white sm:font-serif tracking-tight`,
  subtitleClass: `${baseSubtitle} text-[#b4c5bc]`,
  badgeClass: `${baseBadge} text-[#d4af37] tracking-[0.18em] sm:tracking-[0.2em]`,
  buttonClass: `${baseButton} app-cta--gold`,
  secondaryButtonClass: `${baseSecondary} app-cta--ghost-light border-[#d4af37] text-[#d4af37] hover:bg-[#d4af37]/10`,
  overlayClass: '',
  accentDotClass: 'bg-[#d4af37]',
  accentTextClass: 'text-[#d4af37]',
};

const EDITORIAL_MAGAZINE: HeroBannerThemeTokens = {
  rootBgClass: 'bg-[#f7f3ea]',
  contentBgClass: 'bg-[#f7f3ea]',
  titleClass: `${baseTitle} text-[#0a261d] sm:font-serif tracking-tight`,
  subtitleClass: `${baseSubtitle} text-[#3a4a40]`,
  badgeClass: 'inline-flex items-center gap-2 text-[10px] sm:text-[11px] lg:text-[12px] font-bold uppercase tracking-[0.32em] text-[#0a261d] bg-transparent leading-none',
  buttonClass: `${baseButton} app-cta--gold`,
  secondaryButtonClass: `${baseSecondary} app-cta--outline-gold`,
  overlayClass: '',
  accentDotClass: 'bg-[#0a261d]',
  accentTextClass: 'text-[#D4AF37]',
};

const MOSAIC_SHOWCASE: HeroBannerThemeTokens = {
  rootBgClass: 'bg-[#0c1610]',
  contentBgClass: 'bg-[#0c1610]',
  titleClass: `${baseTitle} text-[#D4AF37] md:text-white sm:font-serif`,
  subtitleClass: `${baseSubtitle} text-[#cfd6cf]`,
  badgeClass: `${baseBadge} bg-[#D4AF37]/15 text-[#D4AF37] border border-[#D4AF37]/40`,
  buttonClass: `${baseButton} app-cta--gold`,
  secondaryButtonClass: `${baseSecondary} app-cta--ghost-light border-white/40 text-white hover:bg-white/10`,
  overlayClass: '',
  accentDotClass: 'bg-[#D4AF37]',
  accentTextClass: 'text-[#D4AF37]',
};

const MOBILE_FULLSCREEN: HeroBannerThemeTokens = {
  rootBgClass: 'bg-[#0a261d]',
  contentBgClass: 'bg-[#0a261d]',
  titleClass: `${baseTitle} text-white sm:font-serif drop-shadow-[0_2px_8px_rgba(0,0,0,0.55)]`,
  subtitleClass: `${baseSubtitle} text-white/85 drop-shadow-[0_1px_4px_rgba(0,0,0,0.5)]`,
  badgeClass: 'inline-flex items-center gap-2 px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-[0.28em] leading-none text-[#0a261d] bg-[#D4AF37] shadow-[0_4px_14px_rgba(212,175,55,0.45)]',
  buttonClass: `${baseButton} app-cta--gold`,
  secondaryButtonClass: `${baseSecondary} app-cta--ghost-light border-white/60 text-white hover:bg-white hover:text-[#0a261d] backdrop-blur-md`,
  overlayClass: 'bg-gradient-to-t from-black/85 via-black/45 to-black/15',
  accentDotClass: 'bg-[#D4AF37]',
  accentTextClass: 'text-[#D4AF37]',
};

const MOBILE_POLAROID: HeroBannerThemeTokens = {
  rootBgClass: 'bg-[#f3ede0]',
  contentBgClass: 'bg-[#f3ede0]',
  titleClass: `${baseTitle} text-[#0a261d] sm:font-serif tracking-tight`,
  subtitleClass: `${baseSubtitle} text-[#3a4a40]`,
  badgeClass: 'inline-flex items-center gap-2 px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-[0.28em] leading-none text-[#0a261d] bg-white/80 border border-[#0a261d]/15 shadow-sm',
  buttonClass: `${baseButton} app-cta--gold`,
  secondaryButtonClass: `${baseSecondary} app-cta--outline-gold`,
  overlayClass: '',
  accentDotClass: 'bg-[#0a261d]',
  accentTextClass: 'text-[#D4AF37]',
};

// Mobil · Diyagonal Katman — koyu yesil cam panel uzerinde beyaz/altin metin.
const MOBILE_DIAGONAL: HeroBannerThemeTokens = {
  rootBgClass: 'bg-[#0a261d]',
  contentBgClass: 'bg-[#0a261d]',
  titleClass: `${baseTitle} text-white sm:font-serif drop-shadow-[0_2px_8px_rgba(0,0,0,0.55)]`,
  subtitleClass: `${baseSubtitle} text-white/85 drop-shadow-[0_1px_4px_rgba(0,0,0,0.5)]`,
  badgeClass: 'inline-flex items-center gap-2 px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-[0.26em] leading-none text-[#0a261d] bg-[#D4AF37] shadow-[0_4px_14px_rgba(212,175,55,0.45)]',
  buttonClass: `${baseButton} app-cta--gold`,
  secondaryButtonClass: `${baseSecondary} app-cta--ghost-light border-white/60 text-white hover:bg-white hover:text-[#0a261d] backdrop-blur-md`,
  overlayClass: '',
  accentDotClass: 'bg-[#D4AF37]',
  accentTextClass: 'text-[#D4AF37]',
};

// Mobil · Katli Kart Yigini — krem zemin, koyu yesil baslik, altin aksan.
const MOBILE_STACKED_CARD: HeroBannerThemeTokens = {
  rootBgClass: 'bg-[#f3ede0]',
  contentBgClass: 'bg-[#f3ede0]',
  titleClass: `${baseTitle} text-[#0a261d] sm:font-serif tracking-tight`,
  subtitleClass: `${baseSubtitle} text-[#3a4a40]`,
  badgeClass: 'inline-flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.28em] leading-none text-[#0a261d] bg-transparent',
  buttonClass: `${baseButton} app-cta--gold`,
  secondaryButtonClass: `${baseSecondary} app-cta--outline-gold`,
  overlayClass: '',
  accentDotClass: 'bg-[#0a261d]',
  accentTextClass: 'text-[#D4AF37]',
};

// Mobil · Spot Kemer — koyu yesil sahne uzerinde beyaz/altin metin.
const MOBILE_SPOTLIGHT_ARCH: HeroBannerThemeTokens = {
  rootBgClass: 'bg-[#06140f]',
  contentBgClass: 'bg-[#06140f]',
  titleClass: `${baseTitle} text-white sm:font-serif drop-shadow-[0_2px_10px_rgba(0,0,0,0.6)]`,
  subtitleClass: `${baseSubtitle} text-white/82 drop-shadow-[0_1px_4px_rgba(0,0,0,0.5)]`,
  badgeClass: 'inline-flex items-center gap-2 px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-[0.26em] leading-none text-[#D4AF37] bg-[#D4AF37]/12 border border-[#D4AF37]/45 backdrop-blur-sm',
  buttonClass: `${baseButton} app-cta--gold`,
  secondaryButtonClass: `${baseSecondary} app-cta--ghost-light border-white/55 text-white hover:bg-white hover:text-[#0a261d] backdrop-blur-md`,
  overlayClass: '',
  accentDotClass: 'bg-[#D4AF37]',
  accentTextClass: 'text-[#D4AF37]',
};

const THEME_REGISTRY: Record<HeroBannerDesignTemplateKey, HeroBannerThemeTokens> = {
  'video-split': VIDEO_SPLIT,
  'brand-story-card': BRAND_STORY,
  'nature-card': NATURE_CARD,
  'nature-split': NATURE_SPLIT,
  'elegant-craftsmanship': ELEGANT_CRAFTSMANSHIP,
  'craftsmanship-grid': CRAFTSMANSHIP_GRID,
  'editorial-magazine': EDITORIAL_MAGAZINE,
  'mosaic-showcase': MOSAIC_SHOWCASE,
  'mobile-fullscreen': MOBILE_FULLSCREEN,
  'mobile-polaroid': MOBILE_POLAROID,
  'mobile-diagonal': MOBILE_DIAGONAL,
  'mobile-stacked-card': MOBILE_STACKED_CARD,
  'mobile-spotlight-arch': MOBILE_SPOTLIGHT_ARCH,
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
  { value: 'editorial-magazine', label: 'Dergi Editorial', description: 'Krem zemin, numaralı bölüm etiketi, büyük serif başlık ve sağda asimetrik görsel.' },
  { value: 'mosaic-showcase', label: 'Mozaik Vitrin', description: 'Koyu zemin üzerinde 3 parçalı görsel mozaiği ile sol/yan başlık paneli.' },
  { value: 'mobile-fullscreen', label: 'Mobil · Tam Ekran', description: 'Mobil için kenardan kenara görsel, alt overlay yazı ve CTA.' },
  { value: 'mobile-polaroid', label: 'Mobil · Polaroid', description: 'Mobil için krem zemin üzerinde beyaz çerçeveli, hafif eğik polaroid görsel.' },
  { value: 'mobile-diagonal', label: 'Mobil · Diyagonal Katman', description: 'Mobil için tam ekran görsel; alt yarıyı çapraz kesilen koyu yeşil cam panel ve altın seam kaplar.' },
  { value: 'mobile-stacked-card', label: 'Mobil · Katlı Kart', description: 'Mobil için krem zemin; ana görsel kartının arkasında hafif kaymış dekoratif kartlar (derinlik) ve yan metin.' },
  { value: 'mobile-spotlight-arch', label: 'Mobil · Spot Kemer', description: 'Mobil için koyu yeşil sahne; görsel altın çerçeveli kemerli vitrinde, spot ışığı ve zemin yansımasıyla sergilenir.' },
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
    t === 'craftsmanship-grid' ||
    t === 'editorial-magazine' ||
    t === 'mosaic-showcase' ||
    t === 'mobile-fullscreen' ||
    t === 'mobile-polaroid' ||
    t === 'mobile-diagonal' ||
    t === 'mobile-stacked-card' ||
    t === 'mobile-spotlight-arch'
  ) {
    return t;
  }
  return 'standard';
};

export { STANDARD as STANDARD_THEME };

export const resolveBannerHeightValue = (value: unknown, maxHeight = 560): string | undefined => {
  if (value === 'auto' || value === '' || value == null) return undefined;
  const numeric = Number(value);
  if (!Number.isFinite(numeric) || numeric <= 0) return undefined;
  return `${Math.min(maxHeight, Math.round(numeric))}px`;
};
