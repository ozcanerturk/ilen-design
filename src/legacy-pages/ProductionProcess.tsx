import React, { useEffect, useMemo, useState } from 'react';
import Seo from '../components/Seo';
import LiteYouTube from '../components/LiteYouTube';
import { PublicPageHero } from '../components/layout/PublicPageHero';
import { canonicalUrl } from '../utils/seo';
import { extractYoutubeId } from '../utils/youtube';
import {
  buildImageSrcSet,
  getSmallestImageVariantUrl,
  type ResponsiveImageVariant,
} from '../utils/imageVariants';
import type {
  PublicProductionProcessImage,
  PublicProductionProcessSettings,
} from '../services/publicContentQueries';

const DEFAULT_INTRO =
  'Her parçayı kendi atölyemizde, deneyimli zanaatkarlarımızla el işçiliğiyle üretiyoruz. Doğru ahşabı seçmekten son kat verniği geçirmeye kadar üretim sürecimizin her aşamasına yakından bakın.';

const getImageAttrs = (
  url: string,
  variants: ResponsiveImageVariant[] | undefined,
  sizes: string,
) => {
  const srcSet = buildImageSrcSet(variants);

  return {
    src: getSmallestImageVariantUrl(variants) || url,
    ...(srcSet ? { srcSet, sizes } : {}),
  };
};

export default function ProductionProcess() {
  const [images, setImages] = useState<PublicProductionProcessImage[]>([]);
  const [settings, setSettings] = useState<PublicProductionProcessSettings>({
    youtubeUrl: '',
    videoTitle: '',
    intro: '',
  });
  const [loading, setLoading] = useState(true);
  const [activeIndex, setActiveIndex] = useState<number | null>(null);

  useEffect(() => {
    let isMounted = true;

    import('../services/publicContentQueries')
      .then(({ fetchPublicProductionProcessImages, fetchPublicProductionProcessSettings, readCachedPublicProductionProcessImages }) => {
        const cached = readCachedPublicProductionProcessImages();
        if (isMounted && cached) {
          setImages(cached);
          setLoading(false);
        }

        return Promise.all([
          fetchPublicProductionProcessImages().catch(() => [] as PublicProductionProcessImage[]),
          fetchPublicProductionProcessSettings().catch(() => ({ youtubeUrl: '', videoTitle: '', intro: '' })),
        ]).then(([nextImages, nextSettings]) => {
          if (!isMounted) return;
          setImages(nextImages);
          setSettings(nextSettings);
        });
      })
      .catch((err) => console.error('Uretim sureci icerigi yuklenemedi:', err))
      .finally(() => {
        if (isMounted) setLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, []);

  const youtubeId = useMemo(() => extractYoutubeId(settings.youtubeUrl), [settings.youtubeUrl]);
  const introText = settings.intro?.trim() || DEFAULT_INTRO;
  const seoDescription =
    'İlen Design atolyesinde el iscligiyle uretilen ahsap saksi ve bahce citi tasarimlarinin uretim surecini, atolye fotograflari ve videosuyla yakindan kesfedin.';
  const seoCanonicalUrl = useMemo(() => canonicalUrl('/uretim-surecimiz'), []);

  const closeLightbox = React.useCallback(() => setActiveIndex(null), []);

  useEffect(() => {
    if (activeIndex === null) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') closeLightbox();
      if (event.key === 'ArrowLeft') setActiveIndex((idx) => (idx === null ? null : (idx - 1 + images.length) % images.length));
      if (event.key === 'ArrowRight') setActiveIndex((idx) => (idx === null ? null : (idx + 1) % images.length));
    };
    window.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [activeIndex, images.length, closeLightbox]);

  return (
    <div className="min-h-screen public-page-surface bg-stone-50 text-stone-900 transition-colors duration-300">
      <Seo
        title="Üretim Sürecimiz | İlen Design"
        description={seoDescription}
        canonical={seoCanonicalUrl}
        ogTitle="Üretim Sürecimiz | İlen Design"
        ogDescription={seoDescription}
        ogLocale="tr_TR"
        ogSiteName="İlen Design"
        ogUrl={seoCanonicalUrl}
      />

      <PublicPageHero eyebrow="ATÖLYEDEN KARELER" title="Üretim Sürecimiz" imageBase="/about_bg" />

      <section className="bg-stone-50 pt-3 pb-3 sm:pt-5 sm:pb-5 lg:pt-6 lg:pb-6">
        <div className="mx-auto max-w-4xl px-3 text-center sm:px-5 lg:px-8">
          <p className="whitespace-pre-line text-[15px] leading-relaxed font-light text-stone-600 sm:text-base md:text-lg">
            {introText}
          </p>
        </div>
      </section>

      {youtubeId && (
        <section className="bg-stone-50 pt-2 pb-3 sm:pt-3 sm:pb-5 lg:pt-4 lg:pb-6">
          <div className="mx-auto max-w-5xl px-3 sm:px-5 lg:px-8">
            <div className="mb-4 text-center sm:mb-6">
              <span className="mb-2 block text-[11px] font-bold uppercase tracking-[0.24em] text-[#D4AF37] sm:text-xs">
                Atölye Videosu
              </span>
              <h2 className="font-serif text-2xl font-normal text-stone-950 sm:text-3xl lg:text-4xl">
                {settings.videoTitle?.trim() || 'Sürecimize Bir Bakış'}
              </h2>
            </div>
            <div className="relative aspect-video w-full overflow-hidden rounded-2xl border border-stone-200/60 bg-stone-900 shadow-lg shadow-stone-900/10">
              <LiteYouTube
                videoId={youtubeId}
                title={settings.videoTitle?.trim() || 'İlen Design Üretim Süreci'}
                playButtonVariant="youtube"
                thumbnailQuality="maxres"
                className="w-full h-full"
              />
            </div>
          </div>
        </section>
      )}

      <section className="bg-stone-50 pt-3 pb-6 sm:pt-5 sm:pb-10 lg:pt-6 lg:pb-14">
        <div className="mx-auto max-w-7xl px-3 sm:px-5 lg:px-8 xl:px-0">
          {loading ? (
            <div className="py-12 text-center text-stone-400">Yükleniyor...</div>
          ) : images.length === 0 ? (
            <div className="py-12 text-center text-stone-400">Henüz atölye fotoğrafı eklenmemiş.</div>
          ) : (
            <div className="grid grid-cols-2 gap-2 sm:gap-4 md:grid-cols-3 lg:grid-cols-4 lg:gap-5">
              {images.map((image, index) => (
                <button
                  key={image.id}
                  type="button"
                  onClick={() => setActiveIndex(index)}
                  className="group relative aspect-[4/5] overflow-hidden rounded-xl border border-stone-200/60 bg-stone-100 shadow-sm transition-all duration-300 hover:-translate-y-0.5 hover:border-[#D4AF37]/60 hover:shadow-lg"
                  aria-label={image.caption || image.alt || `Atölye fotoğrafı ${index + 1}`}
                >
                  <img
                    {...getImageAttrs(image.imageUrl, image.imageVariants, '(max-width: 640px) 50vw, (max-width: 1023px) 33vw, 25vw')}
                    alt={image.alt || `Atölye fotoğrafı ${index + 1}`}
                    loading={index < 4 ? 'eager' : 'lazy'}
                    decoding="async"
                    className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
                  />
                  {image.caption && (
                    <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/75 via-black/20 to-transparent p-2.5 text-left sm:p-3">
                      <p className="line-clamp-2 text-[11px] font-medium leading-snug text-white sm:text-xs">
                        {image.caption}
                      </p>
                    </div>
                  )}
                </button>
              ))}
            </div>
          )}
        </div>
      </section>

      {activeIndex !== null && images[activeIndex] && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Atölye fotoğrafı görüntüleyici"
          className="fixed inset-0 z-[100] flex cursor-zoom-out items-center justify-center bg-black/95 p-3 sm:p-6"
          onClick={closeLightbox}
        >
          <div className="relative max-h-full max-w-5xl" onClick={(event) => event.stopPropagation()}>
            <img
              {...getImageAttrs(images[activeIndex].imageUrl, images[activeIndex].imageVariants, '(max-width: 1023px) 100vw, 900px')}
              alt={images[activeIndex].alt || ''}
              className="block max-h-[88vh] w-auto max-w-full object-contain"
            />
            {images[activeIndex].caption && (
              <p className="mt-3 text-center text-sm font-light text-stone-300">{images[activeIndex].caption}</p>
            )}

            <button
              type="button"
              onClick={closeLightbox}
              aria-label="Görseli kapat"
              className="absolute -top-2 right-0 flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-white/15 bg-black/50 text-white backdrop-blur-sm transition-colors hover:bg-black/80 sm:-top-12"
            >
              <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>

            {images.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={(event) => {
                    event.stopPropagation();
                    setActiveIndex((idx) => (idx === null ? null : (idx - 1 + images.length) % images.length));
                  }}
                  aria-label="Önceki görsel"
                  className="absolute left-2 top-1/2 flex h-10 w-10 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full border border-white/10 bg-black/50 text-white backdrop-blur-sm transition-colors hover:bg-black/80 sm:-left-12 sm:h-11 sm:w-11"
                >
                  <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 19l-7-7 7-7" />
                  </svg>
                </button>
                <button
                  type="button"
                  onClick={(event) => {
                    event.stopPropagation();
                    setActiveIndex((idx) => (idx === null ? null : (idx + 1) % images.length));
                  }}
                  aria-label="Sonraki görsel"
                  className="absolute right-2 top-1/2 flex h-10 w-10 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full border border-white/10 bg-black/50 text-white backdrop-blur-sm transition-colors hover:bg-black/80 sm:-right-12 sm:h-11 sm:w-11"
                >
                  <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5l7 7-7 7" />
                  </svg>
                </button>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
