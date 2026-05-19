export type BannerAnimationMode =
  | 'marquee'
  | 'marqueeReverse'
  | 'marqueeSingle'
  | 'slider'
  | 'countdown';

export type TopBannerMessage = {
  text: string;
  position?: 'left' | 'center' | 'right';
  animationMode?: BannerAnimationMode;
  animationSpeed?: number;
  countdownEndsAt?: string;
  isSticky?: boolean;
  order?: number;
};

export type NavbarTheme = 'light' | 'dark' | 'footer';
