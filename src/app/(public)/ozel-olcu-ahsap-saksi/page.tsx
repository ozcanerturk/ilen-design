import type { Metadata } from 'next';
import Link from 'next/link';
import {
  buildBreadcrumbSchema,
  buildFaqPageSchema,
  canonicalUrl,
  getProductPath,
  SITE_URL,
} from '@/src/utils/seo';
import { CONTACT_PHONE_E164 } from '@/src/constants/contact';
import { resizeImageUrl } from '@/src/utils/imageResizing';
import { seoToMetadata } from '../../_lib/seoToMetadata';
import StructuredData from '../../_lib/StructuredData';
import { getAllProducts } from '../../_lib/productSnapshot';

// SEO LANDING: "özel ölçü ahşap saksı" aramasi icin adanmis sayfa. SERP
// denetiminde (Haziran 2026) bu aramada HICBIR ureticinin adanmis sayfasi
// yoktu (yalnizca pazaryeri/jenerik kategori sonuclari donuyordu) — bos
// pozisyon. Ozel olcu uretim ayni zamanda markanin gercek farklilastiricisi;
// gelen ziyaretci dogrudan siparis niyetlidir.
//
// v2 (12 Haziran): icerik ~670 -> 1300+ kelimeye derinlestirildi ("olcu nasil
// alinir" rehberi, senaryo listesi, ozel renk bolumu), SSS 5 -> 9 soruya
// cikti, Service JSON-LD eklendi, snapshot'tan urun kartlari (gorsel + ic
// link) eklendi. Her H2 bolumu tek basina cevap verecek sekilde yazildi
// (AI Overviews alinti kaligi).

const seoDescription =
  'Özel ölçü ahşap saksı ve çiçeklik üretimi: istediğiniz ölçü ve renkte, el işçiliğiyle. Ölçünüzü iletin, net teklifinizi alın — montajlı teslim edilir.';
const seoCanonicalUrl = canonicalUrl('/ozel-olcu-ahsap-saksi');

export const metadata: Metadata = seoToMetadata({
  title: 'Özel Ölçü Ahşap Saksı Üretimi',
  description: seoDescription,
  canonical: seoCanonicalUrl,
  ogTitle: 'Özel Ölçü Ahşap Saksı Üretimi - İlen Design',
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
    question: 'Özel ölçü fiyatı standart modellerden çok mu farklı olur?',
    answer:
      'Çoğu talepte fiyat, en yakın standart boyun fiyatına ölçü farkı kadar yansır; sürpriz bir fark oluşmaz. Standart boyların güncel fiyatları ürün sayfalarımızda açıktır ve teklifiniz için sağlıklı bir referans oluşturur.',
  },
  {
    question: 'Minimum veya maksimum ölçü sınırı var mı?',
    answer:
      'Kesin bir alt-üst sınır yoktur; üretilebilirlik, talep edilen ölçüye ve forma göre değerlendirilir. Ölçülerinizi ilettiğinizde yapılabilirliği aynı görüşmede netleştiriyoruz; gerekirse alternatif ölçü öneriyoruz.',
  },
  {
    question: 'Hangi renklerde üretim yapıyorsunuz?',
    answer:
      'Standart olarak antrasit, bal, beyaz, ham, mavi, sarı ve turuncu renklerde üretiyoruz. Özel ölçü siparişlerde bu renklerin dışında istediğiniz farklı bir renk tonunu — örneğin işletmenizin kurumsal rengini — da uygulayabiliyoruz.',
  },
  {
    question: 'Özel ölçü üretim ne kadar sürer?',
    answer:
      'Üretim süresi saksının ölçüsüne ve sipariş adedine göre değişir. Ölçülerinizi ilettiğinizde tahmini üretim ve teslimat süresi sipariş öncesinde sizinle netleştirilir.',
  },
  {
    question: 'Köşe (L form) veya farklı formda üretim yapıyor musunuz?',
    answer:
      'Köşe dönüşleri çoğu projede iki saksının dik açıyla birleştirilmesiyle (modüler dizilim) çözülür ve bu yöntem hem üretim hem teslimat açısından en sağlıklısıdır. Farklı form talepleriniz için ölçü ve krokinizle bize danışabilirsiniz.',
  },
  {
    question: 'Türkiye genelinde teslimat yapıyor musunuz?',
    answer:
      'Evet; özel ölçü saksılar da standart modeller gibi montajlı paketlenir ve Türkiye geneline kargoyla gönderilir. Teslim aldığınızda kurulum gerektirmeden bitkilendirmeye hazırdır.',
  },
  {
    question: 'Özel ölçü saksılar da dış mekana dayanıklı mı?',
    answer:
      'Evet. Özel ölçü üretilen saksılar da standart modellerimizle aynı şekilde membran kaplama, iki kat boya ve bir kat vernikle korunur; yağmur, nem, güneş ve böceklenmeye karşı dış mekanda uzun yıllar kullanılabilir.',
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

// Ozel olcuyu gerektiren tipik durumlar (gorunur liste + uzun kuyruk kapsami).
const USE_CASES = [
  {
    title: 'Balkon nişi ve kolon arası',
    text: 'Standart 100 cm modülün sığmadığı 70-90 cm\'lik girintiler, kolon araları ve merdiven sahanlıkları; alanın milimine göre üretilen gövdeyle boşluksuz dolar.',
  },
  {
    title: 'Cephe boyu kesintisiz şerit',
    text: 'Kafe ve restoran cephelerinde toplam uzunluk her zaman 100\'ün katı değildir; kalan 40-60 cm\'lik boşluk için tamamlama modülü üretilir, şerit kesintisiz biter.',
  },
  {
    title: 'Farklı yükseklik ihtiyacı',
    text: 'Pencere denizliği altı gibi yükseklik sınırı olan noktalar için 35 cm\'den alçak; rüzgâr perdesi veya mahremiyet için 70 cm\'den yüksek gövdeler üretilebilir.',
  },
  {
    title: 'Kurumsal renk ve proje işleri',
    text: 'Zincir işletmeler, oteller ve peyzaj projeleri için marka renginde, eş ölçülü ve adetli üretim; tüm saksılar aynı tonda ve aynı kalitede teslim edilir.',
  },
];

export default function CustomSizePlanterPage() {
  // Atolye orneklerini gercek urunlerden goster: gorsel + ic link (snapshot'tan,
  // build-time). Blog "Ilgili Urunler" blogu ile ayni kalip.
  const sampleProducts = getAllProducts()
    .filter((p) => Boolean(p.imageUrl))
    .slice(0, 3);

  return (
    <>
      <StructuredData
        data={[
          buildFaqPageSchema(
            'Özel Ölçü Ahşap Saksı Üretimi - İlen Design',
            seoDescription,
            '/ozel-olcu-ahsap-saksi',
            FAQS
          ),
          buildBreadcrumbSchema([
            { name: 'Ana Sayfa', path: '/' },
            { name: 'Özel Ölçü Ahşap Saksı', path: '/ozel-olcu-ahsap-saksi' },
          ]),
          // Service JSON-LD: "ozel olcu uretim" bir HIZMETTIR (fiyatsiz oldugu
          // icin Product degil). Organization'a baglanir; hizmet tipini ve
          // kapsama alanini (TR) netlestirir.
          {
            '@context': 'https://schema.org',
            '@type': 'Service',
            '@id': `${seoCanonicalUrl}#service`,
            name: 'Özel Ölçü Ahşap Saksı Üretimi',
            serviceType: 'Özel ölçü ahşap saksı ve çiçeklik üretimi',
            description: seoDescription,
            provider: { '@id': `${SITE_URL}/#organization` },
            areaServed: { '@type': 'Country', name: 'Türkiye' },
            url: seoCanonicalUrl,
          },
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
              ahşap saksı ve çiçeklikler. Ölçünüzü iletin; net teklifinizi alın,
              saksınız montajlı gelsin.
            </p>
            {/* Guven sinyalleri: satin alma niyetli ziyaretcinin ilk ekranda
                gorecegi uc somut vaat. */}
            <ul className="mx-auto mt-5 flex max-w-3xl flex-wrap items-center justify-center gap-x-6 gap-y-2 text-[13px] font-semibold text-stone-700">
              <li className="inline-flex items-center gap-1.5">
                <span aria-hidden="true" className="h-1.5 w-1.5 rotate-45 bg-[#D4AF37]" />
                Onaysız üretim yok — önce net teklif
              </li>
              <li className="inline-flex items-center gap-1.5">
                <span aria-hidden="true" className="h-1.5 w-1.5 rotate-45 bg-[#D4AF37]" />
                Atölyede el işçiliği üretim
              </li>
              <li className="inline-flex items-center gap-1.5">
                <span aria-hidden="true" className="h-1.5 w-1.5 rotate-45 bg-[#D4AF37]" />
                Türkiye geneline montajlı teslim
              </li>
            </ul>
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
                Hangi Durumlarda Özel Ölçü Gerekir?
              </h2>
              <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                {USE_CASES.map((item) => (
                  <li key={item.title} className="rounded-xl border border-stone-100 bg-stone-50/60 p-4">
                    <h3 className="font-semibold text-stone-900">{item.title}</h3>
                    <p className="mt-1 text-[14.5px] leading-relaxed">{item.text}</p>
                  </li>
                ))}
              </ul>
            </section>

            <section>
              <h2 className="mb-4 text-2xl font-normal text-stone-950">
                Ölçü Nasıl Alınır? (Doğru Ölçünün 4 Kuralı)
              </h2>
              <p className="leading-relaxed">
                Doğru teklif doğru ölçüyle başlar. Şu dört kural, ölçü hatasından
                kaynaklanan sürprizleri ortadan kaldırır:
              </p>
              <ol className="mt-3 list-decimal space-y-2 pl-5 leading-relaxed">
                <li>
                  <strong>Üç ölçüyü de alın:</strong> uzunluk (saksının yatay boyu),
                  derinlik (duvardan dışarı taşma) ve yükseklik. Standart
                  modellerimizde bu değerler 100 cm uzunluk, 30 cm derinlik ve
                  35-70 cm yüksekliktir — özel üretimde üçü de değişebilir.
                </li>
                <li>
                  <strong>Pay bırakın:</strong> niş ve kolon arası gibi sıkı
                  yerleşimlerde her kenardan 1-2 cm boşluk bırakın; yerleştirme ve
                  hava sirkülasyonu için gereklidir.
                </li>
                <li>
                  <strong>Zemini kontrol edin:</strong> eğimli zeminlerde en alçak ve
                  en yüksek noktayı not edin; gerekirse öneriyi buna göre veririz.
                </li>
                <li>
                  <strong>Fotoğraf ekleyin:</strong> alanın bir-iki fotoğrafı, ölçüyle
                  birlikte geldiğinde hem üretilebilirliği hem doğru boy önerisini
                  hızlandırır.
                </li>
              </ol>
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
                yer alır; özel ölçü teklifiniz de bu fiyatlarla tutarlı bir mantıkla
                hesaplanır.
              </p>
            </section>

            <section>
              <h2 className="mb-4 text-2xl font-normal text-stone-950">
                Özel Renk: Kurumsal Kimliğinize Birebir Uyum
              </h2>
              <p className="leading-relaxed">
                Özel üretim yalnızca ölçüyle sınırlı değildir. Standart yedi rengin
                (antrasit, bal, beyaz, ham, mavi, sarı, turuncu) dışında; tabelanızla,
                cephenizle ya da iç mekân paletinizle birebir eşleşen özel renk
                tonunda üretim yapıyoruz. Zincir işletmelerde bu, şubeler arası görsel
                standart demektir: her şube aynı ton, aynı ölçü, aynı kalite.
                Uygulama örneklerimizi{' '}
                <Link href="/calismalarimiz" className="font-semibold text-[#8a6d1f] underline-offset-2 hover:underline">
                  çalışmalarımız sayfasında
                </Link>{' '}
                görebilirsiniz.
              </p>
            </section>

            {sampleProducts.length > 0 && (
              <section aria-label="Atölyeden örnekler">
                <h2 className="mb-4 text-2xl font-normal text-stone-950">
                  Atölyemizin İşçiliğinden Örnekler
                </h2>
                <p className="mb-5 leading-relaxed">
                  Özel ölçü saksınız, aşağıdaki standart modellerle aynı atölyede,
                  aynı malzeme ve işçilikle üretilir — fark yalnızca ölçülerdedir:
                </p>
                <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 sm:gap-5">
                  {sampleProducts.map((product) => (
                    <li key={product.id}>
                      <Link href={getProductPath(product)} className="group block">
                        <span className="block overflow-hidden rounded-xl ring-1 ring-stone-200">
                          <img
                            src={resizeImageUrl(product.imageUrl ?? '', { width: 400 })}
                            alt={product.name}
                            loading="lazy"
                            decoding="async"
                            className="aspect-square w-full object-cover transition-transform duration-500 ease-out group-hover:scale-105"
                          />
                        </span>
                        <span className="mt-2.5 block truncate text-[14px] font-semibold text-stone-900">
                          {product.name}
                        </span>
                        {typeof product.price === 'number' && (
                          <span className="mt-0.5 block text-[13px] font-medium text-stone-500">
                            {product.price.toLocaleString('tr-TR')} ₺
                          </span>
                        )}
                      </Link>
                    </li>
                  ))}
                </ul>
              </section>
            )}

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
                boylar, yedi renk seçeneğiyle hazır. Hangi boyun size uyduğundan emin
                değilseniz{' '}
                <Link
                  href="/blog/dis-mekan-ahsap-saksi-nasil-secilir-boyut-ve-dayaniklilik-rehberi"
                  className="font-semibold text-[#8a6d1f] underline-offset-2 hover:underline"
                >
                  boyut seçim rehberimize
                </Link>{' '}
                göz atın. Aradığınız ölçü bu boyların dışındaysa özel ölçü üretim tam
                size göre.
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
              <a
                href={WHATSAPP_HREF}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-6 inline-flex items-center justify-center rounded-full bg-emerald-600 px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-emerald-700"
              >
                Ölçünüzü Gönderin, Teklifinizi Alın
              </a>
            </section>
          </div>
        </div>
      </div>
    </>
  );
}
