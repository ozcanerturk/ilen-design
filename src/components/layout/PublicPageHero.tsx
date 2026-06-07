import { fetchPriorityAttr } from '../../utils/fetchPriorityAttr';

type PublicPageHeroProps = {
  eyebrow: string;
  title: string;
  imageBase: string;
};

export function PublicPageHero({ eyebrow, title, imageBase }: PublicPageHeroProps) {
  // Yukseklik SADECE var-bagimsiz min-height'tan gelir (index.css). Onceki
  // pt-[calc(var(--app-header-height)+...)] padding'i kaldirildi: o padding
  // kutuyu sabit header yuksekligine gore buyutuyordu, --app-header-height
  // mount'ta birkac px guncellenince kutu boyu -> object-cover dikey kesiti
  // DEGISIP gorsel "zipliyor, odak kayiyor"du. Artik kutu boyu sabit; icerik
  // justify-end ile altta, min-height header'i her zaman temizledigi icin
  // baslik sabit header'in altinda kalir.
  return (
    <section className="public-page-hero relative flex w-full flex-col justify-end overflow-hidden bg-[#0a261d] pb-3 pt-3 sm:pb-5 sm:pt-5 lg:pb-6 lg:pt-6 dark-theme-hero">
      <div className="absolute inset-0 w-full">
        <picture>
          <source type="image/avif" srcSet={`${imageBase}.avif`} />
          <img
            src={`${imageBase}.webp`}
            alt=""
            className="block h-full w-full min-w-full object-cover opacity-60"
            loading="eager"
            decoding="async"
            {...fetchPriorityAttr('high')}
          />
        </picture>
        <div className="absolute inset-0 bg-gradient-to-t from-[#0a261d] via-[#0a261d]/40 to-transparent" />
      </div>
      <div className="relative z-10 mx-auto max-w-4xl px-3 text-center sm:px-5 lg:px-8">
        <span className="mb-3 block text-[10px] font-bold uppercase tracking-[0.24em] text-white md:mb-4 md:text-xs">
          {eyebrow}
        </span>
        <h1 className="font-serif text-3xl font-normal text-[#D4AF37] md:text-4xl lg:text-5xl">
          {title}
        </h1>
        <div className="mx-auto mt-6 mb-0 h-[1px] w-12 bg-[#D4AF37] md:mt-7 md:mb-0 md:w-16" />
      </div>
    </section>
  );
}
