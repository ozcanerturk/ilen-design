import { runAfterCriticalPaint } from './runAfterCriticalPaint';

const HOME_DEFERRED_SECTION_RELEASE_DELAY_MS = 900;
const HOME_HERO_HYDRATION_DELAY_MS = 0;
const HOME_DEALS_REVEAL_DELAY_MS = 1400;
// 18000 -> 2000: admin panelinden yeni icerik ekleyince ilk kez giren kullanici
// 2 sn icinde Firestore'dan taze veriyi alip stale snapshot'i replace ediyor.
// shouldRefreshHomepageSnapshotFromFirestore 5-dk freshness check'i ile zaten
// gerekli olmayan Firestore okumasini engelliyor (cost guard).
const HOME_BACKGROUND_SNAPSHOT_REFRESH_DELAY_MS = 2000;

export const scheduleHomeHeroHydration = (task: () => void) =>
  runAfterCriticalPaint(task, HOME_HERO_HYDRATION_DELAY_MS);

export const scheduleHomeDeferredSections = (task: () => void) =>
  runAfterCriticalPaint(task, HOME_DEFERRED_SECTION_RELEASE_DELAY_MS);

export const scheduleHomeBackgroundSnapshotRefresh = (task: () => void) =>
  runAfterCriticalPaint(task, HOME_BACKGROUND_SNAPSHOT_REFRESH_DELAY_MS);

export const scheduleHomeDealsReveal = (task: () => void) => {
  const timeoutId = window.setTimeout(task, HOME_DEALS_REVEAL_DELAY_MS);
  return () => window.clearTimeout(timeoutId);
};
