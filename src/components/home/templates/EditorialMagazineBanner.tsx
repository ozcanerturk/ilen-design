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

const EditorialMagazineBanner = React.memo(({
  banner,
  isSliderActive,
  sliderAnimationKey,
  theme,
  idx,
}: { banner: HeroBanner; theme: HeroBannerThemeTokens; idx: number } & SliderAnimationProps) => {
  const issueNumber = String((idx % 24) + 1).padStart(2, '0');
  const align = resolveAlign(banner);
  const vertical = resolveVertical(banner);
  const galleryImages = React.useMemo(
    () => [banner.imageUrl, ...(banner.gallery || [])].filter(Boolean) as string[],
    [banner.imageUrl, banner.gallery]
  );
  const heroImage = galleryImages[0];
  const accentImage = galleryImages[1];
  const rowJustifyClass =
    align === 'center' ? 'justify-center' : align === 'right' ? 'justify-end' : 'justify-start';

  return (
    <div className={`hero-template hero-template-editorial-magazine relative h-full w-full overflow-hidden ${theme.rootBgClass}`}>
      {/* Ambient gradients */}
      <div className="pointer-events-none absolute inset-0 z-0 bg-[radial-gradient(circle_at_10%_10%,rgba(212,175,55,0.10),transparent_55%),radial-gradient(circle_at_90%_90%,rgba(10,38,29,0.10),transparent_55%)]" />

      {/* Background issue number, Times serif, anchored right */}
      <div
        aria-hidden
        style={{ fontFamily: '"Times New Roman", Times, serif' }}
        className="editorial-bg-number pointer-events-none absolute right-0 top-1/2 z-0 hidden -translate-y-1/2 select-none whitespace-nowrap text-[#0a261d]/[0.06] md:flex flex-col items-center max-w-[45%] pr-2 lg:pr-6 pt-[0.35em]"
      >
        <span className="block font-bold tracking-[0.02em] text-[clamp(180px,22vw,360px)] leading-[1]">{issueNumber}</span>
        <span className="editorial-bg-issue block font-normal uppercase tracking-[0.5em] text-[clamp(22px,2.4vw,40px)] leading-none mt-2 lg:mt-4 self-center pl-[0.5em]">ISSUE</span>
      </div>

      {/* Decorative corner ornaments */}
      <span aria-hidden className="editorial-corner pointer-events-none absolute left-4 top-4 hidden h-10 w-10 border-l border-t border-[#D4AF37]/55 md:block lg:left-8 lg:top-8 lg:h-14 lg:w-14" />
      <span aria-hidden className="editorial-corner pointer-events-none absolute right-4 bottom-4 hidden h-10 w-10 border-r border-b border-[#D4AF37]/55 md:block lg:right-8 lg:bottom-8 lg:h-14 lg:w-14" />

      <div className="relative z-10 mx-auto flex h-full w-full max-w-7xl flex-col gap-1.5 px-3 py-2.5 sm:gap-3 sm:px-6 sm:py-5 md:flex-row md:items-stretch md:gap-6 md:py-8 lg:px-12">
        {/* Content */}
        <div
          key={`editorial-content-${sliderAnimationKey ?? banner.id}`}
          className={`${heroContentClass(isSliderActive)} relative order-2 flex min-h-0 w-full flex-1 flex-col gap-1.5 overflow-hidden sm:gap-2 md:order-1 md:w-[55%] md:flex-none md:gap-5 ${justifyClass[vertical]} ${textAlignClass[align]}`}
        >
          {/* Top meta row */}
          <div className={`hero-content-item hidden md:flex items-center gap-3 ${rowJustifyClass}`}>
            <span className="h-[1px] w-10 bg-[#D4AF37]" aria-hidden />
            <span className="editorial-meta text-[10px] font-bold uppercase tracking-[0.32em] text-[#D4AF37]">İlen Editorial</span>
          </div>

          {/* Issue line */}
          <div className={`hero-content-item flex max-w-full flex-wrap items-baseline gap-x-2 gap-y-1 sm:gap-x-3 ${rowJustifyClass}`}>
            <span className="editorial-no font-serif text-lg leading-none text-[#D4AF37] sm:text-3xl" style={{ fontFamily: '"Times New Roman", Times, serif' }}>№</span>
            <span className="editorial-number font-serif text-lg leading-none text-[#0a261d] sm:text-3xl" style={{ fontFamily: '"Times New Roman", Times, serif' }}>{issueNumber}</span>
            <span className="editorial-divider ml-1 hidden sm:inline-block h-[1px] w-10 sm:w-14 bg-[#0a261d]/30" aria-hidden />
            {banner.badge && (
              <span className={theme.badgeClass}>{banner.badge}</span>
            )}
          </div>

          {banner.title && (
            <h2 className={`hero-content-item max-w-full ${theme.titleClass}`} style={TITLE_STYLE}>
              {renderHighlightedTitle(banner.title, banner, theme.accentTextClass, 'last-line', '', 'text-[#0a261d]')}
            </h2>
          )}

          {/* Drop-cap subtitle - first letter styled like magazine */}
          {banner.subtitle && (
            <p className={`hero-content-item block max-w-xl overflow-hidden ${theme.subtitleClass}`}>
              {banner.subtitle}
            </p>
          )}

          {/* Chapter label */}
          <div className={`hero-content-item flex items-center gap-2 pt-0.5 sm:gap-3 sm:pt-1 ${rowJustifyClass}`}>
            <span className="editorial-chapter font-serif text-[9px] uppercase tracking-[0.24em] text-[#0a261d]/60 sm:text-[11px] sm:tracking-[0.32em]" style={{ fontFamily: '"Times New Roman", Times, serif' }}>
              Atölye Hikâyesi
            </span>
            <span className="editorial-divider h-[1px] flex-1 max-w-[60px] bg-[#0a261d]/30" aria-hidden />
          </div>

          {(banner.buttonText || banner.link || (banner.showSecondButton && banner.secondButtonText)) && (
            <div className={`hero-content-item flex flex-wrap items-center gap-1.5 sm:gap-3 ${rowJustifyClass}`}>
              {(banner.buttonText || banner.link) && (
                <Link
                  to={banner.link || '/urunler'}
                  className={`pointer-events-auto ${theme.buttonClass}`}
                >
                  {banner.buttonText || 'Koleksiyonu Oku'}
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

          {/* Bottom credits strip */}
          <div className={`hero-content-item hidden md:grid grid-cols-3 gap-4 pt-3 max-w-md ${align === 'center' ? 'mx-auto' : align === 'right' ? 'ml-auto' : ''}`}>
            <div className="editorial-stat border-l border-[#D4AF37]/40 pl-3">
              <div className="editorial-stat-num font-serif text-lg text-[#0a261d]" style={{ fontFamily: '"Times New Roman", Times, serif' }}>Özel</div>
              <div className="editorial-stat-label text-[10px] uppercase tracking-[0.22em] text-[#0a261d]/55 mt-0.5">Ölçü</div>
            </div>
            <div className="editorial-stat border-l border-[#D4AF37]/40 pl-3">
              <div className="editorial-stat-num font-serif text-lg text-[#0a261d]" style={{ fontFamily: '"Times New Roman", Times, serif' }}>Doğal Ahşap</div>
              <div className="editorial-stat-label text-[10px] uppercase tracking-[0.22em] text-[#0a261d]/55 mt-0.5">Malzeme</div>
            </div>
            <div className="editorial-stat border-l border-[#D4AF37]/40 pl-3">
              <div className="editorial-stat-num font-serif text-lg text-[#0a261d]" style={{ fontFamily: '"Times New Roman", Times, serif' }}>El</div>
              <div className="editorial-stat-label text-[10px] uppercase tracking-[0.22em] text-[#0a261d]/55 mt-0.5">İşçiliği</div>
            </div>
          </div>
        </div>

        {/* Image side */}
        <div className="relative order-1 h-[126px] w-full shrink-0 sm:h-[170px] md:order-2 md:h-auto md:min-h-0 md:w-[45%] md:flex-1">
          <div className="group relative h-full w-full overflow-hidden rounded-sm bg-[#0a261d]/10 shadow-[0_24px_60px_rgba(10,38,29,0.25)]">
            {heroImage && (
              <HeroMotionImage
                imageUrl={heroImage}
                banner={banner}
                imageSizes={SPLIT_HERO_MEDIA_IMAGE_SIZES}
                alt={banner.title || 'Editorial'}
                className="absolute inset-0 h-full w-full object-cover transition-transform duration-[1400ms] ease-out group-hover:scale-[1.06]"
                isPriorityImage={isSliderActive === true}
              />
            )}
            <span aria-hidden className="editorial-image-ring pointer-events-none absolute inset-0 rounded-sm ring-1 ring-inset ring-[#0a261d]/10" />

            {/* Top-left number tag inside image */}
            <div className="absolute left-2.5 top-2.5 flex items-center gap-2 sm:left-4 sm:top-4">
              <span className="font-serif text-xl leading-none text-white drop-shadow sm:text-3xl" style={{ fontFamily: '"Times New Roman", Times, serif' }}>01</span>
              <span className="h-[1px] w-6 bg-[#D4AF37] sm:w-8" aria-hidden />
            </div>

            {/* Image caption strip */}
            <div className="pointer-events-none absolute inset-x-0 bottom-0 h-2/5 bg-gradient-to-t from-black/65 via-black/20 to-transparent" />
            <div className="absolute bottom-2.5 left-2.5 right-2.5 sm:bottom-4 sm:left-4 sm:right-4">
              <span className="block text-[8px] font-bold uppercase tracking-[0.24em] text-[#D4AF37] sm:text-[10px] sm:tracking-[0.28em]">Koleksiyon</span>
              <span className="mt-0.5 block font-serif text-sm leading-tight text-white sm:mt-1 sm:text-lg" style={{ fontFamily: '"Times New Roman", Times, serif' }}>Doğanın İzi</span>
            </div>
          </div>

          {/* Accent thumbnail */}
          {accentImage && (
            <div className="editorial-accent-thumb absolute -bottom-3 -left-3 hidden h-20 w-20 overflow-hidden rounded-sm border-4 border-[#f7f3ea] shadow-2xl md:block lg:-bottom-5 lg:-left-5 lg:h-28 lg:w-28">
              <HeroMotionImage
                imageUrl={accentImage}
                banner={banner}
                imageSizes="112px"
                alt=""
                className="h-full w-full object-cover"
                isPriorityImage={false}
              />
            </div>
          )}

          {/* Vol stamp */}
          <div className="editorial-vol pointer-events-none absolute -top-2 right-2 hidden flex-col items-end gap-1 md:flex lg:-top-3 lg:right-4">
            <span className="font-serif text-[10px] uppercase tracking-[0.32em] text-[#0a261d]/65" style={{ fontFamily: '"Times New Roman", Times, serif' }}>Vol. 01</span>
            <span className="h-[2px] w-10 bg-[#D4AF37]" aria-hidden />
          </div>
        </div>
      </div>
    </div>
  );
});

EditorialMagazineBanner.displayName = 'EditorialMagazineBanner';

export default EditorialMagazineBanner;
