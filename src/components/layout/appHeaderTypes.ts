export type BannerAnimationMode =
  | 'marquee'
  | 'marqueeFast'
  | 'marqueeSlow'
  | 'marqueeReverse'
  | 'marqueeSingle'
  | 'marqueeSingleFast';

export type TopBannerMessage = {
  text: string;
  position?: 'left' | 'center' | 'right';
  animationMode?: BannerAnimationMode;
  animationSpeed?: number;
  isSticky?: boolean;
  order?: number;
};

export type NavbarTheme = 'light' | 'dark' | 'footer';

