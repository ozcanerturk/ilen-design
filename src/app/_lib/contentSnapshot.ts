// Server-side icerik (SSS / yorumlar / hakkimizda gorselleri) okuyucu.
// public/homepage-snapshot.json build sirasinda Firebase Functions ile uretilir
// (firebase-functions/exportHomepageSnapshot.js) ve admin'in en son onayladigi
// faqs / testimonials / aboutImages listelerini icerir.
//
// KRITIK: productSnapshot.ts ile ayni desen — fs.readFileSync KULLANMIYORUZ
// (Cloudflare Workers runtime'inda fs yok). JSON'u dogrudan import ediyoruz;
// webpack icerigi bundle'a gomer, hem build-time hem runtime calisir.
//
// Bu modul publicContentQueries.ts'e (client cache + Firebase fetch mantigi)
// BAGLI DEGIL; saf, server-safe. page.tsx (server component) bu fonksiyonlarla
// initial veriyi okuyup interaktif client bilesenine prop olarak gecirir ->
// ilk render (server + client hydration) deterministik ve gercek icerikli olur.
// NOT: hakkimizda (About) gorsellerini AYRI okumuyoruz; About zaten
// productSnapshot.getAboutImages() ile ilk render'i senkron seed ediyor.
// Burada sadece SSS ve yorumlar var.
import type { PublicFaq, PublicTestimonial } from '@/src/services/publicContentQueries';
import snapshotJson from '../../../public/homepage-snapshot.json';

interface RawSnapshot {
  faqs?: unknown;
  faqsKnown?: boolean;
  testimonials?: unknown;
  testimonialsKnown?: boolean;
}

const snapshot = snapshotJson as RawSnapshot;

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null;

const sortByOrder = <T extends { order?: number }>(items: T[]): T[] =>
  [...items].sort((a, b) => (a.order ?? 0) - (b.order ?? 0));

// SSS: build snapshot'tan yayinlanmis sorulari (soru + cevap) okur. faqsKnown
// true degilse (snapshot bu listeyi bilmiyorsa) null doner -> sayfa client
// fetch'ine duser, eski davranis korunur.
export const getSnapshotFaqs = (): PublicFaq[] | null => {
  if (snapshot.faqsKnown !== true || !Array.isArray(snapshot.faqs)) return null;

  const items = snapshot.faqs
    .filter((faq): faq is Record<string, unknown> =>
      isRecord(faq) && typeof faq.id === 'string' && typeof faq.question === 'string' && typeof faq.answer === 'string'
    )
    .map((faq, index) => ({
      id: faq.id as string,
      question: faq.question as string,
      answer: faq.answer as string,
      order: typeof faq.order === 'number' ? faq.order : index,
    }));

  return items.length > 0 ? sortByOrder(items) : null;
};

// Yorumlar: build snapshot'tan yayinlanmis musteri yorumlarini okur.
export const getSnapshotTestimonials = (): PublicTestimonial[] | null => {
  if (snapshot.testimonialsKnown !== true || !Array.isArray(snapshot.testimonials)) return null;

  const items = snapshot.testimonials
    .filter((testimonial): testimonial is Record<string, unknown> =>
      isRecord(testimonial) && typeof testimonial.id === 'string' && typeof testimonial.name === 'string' && typeof testimonial.comment === 'string'
    )
    .map((testimonial, index) => ({
      id: testimonial.id as string,
      name: testimonial.name as string,
      role: typeof testimonial.role === 'string' ? testimonial.role : '',
      comment: testimonial.comment as string,
      rating: typeof testimonial.rating === 'number' ? testimonial.rating : 5,
      order: typeof testimonial.order === 'number' ? testimonial.order : index,
      date: typeof testimonial.date === 'string' ? testimonial.date : '',
    }));

  return items.length > 0 ? sortByOrder(items) : null;
};
