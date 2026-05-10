import React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import Seo from '../components/Seo';
import {
  fetchPublicAboutImages,
  readCachedPublicAboutImages,
  type PublicAboutImage,
} from '../services/publicContentQueries';
import { buildImageSrcSet } from '../utils/imageVariants';
import { buildAboutPageSchema, canonicalUrl } from '../utils/seo';
import { readLocalStorage, writeJsonLocalStorageIfChanged } from '../utils/localStorage';

const DEFAULT_ABOUT_IMAGE: PublicAboutImage = {
  id: 'default-about-image',
  imageUrl: 'https://image-uploader.ilendesignn.workers.dev/bbb42237-d6c2-47b1-ba8b-d04ca7b4a174-whatsapp-image-2026-04-30-at-19-18-12-800w.webp',
  imageVariants: [
    {
      width: 400,
      url: 'https://image-uploader.ilendesignn.workers.dev/69c90030-037f-4738-a004-5bc5453f9bc4-whatsapp-image-2026-04-30-at-19-18-12-400w.webp',
    },
    {
      width: 800,
      url: 'https://image-uploader.ilendesignn.workers.dev/bbb42237-d6c2-47b1-ba8b-d04ca7b4a174-whatsapp-image-2026-04-30-at-19-18-12-800w.webp',
    },
    {
      width: 1200,
      url: 'https://image-uploader.ilendesignn.workers.dev/d9281616-b0d2-40aa-893a-bf3d430bb3e7-whatsapp-image-2026-04-30-at-19-18-12.webp',
    },
  ],
  alt: 'İlen Design ahşap saksılar',
  order: 0,
  isActive: true,
};

const ABOUT_IMAGE_SIZES = '(min-width: 1024px) 50vw, 100vw';
const ABOUT_IMAGES_CACHE_KEY = 'cachedAboutImages';
const ABOUT_IMAGES_CACHE_TTL_MS = 6 * 60 * 60 * 1000;

const getAboutImages = (items: PublicAboutImage[] | null | undefined) =>
  items && items.length > 0 ? items : [DEFAULT_ABOUT_IMAGE];

const readCachedAboutImages = () => {
  try {
    const cached = readLocalStorage(ABOUT_IMAGES_CACHE_KEY);
    if (!cached) return null;

    const parsed = JSON.parse(cached);
    if (!parsed || typeof parsed !== 'object' || !Array.isArray(parsed.items)) return null;

    const savedAt = typeof parsed.savedAt === 'number' ? parsed.savedAt : 0;
    if (Date.now() - savedAt > ABOUT_IMAGES_CACHE_TTL_MS) return null;

    return parsed.items.filter((item: unknown): item is PublicAboutImage => (
      !!item &&
      typeof item === 'object' &&
      typeof (item as PublicAboutImage).id === 'string' &&
      typeof (item as PublicAboutImage).imageUrl === 'string'
    ));
  } catch {
    return null;
  }
};

const preloadAboutImage = (image: PublicAboutImage | undefined) =>
  new Promise<void>((resolve) => {
    if (!image?.imageUrl || typeof window === 'undefined') {
      resolve();
      return;
    }

    const img = new Image();
    img.onload = () => resolve();
    img.onerror = () => resolve();
    img.src = image.imageUrl;
  });

function AboutImageGallery({ images }: { images: PublicAboutImage[] }) {
  const visibleImages = getAboutImages(images).slice(0, 5);
  const [activeIndex, setActiveIndex] = React.useState(0);
  const primaryImage = visibleImages[activeIndex] || visibleImages[0];
  const primarySrcSet = buildImageSrcSet(primaryImage.imageVariants);
  const hasMultipleImages = visibleImages.length > 1;

  React.useEffect(() => {
    setActiveIndex((currentIndex) => (
      currentIndex >= visibleImages.length ? Math.max(0, visibleImages.length - 1) : currentIndex
    ));
  }, [visibleImages.length]);

  const showPreviousImage = () => {
    setActiveIndex((currentIndex) => (
      currentIndex === 0 ? visibleImages.length - 1 : currentIndex - 1
    ));
  };

  const showNextImage = () => {
    setActiveIndex((currentIndex) => (
      currentIndex === visibleImages.length - 1 ? 0 : currentIndex + 1
    ));
  };

  if (visibleImages.length === 1) {
    return (
      <img
        src={primaryImage.imageUrl}
        srcSet={primarySrcSet}
        sizes={ABOUT_IMAGE_SIZES}
        width={800}
        height={1000}
        loading="eager"
        fetchPriority="high"
        decoding="async"
        alt={primaryImage.alt}
        className="relative aspect-[4/5] w-full rounded-2xl object-cover shadow-2xl"
      />
    );
  }

  return (
    <div className="relative aspect-[4/5] w-full overflow-hidden rounded-2xl bg-stone-100 shadow-2xl">
      <img
        key={primaryImage.id}
        src={primaryImage.imageUrl}
        srcSet={primarySrcSet}
        sizes={ABOUT_IMAGE_SIZES}
        width={800}
        height={1000}
        loading="eager"
        fetchPriority="high"
        decoding="async"
        alt={primaryImage.alt}
        className="absolute inset-0 h-full w-full object-cover"
      />

      {hasMultipleImages && (
        <>
          <button
            type="button"
            onClick={showPreviousImage}
            className="absolute left-3 top-1/2 inline-flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border border-white/45 bg-stone-950/45 text-white shadow-lg backdrop-blur-sm transition-colors hover:bg-stone-950/65 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4AF37]"
            aria-label="Önceki hakkımızda görseli"
          >
            <ChevronLeft className="h-5 w-5" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={showNextImage}
            className="absolute right-3 top-1/2 inline-flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border border-white/45 bg-stone-950/45 text-white shadow-lg backdrop-blur-sm transition-colors hover:bg-stone-950/65 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4AF37]"
            aria-label="Sonraki hakkımızda görseli"
          >
            <ChevronRight className="h-5 w-5" aria-hidden="true" />
          </button>
          <div className="absolute bottom-4 left-1/2 flex -translate-x-1/2 items-center gap-1.5 rounded-full bg-stone-950/45 px-3 py-1.5 backdrop-blur-sm">
            {visibleImages.map((image, index) => (
              <span
                key={image.id}
                className={`h-1.5 rounded-full transition-all ${index === activeIndex ? 'w-5 bg-[#D4AF37]' : 'w-1.5 bg-white/70'}`}
              />
            ))}
          </div>
        </>
      )}
    </div>
  );
}

export default function About() {
  const cachedAboutImages = readCachedPublicAboutImages() || readCachedAboutImages();
  const [aboutImages, setAboutImages] = React.useState<PublicAboutImage[]>(() => getAboutImages(cachedAboutImages));
  const seoDescription = 'ilen Design, el işçiliği ahşap saksı, bahçe çiti ve dış mekan tasarımlarında doğal malzeme, dayanıklılık ve özel ölçü üretimi bir araya getirir.';
  const seoCanonicalUrl = React.useMemo(() => canonicalUrl('/hakkimizda'), []);
  const primaryImageUrl = aboutImages[0]?.imageUrl || DEFAULT_ABOUT_IMAGE.imageUrl;
  const seoStructuredData = React.useMemo(
    () => buildAboutPageSchema('Hakkımızda | ilen Design', seoDescription, '/hakkimizda', primaryImageUrl),
    [primaryImageUrl, seoDescription]
  );

  React.useEffect(() => {
    let isMounted = true;

    fetchPublicAboutImages()
      .then(async (items) => {
        const nextImages = getAboutImages(items);
        writeJsonLocalStorageIfChanged(ABOUT_IMAGES_CACHE_KEY, {
          items: nextImages,
          savedAt: Date.now(),
        });
        await preloadAboutImage(nextImages[0]);
        if (isMounted) setAboutImages(nextImages);
      })
      .catch((err) => {
        console.warn('Hakkimizda gorselleri yuklenemedi:', err);
      });

    return () => {
      isMounted = false;
    };
  }, []);

  return (
    <div className="min-h-screen bg-stone-50 pt-[calc(var(--app-header-height,6rem)+1rem)] transition-colors duration-300">
      <Seo
        title="Hakkımızda | ilen Design"
        description={seoDescription}
        canonical={seoCanonicalUrl}
        ogTitle="Hakkımızda | ilen Design"
        ogDescription={seoDescription}
        ogLocale="tr_TR"
        ogSiteName="ilen Design"
        ogUrl={seoCanonicalUrl}
        structuredData={seoStructuredData}
      />
      <section className="overflow-hidden pb-6 pt-6 md:pb-12">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 xl:px-0">
          <div className="mb-10 text-center md:mb-16">
            <span className="mb-3 block font-sans text-[10px] font-normal uppercase tracking-[0.24em] text-[#D4AF37] md:text-xs">
              Kurumsal Özgeçmişimiz
            </span>
            <h1 className="font-sans text-3xl font-normal tracking-tight text-stone-950 md:text-5xl">
              Ahşaba Hayat Veren Tasarımlar
            </h1>
          </div>

          <div className="flex flex-col items-center gap-8 lg:flex-row lg:gap-16">
            <div className="w-full lg:w-1/2">
              <div className="relative">
                <div className="about-image-backdrop absolute -inset-4 -rotate-2 rounded-3xl bg-[#0a261d] opacity-10" />
                <div className="about-image-backdrop absolute -inset-4 rotate-2 rounded-3xl bg-[#D4AF37] opacity-20" />
                <AboutImageGallery images={aboutImages} />
              </div>
            </div>

            <div className="flex w-full flex-col justify-center lg:w-1/2">
              <h2 className="mb-8 font-sans text-2xl font-normal leading-tight tracking-tight text-stone-950 md:text-4xl">
                Mekanlarınıza Doğal Bir Yaklaşım
              </h2>

              <div className="space-y-6 font-sans text-lg leading-relaxed text-stone-600">
                <p>
                  <strong>ilen Design</strong>, doğal ahşap ürünleri modern tasarım anlayışıyla birleştirerek yaşam alanlarını güzelleştirmek amacıyla kurulmuştur. Tüm ürünlerimiz el işçiliği ile üretilmekte olup kalite ve dayanıklılık ön planda tutulmaktadır.
                </p>
                <p>
                  Kullandığımız lambiri çam başta olmak üzere, müşteri taleplerine göre farklı ağaç seçenekleriyle de üretim yapabilmekteyiz. Her projeye özel yaklaşarak müşterilerimizin ihtiyaçlarına en uygun çözümleri sunuyoruz. İç standart ölçülerde veya tamamen size özel üretimlerle hizmet veriyoruz.
                </p>
              </div>

              <div className="mt-6 grid grid-cols-1 gap-6 border-t border-stone-200 pt-6 md:mt-12 md:grid-cols-2 md:gap-8 md:pt-10">
                <div>
                  <h4 className="mb-4 font-sans text-2xl font-normal text-stone-950">Kalite ve Dayanıklılık</h4>
                  <ul className="list-disc space-y-2 pl-5 text-stone-600">
                    <li>2 kat boya uygulanır.</li>
                    <li>1 kat koruyucu vernik uygulanır.</li>
                    <li>Membran destekli yapı kullanılmaz.</li>
                    <li>Suya ve hava koşullarına dayanıklıdır.</li>
                  </ul>
                </div>
                <div>
                  <h4 className="mb-4 font-sans text-2xl font-normal text-stone-950">Teslimat ve Süreç</h4>
                  <ul className="list-disc space-y-2 pl-5 text-stone-600">
                    <li>Türkiye'nin her yerine kargo imkanı bulunmaktadır.</li>
                    <li>Sipariş üzerine üretim yapılır.</li>
                    <li>Ortalama teslim süresi 3 ila 7 iş günüdür.</li>
                  </ul>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
