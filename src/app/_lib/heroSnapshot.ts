// Server-safe hero banner veri yolu.
//
// PERF: Anasayfa hero'su artik server-render ediliyor (LCP gorseli + baslik
// ham HTML'de). Bunun icin hero verisini SERVER'da, build-time'da uretilen
// public/homepage-snapshot.json'dan okumamiz gerek.
//
// KRITIK: src/services/homepageSnapshot.ts'i IMPORT ETMIYORUZ. O modul agir bir
// CLIENT servisi (localStorage yardimcilari, subscribeToLocalStorageKey,
// process.env tabanli dev kontrolleri). Server component'inden import edilirse gereksiz/uyumsuz
// kod bundle'a girer. Bunun yerine JSON'u dogrudan import ediyoruz; webpack
// icerigini bundle'a gomer (fs YOK) ve hem build-time hem runtime calisir.
// Ayni izolasyon kalibi heroPreload.ts ve productSnapshot.ts'te de uygulandi.
//
// Pure tip ve sabitleri client servisinden re-export ediyoruz (bunlar sadece
// type/const, runtime client kodu degil).
import type { HeroBanner } from '@/src/components/admin/AdminHeroBanners';
import {
  DEFAULT_HOMEPAGE_HERO_SLIDER_SETTINGS,
  type HomepageHeroLayout,
  type HomepageHeroSliderSettings,
} from '@/src/services/homepageSnapshot';
import homepageSnapshot from '../../../public/homepage-snapshot.json';

export type { HomepageHeroLayout, HomepageHeroSliderSettings };
export { DEFAULT_HOMEPAGE_HERO_SLIDER_SETTINGS };

const snapshot = homepageSnapshot as unknown as {
  heroBanners?: HeroBanner[];
  heroLayout?: HomepageHeroLayout;
  heroSliderSettings?: HomepageHeroSliderSettings;
  heroBannersKnown?: boolean;
};

// Build-time snapshot'taki hero banner'lar. Sira snapshot'ta yazildigi gibi
// korunur (exporter zaten order'a gore yaziyor). HeroBannersSection bunlari
// initial state olarak alir; client-ilk-render bu ayni veriyle seed'lendigi
// icin SSR HTML'i ile birebir esit olur (hydration mismatch yok).
export function getHeroBanners(): HeroBanner[] {
  return snapshot?.heroBanners ?? [];
}

export function getHeroLayout(): HomepageHeroLayout {
  return snapshot?.heroLayout ?? 'flex';
}

export function getHeroSliderSettings(): HomepageHeroSliderSettings {
  return snapshot?.heroSliderSettings ?? DEFAULT_HOMEPAGE_HERO_SLIDER_SETTINGS;
}

// Snapshot hero banner'lari "biliyor mu" (Firestore'dan dogrulanmis/export
// edilmis mi). True ise HeroBannersSection ilk render'da skeleton GOSTERMEZ
// (server zaten gercek banner'i cizdi). Snapshot exporter heroBannersKnown'i
// banner export ettiginde true yazar.
export function getHeroBannersKnown(): boolean {
  return snapshot?.heroBannersKnown === true;
}
