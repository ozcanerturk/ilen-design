import React from 'react';
import Seo from '../components/Seo';
import { buildAboutPageSchema, canonicalUrl } from '../utils/seo';

const ABOUT_IMAGE_URL = 'https://image-uploader.ilendesignn.workers.dev/bbb42237-d6c2-47b1-ba8b-d04ca7b4a174-whatsapp-image-2026-04-30-at-19-18-12-800w.webp';
const ABOUT_IMAGE_SRCSET = [
  'https://image-uploader.ilendesignn.workers.dev/69c90030-037f-4738-a004-5bc5453f9bc4-whatsapp-image-2026-04-30-at-19-18-12-400w.webp 400w',
  'https://image-uploader.ilendesignn.workers.dev/bbb42237-d6c2-47b1-ba8b-d04ca7b4a174-whatsapp-image-2026-04-30-at-19-18-12-800w.webp 800w',
  'https://image-uploader.ilendesignn.workers.dev/d9281616-b0d2-40aa-893a-bf3d430bb3e7-whatsapp-image-2026-04-30-at-19-18-12.webp 1200w',
].join(', ');
const ABOUT_IMAGE_SIZES = '(min-width: 1024px) 50vw, 100vw';

export default function About() {
  const seoDescription = 'ilen Design, el işçiliği ahşap saksı, bahçe çiti ve dış mekan tasarımlarında doğal malzeme, dayanıklılık ve özel ölçü üretimi bir araya getirir.';
  const seoCanonicalUrl = React.useMemo(() => canonicalUrl('/hakkimizda'), []);
  const seoStructuredData = React.useMemo(
    () => buildAboutPageSchema('Hakkımızda | ilen Design', seoDescription, '/hakkimizda', ABOUT_IMAGE_URL),
    [seoDescription]
  );

  return (
    <div className="pt-[calc(var(--app-header-height,6rem)+1rem)] min-h-screen bg-stone-50 transition-colors duration-300">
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
      <section className="pt-6 pb-6 md:pb-12 overflow-hidden">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 xl:px-0">
           
           <div className="text-center mb-10 md:mb-16">
             <span
              className="mb-3 block font-sans text-[10px] font-normal uppercase tracking-[0.24em] text-[#D4AF37] md:text-xs"
             >
               Kurumsal Özgeçmişimiz
             </span>
             <h1
              className="font-sans text-3xl font-normal tracking-tight text-stone-950 md:text-5xl"
             >
               Ahşaba Hayat Veren Tasarımlar
             </h1>
           </div>
           
           <div className="flex flex-col lg:flex-row items-center gap-8 lg:gap-16">
              <div
                className="w-full lg:w-1/2"
              >
                 <div className="relative">
                   <div className="absolute -inset-4 bg-[#0a261d] transform -rotate-2 rounded-3xl opacity-10"></div>
                   <div className="absolute -inset-4 bg-[#D4AF37] transform rotate-2 rounded-3xl opacity-20"></div>
                   <img
                     src={ABOUT_IMAGE_URL}
                     srcSet={ABOUT_IMAGE_SRCSET}
                     sizes={ABOUT_IMAGE_SIZES}
                     width={800}
                     height={1000}
                     loading="eager"
                     fetchPriority="high"
                     decoding="async"
                     alt="İlen Design Ahşap Saksılar" 
                     className="relative w-full aspect-[4/5] object-cover rounded-2xl shadow-2xl"
                   />
                 </div>
              </div>
              
              <div
                className="w-full lg:w-1/2 flex flex-col justify-center"
              >
                 <h2 className="mb-8 font-sans text-2xl font-normal leading-tight tracking-tight text-stone-950 md:text-4xl">
                    Mekanlarınıza Doğal Bir Yaklaşım
                 </h2>
                 
                 <div className="space-y-6 text-stone-600 text-lg leading-relaxed font-sans">
                   <p>
                     <strong>ilen Design</strong>, doğal ahşap ürünleri modern tasarım anlayışıyla birleştirerek yaşam alanlarını güzelleştirmek amacıyla kurulmuştur. Tüm ürünlerimiz el işçiliği ile üretilmekte olup kalite ve dayanıklılık ön planda tutulmaktadır.
                   </p>
                   <p>
                     Kullandığımız lambiri çam başta olmak üzere, müşteri taleplerine göre farklı ağaç seçenekleriyle de üretim yapabilmekteyiz. Her projeye özel yaklaşarak müşterilerimizin ihtiyaçlarına en uygun çözümleri sunuyoruz. İç standart ölçülerde veya tamamen size özel üretimlerle hizmet veriyoruz.
                   </p>
                 </div>
                 
                 <div className="mt-6 md:mt-12 grid grid-cols-1 md:grid-cols-2 gap-6 md:gap-8 pt-6 md:pt-10 border-t border-stone-200">
                    <div>
                       <h4 className="mb-4 font-sans text-2xl font-normal text-stone-950">Kalite ve Dayanıklılık</h4>
                       <ul className="text-stone-600 space-y-2 list-disc pl-5">
                         <li>2 kat boya uygulanır.</li>
                         <li>1 kat koruyucu vernik uygulanır.</li>
                         <li>Membran destekli yapı kullanılır.</li>
                         <li>Suya ve hava koşullarına dayanıklıdır.</li>
                       </ul>
                    </div>
                    <div>
                       <h4 className="mb-4 font-sans text-2xl font-normal text-stone-950">Teslimat ve Süreç</h4>
                       <ul className="text-stone-600 space-y-2 list-disc pl-5">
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
