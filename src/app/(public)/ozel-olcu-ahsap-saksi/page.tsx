import type { Metadata } from 'next';
import Link from 'next/link';
import {
  buildBreadcrumbSchema,
  buildFaqPageSchema,
  canonicalUrl,
} from '@/src/utils/seo';
import { CONTACT_PHONE_E164 } from '@/src/constants/contact';
import { seoToMetadata } from '../../_lib/seoToMetadata';
import StructuredData from '../../_lib/StructuredData';

// SEO LANDING: "özel ölçü ahşap saksı" aramasi icin adanmis sayfa. SERP
// denetiminde (Haziran 2026) bu aramada HICBIR ureticinin adanmis sayfasi
// yoktu (yalnizca pazaryeri/jenerik kategori sonuclari donuyordu) — bos
// pozisyon. Ozel olcu uretim ayni zamanda markanin gercek farklilastiricisi;
// gelen ziyaretci dogrudan siparis niyetlidir. Icerik tamamen statik (SSG),
// snapshot'a bagimliligi yok.

const seoDescription =
  'Özel ölçü ahşap saksı üretimi: istediğiniz ölçü ve renkte, el işçiliğiyle. Ölçünüzü WhatsApp\'tan iletin, teklifinizi alın; montajlı teslim edilir.';
const seoCanonicalUrl = canonicalUrl('/ozel-olcu-ahsap-saksi');

export const metadata: Metadata = seoToMetadata({
  title: 'Özel Ölçü Ahşap Saksı',
  description: seoDescription,
  canonical: seoCanonicalUrl,
  ogTitle: 'Özel Ölçü Ahşap Saksı - İlen Design',
  ogDescription: seoDescription,
  ogUrl: seoCanonicalUrl,
});

// wa.me numara formati '+' icermez. Mesaj onceden doldurulur ki musteri tek
// dokunusla olcu talebini baslatabilsin.
const WHATSAPP_HREF = `https://wa.me/${CONTACT_PHONE_E164.replace(/^\+/, '')}?text=${encodeURIComponent(
  'Merhaba, özel ölçü ahşap saksı yaptırmak istiyorum. Ölçülerim: '
)}`;

// SSS hem gorunur icerik hem FAQPage JSON-LD kaynagi (Google: gorunmeyen FAQ
// schema = manuel ceza; bu yuzden ikisi AYNI listeden uretilir).
const FAQS = [
  {
    question: 'Özel ölçü ahşap saksı siparişi nasıl verilir?',
    answer:
      'Saksıyı yerleştireceğiniz alanın en, boy ve yükseklik ölçülerini alın; WhatsApp hattımızdan ölçülerinizi ve istediğiniz rengi iletin. Size üretilebilirlik ve fiyat teklifini iletelim; onayınız sonrası üretim başlar ve saksınız montajlı olarak teslim edilir.',
  },
  {
    question: 'Özel ölçü saksı fiyatı nasıl belirlenir?',
    answer:
      'Fiyat; saksının ölçülerine, seçilen renge ve adede göre belirlenir. Ölçülerinizi ilettikten sonra sipariş öncesinde net fiyat teklifi tarafınıza sunulur; onayınız olmadan üretime başlanmaz.',
  },
  {
    question: 'Hangi renklerde üretim yapıyorsunuz?',
    answer:
      'Standart olarak antrasit, bal, beyaz, ham, mavi, sarı ve turuncu renklerde üretiyoruz. Özel ölçü siparişlerde bu renklerin dışında istediğiniz farklı bir renk tonunu da uygulayabiliyoruz.',
  },
  {
    question: 'Özel ölçü üretim ne kadar sürer?',
    answer:
      'Üretim süresi saksının ölçüsüne ve sipariş adedine göre değişir. Ölçülerinizi ilettiğinizde tahmini üretim ve teslimat süresi sipariş öncesinde sizinle netleştirilir.',
  },
  {
    question: 'Özel ölçü saksılar da dış mekana dayanıklı mı?',
    answer:
      'Evet. Özel ölçü üretilen saksılar da standart modellerimizle aynı şekilde membran kaplama, iki kat boya ve bir kat vernikle korunur; yağmur, nem, güneş ve böceklenmeye karşı dış mekanda uzun yıllar kullanılabilir ve montajlı teslim edilir.',
  },
];

const ORDER_STEPS = [
  {
    title: 'Ölçü alın',
    text: 'Saksıyı yerleştireceğiniz alanın enini, boyunu ve istediğiniz saksı yüksekliğini ölçün. Birkaç santimlik pay bırakmanız yerleştirmeyi kolaylaştırır.',
  },
  {
    title: 'WhatsApp\'tan iletin',
    text: 'Ölçülerinizi, istediğiniz rengi ve adedi WhatsApp hattımızdan gönderin. Varsa alanın bir fotoğrafını eklemeniz doğru öneri vermemizi kolaylaştırır.',
  },
  {
    title: 'Teklifinizi alın',
    text: 'Üretilebilirliği kontrol edip ölçünüze özel fiyat ve tahmini süre teklifini iletiyoruz. Onayınız olmadan üretime başlanmaz.',
  },
  {
    title: 'Montajlı teslim',
    text: 'Saksınız atölyemizde el işçiliğiyle üretilir, koruma katmanları uygulanır ve montajlı olarak gönderilir; teslim aldığınızda bitkilendirmeye hazırdır.',
  },
];

export default function CustomSizePlanterPage() {
  return (
    <>
      <StructuredData
        data={[
          buildFaqPageSchema(
            'Özel Ölçü Ahşap Saksı - İlen Design',
            seoDescription,
            '/ozel-olcu-ahsap-saksi',
            FAQS
          ),
          buildBreadcrumbSchema([
            { name: 'Ana Sayfa', path: '/' },
            { name: 'Özel Ölçü Ahşap Saksı', path: '/ozel-olcu-ahsap-saksi' },
          ]),
        ]}
      />

      <div className="min-h-screen bg-stone-50 pt-[calc(var(--app-header-height,6rem)+0.75rem)] sm:pt-[calc(var(--app-header-height,6rem)+1.25rem)] lg:pt-[calc(var(--app-header-height,6rem)+2rem)] pb-20">
        <div className="mx-auto max-w-7xl px-3 sm:px-5 lg:px-8 xl:px-0">
          <div className="mb-10 text-center md:mb-12">
            <h1 className="mb-4 font-sans text-3xl font-normal tracking-tight text-stone-950 md:text-5xl">
              Özel Ölçü Ahşap Saksı
            </h1>
            <p className="mx-auto max-w-3xl text-stone-600">
              Mekânınıza tam oturan ölçüde, istediğiniz renkte, el işçiliğiyle üretilen
              ahşap saksılar. Ölçünüzü iletin; teklifinizi alın, saksınız montajlı gelsin.
            </p>
          </div>

          <div className="space-y-8 rounded-3xl border border-stone-100 bg-white p-8 text-stone-700 shadow-sm md:p-12">
            <section>
              <h2 className="mb-4 text-2xl font-normal text-stone-950">
                Neden Özel Ölçü Ahşap Saksı?
              </h2>
              <p className="leading-relaxed">
                Hazır saksılar her alana uymaz: balkonun niş köşesi, vitrinin önündeki
                dar şerit, iki kolon arasındaki boşluk ya da kafe cephesinin tam
                uzunluğu çoğu zaman standart ölçülerin dışında kalır. Özel ölçü ahşap
                saksı — özel ölçü ahşap çiçeklik olarak da bilinir — tam bu noktada
                devreye girer: saksı mekâna uydurulur, mekân saksıya değil.
              </p>
              <p className="mt-3 leading-relaxed">
                İlen Design atölyesinde her özel ölçü saksı, standart modellerimizle
                aynı özenle üretilir: el işçiliği gövde, membran kaplama, iki kat boya
                ve bir kat vernik. Böylece istediğiniz ölçüdeki saksı da yağmura, neme,
                güneşe ve böceklenmeye karşı korunur; bahçede, balkonda, terasta ve
                işletme önünde yıllarca ilk günkü görünümünü korur.
              </p>
            </section>

            <section>
              <h2 className="mb-4 text-2xl font-normal text-stone-950">
                Nasıl Sipariş Verilir? (4 Adım)
              </h2>
              <ol className="space-y-4">
                {ORDER_STEPS.map((step, index) => (
                  <li key={step.title} className="flex gap-4">
                    <span
                      aria-hidden="true"
                      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#D4AF37]/15 text-sm font-bold text-[#8a6d1f]"
                    >
                      {index + 1}
                    </span>
                    <div>
                      <h3 className="font-semibold text-stone-900">{step.title}</h3>
                      <p className="mt-1 leading-relaxed">{step.text}</p>
                    </div>
                  </li>
                ))}
              </ol>
              <a
                href={WHATSAPP_HREF}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-6 inline-flex items-center justify-center rounded-full bg-emerald-600 px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-emerald-700"
              >
                WhatsApp&apos;tan Ölçü Gönder
              </a>
            </section>

            <section>
              <h2 className="mb-4 text-2xl font-normal text-stone-950">
                Ölçü ve Fiyat Nasıl Belirlenir?
              </h2>
              <p className="leading-relaxed">
                Özel ölçü ahşap saksı fiyatı; en, boy ve yükseklik ölçülerine, seçilen
                renge ve sipariş adedine göre hesaplanır. Ölçülerinizi ilettiğinizde
                üretilebilirliği kontrol eder, size net bir fiyat teklifi ve tahmini
                üretim süresi bildiririz. Onayınız olmadan üretime başlanmaz; sürpriz
                maliyet çıkmaz. Standart boylardaki güncel fiyatlar fikir vermesi için{' '}
                <Link href="/urunler" className="font-semibold text-[#8a6d1f] underline-offset-2 hover:underline">
                  ürün sayfalarımızda
                </Link>{' '}
                yer alır.
              </p>
            </section>

            <section>
              <h2 className="mb-4 text-2xl font-normal text-stone-950">
                Nerelerde Kullanılır?
              </h2>
              <p className="leading-relaxed">
                Özel ölçü saksılar en çok kafe ve restoran cephelerinde (oturma alanını
                tam uzunlukta çevirmek için), işletme ve otel girişlerinde, balkon
                nişlerinde, teras kenarlarında ve bahçe sınırlarında tercih edilir.
                Yan yana eklenen modüllerle istediğiniz uzunlukta kesintisiz bir yeşil
                şerit ya da boylu bitkilerle doğal bir paravan oluşturulabilir.
              </p>
            </section>

            <section>
              <h2 className="mb-4 text-2xl font-normal text-stone-950">
                Önce Standart Ölçülere Bakın
              </h2>
              <p className="leading-relaxed">
                İhtiyacınız standart bir boya uyuyorsa stoktan daha hızlı ilerlersiniz:{' '}
                <Link href="/urunler/dis-mekan-ahsap-saksi" className="font-semibold text-[#8a6d1f] underline-offset-2 hover:underline">
                  dış mekan ahşap saksı
                </Link>{' '}
                koleksiyonumuzda{' '}
                <Link href="/urunler/35-lik-ahsap-saksi" className="font-semibold text-[#8a6d1f] underline-offset-2 hover:underline">
                  35&apos;lik
                </Link>
                ,{' '}
                <Link href="/urunler/50-lik-ahsap-saksi" className="font-semibold text-[#8a6d1f] underline-offset-2 hover:underline">
                  50&apos;lik
                </Link>
                ,{' '}
                <Link href="/urunler/60-lik-ahsap-saksi" className="font-semibold text-[#8a6d1f] underline-offset-2 hover:underline">
                  60&apos;lık
                </Link>{' '}
                ve{' '}
                <Link href="/urunler/70-lik-ahsap-saksi" className="font-semibold text-[#8a6d1f] underline-offset-2 hover:underline">
                  70&apos;lik
                </Link>{' '}
                boylar, yedi renk seçeneğiyle hazır. Aradığınız ölçü bu boyların
                dışındaysa özel ölçü üretim tam size göre.
              </p>
            </section>

            <section>
              <h2 className="mb-4 text-2xl font-normal text-stone-950">
                Sıkça Sorulan Sorular
              </h2>
              <dl className="divide-y divide-stone-100">
                {FAQS.map((faq) => (
                  <div key={faq.question} className="py-4">
                    <dt className="font-semibold text-stone-900">{faq.question}</dt>
                    <dd className="mt-1.5 leading-relaxed">{faq.answer}</dd>
                  </div>
                ))}
              </dl>
            </section>
          </div>
        </div>
      </div>
    </>
  );
}
