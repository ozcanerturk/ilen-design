import React from 'react';
import { Shield } from 'lucide-react';
import Seo from '../components/Seo';
import { buildWebPageSchema, canonicalUrl } from '../utils/seo';

export default function CookiePolicy() {
  const seoDescription = 'ilen Design çerez politikası, site deneyimi, güvenlik, sepet, favoriler ve analitik tercihleri hakkında bilgilendirme metni.';

  return (
    <div className="min-h-screen bg-stone-50 dark:bg-stone-900 pt-32 pb-20">
      <Seo
        title="Çerez Politikası | ilen Design"
        description={seoDescription}
        canonical={canonicalUrl('/cerez-politikasi')}
        ogTitle="Çerez Politikası | ilen Design"
        ogDescription={seoDescription}
        ogLocale="tr_TR"
        ogSiteName="ilen Design"
        ogUrl={canonicalUrl('/cerez-politikasi')}
        structuredData={buildWebPageSchema('Çerez Politikası | ilen Design', seoDescription, '/cerez-politikasi')}
      />
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-12">
          <Shield className="w-16 h-16 mx-auto text-[#c09d2f] mb-4" />
          <h1 className="text-4xl font-serif text-[#0a261d] dark:text-[#D4AF37] mb-4">
            Çerez Politikası ve Aydınlatma Metni
          </h1>
          <p className="text-stone-600 dark:text-stone-400">
            Son Güncelleme: {new Date().toLocaleDateString('tr-TR')}
          </p>
        </div>

        <div className="bg-white dark:bg-stone-800 rounded-3xl p-8 md:p-12 shadow-sm border border-stone-100 dark:border-stone-700 space-y-8 text-stone-700 dark:text-stone-300">
          
          <section>
            <h2 className="text-2xl font-bold text-[#0a261d] dark:text-[#D4AF37] mb-4">1. Çerez (Cookie) Nedir?</h2>
            <p className="leading-relaxed">
              Çerezler, bir web sitesini ziyaret ettiğinizde tarayıcınız aracılığıyla cihazınıza veya ağ sunucusuna depolanan küçük metin dosyalarıdır. Çerezler, web sitemizin sizin tarayıcınızı tanımasına ve size daha iyi bir deneyim sunmasına yardımcı olur.
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-bold text-[#0a261d] dark:text-[#D4AF37] mb-4">2. Hangi Çerezleri Kullanıyoruz?</h2>
            <div className="space-y-4">
              <div>
                <h3 className="font-bold text-stone-900 dark:text-stone-100">Zorunlu Çerezler (Teknik ve İşlevsel Çerezler)</h3>
                <p className="leading-relaxed mt-1">
                  Web sitemizin düzgün çalışması için kesinlikle gerekli olan çerezlerdir. Sepetinizdeki ürünleri hatırlamak (localStorage kullanarak), karanlık/aydınlık tema tercihlerinizi kaydetmek ve favori ürünlerinizi cihazınızda tutmak için kullanılırlar. Bu çerezler onayınıza tabi değildir, reddedilmeleri halinde site işlevlerini tam olarak yerine getiremeyebilir.
                </p>
              </div>
              <div>
                <h3 className="font-bold text-stone-900 dark:text-stone-100">Analitik Çerezler</h3>
                <p className="leading-relaxed mt-1">
                  Sitemizin nasıl kullanıldığını analiz etmek ve performansını artırmak için kullanılır. Ziyaretçi sayıları, en çok incelenen ürünler gibi istatistiki bilgileri (örneğin Firebase/Google Analytics üzerinden) toplar. Bu çerezler sadece açık rızanız ile kullanılır.
                </p>
              </div>
            </div>
          </section>

          <section>
            <h2 className="text-2xl font-bold text-[#0a261d] dark:text-[#D4AF37] mb-4">3. Çerezleri Neden Kullanıyoruz?</h2>
            <ul className="list-disc pl-5 space-y-2 leading-relaxed">
              <li>Sepet ve favoriler gibi temel alışveriş fonksiyonlarını sağlamak.</li>
              <li>Site tasarım tercihinizi (Aydınlık/Karanlık tema) hatırlamak.</li>
              <li>Site güvenliğini sağlamak (Firebase Authentication).</li>
              <li>Ziyaretçi alışkanlıklarını anlayarak hizmetlerimizi iyileştirmek.</li>
            </ul>
          </section>

          <section>
            <h2 className="text-2xl font-bold text-[#0a261d] dark:text-[#D4AF37] mb-4">4. Çerez Tercihlerinizi Nasıl Yönetebilirsiniz?</h2>
            <p className="leading-relaxed">
              Çoğu web tarayıcısı, çerezleri otomatik olarak kabul edecek şekilde ayarlanmıştır. Ancak, tarayıcınızın ayarlarını değiştirerek çerezleri reddedebilir veya silebilirsiniz. Çerezleri devre dışı bırakmanın sitemizin bazı özelliklerinin (örneğin sepet ve favoriler) düzgün çalışmamasına neden olabileceğini lütfen unutmayın.
            </p>
            <p className="leading-relaxed mt-2">
              Sitemize ilk girdiğinizde karşınıza çıkan Çerez Onay penceresinden (Banner) analitik ve pazarlama çerezlerine onay verebilir veya reddedebilirsiniz.
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-bold text-[#0a261d] dark:text-[#D4AF37] mb-4">5. İletişim</h2>
            <p className="leading-relaxed">
              Çerez politikamız veya kişisel verilerinizin işlenmesiyle ilgili sorularınız için bizimle iletişime geçebilirsiniz:
              <br/><br/>
              <strong>E-posta:</strong> ilendesignn@gmail.com<br/>
              <strong>Telefon:</strong> 0537 341 81 90
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}
