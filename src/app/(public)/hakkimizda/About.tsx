import React, { useState, useEffect } from 'react';
import {
  Leaf, Ruler, ShieldCheck, Award, Heart, Truck
} from '@/src/components/ui/InlineIcons';
import Seo from '@/src/components/Seo';
import { canonicalUrl } from '@/src/utils/seo';
import type { PublicAboutImage } from '@/src/services/publicContentQueries';
import { getAboutImages } from '@/src/app/_lib/productSnapshot';
import { ResponsivePicture } from '@/src/components/ui/ResponsivePicture';
import { fetchPriorityAttr } from '@/src/utils/fetchPriorityAttr';

const ABOUT_IMAGE_AUTOPLAY_MS = 7000;
const ABOUT_IMAGE_AUTOPLAY_RESUME_DELAY_MS = 20000;

// Ilk paint'te gercek about gorsellerini BUNDLE'a gomulu snapshot'tan SENKRON oku.
// Onceki kod aboutImages'i [] ile baslatip dinamik import().then() icinde
// localStorage cache okudugu icin ilk paint HER ZAMAN header fallback gorselini
// fallback'ini gosteriyor, sonra gercek atolye gorselini yukleyince "yanlis resim ->
// dogru resim" flash + layout shift olusuyordu. localStorage ilk ziyarette/temizlik
// sonrasi bos; bu yuzden cache yerine build'de bundle'a gomulen homepage-snapshot.json'i
// (getAboutImages) okuyoruz -> her ortamda dolu doner, ilk paint dogru gorsel.
const readInitialAboutImages = (): PublicAboutImage[] => {
  try {
    return getAboutImages() as PublicAboutImage[];
  } catch {
    return [];
  }
};

export default function About() {
  const [aboutImages, setAboutImages] = useState<PublicAboutImage[]>(readInitialAboutImages);
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const [isAutoplayPaused, setIsAutoplayPaused] = useState(false);
  const [autoplayPauseNonce, setAutoplayPauseNonce] = useState(0);

  const pauseAutoplayAfterInteraction = () => {
    setIsAutoplayPaused(true);
    setAutoplayPauseNonce((nonce) => nonce + 1);
  };

  useEffect(() => {
    let isMounted = true;

    // Ilk gorseller render() oncesi cache'ten senkron geldi (readInitialAboutImages).
    // Burada sadece guncel listeyi cekip varsa tazeleriz; cache zaten dolu oldugundan
    // ilk paint'te flash olmaz.
    import('@/src/services/publicContentQueries')
      .then(({ fetchPublicAboutImages }) =>
        fetchPublicAboutImages().then(images => {
          if (isMounted) {
            setAboutImages(images.filter(img => img.isActive));
          }
        })
      )
      .catch(err => console.error("Hakkımızda görselleri yüklenemedi:", err));

    return () => { isMounted = false; };
  }, []);

  useEffect(() => {
    if (aboutImages.length <= 1 || isAutoplayPaused) return;
    const interval = setInterval(() => {
      setCurrentImageIndex((prev) => (prev + 1) % aboutImages.length);
    }, ABOUT_IMAGE_AUTOPLAY_MS);
    return () => clearInterval(interval);
  }, [aboutImages.length, isAutoplayPaused]);

  useEffect(() => {
    if (!isAutoplayPaused) return;
    const resumeTimer = window.setTimeout(() => setIsAutoplayPaused(false), ABOUT_IMAGE_AUTOPLAY_RESUME_DELAY_MS);
    return () => window.clearTimeout(resumeTimer);
  }, [isAutoplayPaused, autoplayPauseNonce]);

  useEffect(() => {
    if (currentImageIndex >= aboutImages.length) {
      setCurrentImageIndex(0);
    }
  }, [aboutImages.length, currentImageIndex]);

  const seoDescription = 'İlen Design, el işçiliği ahşap saksı, bahçe çiti ve dış mekan tasarımlarında doğal malzeme, dayanıklılık ve özel ölçü üretimi bir araya getirir.';
  const seoCanonicalUrl = React.useMemo(() => canonicalUrl('/hakkimizda'), []);

  return (
    <div className="min-h-screen public-page-surface bg-stone-50 text-stone-900 transition-colors duration-300">
      <Seo
        title="Hakkımızda | İlen Design"
        description={seoDescription}
        canonical={seoCanonicalUrl}
        ogTitle="Hakkımızda | İlen Design"
        ogDescription={seoDescription}
        ogLocale="tr_TR"
        ogSiteName="İlen Design"
        ogUrl={seoCanonicalUrl}
      />

      {/* Hero Section — PublicPageHero ile AYNI sabit-boyut kalibi: yukseklik
          yalnizca .public-page-hero min-height'tan gelir (var-bagimsiz). Onceki
          pt-[calc(var(--app-header-height)+...)] padding'i, --app-header-height
          mount'ta birkac px guncellenince kutu boyunu -> object-cover dikey
          kesitini DEGISTIRIP gorseli "ziplatip odagini kaydiriyordu". Sabit
          min-height + justify-end ile boyut/odak hep ayni kalir. */}
       <section className="public-page-hero relative flex w-full flex-col justify-end overflow-hidden bg-[#0a261d] pb-3 pt-3 sm:pb-5 sm:pt-5 lg:pb-6 lg:pt-6 dark-theme-hero">
        <div className="absolute inset-0 w-full">
          <picture>
            <source type="image/avif" srcSet="/header-bg-1.avif" />
            <img
              src="/header-bg-1.webp"
              alt=""
              className="block h-full w-full min-w-full object-cover opacity-60"
              loading="eager"
              decoding="async"
              {...fetchPriorityAttr('high')}
            />
          </picture>
          <div className="absolute inset-0 bg-gradient-to-t from-[#0a261d] via-[#0a261d]/40 to-transparent"></div>
        </div>
        <div className="relative z-10 mx-auto max-w-4xl px-3 text-center sm:px-5 lg:px-8">
          <span className="mb-3 block text-[10px] font-bold uppercase tracking-[0.24em] text-white md:mb-4 md:text-xs">
            SİZDEN GELENLER
          </span>
          <h1 className="font-serif text-3xl font-normal text-[#D4AF37] md:text-4xl lg:text-5xl">
            Ahşaba Hayat Veren Tasarımlar
          </h1>
          <div className="mx-auto mt-6 mb-0 h-[1px] w-12 bg-[#D4AF37] md:mt-7 md:mb-0 md:w-16" />
        </div>
      </section>

      {/* Story Section */}
      <section className="about-story-section bg-stone-50 pt-3 pb-3 sm:pt-5 sm:pb-5 lg:pt-6 lg:pb-6 transition-colors duration-300">
        <div className="max-w-7xl mx-auto px-3 sm:px-5 lg:px-8 xl:px-0">
          <div className="grid grid-cols-1 gap-3 sm:gap-5 lg:grid-cols-12 lg:gap-8 lg:items-start">
            <div className="relative lg:col-span-5">
              <div className="about-image-frame relative z-10 mx-auto w-full rounded-[1.5rem] p-2 sm:max-w-[500px] sm:rounded-[2rem] sm:p-3">
              <div className="about-image-inner relative aspect-[3/4] overflow-hidden rounded-[1.1rem] bg-stone-100 ring-1 ring-stone-950/5 sm:aspect-[4/5] sm:rounded-[1.6rem] md:aspect-[3/4]">
                {aboutImages.length > 0 ? (
                aboutImages.map((img, index) => (
                  <ResponsivePicture
                    key={img.id}
                    src={img.imageUrl}
                    variants={img.imageVariants}
                    sizes="(max-width: 768px) 100vw, 50vw"
                    alt={img.alt || "Ahşap İşçiliği"}
                    className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-1000 ${
                      index === currentImageIndex ? 'opacity-100' : 'opacity-0'
                    }`}
                    style={{ zIndex: index === currentImageIndex ? 2 : 1 }}
                    aria-hidden={index !== currentImageIndex}
                  />
                ))
              ) : (
                <picture>
                  <source type="image/avif" srcSet="/header-bg-1.avif" />
                  <img
                    src="/header-bg-1.webp"
                    alt="Ahşap İşçiliği"
                    className="h-full w-full object-cover"
                  />
                </picture>
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-[#071611]/45 via-transparent to-transparent pointer-events-none"></div>
              </div>
            </div>

            {aboutImages.length > 1 && (
              <div className="relative z-10 mx-auto mt-4 flex max-w-full flex-wrap justify-center gap-2 sm:mt-5 sm:max-w-[500px] sm:gap-3">
                  {aboutImages.map((img, index) => (
                    <button
                      key={img.id}
                      type="button"
                      onClick={() => {
                        pauseAutoplayAfterInteraction();
                        setCurrentImageIndex(index);
                      }}
                      className={`h-14 w-20 shrink-0 cursor-pointer overflow-hidden rounded-xl border bg-white shadow-sm transition-all duration-300 sm:h-16 sm:w-20 ${
                        index === currentImageIndex
                          ? 'border-[#D4AF37] shadow-sm shadow-[#D4AF37]/20'
                          : 'border-stone-200 opacity-80 hover:border-[#D4AF37]/60 hover:opacity-100'
                      }`}
                      aria-label={`Hikaye görseli ${index + 1}`}
                    >
                      <ResponsivePicture
                        src={img.imageUrl}
                        variants={img.imageVariants}
                        sizes="(max-width: 768px) 80px, 80px"
                        alt=""
                        className="h-full w-full object-cover"
                      />
                    </button>
                  ))}
                </div>
            )}
            {/* Decorations */}
            <div className="absolute -bottom-8 left-8 h-24 w-36 rounded-full bg-[#D4AF37]/15 blur-2xl -z-10"></div>
            <div className="absolute top-1/4 -right-8 h-48 w-48 rounded-full bg-stone-950/5 blur-2xl -z-10"></div>

            </div>
          
          <div
            className="space-y-7 text-center sm:space-y-9 lg:col-span-6 lg:col-start-7 lg:text-left"
          >
            <div>
              <h2 className="home-section-heading mb-5 text-stone-950 md:mb-8">
                Mekanlarınıza <span className="font-normal">Doğal</span><br/>Bir Yaklaşım
              </h2>
              <div className="space-y-4 text-[15px] text-stone-600 leading-relaxed font-light sm:space-y-6 sm:text-base md:text-lg">
                <p>
                  <strong className="font-medium text-stone-950">İlen Design,</strong> doğal ahşap ürünleri modern tasarım anlayışıyla birleştirerek yaşam alanlarını güzelleştirmek amacıyla kurulmuştur. Doğanın bize sunduğu benzersiz dokuları, yılların getirdiği ustalık ve ahşaba olan tutkumuzla harmanlayarak her bir parçaya ruh katıyoruz.
                </p>
                <p>
                  Tüm ürünlerimiz yüksek kalite standartlarında, el işçiliği ile yavaş ve özenli bir şekilde üretilmektedir. Seri üretimin aksine, her bir ahşabın kendi karakterini ortaya çıkardığı, benzersiz ve sizin hikayenizi anlatan tasarımlara odaklanıyoruz.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-6 pt-7 border-t border-stone-200/60 sm:grid-cols-2 sm:gap-8 sm:pt-8">
              <div>
                <h4 className="font-serif text-lg text-stone-950 mb-2 flex items-center justify-center gap-2 sm:text-xl sm:mb-3 lg:justify-start">
                  <Leaf className="w-5 h-5 text-[#D4AF37]" />
                  Sürdürülebilir
                </h4>
                <p className="text-stone-500 font-light text-sm">Doğaya saygılı üretim süreçleri ve çevreye duyarlı, doğal ahşap materyaller.</p>
              </div>
              <div>
                <h4 className="font-serif text-lg text-stone-950 mb-2 flex items-center justify-center gap-2 sm:text-xl sm:mb-3 lg:justify-start">
                  <Award className="w-5 h-5 text-[#D4AF37]" />
                  Premium Kalite
                </h4>
                <p className="text-stone-500 font-light text-sm">Birinci sınıf ağaç seçimi ve uzun yıllar dayanacak ustalık eseri kusursuz işçilik.</p>
              </div>
              <div>
                <h4 className="font-serif text-lg text-stone-950 mb-2 flex items-center justify-center gap-2 sm:text-xl sm:mb-3 lg:justify-start">
                  <Ruler className="w-5 h-5 text-[#D4AF37]" />
                  Özel Ölçü
                </h4>
                <p className="text-stone-500 font-light text-sm">Mekanınızın ihtiyaçlarına göre özel olarak şekillendirilen, size özgü ölçü ve formlar.</p>
              </div>
              <div>
                <h4 className="font-serif text-lg text-stone-950 mb-2 flex items-center justify-center gap-2 sm:text-xl sm:mb-3 lg:justify-start">
                  <Heart className="w-5 h-5 text-[#D4AF37]" />
                  El Emeği
                </h4>
                <p className="text-stone-500 font-light text-sm">Her parçada hissedilen, tutkulu zanaatkârlar tarafından özenle işlenen sıcak detaylar.</p>
              </div>
            </div>
          </div>
        </div>
        </div>
      </section>

      {/* Values Section */}
      <section className="about-process-section bg-stone-950 text-white pt-3 pb-3 sm:pt-5 sm:pb-5 lg:pt-6 lg:pb-6 relative overflow-hidden">
        <div className="pointer-events-none absolute left-1/2 top-1/2 flex -translate-x-1/2 -translate-y-1/2 flex-col items-center gap-4 overflow-hidden font-serif text-[28vw] leading-[0.72] text-white/5 select-none sm:hidden">
          {'ZANAAT'.split('').map((letter, index) => (
            <span key={`${letter}-${index}`}>{letter}</span>
          ))}
        </div>
        <div className="pointer-events-none absolute inset-x-0 top-1/2 hidden -translate-y-1/2 overflow-hidden text-center font-serif text-[20vw] leading-none tracking-normal text-white/5 select-none sm:block">
          ZANAAT
        </div>
        
        <div className="max-w-7xl mx-auto px-3 sm:px-5 lg:px-8 xl:px-0 relative z-10">
          <div className="text-center mb-8 sm:mb-10 lg:mb-12">
            <span className="text-[#D4AF37] text-[11px] font-bold tracking-[0.24em] uppercase block mb-3 sm:text-sm sm:tracking-[0.3em] sm:mb-4">Değerlerimiz</span>
            <h2 className="home-section-heading text-white">Neden İlen Design?</h2>
          </div>

          <div className="grid grid-cols-1 gap-y-8 md:grid-cols-2 lg:grid-cols-3 md:gap-x-8 md:gap-y-12">
            {[
              {
                icon: ShieldCheck,
                title: "Maksimum Dayanıklılık",
                text: "Ürünlerimize 2 kat boya ve 1 kat koruyucu vernik uyguluyor, suya, neme ve tüm hava koşullarına karşı benzersiz bir kalkan oluşturuyoruz.",
              },
              {
                icon: Ruler,
                title: "Size Özel Tasarım",
                text: "Mekanınızın ruhuna ve ölçülerine en uygun olan tasarımları, hayalinizdeki formlarla, butik bir üretim anlayışıyla şekillendiriyoruz.",
              },
              {
                icon: Leaf,
                title: "Doğal Malzemeler",
                text: "Kullandığımız 2 cm kalınlığındaki ahşaplar özenle seçilmiş, çevreye duyarlı yaklaşımlarla ve sürdürülebilirlik ilkesiyle temin edilmiştir.",
              },
              {
                icon: Heart,
                title: "El İşçiliği Tutkusu",
                text: "Makineleşmeden ziyade insan emeğini ve zanaatini ön planda tutarak, her bir zerresinde ruhu olan, yıllandıkça güzelleşen eşyalar yaratıyoruz.",
              },
              {
                icon: Award,
                title: "Birinci Sınıf İzolasyon",
                text: "Özellikle bitki saksılarında, toprak ve neme karşı iç yüzeyde membran kullanarak ahşabın uzun yıllar ilk günkü formunu korumasını sağlıyoruz.",
              },
              {
                icon: Truck,
                title: "Türkiye'nin Her Yerine",
                text: "Sipariş üzerine büyük bir özenle planlanan ürünleriniz, ortalama 3 ila 7 iş günü içerisinde Türkiye'nin her yerine güvenle kargo edilir.",
              }
            ].map((value, idx) => (
              <div
                key={idx}
                className="group border-l hover:border-[#D4AF37] border-white/10 pl-5 py-1 transition-all duration-300 hover:translate-x-1 sm:pl-6 sm:py-2 sm:hover:translate-x-2"
              >
                <div className="flex items-center gap-3 mb-3 sm:gap-4 sm:mb-4">
                  <div className="w-10 h-10 shrink-0 bg-white/5 rounded-full flex items-center justify-center group-hover:bg-[#D4AF37]/10 transition-colors duration-300 sm:w-12 sm:h-12">
                    <value.icon className="w-5 h-5 text-[#D4AF37] sm:w-6 sm:h-6" />
                  </div>
                  <h3 className="font-serif text-lg leading-tight sm:text-xl">{value.title}</h3>
                </div>
                <p className="text-stone-400 font-light text-sm leading-relaxed">{value.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

    </div>
  );
}
