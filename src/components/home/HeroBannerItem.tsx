import React, { Suspense } from 'react';
import type { HeroBanner } from '../admin/AdminHeroBanners';
import { resolveBannerTemplate, resolveBannerHeightValue } from './heroBannerThemes';

const HeroTemplateSwitch = React.lazy(() => import('./heroTemplateRuntime'));

interface SliderAnimationProps {
  isSliderActive?: boolean;
  sliderAnimationKey?: string | number;
  showSliderArrows?: boolean;
  showSliderDots?: boolean;
  shouldAnimateMedia?: boolean;
}

type HeroBannerItemProps = {
  banner: HeroBanner;
  isFirst: boolean;
  idx: number;
} & SliderAnimationProps;

// Suspense fallback dispatcher + template chunk inerken render edilir.
// Yer ayirmasi gerekir; aksi halde parent flex/slider wrapper'i height: 0
// gorur ve dispatcher mount edilince 0 -> 560px atlama CLS yaratir.
// Yukseklikler dispatcher heightClass'i ile birebir ayni (320/520/560).
function HeroBannerSkeleton({ banner }: { banner: HeroBanner }) {
  const isMobileOnly = banner.showOnlyOnMobile === true || banner.showOnlyOnMobile === 'true';
  const desktopHeightValue = resolveBannerHeightValue(banner.bannerHeight, 560) || '560px';
  const style: React.CSSProperties = isMobileOnly
    ? {}
    : ({ '--hero-desktop-height': desktopHeightValue } as React.CSSProperties);
  const heightClass = isMobileOnly
    ? 'h-[320px]'
    : 'h-[320px] md:h-[520px] lg:h-[var(--hero-desktop-height)]';
  return <div className={`${heightClass} w-full`} style={style} aria-hidden="true" />;
}

let dispatcherPromise: Promise<typeof import('./heroTemplateRuntime')> | null = null;

const loadDispatcher = () => {
  if (!dispatcherPromise) {
    dispatcherPromise = import('./heroTemplateRuntime');
  }
  return dispatcherPromise;
};

// Ilk banner mount edildiginde dispatcher chunk'ini preload tetiklensin ki
// LCP'yi etkilemeden lazy chunk parallel olarak inisin. Aktif banner'in
// template chunk'i da arka planda preload edilir.
export const preloadHeroTemplateRuntime = (banner?: HeroBanner) => {
  const dispatcher = loadDispatcher();
  if (banner) {
    dispatcher.then((mod) => {
      const template = resolveBannerTemplate(banner);
      mod.preloadHeroTemplate(template);
    }).catch(() => {});
  }
  return dispatcher;
};

const HeroBannerItem = React.memo(function HeroBannerItem(props: HeroBannerItemProps) {
  React.useEffect(() => {
    if (props.isFirst || props.idx === 0) {
      void preloadHeroTemplateRuntime(props.banner);
    }
  }, [props.isFirst, props.idx, props.banner]);

  return (
    <Suspense fallback={<HeroBannerSkeleton banner={props.banner} />}>
      <HeroTemplateSwitch {...props} />
    </Suspense>
  );
});

export default HeroBannerItem;
