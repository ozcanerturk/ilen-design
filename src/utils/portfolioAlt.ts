// Portfolyo gorseli icin SEO + erisilebilirlik dostu alt metni uretir.
// Onceden alt SADECE projectName idi (orn. "Little World Antique") -> ne aranan
// anahtar kelimeyi ne de baglami iceriyordu. Burada proje adi + kategori + konum
// birlestirilip hedef kelime ("dış mekan ahşap saksı projesi") dogal sekilde
// eklenir. Hem Portfolio.tsx (interaktif) hem PortfolioFirstRowSSR.tsx (statik)
// AYNI metni kullansin diye paylasilan helper.
//
// Ornek cikti: "Little World Antique - Kadıköy/İstanbul dış mekan ahşap saksı projesi"

interface PortfolioAltFields {
  projectName?: string;
  category?: string;
  location?: string;
}

export const buildPortfolioImageAlt = (
  item: PortfolioAltFields,
  index: number
): string => {
  const projectName = item.projectName?.trim();
  const category = item.category?.trim();
  const location = item.location?.trim();

  // Kategori "Dış Mekan" gibi geldiginde tekrarli "Dış Mekan dış mekan" olmasin
  // diye, sabit "ahşap saksı projesi" son ekiyle birlesik dogal bir tanim kurariz.
  const base = projectName || `İlen Design çalışması ${index + 1}`;
  const locationPart = location ? ` - ${location}` : '';
  // Kategori zaten "Dış Mekan" ise tekrar etme; degilse kategori + saksı projesi.
  const descriptor =
    category && !/dış\s*mekan/iu.test(category)
      ? `${category} ahşap saksı projesi`
      : 'dış mekan ahşap saksı projesi';

  return `${base}${locationPart} ${descriptor}`.replace(/\s+/g, ' ').trim();
};
