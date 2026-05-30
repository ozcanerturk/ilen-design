import { runAfterCriticalPaint } from './runAfterCriticalPaint';

const HOME_DEFERRED_SECTION_RELEASE_DELAY_MS = 900;
const HOME_HERO_HYDRATION_DELAY_MS = 0;
const HOME_DEALS_REVEAL_DELAY_MS = 1400;
const HOME_SNAPSHOT_FALLBACK_DELAY_MS = 2400;
// Firestore/AppCheck dogrulamalari ilk LCP hattina girmesin. Public snapshot
// ilk gorunumu verir; admin save sonrasi tazelik manuel "Canliya Yayinla" ile gelir,
// bu arka plan kontrolu yalnizca gec kalan edge case'leri yakalar.
const HOME_BACKGROUND_SNAPSHOT_REFRESH_DELAY_MS = 12000;

export const scheduleHomeHeroHydration = (task: () => void) =>
  runAfterCriticalPaint(task, HOME_HERO_HYDRATION_DELAY_MS);

export const scheduleHomeDeferredSections = (task: () => void) =>
  runAfterCriticalPaint(task, HOME_DEFERRED_SECTION_RELEASE_DELAY_MS);

export const scheduleHomeSnapshotFallback = (task: () => void) =>
  runAfterCriticalPaint(task, HOME_SNAPSHOT_FALLBACK_DELAY_MS);

export const scheduleHomeBackgroundSnapshotRefresh = (task: () => void) =>
  runAfterCriticalPaint(task, HOME_BACKGROUND_SNAPSHOT_REFRESH_DELAY_MS);

export const scheduleHomeDealsReveal = (task: () => void) => {
  const timeoutId = window.setTimeout(task, HOME_DEALS_REVEAL_DELAY_MS);
  return () => window.clearTimeout(timeoutId);
};
