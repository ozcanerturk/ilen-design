import React from 'react';
import { motion } from 'motion/react';

export default function About() {
  return (
    <div className="pt-28 min-h-screen bg-stone-50 dark:bg-stone-900 transition-colors duration-300">
      <section className="py-8 md:py-12 overflow-hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
           
           <div className="text-center mb-10 md:mb-16">
             <motion.span 
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="text-[#c09d2f] font-sans font-bold uppercase tracking-[0.2em] text-xs mb-3 block"
             >
               Kurumsal Özgeçmişimiz
             </motion.span>
             <motion.h1 
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
              className="font-serif text-4xl md:text-5xl lg:text-6xl text-stone-900 dark:text-stone-50"
             >
               Ahşaba Hayat Veren Tasarımlar
             </motion.h1>
           </div>
           
           <div className="flex flex-col lg:flex-row items-center gap-16">
              <motion.div 
                initial={{ opacity: 0, x: -30 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.6 }}
                className="w-full lg:w-1/2"
              >
                 <div className="relative">
                   <div className="absolute -inset-4 bg-[#0A261D] transform -rotate-2 rounded-3xl opacity-10"></div>
                   <div className="absolute -inset-4 bg-[#D4AF37] transform rotate-2 rounded-3xl opacity-20"></div>
                   <img 
                     src="https://images.unsplash.com/photo-1585320806297-9794b3e4eeae?auto=format&fit=crop&q=80&w=1200&fm=webp" loading="lazy" 
                     alt="İlen Design Ahşap Saksılar" 
                     className="relative w-full aspect-[4/5] object-cover rounded-2xl shadow-2xl"
                     referrerPolicy="no-referrer"
                   />
                 </div>
              </motion.div>
              
              <motion.div 
                initial={{ opacity: 0, x: 30 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.6 }}
                className="w-full lg:w-1/2 flex flex-col justify-center"
              >
                 <h2 className="font-serif text-3xl md:text-4xl text-stone-900 dark:text-stone-50 mb-8 leading-tight">
                    Mekanlarınıza Doğal Bir Yaklaşım
                 </h2>
                 
                 <div className="space-y-6 text-stone-600 dark:text-stone-400 text-lg leading-relaxed font-sans">
                   <p>
                     <strong>ilen Design</strong>, doğal ahşap ürünleri modern tasarım anlayışıyla birleştirerek yaşam alanlarını güzelleştirmek amacıyla kurulmuştur. Tüm ürünlerimiz el işçiliği ile üretilmekte olup kalite ve dayanıklılık ön planda tutulmaktadır.
                   </p>
                   <p>
                     Kullandığımız lambiri çam başta olmak üzere, müşteri taleplerine göre farklı ağaç seçenekleriyle de üretim yapabilmekteyiz. Her projeye özel yaklaşarak müşterilerimizin ihtiyaçlarına en uygun çözümleri sunuyoruz. İç standart ölçülerde veya tamamen size özel üretimlerle hizmet veriyoruz.
                   </p>
                 </div>
                 
                 <div className="mt-12 grid grid-cols-1 md:grid-cols-2 gap-8 pt-10 border-t border-stone-200 dark:border-stone-800">
                    <div>
                       <h4 className="font-serif font-bold text-2xl text-[#0A261D] dark:text-[#c09d2f] mb-4">Kalite ve Dayanıklılık</h4>
                       <ul className="text-stone-600 dark:text-stone-400 space-y-2 list-disc pl-5">
                         <li>2 kat boya uygulanır.</li>
                         <li>1 kat koruyucu vernik uygulanır.</li>
                         <li>Membran destekli yapı kullanılır.</li>
                         <li>Suya ve hava koşullarına dayanıklıdır.</li>
                       </ul>
                    </div>
                    <div>
                       <h4 className="font-serif font-bold text-2xl text-[#0A261D] dark:text-[#c09d2f] mb-4">Teslimat ve Süreç</h4>
                       <ul className="text-stone-600 dark:text-stone-400 space-y-2 list-disc pl-5">
                         <li>Türkiye'nin her yerine kargo imkanı bulunmaktadır.</li>
                         <li>Sipariş üzerine üretim yapılır.</li>
                         <li>Ortalama teslim süresi 3 ila 7 iş günüdür.</li>
                       </ul>
                    </div>
                 </div>
              </motion.div>
           </div>
        </div>
      </section>
    </div>
  );
}



