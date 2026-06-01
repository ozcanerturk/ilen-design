// `dbLite` — storefront (vitrin) tarafinin Firestore handle'i.
//
// NEDEN AYRI BIR ISIM/DOSYA: Bu re-export, firebaseDb.ts'teki `db` ile AYNI
// instance'a isaret eder; firebaseDb.ts zaten `firebase/firestore/lite` (REST
// tabanli, gercek-zamanli dinleyici YOK, ~bundle dostu) kullanir. Yani "lite"
// adi instance'in degil, kullanim NIYETININ etiketi: storefront sorgulari
// (urunler, kategoriler, banner, blog, homepage snapshot) bilerek bu handle
// uzerinden gider ve `firebase/firestore` (tam, agir, onSnapshot'li) modulunu
// public bundle'a SOKMAZ.
//
// Tek instance'a iki isimle erismek tasarim geregi: cagri yerleri (categoryQueries,
// productQueries, homepageSnapshot, useAnnouncementBanners, blogQueries ...)
// `dbLite` import ederek "bu sorgu lite/storefront yolundan" demis olur. Ileride
// admin tarafi tam Firestore'a tasinirsa sadece bu dosya degisir, cagri yerleri
// degismez. Birlestirip `db`'ye dondurmek 6+ dosyada import degisikligi gerektirir
// ve bu niyet ayrimini kaybettirir; kazanci yok -> bilerek ayri tutuldu.
export { db as dbLite } from './firebaseDb';
