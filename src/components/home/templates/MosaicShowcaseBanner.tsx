import React from 'react';
import { Link } from '@/src/lib/navigation';
import type { HeroBanner } from '../../admin/AdminHeroBanners';
import type { HeroBannerThemeTokens } from '../heroBannerThemes';
import {
  TITLE_STYLE,
  HeroMotionImage,
  SPLIT_HERO_MEDIA_IMAGE_SIZES,
  heroContentClass,
  justifyClass,
  renderHighlightedTitle,
  resolveAlign,
  resolveVertical,
  textAlignClass,
  type SliderAnimationProps,
} from '../heroTemplateShared';

const MosaicShowcaseBanner = React.memo(({
  banner,
  isSliderActive,
  sliderAnimationKey,
  theme,
}: { banner: HeroBanner; theme: HeroBannerThemeTokens } & SliderAnimationProps) => {
  const align = resolveAlign(banner);
  const vertical = resolveVertical(banner);
  const rowJustifyClass =
    align === 'center' ? 'justify-center' : align === 'right' ? 'justify-end' : 'justify-start';
  const galleryImages = React.useMemo(
    () => [banner.imageUrl, ...(banner.gallery || [])].filter(Boolean) as string[],
    [banner.imageUrl, banner.gallery]
  );
  const heroImage = galleryImages[0];
  const tileA = galleryImages[1] || galleryImages[0];
  const tileB = galleryImages[2] || galleryImages[0];

  return (
    <div className={`hero-template hero-template-mosaic-showcase relative h-full w-full overflow-hidden ${theme.rootBgClass}`}>
      {/* Ambient gradients */}
      <div className="pointer-events-none absolute inset-0 z-0 bg-[radial-gradient(circle_at_12%_88%,rgba(212,175,55,0.2),transparent_55%),radial-gradient(circle_at_88%_8%,rgba(212,175,55,0.08),transparent_50%),radial-gradient(circle_at_50%_50%,rgba(255,255,255,0.04),transparent_70%),linear-gradient(180deg,rgba(0,0,0,0)_0%,rgba(0,0,0,0.4)_100%)]" />

      {/* Subtle diagonal texture lines */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 z-0 opacity-[0.07] bg-[repeating-linear-gradient(45deg,rgba(212,175,55,0.6)_0_1px,transparent_1px_22px)]"
      />

      {/* Background wordmark: large Times serif, uppercase — DESIGN centered under İLEN like the logo */}
      <div
        aria-hidden
        style={{ fontFamily: '"Times New Roman", Times, serif' }}
        className="hero-mosaic-wordmark pointer-events-none absolute left-0 top-1/2 z-0 hidden -translate-y-1/2 select-none whitespace-nowrap text-white/[0.07] md:flex flex-col items-center pl-4 lg:pl-10"
      >
        <span className="block font-bold uppercase tracking-[0.08em] text-[clamp(150px,18vw,300px)] leading-[0.95] overflow-visible">İLEN</span>
        <span className="mt-1 h-[1px] w-[55%] bg-current opacity-60" aria-hidden />
        <span className="mt-1 block font-normal uppercase tracking-[0.32em] text-[clamp(34px,4.6vw,78px)] leading-none">DESIGN</span>
      </div>

      {/* Decorative corner ornaments — top-left & bottom-right */}
      <span aria-hidden className="pointer-events-none absolute left-4 top-4 hidden h-10 w-10 border-l border-t border-[#D4AF37]/45 md:block lg:left-8 lg:top-8 lg:h-14 lg:w-14" />
      <span aria-hidden className="pointer-events-none absolute right-4 bottom-4 hidden h-10 w-10 border-r border-b border-[#D4AF37]/45 md:block lg:right-8 lg:bottom-8 lg:h-14 lg:w-14" />
      {/* Inner thin gold strokes */}
      <span aria-hidden className="pointer-events-none absolute left-6 top-6 hidden h-4 w-4 border-l border-t border-[#D4AF37]/25 md:block lg:left-12 lg:top-12 lg:h-6 lg:w-6" />
      <span aria-hidden className="pointer-events-none absolute right-6 bottom-6 hidden h-4 w-4 border-r border-b border-[#D4AF37]/25 md:block lg:right-12 lg:bottom-12 lg:h-6 lg:w-6" />

      {/* Floating accent dots */}
      <span aria-hidden className="pointer-events-none absolute top-1/3 right-10 hidden h-1.5 w-1.5 rounded-full bg-[#D4AF37]/55 shadow-[0_0_10px_rgba(212,175,55,0.5)] md:block" />
      <span aria-hidden className="pointer-events-none absolute bottom-12 left-12 hidden h-1 w-1 rounded-full bg-[#D4AF37]/45 md:block" />
      <span aria-hidden className="pointer-events-none absolute top-10 right-1/3 hidden h-1 w-1 rounded-full bg-white/40 md:block" />

      {/* Diagonal gold accent strokes — top-right & bottom-left */}
      <span
        aria-hidden
        className="pointer-events-none absolute top-7 right-7 hidden h-px w-16 origin-right -rotate-45 bg-gradient-to-l from-[#D4AF37]/60 to-transparent md:block lg:right-12 lg:top-12 lg:w-24"
      />
      <span
        aria-hidden
        className="pointer-events-none absolute bottom-7 left-7 hidden h-px w-16 origin-left -rotate-45 bg-gradient-to-r from-[#D4AF37]/60 to-transparent md:block lg:left-12 lg:bottom-12 lg:w-24"
      />

      {/* Botanical ornament SVG — bottom-right corner */}
      <svg
        aria-hidden
        viewBox="0 0 200 120"
        className="pointer-events-none absolute -right-2 bottom-2 hidden h-16 w-28 text-[#D4AF37]/35 md:block lg:right-4 lg:bottom-6 lg:h-20 lg:w-36"
      >
        <path d="M10 110 Q50 80 90 60 T190 10" fill="none" stroke="currentColor" strokeWidth="0.9" />
        <ellipse cx="48" cy="88" rx="7" ry="2.8" fill="currentColor" opacity="0.6" transform="rotate(-30 48 88)" />
        <ellipse cx="92" cy="60" rx="8" ry="3" fill="currentColor" opacity="0.7" transform="rotate(-38 92 60)" />
        <ellipse cx="140" cy="32" rx="7" ry="2.8" fill="currentColor" opacity="0.6" transform="rotate(-44 140 32)" />
      </svg>

      {/* Vertical text — left edge mark */}
      <span
        aria-hidden
        style={{ writingMode: 'vertical-rl', fontFamily: '"Times New Roman", Times, serif' }}
        className="pointer-events-none absolute left-3 top-1/2 hidden -translate-y-1/2 select-none text-[9px] uppercase tracking-[0.5em] text-[#D4AF37]/45 md:block lg:left-4 lg:text-[10px]"
      >
        Atölye · Vitrin
      </span>

      <div className="hero-mosaic-layout relative z-10 mx-auto flex h-full w-full max-w-7xl flex-col md:flex-row md:items-stretch gap-2 px-3 py-3 sm:gap-3 sm:px-6 sm:py-5 md:gap-6 md:py-8 lg:px-12">
        <div
          key={`mosaic-content-${sliderAnimationKey ?? banner.id}`}
          className={`hero-mosaic-content ${heroContentClass(isSliderActive)} relative flex w-full flex-col gap-2 sm:gap-3 md:w-[48%] md:gap-4 lg:gap-5 order-2 md:order-1 ${justifyClass[vertical]} ${textAlignClass[align]}`}
        >
          {/* Top eyebrow line */}
          <div className={`hero-content-item hidden md:flex items-center gap-3 ${rowJustifyClass}`}>
            <span className="h-[1px] w-10 bg-[#D4AF37]" aria-hidden />
            <span className="text-[10px] font-bold uppercase tracking-[0.3em] text-[#D4AF37]/80">İlen Atölyesi</span>
          </div>

          {banner.badge && (
            <span className={`hero-content-item ${theme.badgeClass} w-fit`}>
              {banner.badge}
            </span>
          )}

          {banner.title && (
            <h2 className={`hero-content-item ${theme.titleClass}`} style={TITLE_STYLE}>
              {renderHighlightedTitle(banner.title, banner, theme.accentTextClass, 'last-line', '', 'text-[#D4AF37] md:text-white')}
            </h2>
          )}

          {banner.subtitle && (
            <p className={`hero-content-item block max-w-xl ${theme.subtitleClass}`}>
              {banner.subtitle}
            </p>
          )}

          {/* Stat strip */}
          <div className={`hero-content-item hidden md:grid grid-cols-3 gap-4 pt-2 max-w-md ${align === 'center' ? 'mx-auto' : align === 'right' ? 'ml-auto' : ''}`}>
            <div className="border-l border-[#D4AF37]/30 pl-3">
              <div className="font-serif text-xl text-white">100%</div>
              <div className="text-[10px] uppercase tracking-[0.22em] text-white/55 mt-0.5">Doğal Ahşap</div>
            </div>
            <div className="border-l border-[#D4AF37]/30 pl-3">
              <div className="font-serif text-xl text-white">Özel</div>
              <div className="text-[10px] uppercase tracking-[0.22em] text-white/55 mt-0.5">Ölçü</div>
            </div>
            <div className="border-l border-[#D4AF37]/30 pl-3">
              <div className="font-serif text-xl text-white">∞</div>
              <div className="text-[10px] uppercase tracking-[0.22em] text-white/55 mt-0.5">El İşçiliği</div>
            </div>
          </div>

          {(banner.buttonText || banner.link || (banner.showSecondButton && banner.secondButtonText)) && (
            <div className={`hero-content-item flex flex-wrap items-center gap-1.5 sm:gap-3 pt-1 ${rowJustifyClass}`}>
              {(banner.buttonText || banner.link) && (
                <Link
                  to={banner.link || '/urunler'}
                  className={`pointer-events-auto ${theme.buttonClass}`}
                >
                  {banner.buttonText || 'Vitrini Keşfet'}
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="ml-1 h-3 w-3 sm:h-[18px] sm:w-[18px]"><path d="M5 12h14M12 5l7 7-7 7" /></svg>
                </Link>
              )}
              {banner.showSecondButton && banner.secondButtonText && (
                <Link
                  to={banner.secondButtonLink || '/iletisim'}
                  className={`pointer-events-auto hidden sm:inline-flex ${theme.secondaryButtonClass}`}
                >
                  {banner.secondButtonText}
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="ml-1 h-3 w-3 sm:h-[18px] sm:w-[18px]"><path d="M5 12h14M12 5l7 7-7 7" /></svg>
                </Link>
              )}
            </div>
          )}
        </div>

        <div className="hero-mosaic-media-grid relative w-full md:flex-1 md:w-[52%] h-[150px] sm:h-[200px] md:h-auto md:min-h-0 grid grid-cols-5 grid-rows-2 gap-2 sm:gap-2.5 md:gap-3 order-1 md:order-2 shrink-0">
          <div className="group relative col-span-3 row-span-2 overflow-hidden rounded-2xl border border-white/10 bg-stone-900 shadow-[0_20px_60px_rgba(0,0,0,0.45)]">
            {heroImage && (
              <HeroMotionImage
                imageUrl={heroImage}
                banner={banner}
                imageSizes={SPLIT_HERO_MEDIA_IMAGE_SIZES}
                alt={banner.title || 'Mozaik ana görsel'}
                className="absolute inset-0 h-full w-full object-cover transition-transform duration-[1400ms] ease-out group-hover:scale-[1.06]"
                isPriorityImage={isSliderActive === true}
              />
            )}
            {/* Inner border highlight */}
            <span aria-hidden className="pointer-events-none absolute inset-0 rounded-2xl ring-1 ring-inset ring-white/8" />
            {/* Number tag */}
            <div className="absolute left-3 top-3 sm:left-4 sm:top-4 flex items-center gap-2">
              <span className="font-serif text-2xl sm:text-3xl text-white/85 leading-none">01</span>
              <span className="h-[1px] w-8 bg-[#D4AF37]" aria-hidden />
            </div>
            <div className="pointer-events-none absolute inset-x-0 bottom-0 h-2/5 bg-gradient-to-t from-black/75 via-black/30 to-transparent" />
            <div className="absolute bottom-2 left-2 sm:bottom-3 sm:left-3 md:bottom-4 md:left-4 right-4">
              <span className="block text-[9px] sm:text-[10px] font-bold uppercase tracking-[0.28em] text-[#D4AF37]">Atölyemiz</span>
              <span className="mt-1 block font-serif text-base sm:text-lg md:text-xl text-white leading-tight">El Emeği</span>
            </div>
          </div>

          <div className="group relative col-span-2 row-span-1 overflow-hidden rounded-2xl border border-white/10 bg-stone-900 shadow-[0_12px_40px_rgba(0,0,0,0.4)]">
            {tileA && (
              <HeroMotionImage
                imageUrl={tileA}
                banner={banner}
                imageSizes={SPLIT_HERO_MEDIA_IMAGE_SIZES}
                alt=""
                className="absolute inset-0 h-full w-full object-cover transition-transform duration-[1400ms] ease-out group-hover:scale-[1.08]"
                isPriorityImage={false}
              />
            )}
            <span aria-hidden className="pointer-events-none absolute inset-0 rounded-2xl ring-1 ring-inset ring-white/8" />
            <div className="absolute left-2 top-2 sm:left-3 sm:top-3 flex items-center gap-1.5">
              <span className="font-serif text-base sm:text-lg text-white/85 leading-none">02</span>
              <span className="h-[1px] w-5 bg-[#D4AF37]" aria-hidden />
            </div>
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-br from-transparent via-transparent to-black/40" />
          </div>

          <div className="group relative col-span-2 row-span-1 overflow-hidden rounded-2xl border border-white/10 bg-stone-900 shadow-[0_12px_40px_rgba(0,0,0,0.4)]">
            {tileB && (
              <HeroMotionImage
                imageUrl={tileB}
                banner={banner}
                imageSizes={SPLIT_HERO_MEDIA_IMAGE_SIZES}
                alt=""
                className="absolute inset-0 h-full w-full object-cover transition-transform duration-[1400ms] ease-out group-hover:scale-[1.08]"
                isPriorityImage={false}
              />
            )}
            <span aria-hidden className="pointer-events-none absolute inset-0 rounded-2xl ring-1 ring-inset ring-white/8" />
            <div className="absolute left-2 top-2 sm:left-3 sm:top-3 flex items-center gap-1.5">
              <span className="font-serif text-base sm:text-lg text-white/85 leading-none">03</span>
              <span className="h-[1px] w-5 bg-[#D4AF37]" aria-hidden />
            </div>
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-tl from-[#D4AF37]/20 via-transparent to-black/35" />
          </div>
        </div>
      </div>
    </div>
  );
});

MosaicShowcaseBanner.displayName = 'MosaicShowcaseBanner';

export default MosaicShowcaseBanner;
