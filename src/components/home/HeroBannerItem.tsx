import React from 'react';
import type { HeroBanner } from '../admin/AdminHeroBanners';
import HeroTemplateSwitch from './heroTemplateRuntime';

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

const HeroBannerItem = React.memo(function HeroBannerItem(props: HeroBannerItemProps) {
  return <HeroTemplateSwitch {...props} />;
});

export default HeroBannerItem;
