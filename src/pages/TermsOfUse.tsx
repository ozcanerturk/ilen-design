import React from 'react';
import { FileText } from 'lucide-react';
import Seo from '../components/Seo';
import { CONTACT_EMAIL, CONTACT_PHONE_DISPLAY } from '../constants/contact';
import { buildWebPageSchema, canonicalUrl } from '../utils/seo';

export default function TermsOfUse() {
  const seoDescription = 'ilen Design kullanım şartları; site kullanımı, ürün bilgileri, sipariş süreci, fiyatlandırma ve iletişim kanalları hakkında bilgilendirme metni.';
  const seoCanonicalUrl = React.useMemo(() => canonicalUrl('/kullanim-sartlari'), []);
  const seoStructuredData = React.useMemo(
    () => buildWebPageSchema('Kullanım Şartları | ilen Design', seoDescription, '/kullanim-sartlari'),
    [seoDescription]
  );

  return (
    <div className="min-h-screen bg-stone-50 pt-[calc(var(--app-header-height,6rem)+0.75rem)] sm:pt-[calc(var(--app-header-height,6rem)+1.25rem)] lg:pt-[calc(var(--app-header-height,6rem)+2rem)] pb-20">
      <Seo
        title="Kullanım Şartları | ilen Design"
        description={seoDescription}
        canonical={seoCanonicalUrl}
        ogTitle="Kullanım Şartları | ilen Design"
        ogDescription={seoDescription}
        ogLocale="tr_TR"
        ogSiteName="ilen Design"
        ogUrl={seoCanonicalUrl}
        structuredData={seoStructuredData}
      />
      <div className="mx-auto max-w-7xl px-3 sm:px-5 lg:px-8 xl:px-0">
        <div className="mb-12 text-center">
          <FileText className="mx-auto mb-4 h-16 w-16 text-[#D4AF37]" />
          <h1 className="mb-4 font-sans text-3xl font-normal tracking-tight text-stone-950 md:text-5xl">
            Kullanım Şartları
          </h1>
          <p className="text-stone-600">
            Son Güncelleme: {new Date().toLocaleDateString('tr-TR')}
          </p>
        </div>

        <div className="policy-content-card space-y-8 rounded-3xl border border-stone-100 bg-white p-8 text-stone-700 shadow-sm md:p-12">
          <section>
            <h2 className="mb-4 text-2xl font-normal text-stone-950">1. Kapsam</h2>
            <p className="leading-relaxed">
              Bu kullanım şartları, ilen Design web sitesinin ziyaret edilmesi, ürünlerin incelenmesi, favorilere eklenmesi ve WhatsApp ya da iletişim kanalları üzerinden sipariş talebi oluşturulması süreçleri için geçerlidir.
            </p>
          </section>

          <section>
            <h2 className="mb-4 text-2xl font-normal text-stone-950">2. Ürün Bilgileri ve Görseller</h2>
            <p className="leading-relaxed">
              Ürün açıklamaları, ölçüler, fiyatlar ve görseller bilgilendirme amacıyla sunulur. El yapımı ahşap ürünlerde doğal malzeme dokusu, renk tonu ve ölçülerde küçük farklılıklar oluşabilir. Özel ölçü veya kişiselleştirilmiş üretim talepleri sipariş öncesinde ayrıca netleştirilir.
            </p>
          </section>

          <section>
            <h2 className="mb-4 text-2xl font-normal text-stone-950">3. Sipariş ve İletişim Süreci</h2>
            <p className="leading-relaxed">
              Web sitesindeki sepet ve favori özellikleri sipariş talebini hazırlamaya yardımcı olur. Satış ve teslimat detayları, stok durumu, üretim süresi, ödeme yöntemi ve teslimat koşulları WhatsApp veya e-posta üzerinden yapılan görüşmede teyit edilir.
            </p>
          </section>

          <section>
            <h2 className="mb-4 text-2xl font-normal text-stone-950">4. Fiyatlandırma</h2>
            <p className="leading-relaxed">
              Sitede gösterilen fiyatlar ürün bazında bilgilendirme amaçlıdır. Özel ölçü, adet, teslimat bölgesi veya ek hizmet gerektiren taleplerde nihai fiyat sipariş onayı öncesinde kullanıcıyla paylaşılır.
            </p>
          </section>

          <section>
            <h2 className="mb-4 text-2xl font-normal text-stone-950">5. Fikri Mülkiyet</h2>
            <p className="leading-relaxed">
              Web sitesindeki tasarım, metin, logo, ürün görselleri ve diğer içerikler ilen Design'a veya ilgili hak sahiplerine aittir. Bu içerikler izinsiz kopyalanamaz, çoğaltılamaz veya ticari amaçla kullanılamaz.
            </p>
          </section>

          <section>
            <h2 className="mb-4 text-2xl font-normal text-stone-950">6. Sorumluluk</h2>
            <p className="leading-relaxed">
              Siteyi kullanırken paylaşılan bilgilerin güncel ve doğru olması kullanıcının sorumluluğundadır. Teknik bakım, güncelleme veya hizmet sağlayıcı kaynaklı kesintiler nedeniyle siteye erişimde geçici aksaklıklar yaşanabilir.
            </p>
          </section>

          <section>
            <h2 className="mb-4 text-2xl font-normal text-stone-950">7. İletişim</h2>
            <p className="leading-relaxed">
              Kullanım şartları veya sipariş süreciyle ilgili sorularınız için bizimle iletişime geçebilirsiniz:
              <br /><br />
              <strong>E-posta:</strong> {CONTACT_EMAIL}<br />
              <strong>Telefon:</strong> {CONTACT_PHONE_DISPLAY}
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}
