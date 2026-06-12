// Kategori sayfalarinin ALTINDA gosterilen GORUNUR SEO icerik blogu (acıklama +
// SSS). Amac: Google'a bu sayfanin hedef anahtar kelime ('dış mekan ahşap saksı'
// vb.) konusunda DERIN, ozgun icerik sundugunu kanitlamak. Onceden kategori
// sayfasinda urun listesi disinda metin YOKTU (thin content); rakipler 400-800
// kelimelik kategori acıklamasi + SSS yaziyor. Bu blok hem kelime derinligi hem
// de FAQPage structured data (bkz. page.tsx) icin kaynak.
//
// NOT: Bu icerik koda gomulu (admin'den degil) cunku az sayida sabit kategori var
// ve metinler editoryal/SEO-odakli. Yeni kategori eklenirse buraya da girilmeli;
// girilmemis kategoride blok hic gosterilmez (sessizce atlanir).

export interface CategorySeoFaq {
  question: string;
  answer: string;
}

export interface CategorySeoContent {
  // H1'in HEMEN ALTINDA, ilk ekranda gorunen KISA tanitim cumlesi (lead). Eski
  // "X urun gosteriliyor / Y toplam" sayisi SEO'ya hicbir sey katmadigi icin
  // kaldirildi; yerine hedef anahtar kelimeyi DOGAL iceren, kullaniciya da deger
  // veren tek cumle. Hem gorunur metin (Products.tsx + ProductsFirstRowSSR) hem
  // erken anahtar-kelime sinyali. ~90-160 karakter; keyword-stuffing YOK.
  lead: string;
  // H2 basligi (kategori sayfasinin gorunur H1'inden FARKLI olmali; konuyu genisletir).
  heading: string;
  // Acıklama paragraflari (her biri <p>). Anahtar kelimeleri DOGAL kullanin;
  // keyword-stuffing yapmayin (Google spam sayar).
  paragraphs: string[];
  // SSS: hem gorunur accordion icerigi hem FAQPage JSON-LD kaynagi.
  faqs: CategorySeoFaq[];
}

// Slug -> icerik. Slug'lar gercek kategori slug'lariyla (sitemap) BIREBIR eslesmeli.
export const CATEGORY_SEO_CONTENT: Record<string, CategorySeoContent> = {
  'dis-mekan-ahsap-saksi': {
    lead: 'Özel ölçü üretilen, hava koşullarına dayanıklı dış mekan ahşap saksı modelleri; bahçe, balkon ve teraslar için doğal ahşap dokusuyla.',
    heading: 'Dış Mekan Ahşap Saksı Hakkında',
    paragraphs: [
      'Dış mekan ahşap saksı, doğal ahşabın sıcak dokusunu açık havanın zorlu koşullarına dayanıklı bir yapıyla buluşturur. İlen Design olarak ürettiğimiz tüm dış mekan ahşap saksıları membran kaplama, iki kat boya ve bir kat vernik uygulamasıyla hava, su, nem ve böceklenmeye karşı korunur; böylece bahçe, balkon, teras, kafe ve işletme girişlerinde yıllarca ilk günkü görünümünü korur.',
      'Saksılarımız 35, 50, 60 ve 70 cm genişlik seçenekleriyle, standart 30x100 cm derinlik ve yükseklikte üretilir. Küçük balkon köşelerinden geniş işletme vitrinlerine kadar her alana uygun bir boy bulabilirsiniz. Antrasit, bal, beyaz, ham, mavi, sarı ve turuncu renk seçeneklerinin yanı sıra istediğiniz özel renk ve ölçüde de üretim yapıyoruz.',
      'Her ürün montajlı olarak gönderilir; kutudan çıkardığınız anda bitkilerinizi yerleştirebilirsiniz. El işçiliğiyle üretilen ahşap saksılarımız, mekânınıza hem dekoratif hem de modern bir görünüm kazandırırken doğal malzemenin sağladığı sıcaklığı da korur.',
    ],
    faqs: [
      {
        question: 'Dış mekan ahşap saksı yağmur ve güneşe dayanıklı mı?',
        answer:
          'Evet. Tüm dış mekan ahşap saksılarımız membran kaplama, iki kat boya ve bir kat vernik ile korunur. Bu sayede yağmur, nem, güneş ve böceklenmeye karşı uzun ömürlü dayanıklılık sağlar ve dış mekanda yıllarca kullanılabilir.',
      },
      {
        question: 'Hangi ölçüde ahşap saksı seçmeliyim?',
        answer:
          '35\'lik saksılar balkon köşeleri ve dar alanlar için, 50\'lik saksılar teras ve kafe önleri için, 60\'lık saksılar geniş teras ve işletme girişleri için, 70\'lik saksılar ise vitrin ve büyük bahçeler için idealdir. Bitkinizin boyutuna ve yerleştireceğiniz alana göre seçim yapabilirsiniz.',
      },
      {
        question: 'Özel renk ve ölçüde ahşap saksı üretiyor musunuz?',
        answer:
          'Evet. Standart renk ve ölçülerin dışında, istediğiniz renk ve özel ölçülerde de üretim yapıyoruz. Özel talepleriniz için WhatsApp destek hattımız üzerinden bizimle iletişime geçebilirsiniz.',
      },
      {
        question: 'Ahşap saksılar montajlı mı gönderiliyor?',
        answer:
          'Evet, tüm ahşap saksılarımız montajlı şekilde gönderilir. Ürünü teslim aldığınız anda kullanıma hazırdır; ayrıca bir kurulum gerektirmez.',
      },
      {
        question: 'Dış mekan ahşap saksı kaç yıl dayanır?',
        answer:
          'Membran kaplama, iki kat boya ve vernikle korunan saksılarımız, basit bakım alışkanlıklarıyla (ayda bir yüzey silme, yılda bir vernik kontrolü) dış mekanda 10 yıl ve üzeri kullanım ömrüne rahatça ulaşır.',
      },
      {
        question: 'Dış mekan ahşap saksı fiyatları ne kadar?',
        answer:
          'Fiyatlar saksının boyuna (35-70 cm) ve seçilen renge göre değişir; her modelin güncel fiyatını ürün sayfasında görebilirsiniz. Özel ölçü üretimlerde fiyat, ölçülerinize göre sipariş öncesinde teklif edilir.',
      },
      {
        question: 'Kışın ahşap saksıyı içeri almak gerekir mi?',
        answer:
          'Gerekmez; koruma katmanları kış koşullarına uygundur ve saksılar dört mevsim dışarıda kalabilir. Çok sert geçen kışlarda saksıyı saçak altına veya duvar dibine çekmek ömrünü daha da uzatır.',
      },
    ],
  },

  // Genel cati kategorisi: "ahşap saksı" basligi. Dis-mekan sayfasiyla
  // KANIBALIZASYON olmamasi icin odak farkli tutuldu: dis-mekan sayfasi
  // dayaniklilik/dis kosul odakli, bu sayfa model yelpazesi + es anlamlilar
  // (ahşap çiçeklik, saksılık) + fiyat/teslimat bilgisi odakli.
  'ahsap-saksi': {
    lead: 'El işçiliği ahşap saksı modelleri: 35-70 cm boy, yedi renk ve özel ölçü seçenekleriyle bahçe, balkon, teras ve işletmeler için.',
    heading: 'Ahşap Saksı Modelleri Hakkında',
    paragraphs: [
      'Ahşap saksı — ahşap çiçeklik veya saksılık olarak da bilinir — bitkilerinize doğal bir yuva sunarken mekânınıza sıcak ve dekoratif bir görünüm kazandırır. İlen Design atölyesinde el işçiliğiyle üretilen tüm ahşap saksılar membran kaplama, iki kat boya ve bir kat vernik ile korunur; bu sayede hem iç mekanda hem de açık havada yıllarca kullanılabilir.',
      'Modellerimiz 35, 50, 60 ve 70 cm yükseklik seçenekleriyle, 30x100 cm formunda üretilir. Antrasit, bal, beyaz, ham, mavi, sarı ve turuncu olmak üzere yedi standart renk arasından seçim yapabilir; dilerseniz istediğiniz özel renk ve özel ölçüde üretim talep edebilirsiniz. 35\'lik seride pervazlı (çerçeve detaylı) modeller de bulunur.',
      'Ahşap saksı fiyatları boy ve renk seçimine göre değişir; her modelin güncel fiyatını ürün sayfasında görebilirsiniz. Siparişleriniz montajlı olarak hazırlanır ve 1-3 iş günü içinde kargoya verilir; kutudan çıkan saksı ek kurulum gerektirmeden kullanıma hazırdır.',
    ],
    faqs: [
      {
        question: 'Ahşap saksı ile ahşap çiçeklik aynı şey mi?',
        answer:
          'Evet; ahşap çiçeklik, ahşap saksı ürün ailesinin yaygın bir diğer adıdır. Sitemizdeki tüm ahşap saksı modelleri çiçek, bitki ve küçük ağaççıklar için çiçeklik olarak kullanılabilir.',
      },
      {
        question: 'Ahşap saksı fiyatları neye göre değişiyor?',
        answer:
          'Fiyatı belirleyen başlıca etkenler saksının boyu (35-70 cm), seçilen renk ve özel ölçü talebidir. Standart modellerin güncel fiyatları ürün sayfalarında yer alır; özel ölçü üretimlerde fiyat, ölçüye göre teklif edilir.',
      },
      {
        question: 'Ahşap saksılar iç mekanda kullanılabilir mi?',
        answer:
          'Evet. Saksılarımız dış mekan koşullarına dayanacak şekilde korunduğu için iç mekanda da gönül rahatlığıyla kullanılır; salon, ofis, mağaza ve kafe içlerinde doğal bir dekor öğesi oluşturur.',
      },
      {
        question: 'Siparişim ne zaman kargoya verilir?',
        answer:
          'Siparişler montajlı şekilde hazırlanır ve genellikle 1-3 iş günü içinde kargoya teslim edilir. Teslimatta ürün kullanıma hazırdır; kurulum gerektirmez.',
      },
      {
        question: 'Ahşap saksı bitki sağlığı için uygun mu?',
        answer:
          'Evet; ahşap doğal bir ısı yalıtkanıdır. Plastik saksılar yaz güneşinde ısınıp kökleri zorlarken, ahşap saksı toprağı serin tutar ve bitkiler toprakla uyumlu bu doğal malzemede genellikle daha sağlıklı gelişir.',
      },
      {
        question: 'Ahşap saksı siparişi nasıl veriliyor?',
        answer:
          'Beğendiğiniz modeli sitedeki sepete ekleyerek sipariş talebinizi oluşturursunuz; teslimat, ödeme ve varsa özel ölçü detayları WhatsApp üzerinden hızlıca netleştirilir. Sorularınız için ürün sayfasındaki iletişim seçeneklerini kullanabilirsiniz.',
      },
      {
        question: 'Ahşap saksının bakımı zor mu?',
        answer:
          'Hayır; ayda bir nemli bezle silmek çoğu zaman yeterlidir. Yılda bir kez yüzeyi gözden geçirip gerekirse ince bir kat vernik tazelemek, saksının ilk günkü görünümünü yıllarca korur.',
      },
    ],
  },

  '35-lik-ahsap-saksi': {
    lead: "35'lik ahşap saksı: 35 cm yüksekliğiyle balkon, pencere önü ve dar alanlar için; pervazlı modelleri ve yedi renk seçeneğiyle.",
    heading: "35'lik Ahşap Saksı Kimler İçin İdeal?",
    paragraphs: [
      "35'lik ahşap saksı, serinin en alçak boyu olarak balkon köşeleri, pencere önleri, merdiven kenarları ve dar geçişler için tasarlanmıştır. 35 cm yükseklik ve 30x100 cm formuyla alanı boğmadan yeşillik katmak isteyenlerin ilk tercihidir; iki ya da üç saksı yan yana dizilerek uzun bir çiçeklik şeridi de oluşturulabilir.",
      'Bu seride düz gövdeli modellerin yanı sıra pervazlı — gövdesi çerçeve çıtasıyla detaylandırılmış — dekoratif modeller de bulunur. Antrasit, bal, beyaz, ham, mavi, sarı ve turuncu renk seçeneklerine ek olarak istediğiniz özel renk ve ölçüde üretim yapılır.',
      'Diğer tüm modellerimiz gibi 35\'lik saksılar da membran kaplama, iki kat boya ve bir kat vernikle hava, su, nem ve böceklenmeye karşı korunur; montajlı gönderilir ve teslim aldığınız anda bitkilendirmeye hazırdır.',
    ],
    faqs: [
      {
        question: 'Pervazlı ahşap saksı ne demek?',
        answer:
          'Pervazlı modellerde saksı gövdesi, yüzeye uygulanan çerçeve (pervaz) çıtalarıyla detaylandırılır. Düz gövdeye göre daha klasik ve işlenmiş bir görünüm sunar; 35\'lik seride pervazlı seçenekler mevcuttur.',
      },
      {
        question: "35'lik saksıya hangi bitkiler ekilebilir?",
        answer:
          'Mevsimlik çiçekler, sardunya, petunya gibi balkon bitkileri, aromatik bitkiler (biberiye, lavanta, nane) ve bodur süs bitkileri 35\'lik boy için idealdir. Daha boylu çalı ve ağaççıklar için 50-70 cm modellere geçmenizi öneririz.',
      },
      {
        question: 'Balkonda yağmura ve güneşe dayanır mı?',
        answer:
          'Evet. Membran kaplama, iki kat boya ve vernik koruması sayesinde açık balkonlarda yağmur, nem ve güneşe karşı uzun ömürlüdür; ilk günkü görünümünü yıllarca korur.',
      },
      {
        question: 'Birden fazla saksı yan yana kullanılabilir mi?',
        answer:
          'Elbette. 100 cm uzunluğundaki saksılar yan yana dizilerek balkon veya teras kenarı boyunca kesintisiz bir yeşil şerit oluşturur; köşe dönüşlerinde de dik açıyla yerleştirilebilir.',
      },
      {
        question: "35'lik ahşap saksının ölçüleri nedir?",
        answer:
          "35'lik saksının yüksekliği 35 cm, taban ölçüsü 30x100 cm'dir. Bu form, dar alanlarda geçişi kapatmadan 1 metrelik kesintisiz bir dikim şeridi sunar.",
      },
      {
        question: "35'lik mi 50'lik mi almalıyım?",
        answer:
          "Pencere önü, dar balkon ve alçak korkuluklu alanlarda 35'lik; teras, kafe önü ve daha boylu bitkiler için 50'lik daha doğru seçimdir. Kararsızsanız alanın fotoğrafıyla WhatsApp üzerinden danışabilirsiniz.",
      },
      {
        question: "35'lik saksıya yaklaşık kaç bitki ekilir?",
        answer:
          '100 cm uzunluğundaki dikim alanına, türe göre değişmekle birlikte yaklaşık 5-6 mevsimlik fide (15-20 cm arayla) rahatça yerleşir. Aromatik bitkilerde 3-4 kök daha ferah bir gelişim sağlar.',
      },
    ],
  },

  '50-lik-ahsap-saksi': {
    lead: "50'lik ahşap saksı: 50 cm yüksekliğiyle teras, kafe önü ve giriş alanları için dengeli boy; yedi renk ve özel ölçü seçeneğiyle.",
    heading: "50'lik Ahşap Saksı Nerelerde Kullanılır?",
    paragraphs: [
      "50'lik ahşap saksı, serinin en çok yönlü boyudur: teraslar, kafe ve restoran önleri, dükkan girişleri ve geniş balkonlar için göz hizasını kapatmadan belirgin bir yeşil hacim oluşturur. 50 cm yükseklik, orta boylu çalılar ve yoğun çiçeklendirme için rahat bir kök derinliği sağlar.",
      'İşletme kullanımında saksılar, oturma alanlarını yaya geçişlerinden ayırmak ya da girişe davetkar bir doğallık katmak için tercih edilir; doğal ahşap dokusu her tarzdaki cepheyle uyum sağlar. Antrasit ve ham tonlar modern cephelerde, bal tonu klasik cephelerde öne çıkar.',
      'Membran kaplama, iki kat boya ve bir kat vernikle korunan gövde, dış mekanda yoğun kullanım altında da formunu korur. Tüm modeller montajlı gönderilir; istediğiniz özel renk ve ölçüde üretim için bizimle iletişime geçebilirsiniz.',
    ],
    faqs: [
      {
        question: "Kafe ve restoran önü için 50'lik boy uygun mu?",
        answer:
          'Evet; 50 cm yükseklik, oturan müşterinin görüşünü kapatmadan alan sınırı oluşturduğu için kafe ve restoran önlerinde en çok tercih edilen boydur. Yan yana dizilerek doğal bir ayırıcı şerit yapılabilir.',
      },
      {
        question: 'Bitkiyi doğrudan saksıya mı ekmeliyim?',
        answer:
          'İki yöntem de kullanılabilir: bitkinizi plastik iç kabıyla yerleştirebilir ya da doğrudan toprak doldurarak ekim yapabilirsiniz. Gövde membran kaplamayla neme karşı korunduğu için her iki kullanımda da uzun ömürlüdür.',
      },
      {
        question: "50'lik saksıya hangi bitkiler uygun?",
        answer:
          'Lavanta, şimşir, taflan gibi orta boy çalılar, süs otları ve yoğun mevsimlik çiçek kombinasyonları 50\'lik boyda çok iyi sonuç verir.',
      },
      {
        question: 'Özel renk veya ölçü sipariş edebilir miyim?',
        answer:
          'Evet. Standart yedi rengin dışında istediğiniz renkte ve mekânınıza özel ölçüde üretim yapıyoruz; WhatsApp hattımızdan ölçülerinizi iletmeniz yeterli.',
      },
      {
        question: "50'lik ahşap saksının ölçüleri nedir?",
        answer:
          "50'lik saksının yüksekliği 50 cm, taban ölçüsü 30x100 cm'dir. Bu denge; göz hizasını kapatmadan belirgin bir yeşil hacim isteyen teras ve işletme önleri için idealdir.",
      },
      {
        question: 'İşletme önü için kaç saksı gerekir?',
        answer:
          'Her saksı 100 cm uzunluğundadır; kaplamak istediğiniz cephe uzunluğunu metre cinsinden ölçmeniz yeterli. Örneğin 4 metrelik bir oturma alanı sınırı için 4 saksı kesintisiz bir şerit oluşturur; aralıklı dizilimde daha az adetle de etki sağlanır.',
      },
      {
        question: 'Sulama suyu ahşaba zarar verir mi?',
        answer:
          'Hayır; gövde içten membran kaplamayla korunduğu için düzenli sulamada zarar görmez. Toprağı taşırmadan, bitkinin ihtiyacı kadar sulamak hem bitki hem saksı için en doğrusudur.',
      },
    ],
  },

  '60-lik-ahsap-saksi': {
    lead: "60'lık ahşap saksı: 60 cm yüksekliğiyle geniş teras, işletme girişi ve vitrin yanları için güçlü bir doğal vurgu.",
    heading: "60'lık Ahşap Saksı Hakkında",
    paragraphs: [
      "60'lık ahşap saksı, geniş teraslarda, mağaza ve işletme girişlerinde, vitrin yanlarında belirgin bir doğal vurgu oluşturmak için tasarlanmıştır. 60 cm yükseklik, boylu çalılar ve küçük ağaççıklar için yeterli kök hacmi sunarken mekâna kurumsal ve düzenli bir görünüm kazandırır.",
      'Cephe boyunca dizildiğinde bina girişine simetrik bir karşılama düzeni kurar; tekil kullanımda ise köşe ve niş alanlarını dolduran güçlü bir dekor öğesidir. Yedi standart rengin yanı sıra kurumsal kimliğinize uygun özel renkte üretim de mümkündür.',
      'El işçiliğiyle üretilen gövde; membran kaplama, iki kat boya ve bir kat vernikle hava koşullarına, neme ve böceklenmeye karşı korunur. Montajlı gönderim sayesinde teslimatta ek kurulum gerektirmez; 1-3 iş günü içinde kargoya verilir.',
    ],
    faqs: [
      {
        question: "İşletme girişi için 60'lık mı 70'lik mi seçmeliyim?",
        answer:
          'Giriş kapısının ve cephenin yüksekliğine göre karar verebilirsiniz: standart vitrin ve girişlerde 60\'lık dengeli bir vurgu sağlar; yüksek tavanlı, geniş cephelerde 70\'lik daha güçlü durur. Kararsızsanız WhatsApp üzerinden cephe fotoğrafınızla bize danışabilirsiniz.',
      },
      {
        question: "60'lık saksının bakımı nasıl yapılır?",
        answer:
          'Düzenli bakım gerektirmez; yüzeyi nemli bir bezle silmeniz yeterlidir. Yıllar içinde yoğun güneş alan yüzeylerde istenirse vernik tazelemesi yapılarak ilk günkü görünüm korunabilir.',
      },
      {
        question: 'Hangi bitkiler için uygundur?',
        answer:
          'Boylu çalılar, taflan ve şimşir toplar, süs otları ve küçük ağaççıklar 60\'lık boyda sağlıklı gelişir; alt kısma mevsimlik çiçek eklenerek katmanlı bir görünüm de oluşturulabilir.',
      },
      {
        question: 'Montaj veya kurulum gerekir mi?',
        answer:
          'Hayır. Tüm saksılarımız atölyemizde monte edilmiş halde paketlenir ve kullanıma hazır teslim edilir.',
      },
      {
        question: "60'lık saksı ne kadar yer kaplar?",
        answer:
          "Taban ölçüsü 30x100 cm'dir; yani duvar dibine yerleştirildiğinde geçişten yalnızca 30 cm alır. 60 cm yüksekliğiyle vitrin camını kapatmadan cepheye belirgin bir yeşil hacim katar.",
      },
      {
        question: 'Toplu sipariş verebilir miyim?',
        answer:
          'Evet; işletmeler, siteler ve peyzaj projeleri için adetli üretim yapıyoruz. Adet, renk ve teslim takvimini WhatsApp üzerinden netleştirip sipariş öncesinde toplu fiyat teklifi sunuyoruz.',
      },
      {
        question: 'Kurumsal renkte üretim mümkün mü?',
        answer:
          'Evet. Standart yedi rengin dışında, işletmenizin kurumsal kimliğine uygun özel renk tonunda üretim yapıyoruz; böylece saksılar tabela ve cephe tasarımınızla bütünleşir.',
      },
    ],
  },

  '70-lik-ahsap-saksi': {
    lead: "70'lik ahşap saksı: serinin en yüksek boyu; vitrin önü, geniş bahçe ve mekan ayırma için bodur ağaçlara uygun derinlik.",
    heading: "70'lik Ahşap Saksı Hakkında",
    paragraphs: [
      "70'lik ahşap saksı, serinin en yüksek boyu olarak vitrin önleri, otel ve işletme girişleri, geniş bahçe ve teraslar için üretilir. 70 cm yükseklik, bodur ağaçlar ve boylu bitkiler için gereken toprak derinliğini sağlar; tek başına bile mekânın karakterini belirleyen bir tasarım öğesidir.",
      'Yan yana dizildiğinde doğal bir paravan / mekan ayırıcı işlevi görür: kafe oturma alanlarını yoldan ayırmak, teras sınırı çizmek veya bahçede bölgeler oluşturmak için boylu bitkilerle birlikte etkili bir yeşil duvar kurar.',
      'Geniş tabanı ve dolu toprak ağırlığıyla rüzgârlı dış alanlarda da dengeli durur. Membran kaplama, iki kat boya ve bir kat vernik koruması; antrasit, bal, beyaz, ham, mavi, sarı, turuncu renk seçenekleri ve özel ölçü üretim imkânıyla birlikte sunulur. Montajlı gönderilir.',
    ],
    faqs: [
      {
        question: "70'lik saksıya bodur ağaç dikilebilir mi?",
        answer:
          'Evet; 70 cm yükseklik, bodur çam, zeytin, limon gibi saksıda yetişen ağaç türleri ve boylu çalılar için yeterli toprak derinliği sağlar. Bitkinin kök ihtiyacına göre seçim yapmanızı öneririz.',
      },
      {
        question: 'Rüzgârda devrilme riski var mı?',
        answer:
          'Saksının 30x100 cm geniş tabanı ve dolduğunda oluşan toprak ağırlığı, rüzgârlı teras ve açık alanlarda dengeli durmasını sağlar. Çok rüzgâr alan noktalarda saksıları yan yana dizmek stabiliteyi daha da artırır.',
      },
      {
        question: 'Mekan ayırıcı (paravan) olarak kullanılabilir mi?',
        answer:
          'Evet; 70\'lik saksılar boylu bitkilerle birlikte kafe, restoran ve teraslarda doğal bir paravan oluşturur. 100 cm uzunluğundaki modüller yan yana eklenerek istenen uzunlukta yeşil bir sınır kurulabilir.',
      },
      {
        question: 'Teslimat nasıl yapılıyor?',
        answer:
          'Siparişiniz montajlı olarak paketlenir ve 1-3 iş günü içinde kargoya verilir; teslim aldığınızda ek kurulum gerektirmeden bitkilendirmeye hazırdır.',
      },
      {
        question: "70'lik saksıda hangi meyve ağaçları yetişir?",
        answer:
          'Bodur limon, bodur portakal ve zeytin gibi saksı kültürüne uygun türler 70 cm toprak derinliğinde sağlıklı gelişir. Meyve ağaçlarında delikli iç kap veya dipte drenaj katmanı kullanmanızı öneririz.',
      },
      {
        question: "70'lik saksı balkon için çok mu büyük?",
        answer:
          'Geniş teras ve büyük balkonlarda rahatça kullanılır; derinliği 1,5 metrenin altındaki balkonlar içinse 35\'lik veya 50\'lik boylar daha dengeli durur. Alanınızın ölçüsünü paylaşırsanız doğru boyu birlikte seçebiliriz.',
      },
      {
        question: 'Saksı toprak veya bitki ile birlikte mi geliyor?',
        answer:
          'Hayır; ürün, montajlı ahşap saksı gövdesi olarak teslim edilir — toprak ve bitki dahil değildir. Bu sayede kargo güvenli olur ve bitki seçimini mekânınıza göre siz yaparsınız.',
      },
    ],
  },
};

export const getCategorySeoContent = (slug: string): CategorySeoContent | null =>
  CATEGORY_SEO_CONTENT[slug] ?? null;

// H1 altindaki KISA tanitim cumlesi. Eski "X urun gosteriliyor" sayisinin yerine
// gelir (sayinin SEO degeri yoktu, kategori sayaci zaten sol panelde rozet olarak
// var). Oncelik sirasi:
//   1) Kategoriye ozel editoryal `lead` (CATEGORY_SEO_CONTENT'te tanimliysa),
//   2) Ozel kategoriler (Tum Urunler / Indirimli / Cok Satanlar) icin sabit metin,
//   3) Diger kategoriler icin kategori adini DOGAL iceren jenerik fallback.
// Tek cumle, hedef anahtar kelimeyi dogal kullanir; keyword-stuffing yok. Hem
// Products.tsx (interaktif) hem ProductsFirstRowSSR (SSR) ayni kaynaktan okur.
const SPECIAL_CATEGORY_LEADS: Record<string, string> = {
  'Tüm Ürünler':
    'El işçiliğiyle üretilen, özel ölçü ve renk seçenekli ahşap saksı, bahçe çiti ve dış mekan tasarımlarının tamamı.',
  'İndirimli Ürünler':
    'İndirimli ahşap saksı ve dış mekan ürünleri; sınırlı süreli fiyatlarla, özel ölçü ve renk seçenekleriyle.',
  'Çok Satanlar':
    'En çok tercih edilen ahşap saksı ve dış mekan tasarım modelleri; özel ölçü ve renk seçenekleriyle.',
};

export const getCategoryLead = (categoryName: string, slug?: string): string => {
  if (slug) {
    const content = CATEGORY_SEO_CONTENT[slug];
    if (content?.lead) return content.lead;
  }
  const special = SPECIAL_CATEGORY_LEADS[categoryName];
  if (special) return special;
  // Jenerik: kategori adini dogal iceren tek cumle.
  return `${categoryName} modellerini özel ölçü ve renk seçenekleriyle keşfedin; dayanıklı, doğal ahşap dış mekan tasarımları.`;
};
