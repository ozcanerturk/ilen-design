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

// Masaustu alt navigasyon (kategori + ana linkler) satirinin ACIK yuksekligi.
// NavLinks scroll'da bu satiri 0'a indirir (collapse). useAppShellUi header
// yuksekligini olcerken collapse edilen kismi GERI EKLEYEREK --app-header-height'i
// her zaman TAM (acik) yukseklik olarak tutar; aksi halde scroll'dayken olculen
// kisa deger localStorage cache'ine yazilip sonraki yenilemede ilk paint'i
// 52px eksik baslatiyordu -> tum sayfalarda "icerik once yukarida, sonra asagi
// kayiyor" CLS'i. Iki dosya da AYNI sabiti kullanmali.
export const APP_HEADER_SUB_NAV_HEIGHT = 52;
