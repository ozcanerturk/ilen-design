import React from 'react';
import { Shield } from 'lucide-react';
import Seo from '../components/Seo';
import { CONTACT_EMAIL, CONTACT_PHONE_DISPLAY } from '../constants/contact';
import { buildWebPageSchema, canonicalUrl } from '../utils/seo';

export default function CookiePolicy() {
  const seoDescription = 'ilen Design çerez politikası, site deneyimi, güvenlik doğrulaması, sepet, favoriler, zorunlu depolama ve teknik üçüncü taraf servis kullanımı hakkında bilgilendirme metni.';
  const seoCanonicalUrl = React.useMemo(() => canonicalUrl('/cerez-politikasi'), []);
  const seoStructuredData = React.useMemo(
    () => buildWebPageSchema('Çerez Politikası | ilen Design', seoDescription, '/cerez-politikasi'),
    [seoDescription]
  );

  return (
    <div className="min-h-screen bg-stone-50 pt-[calc(var(--app-header-height,6rem)+0.75rem)] sm:pt-[calc(var(--app-header-height,6rem)+1.25rem)] lg:pt-[calc(var(--app-header-height,6rem)+2rem)] pb-20">
      <Seo
        title="Çerez Politikası | ilen Design"
        description={seoDescription}
        canonical={seoCanonicalUrl}
        ogTitle="Çerez Politikası | ilen Design"
        ogDescription={seoDescription}
        ogLocale="tr_TR"
        ogSiteName="ilen Design"
        ogUrl={seoCanonicalUrl}
        structuredData={seoStructuredData}
      />
      <div className="max-w-7xl mx-auto px-3 sm:px-5 lg:px-8 xl:px-0">
        <div className="text-center mb-12">
          <Shield className="mx-auto mb-4 h-16 w-16 text-[#D4AF37]" />
          <h1 className="mb-4 font-sans text-3xl font-normal tracking-tight text-stone-950 md:text-5xl">
            Çerez Politikası ve Aydınlatma Metni
          </h1>
          <p className="text-stone-600">
            Son Güncelleme: {new Date().toLocaleDateString('tr-TR')}
          </p>
        </div>

        <div className="policy-content-card bg-white rounded-3xl p-8 md:p-12 shadow-sm border border-stone-100 space-y-8 text-stone-700">
          
          <section>
            <h2 className="mb-4 text-2xl font-normal text-stone-950">1. Çerez (Cookie) Nedir?</h2>
            <p className="leading-relaxed">
              Çerezler, bir web sitesini ziyaret ettiğinizde tarayıcınız aracılığıyla cihazınıza veya ağ sunucusuna depolanan küçük metin dosyalarıdır. Çerezler, web sitemizin sizin tarayıcınızı tanımasına ve size daha iyi bir deneyim sunmasına yardımcı olur.
            </p>
          </section>

          <section>
            <h2 className="mb-4 text-2xl font-normal text-stone-950">2. Hangi Çerezleri Kullanıyoruz?</h2>
            <div className="space-y-4">
              <div>
                <h3 className="font-normal text-stone-950">Zorunlu Çerezler ve Yerel Depolama (Teknik ve İşlevsel)</h3>
                <p className="leading-relaxed mt-1">
                  Web sitemizin düzgün çalışması için kesinlikle gerekli olan çerezler ve localStorage kayıtlarıdır. Sepetinizdeki ürünleri, favori ürünlerinizi, tema tercihinizi ve çerez bilgilendirme tercihinizi cihazınızda tutmak için kullanılırlar. Bu teknik kayıtlar onayınıza tabi değildir; tarayıcıdan engellenmeleri halinde site işlevlerini tam olarak yerine getiremeyebilir.
                </p>
              </div>
              <div>
                <h3 className="font-normal text-stone-950">Güvenlik ve Form Doğrulama Servisleri</h3>
                <p className="leading-relaxed mt-1">
                  Firebase App Check, kötüye kullanımı azaltmak için Google reCAPTCHA v3 tabanlı doğrulama token'ı kullanabilir. İletişim formu açık olduğunda Google reCAPTCHA v2 doğrulaması yüklenebilir; formu gönderdiğinizde ad, iletişim bilgisi ve mesaj içeriği EmailJS üzerinden iletilebilir. Bu servisler analitik veya pazarlama amacıyla kullanılmaz; güvenlik ve form gönderimi için zorunlu teknik süreçlerdir.
                </p>
              </div>
              <div>
                <h3 className="font-normal text-stone-950">Görsel ve İçerik Teslimi</h3>
                <p className="leading-relaxed mt-1">
                  Ürün ve sayfa görselleri, performanslı teslimat ve görsel optimizasyon için Cloudflare tabanlı image worker/R2 altyapısı üzerinden yüklenebilir. Bu isteklerde IP adresi, tarayıcı bilgisi, yönlendiren sayfa ve istenen görsel URL'i gibi teknik erişim kayıtları ilgili servis sağlayıcıya iletilebilir.
                </p>
              </div>
              <div>
                <h3 className="font-normal text-stone-950">Analitik ve Pazarlama Çerezleri</h3>
                <p className="leading-relaxed mt-1">
                  Şu anda sitede Firebase/Google Analytics, reklam pikseli veya pazarlama çerezi yüklenmemektedir. İleride opsiyonel analitik veya pazarlama kanalı eklenirse, bu kanallar yalnızca açık rızanızdan sonra çalıştırılır.
                </p>
              </div>
            </div>
          </section>

          <section>
            <h2 className="mb-4 text-2xl font-normal text-stone-950">3. Çerezleri Neden Kullanıyoruz?</h2>
            <ul className="list-disc pl-5 space-y-2 leading-relaxed">
              <li>Sepet ve favoriler gibi temel alışveriş fonksiyonlarını sağlamak.</li>
              <li>Site tasarım tercihlerinizi hatırlamak.</li>
              <li>Site güvenliğini sağlamak (Firebase Authentication, Firebase App Check ve reCAPTCHA).</li>
              <li>İletişim formu üzerinden güvenli mesaj gönderimini desteklemek.</li>
              <li>Ürün ve sayfa görsellerini hızlı ve güvenli şekilde sunmak.</li>
            </ul>
          </section>

          <section>
            <h2 className="mb-4 text-2xl font-normal text-stone-950">4. Çerez Tercihlerinizi Nasıl Yönetebilirsiniz?</h2>
            <p className="leading-relaxed">
              Çoğu web tarayıcısı, çerezleri otomatik olarak kabul edecek şekilde ayarlanmıştır. Ancak, tarayıcınızın ayarlarını değiştirerek çerezleri reddedebilir veya silebilirsiniz. Çerezleri devre dışı bırakmanın sitemizin bazı özelliklerinin (örneğin sepet ve favoriler) düzgün çalışmamasına neden olabileceğini lütfen unutmayın.
            </p>
            <p className="leading-relaxed mt-2">
              Sitemize ilk girdiğinizde karşınıza çıkan çerez bilgilendirme penceresi, mevcut durumda yalnızca zorunlu teknik çerezler/localStorage ve güvenlik doğrulamaları hakkında bilgilendirme yapar. Analitik veya pazarlama çerezleri kullanılmaya başlanırsa, bunlar için ayrı ve açık rıza alınmadan yükleme yapılmaz.
            </p>
          </section>

          <section>
            <h2 className="mb-4 text-2xl font-normal text-stone-950">5. İletişim</h2>
            <p className="leading-relaxed">
              Çerez politikamız veya kişisel verilerinizin işlenmesiyle ilgili sorularınız için bizimle iletişime geçebilirsiniz:
              <br/><br/>
              <strong>E-posta:</strong> {CONTACT_EMAIL}<br/>
              <strong>Telefon:</strong> {CONTACT_PHONE_DISPLAY}
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}
