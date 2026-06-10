import type { HeroBanner } from '../admin/AdminHeroBanners';

// Faz 13: kullanilmayan 10 taslak sablon (video-split, brand-story-card,
// nature-card, nature-split, mosaic-showcase ve 5 mobil varyant) projeden
// kaldirildi. Eski kayitlarda bu degerler designTemplate'ta kalirsa
// resolveBannerTemplate 'standard' fallback'ine dusurur (kirilma yok).
export type HeroBannerDesignTemplateKey =
  | 'elegant-craftsmanship'
  | 'craftsmanship-grid'
  | 'editorial-magazine';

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

const THEME_REGISTRY: Record<HeroBannerDesignTemplateKey, HeroBannerThemeTokens> = {
  'elegant-craftsmanship': ELEGANT_CRAFTSMANSHIP,
  'craftsmanship-grid': CRAFTSMANSHIP_GRID,
  'editorial-magazine': EDITORIAL_MAGAZINE,
};

export const HERO_BANNER_TEMPLATES: Array<{
  value: HeroBannerDesignTemplateKey;
  label: string;
  description: string;
}> = [
  { value: 'elegant-craftsmanship', label: 'Zarif İşçilik', description: 'Büyük görsel, serif başlık, alt bilgi barı, lüks hissi.' },
  { value: 'craftsmanship-grid', label: 'Izgara İşçilik', description: 'Koyu yeşil zemin, sol metin paneli, sağ 4 parçalı görsel ızgarası.' },
  { value: 'editorial-magazine', label: 'Dergi Editorial', description: 'Krem zemin, numaralı bölüm etiketi, büyük serif başlık ve sağda asimetrik görsel.' },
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
    t === 'elegant-craftsmanship' ||
    t === 'craftsmanship-grid' ||
    t === 'editorial-magazine'
  ) {
    return t;
  }
  // Kaldirilan taslak sablonlar dahil bilinmeyen tum degerler: standard fallback.
  return 'standard';
};

export { STANDARD as STANDARD_THEME };

export const resolveBannerHeightValue = (value: unknown, maxHeight = 560): string | undefined => {
  if (value === 'auto' || value === '' || value == null) return undefined;
  const numeric = Number(value);
  if (!Number.isFinite(numeric) || numeric <= 0) return undefined;
  return `${Math.min(maxHeight, Math.round(numeric))}px`;
};
