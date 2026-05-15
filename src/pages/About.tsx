import React, { useState, useEffect, useMemo } from 'react';
import { 
  Leaf, Ruler, ShieldCheck, Award, Heart, Truck,
  Quote
} from 'lucide-react';
import Seo from '../components/Seo';
import { canonicalUrl, buildAboutPageSchema } from '../utils/seo';
import { fetchPublicAboutImages, readCachedPublicAboutImages, type PublicAboutImage } from '../services/publicContentQueries';
import { buildImageSrcSet, getSmallestImageVariantUrl, type ResponsiveImageVariant } from '../utils/imageVariants';

const getAboutImageAttrs = (
  url: string,
  variants: ResponsiveImageVariant[] | undefined,
  sizes: string
) => {
  const srcSet = buildImageSrcSet(variants);

  return {
    src: getSmallestImageVariantUrl(variants) || url,
    ...(srcSet ? { srcSet, sizes } : {}),
  };
};

export default function About() {
  const initialAboutImages = useMemo(() => readCachedPublicAboutImages(), []);
  const [aboutImages, setAboutImages] = useState<PublicAboutImage[]>(() => 
    (initialAboutImages ?? []).filter(img => img.isActive)
  );
  const [currentImageIndex, setCurrentImageIndex] = useState(0);

  useEffect(() => {
    let isMounted = true;
    fetchPublicAboutImages().then(images => {
      if (isMounted) {
        setAboutImages(images.filter(img => img.isActive));
      }
    }).catch(err => console.error("Hakkımızda görselleri yüklenemedi:", err));
    return () => { isMounted = false; };
  }, []);

  useEffect(() => {
    if (aboutImages.length <= 1) return;
    const interval = setInterval(() => {
      setCurrentImageIndex((prev) => (prev + 1) % aboutImages.length);
    }, 4000);
    return () => clearInterval(interval);
  }, [aboutImages.length]);

  useEffect(() => {
    if (currentImageIndex >= aboutImages.length) {
      setCurrentImageIndex(0);
    }
  }, [aboutImages.length, currentImageIndex]);

  const seoDescription = 'ilen Design, el işçiliği ahşap saksı, bahçe çiti ve dış mekan tasarımlarında doğal malzeme, dayanıklılık ve özel ölçü üretimi bir araya getirir.';
  const seoCanonicalUrl = React.useMemo(() => canonicalUrl('/hakkimizda'), []);
  const primaryImageUrl = aboutImages.length > 0 ? (getSmallestImageVariantUrl(aboutImages[0].imageVariants) || aboutImages[0].imageUrl) : 'https://images.unsplash.com/photo-1622383563227-04401ab4e5ea?auto=format&fit=crop&w=2000&q=80';
  const seoStructuredData = React.useMemo(
    () => buildAboutPageSchema('Hakkımızda | ilen Design', seoDescription, '/hakkimizda', primaryImageUrl),
    [primaryImageUrl, seoDescription]
  );

  return (
    <div className="min-h-screen public-page-surface bg-stone-50 text-stone-900 transition-colors duration-300">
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

      {/* Hero Section */}
       <section className="relative overflow-hidden bg-[#0a261d] pt-[calc(var(--app-header-height,6rem)+1.5rem)] pb-2 md:pb-4 lg:pb-6 dark-theme-hero">
        <div className="absolute inset-0">
          <img 
            src="/about_bg.webp" 
            alt="Hero Background" 
            className="w-full h-full object-cover opacity-60"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#0a261d] via-[#0a261d]/40 to-transparent"></div>
        </div>
        <div className="relative z-10 mx-auto max-w-4xl px-4 text-center sm:px-6 lg:px-8">
          <Quote className="mx-auto mb-3 h-6 w-6 text-[#D4AF37] md:mb-4 md:h-8 md:w-8" aria-hidden="true" />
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
      <section className="about-story-section bg-stone-50 pt-6 pb-10 md:pt-8 md:pb-16 transition-colors duration-300">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-8 items-center">
            <div className="relative lg:col-span-5">
              <div className="about-image-frame relative z-10 mx-auto max-w-[420px] rounded-3xl border border-[#D4AF37]/25 bg-white p-2.5 shadow-[0_20px_52px_rgba(10,38,29,0.16)] sm:max-w-[500px] sm:rounded-[2rem] sm:p-3 md:shadow-[0_28px_70px_rgba(10,38,29,0.18)]">
              <div className="absolute -left-3 -top-3 h-20 w-20 rounded-full border border-[#D4AF37]/30 sm:-left-5 sm:-top-5 sm:h-28 sm:w-28" aria-hidden="true" />
              <div className="absolute -bottom-3 -right-3 h-24 w-24 rounded-3xl bg-[#0a261d]/10 sm:-bottom-4 sm:-right-4 sm:h-32 sm:w-32" aria-hidden="true" />
              <div className="about-image-inner relative aspect-[4/5] overflow-hidden rounded-2xl bg-stone-100 sm:rounded-[1.5rem] md:aspect-[3/4]">
                {aboutImages.length > 0 ? (
                aboutImages.map((img, index) => (
                  <img
                    key={img.id}
                    {...getAboutImageAttrs(img.imageUrl, img.imageVariants, "(max-width: 768px) 100vw, 50vw")}
                    alt={img.alt || "Ahşap İşçiliği"}
                    className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-1000 ${
                      index === currentImageIndex ? 'opacity-100' : 'opacity-0'
                    }`}
                    style={{ zIndex: index === currentImageIndex ? 2 : 1 }}
                    aria-hidden={index !== currentImageIndex}
                  />
                ))
              ) : (
                <img
                  src="https://images.unsplash.com/photo-1540638349517-3bfcecb482ab?auto=format&fit=crop&w=1000&q=80"
                  alt="Ahşap İşçiliği"
                  className="w-full h-full object-cover"
                />
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-[#071611]/45 via-transparent to-transparent pointer-events-none"></div>
              <div className="absolute left-3 top-3 z-20 rounded-full border border-white/30 bg-white/85 px-3 py-1.5 text-[9px] font-bold uppercase tracking-[0.18em] text-[#0a261d] shadow-lg shadow-stone-950/10 backdrop-blur sm:left-4 sm:top-4 sm:px-4 sm:py-2 sm:text-[10px] sm:tracking-[0.2em]">
                Hikayemiz
              </div>
              <div className="absolute bottom-4 right-4 z-20 hidden min-w-[150px] overflow-hidden rounded-2xl border border-[#D4AF37]/35 bg-[#081d16]/90 px-5 py-4 text-left shadow-2xl shadow-black/35 backdrop-blur-md md:block">
                <span className="block font-serif text-4xl leading-none text-[#D4AF37]">5+</span>
                <span className="mt-2 block text-[10px] font-bold uppercase leading-4 tracking-[0.22em] text-stone-100">Yıllık<br/>Zanaat</span>
              </div>
              </div>
            </div>

            {aboutImages.length > 1 && (
              <div className="relative z-10 mx-auto mt-5 grid max-w-[500px] grid-cols-4 gap-2 sm:flex sm:flex-wrap sm:justify-center sm:gap-3">
                  {aboutImages.map((img, index) => (
                    <button
                      key={img.id}
                      type="button"
                      onClick={() => setCurrentImageIndex(index)}
                      className={`aspect-[5/4] min-w-0 cursor-pointer overflow-hidden rounded-xl border bg-white shadow-sm transition-all duration-300 sm:h-16 sm:w-20 sm:shrink-0 ${
                        index === currentImageIndex
                          ? 'border-[#D4AF37] shadow-sm shadow-[#D4AF37]/20'
                          : 'border-stone-200 opacity-80 hover:border-[#D4AF37]/60 hover:opacity-100'
                      }`}
                      aria-label={`Hikaye görseli ${index + 1}`}
                    >
                      <img
                        {...getAboutImageAttrs(img.imageUrl, img.imageVariants, "(max-width: 768px) 30vw, 160px")}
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
            className="lg:col-span-6 lg:col-start-7 space-y-8 sm:space-y-10"
          >
            <div>
              <div className="flex items-center gap-3 mb-4 sm:gap-4 sm:mb-6">
                <div className="h-px bg-[#D4AF37] w-9 sm:w-12"></div>
                <span className="text-[#D4AF37] text-[11px] font-bold tracking-[0.18em] uppercase sm:text-xs sm:tracking-[0.2em]">Hikayemiz</span>
              </div>
              <h2 className="font-serif text-3xl text-stone-950 mb-5 leading-[1.12] sm:text-4xl md:text-5xl md:mb-8">
                Mekanlarınıza <span className="font-normal">Doğal</span><br/>Bir Yaklaşım
              </h2>
              <div className="space-y-4 text-base text-stone-600 leading-relaxed font-light sm:space-y-6 sm:text-lg">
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
                <h4 className="font-serif text-lg text-stone-950 mb-2 flex items-center gap-2 sm:text-xl sm:mb-3">
                  <Leaf className="w-5 h-5 text-[#D4AF37]" />
                  Sürdürülebilir
                </h4>
                <p className="text-stone-500 font-light text-sm">Doğaya saygılı üretim süreçleri ve çevreye duyarlı, doğal ahşap materyaller.</p>
              </div>
              <div>
                <h4 className="font-serif text-lg text-stone-950 mb-2 flex items-center gap-2 sm:text-xl sm:mb-3">
                  <Award className="w-5 h-5 text-[#D4AF37]" />
                  Premium Kalite
                </h4>
                <p className="text-stone-500 font-light text-sm">Birinci sınıf ağaç seçimi ve uzun yıllar dayanacak ustalık eseri kusursuz işçilik.</p>
              </div>
            </div>
          </div>
        </div>
        </div>
      </section>

      {/* Values Section */}
      <div className="bg-stone-950 text-white py-10 md:py-16 relative overflow-hidden">
        <div className="pointer-events-none absolute inset-x-0 top-1/2 -translate-y-1/2 overflow-hidden text-center font-serif text-[27vw] leading-none tracking-normal text-white/5 select-none sm:text-[20vw]">
          ZANAAT
        </div>
        
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <div className="text-center mb-10 md:mb-20">
            <span className="text-[#D4AF37] text-[11px] font-bold tracking-[0.24em] uppercase block mb-3 sm:text-sm sm:tracking-[0.3em] sm:mb-4">Değerlerimiz</span>
            <h2 className="font-serif text-3xl leading-tight text-white sm:text-4xl md:text-5xl lg:text-6xl">Neden İlen Design?</h2>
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
      </div>

    </div>
  );
}

