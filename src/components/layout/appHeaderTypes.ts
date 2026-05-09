export type BannerAnimationMode =
  | 'marquee'
  | 'marqueeReverse'
  | 'marqueeSingle'
  | 'marqueeSingleFast'
  | 'slider'
  | 'countdown';

export type TopBannerMessage = {
  text: string;
  position?: 'left' | 'center' | 'right';
  animationMode?: BannerAnimationMode;
  animationSpeed?: number;
  backgroundColor?: string;
  textColor?: string;
  fontSize?: number;
  countdownEndsAt?: string;
  borderBottomEnabled?: boolean;
  isSticky?: boolean;
  order?: number;
};

export type NavbarTheme = 'light' | 'dark' | 'footer';
