import React, { Suspense } from 'react';
import type { HeroBanner } from '../admin/AdminHeroBanners';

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

// Suspense fallback: parent (HeroBannersSection) zaten computeHeroReservedHeight
// ile yukseklik ayirdigi icin burada sade bos bir kabuk yeterli — CLS riski yok.
function HeroBannerSkeleton() {
  return <div className="h-full w-full" aria-hidden="true" />;
}

let preloadPromise: Promise<unknown> | null = null;

// Ilk banner mount edildiginde template chunk'i preload tetiklensin ki
// LCP'yi etkilemeden lazy chunk parallel olarak inisin.
export const preloadHeroTemplateRuntime = () => {
  if (preloadPromise) return preloadPromise;
  preloadPromise = import('./heroTemplateRuntime');
  return preloadPromise;
};

const HeroBannerItem = React.memo(function HeroBannerItem(props: HeroBannerItemProps) {
  React.useEffect(() => {
    if (props.isFirst || props.idx === 0) {
      void preloadHeroTemplateRuntime();
    }
  }, [props.isFirst, props.idx]);

  return (
    <Suspense fallback={<HeroBannerSkeleton />}>
      <HeroTemplateSwitch {...props} />
    </Suspense>
  );
});

export default HeroBannerItem;
