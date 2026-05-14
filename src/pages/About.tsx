import React, { useState, useEffect, useMemo } from 'react';
import { 
  Leaf, Ruler, ShieldCheck, Award, Heart, Truck,
  TreePine, Hammer, PaintBucket, PackageCheck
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
  const firstAboutImage = aboutImages[0];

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
          <div>
            <Leaf className="mx-auto mb-3 h-6 w-6 text-[#D4AF37] md:mb-4 md:h-8 md:w-8" aria-hidden="true" />
            <span className="mb-3 block text-[10px] font-bold uppercase tracking-[0.24em] text-white md:mb-4 md:text-xs">
              KURUMSAL ÖZGEÇMİŞİMİZ
            </span>
            <h1 className="font-serif text-3xl font-normal text-[#D4AF37] md:text-4xl lg:text-5xl">
              Ahşaba Hayat Veren Tasarımlar<br />
              <span className="text-[#D4AF37] font-serif"></span>
            </h1>
            <div className="mx-auto mt-6 mb-0 h-[1px] w-12 bg-[#D4AF37] md:mt-7 md:mb-0 md:w-16" />
          </div>
        </div>
      </section>

      {/* Story Section */}
      <section className="about-story-section bg-stone-50 pt-4 pb-12 md:pt-6 md:pb-16 transition-colors duration-300">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-16 lg:gap-8 items-center">
          <div
            className="relative lg:col-span-5"
          >
            <div className="about-image-frame relative z-10 mx-auto max-w-[500px] rounded-[2rem] border border-[#D4AF37]/25 bg-white p-3 shadow-[0_28px_70px_rgba(10,38,29,0.18)]">
              <div className="absolute -left-5 -top-5 h-28 w-28 rounded-full border border-[#D4AF37]/30" aria-hidden="true" />
              <div className="absolute -bottom-4 -right-4 h-32 w-32 rounded-3xl bg-[#0a261d]/10" aria-hidden="true" />
              <div className="about-image-inner relative aspect-[4/5] overflow-hidden rounded-[1.5rem] bg-stone-100 md:aspect-[3/4]">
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
              <div className="absolute left-4 top-4 z-20 rounded-full border border-white/30 bg-white/85 px-4 py-2 text-[10px] font-bold uppercase tracking-[0.2em] text-[#0a261d] shadow-lg shadow-stone-950/10 backdrop-blur">
                Hikayemiz
              </div>
              <div className="absolute bottom-4 right-4 z-20 hidden min-w-[150px] overflow-hidden rounded-2xl border border-[#D4AF37]/35 bg-[#081d16]/90 px-5 py-4 text-left shadow-2xl shadow-black/35 backdrop-blur-md md:block">
                <span className="block font-serif text-4xl leading-none text-[#D4AF37]">5+</span>
                <span className="mt-2 block text-[10px] font-bold uppercase leading-4 tracking-[0.22em] text-stone-100">Yıllık<br/>Zanaat</span>
              </div>
              </div>
              {aboutImages.length > 1 && (
                <div className="relative z-10 mt-3 flex gap-2 overflow-x-auto pb-1">
                  {aboutImages.map((img, index) => (
                    <button
                      key={img.id}
                      type="button"
                      onClick={() => setCurrentImageIndex(index)}
                      className={`h-16 w-20 shrink-0 cursor-pointer overflow-hidden rounded-xl border transition-all duration-300 ${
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
            </div>
            {/* Decorations */}
            <div className="absolute -bottom-8 left-8 h-24 w-36 rounded-full bg-[#D4AF37]/15 blur-2xl -z-10"></div>
            <div className="absolute top-1/4 -right-8 h-48 w-48 rounded-full bg-stone-950/5 blur-2xl -z-10"></div>

          </div>
          
          <div
            className="lg:col-span-6 lg:col-start-7 space-y-10"
          >
            <div>
              <div className="flex items-center gap-4 mb-6">
                <div className="h-px bg-[#D4AF37] w-12"></div>
                <span className="text-[#D4AF37] text-xs font-bold tracking-[0.2em] uppercase">Hikayemiz</span>
              </div>
              <h2 className="font-serif text-4xl md:text-5xl text-stone-950 mb-8 leading-tight">
                Mekanlarınıza <span className="font-normal">Doğal</span><br/>Bir Yaklaşım
              </h2>
              <div className="space-y-6 text-stone-600 leading-relaxed font-light text-lg">
                <p>
                  <strong className="font-medium text-stone-950">İlen Design,</strong> doğal ahşap ürünleri modern tasarım anlayışıyla birleştirerek yaşam alanlarını güzelleştirmek amacıyla kurulmuştur. Doğanın bize sunduğu benzersiz dokuları, yılların getirdiği ustalık ve ahşaba olan tutkumuzla harmanlayarak her bir parçaya ruh katıyoruz.
                </p>
                <p>
                  Tüm ürünlerimiz yüksek kalite standartlarında, el işçiliği ile yavaş ve özenli bir şekilde üretilmektedir. Seri üretimin aksine, her bir ahşabın kendi karakterini ortaya çıkardığı, benzersiz ve sizin hikayenizi anlatan tasarımlara odaklanıyoruz.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-8 pt-8 border-t border-stone-200/60">
              <div>
                <h4 className="font-serif text-xl text-stone-950 mb-3 flex items-center gap-2">
                  <Leaf className="w-5 h-5 text-[#D4AF37]" />
                  Sürdürülebilir
                </h4>
                <p className="text-stone-500 font-light text-sm">Doğaya saygılı üretim süreçleri ve çevreye duyarlı, doğal ahşap materyaller.</p>
              </div>
              <div>
                <h4 className="font-serif text-xl text-stone-950 mb-3 flex items-center gap-2">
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

      {/* Process Section - Ahşabın Yolculuğu */}
      <section className="about-process-section bg-white py-12 md:py-20 border-y border-stone-100 overflow-hidden relative transition-colors duration-300">
        <div className="absolute top-0 left-0 w-full h-full bg-[radial-gradient(ellipse_at_top_right,rgba(212,175,55,0.03),transparent_50%)] pointer-events-none"></div>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-20">
            <span className="text-[#D4AF37] text-sm font-bold tracking-[0.3em] uppercase block mb-4">Üretim Sürecimiz</span>
            <h2 className="font-serif text-4xl md:text-5xl text-stone-950">Ahşabın Yolculuğu</h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-8 md:gap-4 relative">
            {/* Connecting Line */}
            <div className="hidden md:block absolute top-12 left-[12.5%] right-[12.5%] w-3/4 h-[2px] bg-gradient-to-r from-transparent via-[#D4AF37]/30 to-transparent z-0"></div>

            {[
              { icon: TreePine, title: "Ağaç Seçimi", desc: "Dayanıklı ve projeye en uygun, karakteristik ağaçlar özenle seçilir." },
              { icon: Hammer, title: "El İşçiliği", desc: "Ustalarımız ahşabı standart veya size özel ölçülere göre şekillendirir." },
              { icon: PaintBucket, title: "Koruma & Boya", desc: "2 kat boya ve koruyucu membran ile dış etkenlere karşı zırhlanır." },
              { icon: PackageCheck, title: "Teslimat", desc: "Kalite kontrolü yapılan ürünler, özenle paketlenip adresinize teslim edilir." }
            ].map((step, idx) => (
              <div
                key={idx}
                className="relative z-10 text-center px-4"
              >
                <div className="w-24 h-24 mx-auto bg-white rounded-full flex items-center justify-center mb-8 shadow-xl border border-stone-100 hover:scale-110 transition-transform duration-300 group relative z-10">
                  <div className="w-20 h-20 rounded-full bg-stone-950 flex items-center justify-center group-hover:bg-[#D4AF37] transition-colors duration-300 shadow-inner">
                    <step.icon className="w-8 h-8 text-white" />
                  </div>
                </div>
                <div className="text-[#D4AF37] font-serif text-4xl opacity-[0.15] absolute top-2 right-1/4 -z-10 select-none transition-opacity duration-300 group-hover:opacity-30">
                  0{idx + 1}
                </div>
                <h3 className="font-serif text-xl text-stone-950 mb-3 relative z-10">{step.title}</h3>
                <p className="text-stone-500 font-light text-sm leading-relaxed relative z-10">{step.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Values Section */}
      <div className="bg-stone-950 text-white py-12 md:py-16 relative overflow-hidden">
        <div className="opacity-[0.03] absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-[20vw] font-serif leading-none select-none tracking-tighter whitespace-nowrap">
          ZANAAT
        </div>
        
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <div className="text-center mb-16 md:mb-20">
            <span className="text-[#D4AF37] text-sm font-bold tracking-[0.3em] uppercase block mb-4">Değerlerimiz</span>
            <h2 className="font-serif text-4xl md:text-5xl lg:text-6xl text-white">Neden İlen Design?</h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-x-8 gap-y-12">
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
                className="group border-l hover:border-[#D4AF37] border-white/10 pl-6 py-2 transition-all duration-300 hover:translate-x-2"
              >
                <div className="flex items-center gap-4 mb-4">
                  <div className="w-12 h-12 bg-white/5 rounded-full flex items-center justify-center group-hover:bg-[#D4AF37]/10 transition-colors duration-300">
                    <value.icon className="w-6 h-6 text-[#D4AF37]" />
                  </div>
                  <h3 className="font-serif text-xl">{value.title}</h3>
                </div>
                <p className="text-stone-400 font-light text-sm leading-relaxed">{value.text}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Workshop Snapshot / Bottom CTA visual */}
      <div className="mx-auto max-w-7xl px-4 pt-10 pb-6 sm:px-6 lg:px-8 md:pt-12 md:pb-8">
        <div
          className="bg-stone-950 rounded-[2.5rem] overflow-hidden shadow-2xl flex flex-col md:flex-row relative"
        >
          <div className="md:w-1/2 p-12 lg:p-20 flex flex-col justify-center relative z-10 text-white">
            <span className="text-[#D4AF37] text-sm font-bold tracking-[0.2em] uppercase mb-4 block">Yakından Tanıyın</span>
            <h3 className="font-serif text-4xl lg:text-5xl mb-6">Atölyemizden <br/>Evinize</h3>
            <p className="text-stone-300 font-light leading-relaxed mb-10 text-lg">
              Ağacın doğal güzelliğini kaybetmeden fonksiyonel bir sanat eserine dönüşme serüveni atölyemizde başlar. Vizyonunuzu hayata geçirmek için ahşabın kokusunun yayıldığı ortamımızda tutkuyla çalışıyoruz.
            </p>
            <div className="flex gap-8">
              <div className="flex flex-col">
                <div className="text-4xl font-serif text-[#D4AF37] mb-1">5<span className="text-2xl">+</span></div>
                <div className="text-xs uppercase tracking-wider text-stone-400 font-medium">Yıllık Tecrübe</div>
              </div>
              <div className="w-px bg-white/20"></div>
              <div className="flex flex-col">
                <div className="text-4xl font-serif text-[#D4AF37] mb-1">%100</div>
                <div className="text-xs uppercase tracking-wider text-stone-400 font-medium">El İşçiliği</div>
              </div>
            </div>
          </div>
          <div className="md:w-1/2 h-[400px] md:h-auto relative">
                <img
                  {...(firstAboutImage
                    ? getAboutImageAttrs(firstAboutImage.imageUrl, firstAboutImage.imageVariants, "(max-width: 768px) 100vw, 50vw")
                    : { src: "https://images.unsplash.com/photo-1540638349517-3bfcecb482ab?auto=format&fit=crop&w=1000&q=80" })}
              alt={firstAboutImage?.alt || "Ahşap İşçiliği"}
                  className="w-full h-full object-cover absolute inset-0 transition-transform duration-1000 group-hover:scale-105"
                />
                {/* Gradient mask for smooth transition */}
                <div className="absolute inset-0 bg-gradient-to-r from-stone-950 via-stone-950/50 to-transparent md:block hidden"></div>
                <div className="absolute inset-0 bg-gradient-to-t from-stone-950 via-stone-950/50 to-transparent md:hidden block"></div>
          </div>
          </div>
        </div>
    </div>
  );
}
