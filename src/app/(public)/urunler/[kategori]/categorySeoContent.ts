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
