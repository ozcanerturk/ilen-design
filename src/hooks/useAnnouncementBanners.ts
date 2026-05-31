import React from 'react';
import type { BannerAnimationMode, TopBannerMessage } from '../components/layout/appHeaderTypes';
import {
  fetchFirestoreHomepageSnapshot,
  getHomepageSnapshotFreshness,
  isHomepageSnapshotLayoutFresh,
  onHomepageSnapshotCached,
  readCachedHomepageSnapshot,
  snapshotAnnouncementMessages,
} from '../services/homepageSnapshot';
import { removeLocalStorageIfPresent, writeJsonLocalStorageIfChanged, writeLocalStorageIfChanged } from '../utils/localStorage';
import { runAfterPageSettled } from '../utils/runAfterCriticalPaint';
import { subscribeToLocalStorageKeys } from '../utils/storageEvents';

const BANNER_COLD_FETCH_DELAY_MS = 2400;
const MARQUEE_LOOP_GROUP_COUNT = 2;
const MARQUEE_MIN_ITEMS_PER_GROUP = 8;
const ANNOUNCEMENT_CACHE_UPDATED_AT_KEY = 'cachedBannerMessagesUpdatedAt';
const ANNOUNCEMENT_CACHE_MAX_AGE_MS = 60 * 1000;
const ANNOUNCEMENT_BANNER_FONT_SIZE = 'clamp(12px, calc(11px + 0.25vw), 14px)';
const ANNOUNCEMENT_BANNER_FONT_WEIGHT = 500;
let hasWarnedLegacyAnnouncementMode = false;

const readCachedBannerMessages = (): TopBannerMessage[] => {
  try {
    const cached = localStorage.getItem('cachedBannerMessages');
    if (!cached) return [];
    const parsed = JSON.parse(cached);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((item): item is TopBannerMessage =>
      item &&
      typeof item === 'object' &&
      typeof item.text === 'string' &&
      item.text.trim().length > 0
    );
  } catch {
    return [];
  }
};

const readBannerCacheState = (): 'true' | 'false' | null => {
  try {
    const value = localStorage.getItem('hasBanner');
    return value === 'true' || value === 'false' ? value : null;
  } catch {
    return null;
  }
};

const readBannerCacheUpdatedAt = () => {
  try {
    const value = Number(localStorage.getItem(ANNOUNCEMENT_CACHE_UPDATED_AT_KEY));
    return Number.isFinite(value) ? value : 0;
  } catch {
    return 0;
  }
};

const isBannerCacheFresh = (updatedAt: number) => {
  if (updatedAt <= 0) return false;
  const age = Date.now() - updatedAt;
  return age >= 0 && age <= ANNOUNCEMENT_CACHE_MAX_AGE_MS;
};

const areBannerMessagesEqual = (a: TopBannerMessage[], b: TopBannerMessage[]) =>
  a.length === b.length &&
  a.every((item, index) =>
    item.text === b[index]?.text &&
    item.position === b[index]?.position &&
    item.animationMode === b[index]?.animationMode &&
    item.animationSpeed === b[index]?.animationSpeed &&
    item.countdownEndsAt === b[index]?.countdownEndsAt &&
    item.isSticky === b[index]?.isSticky &&
    item.order === b[index]?.order
  );

const normalizeAnnouncementSpeed = (speed?: number) => {
  if (typeof speed !== 'number' || Number.isNaN(speed)) return 5;
  return Math.min(10, Math.max(1, Math.round(speed)));
};

const normalizeAnnouncementMode = (mode?: unknown): BannerAnimationMode => {
  if (mode === 'marqueeFast' || mode === 'marqueeSlow') {
    if (!hasWarnedLegacyAnnouncementMode) {
      hasWarnedLegacyAnnouncementMode = true;
      console.warn('Legacy announcement animation mode normalized to marquee:', mode);
    }
    return 'marquee';
  }

  if (
    mode === 'marquee' ||
    mode === 'marqueeReverse' ||
    mode === 'marqueeSingle' ||
    mode === 'slider' ||
    mode === 'countdown'
  ) {
    return mode;
  }
  return 'marquee';
};

const normalizeAnnouncementColor = (value: unknown, fallback: string) =>
  typeof value === 'string' && /^#[0-9a-f]{6}$/iu.test(value.trim())
    ? value.trim()
    : fallback;

const normalizeAnnouncementFontSize = (value: unknown) =>
  typeof value === 'number' && Number.isFinite(value)
    ? Math.min(18, Math.max(9, Math.round(value)))
    : 12;

export const __announcementBannerTestUtils = {
  normalizeAnnouncementMode,
  normalizeAnnouncementSpeed,
  normalizeAnnouncementColor,
  normalizeAnnouncementFontSize,
};

const isPermissionDeniedError = (error: unknown) => {
  const value = error as { code?: unknown; name?: unknown; message?: unknown } | null | undefined;
  return (
    value?.code === 'permission-denied' ||
    value?.name === 'FirebaseError' && typeof value.message === 'string' && value.message.includes('insufficient permissions')
  );
};

const cacheBannerMessages = (items: TopBannerMessage[]) => {
  try {
    if (items.length > 0) {
      writeLocalStorageIfChanged('hasBanner', 'true');
      writeJsonLocalStorageIfChanged('cachedBannerMessages', items);
      writeLocalStorageIfChanged(ANNOUNCEMENT_CACHE_UPDATED_AT_KEY, String(Date.now()));
    } else {
      writeLocalStorageIfChanged('hasBanner', 'false');
      removeLocalStorageIfPresent('cachedBannerMessages');
      writeLocalStorageIfChanged(ANNOUNCEMENT_CACHE_UPDATED_AT_KEY, String(Date.now()));
    }
  } catch {
    // Cache is only a visual fast-path; Firestore remains the source of truth.
  }
};

export const useAnnouncementBanners = (disableRemoteFetch = false) => {
  const initialBannerCacheState = React.useMemo(() => readBannerCacheState(), []);
  const initialBannerCacheUpdatedAt = React.useMemo(() => readBannerCacheUpdatedAt(), []);
  const initialBannerCacheIsFresh = React.useMemo(() => isBannerCacheFresh(initialBannerCacheUpdatedAt), [initialBannerCacheUpdatedAt]);
  const initialCachedBannerMessages = React.useMemo(() => readCachedBannerMessages(), []);
  const initialSnapshot = React.useMemo(() => readCachedHomepageSnapshot(), []);
  const initialSnapshotLayoutFresh = React.useMemo(() => isHomepageSnapshotLayoutFresh(initialSnapshot), [initialSnapshot]);
  const initialSnapshotFreshness = React.useMemo(() => getHomepageSnapshotFreshness(initialSnapshot), [initialSnapshot]);
  const initialSnapshotBannerMessages = React.useMemo(() => snapshotAnnouncementMessages(initialSnapshot), [initialSnapshot]);
  const shouldUseInitialSnapshotBanner = React.useMemo(
    () =>
      initialSnapshotBannerMessages !== null &&
      (
        !initialBannerCacheIsFresh ||
        (initialSnapshotFreshness > 0 && initialSnapshotFreshness >= initialBannerCacheUpdatedAt)
      ),
    [
      initialBannerCacheIsFresh,
      initialBannerCacheUpdatedAt,
      initialSnapshotBannerMessages,
      initialSnapshotFreshness,
    ]
  );
  const initialBannerMessages = React.useMemo(
    () => shouldUseInitialSnapshotBanner
      ? (initialSnapshotBannerMessages || [])
      : initialBannerCacheIsFresh
        ? initialCachedBannerMessages
        : (initialSnapshotBannerMessages || []),
    [
      initialBannerCacheIsFresh,
      initialCachedBannerMessages,
      initialSnapshotBannerMessages,
      shouldUseInitialSnapshotBanner,
    ]
  );
  const initialBannerStateKnown = shouldUseInitialSnapshotBanner
    ? true
    : initialBannerCacheIsFresh
      ? initialCachedBannerMessages.length > 0 || initialBannerCacheState === 'false'
      : initialSnapshotBannerMessages !== null;
  // KRITIK (hydration): ilk render SUNUCU ile birebir ayni olmali. initialBanner
  // Messages localStorage cache'inden (cachedBannerMessages) + snapshot'tan turuyor;
  // sunucuda localStorage yok -> bos, client'ta cache varsa -> dolu banner. Bu fark
  // header ustundeki banner'i farkli render eder -> React #418. Bu yuzden initial
  // state SUNUCU degeriyle (bos / yuklenmemis) baslar; gercek cache degeri hydration
  // SONRASI asagidaki effect ile uygulanir. (CLS: banner alani rezervasyonu
  // bannerLoaded ile yapiliyor; hydration effect'i mount'ta hemen kostugu icin
  // rezervasyon ilk paint'ten cok kisa sonra geri gelir.)
  const [bannerMessages, setBannerMessages] = React.useState<TopBannerMessage[]>([]);
  const [bannerLoaded, setBannerLoaded] = React.useState(false);
  const hasHydratedBannerRef = React.useRef(false);

  React.useEffect(() => {
    if (hasHydratedBannerRef.current) return;
    hasHydratedBannerRef.current = true;
    if (initialBannerMessages.length > 0) {
      setBannerMessages(initialBannerMessages);
    }
    if (initialBannerMessages.length > 0 || initialBannerStateKnown) {
      setBannerLoaded(true);
    }
    // initialBannerMessages/initialBannerStateKnown mount'taki cache snapshot'i;
    // bilerek sadece mount'ta uygulanir (deps bos).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const [bannerIndex, setBannerIndex] = React.useState(0);
  const [singleMarqueeCycle, setSingleMarqueeCycle] = React.useState(0);
  const [hadBannerLastSession] = React.useState<boolean>(initialBannerCacheState === 'true' && initialBannerCacheIsFresh);

  const applyBannerMessages = React.useCallback((items: TopBannerMessage[]) => {
    const normalizedItems = items
      .filter((item) => typeof item?.text === 'string' && item.text.trim().length > 0)
      .map((item) => ({
        ...item,
        position: item.position || 'center',
        animationMode: normalizeAnnouncementMode(item.animationMode),
        animationSpeed: normalizeAnnouncementSpeed(item.animationSpeed),
        countdownEndsAt: typeof item.countdownEndsAt === 'string' ? item.countdownEndsAt : undefined,
        order: item.order ?? 0,
      }))
      .sort((a, b) => (a.order ?? 0) - (b.order ?? 0));

    setBannerMessages((prev) => areBannerMessagesEqual(prev, normalizedItems) ? prev : normalizedItems);
    setBannerLoaded(true);
    setBannerIndex(0);
    cacheBannerMessages(normalizedItems);
  }, []);

  const applySnapshotAnnouncementMessages = React.useCallback((snapshot: Awaited<ReturnType<typeof fetchFirestoreHomepageSnapshot>>) => {
    const messages = snapshotAnnouncementMessages(snapshot);
    if (messages === null) return false;
    applyBannerMessages(messages);
    return true;
  }, [applyBannerMessages]);

  React.useEffect(() => {
    const hasKnownLocalBannerState =
      (
        initialBannerCacheIsFresh &&
        (initialCachedBannerMessages.length > 0 || initialBannerCacheState === 'false')
      ) ||
      shouldUseInitialSnapshotBanner ||
      (
        initialSnapshotLayoutFresh &&
        initialSnapshotBannerMessages !== null
      );
    if (hasKnownLocalBannerState || disableRemoteFetch) {
      setBannerLoaded(true);
      return;
    }

    let isMounted = true;
    let cancelLegacyLoad: (() => void) | undefined;
    const loadLegacyAnnouncementBanners = () => {
      Promise.all([
        import('firebase/firestore/lite'),
        import('../services/firebaseDbLite'),
        import('../services/firebaseAppCheck'),
      ])
        .then(([{ collection, doc: firestoreDoc, getDocs, getDoc, limit, orderBy, query }, { dbLite }, { ensureAppCheck }]) => {
          if (!isMounted) return Promise.reject(new Error('unmounted'));
          return ensureAppCheck()
            .then(() => getDocs(query(collection(dbLite, 'banners'), orderBy('order', 'asc'), limit(8))))
            .then((snapshot) =>
              getDoc(firestoreDoc(dbLite, 'settings', 'announcement'))
                .catch((err) => {
                  if (!isPermissionDeniedError(err)) {
                    console.warn('Banner ayarlari okunamadi, varsayilan/banner ici ayarlar kullaniliyor:', err);
                  }
                  return null;
                })
                .then((settingsSnapshot) => [snapshot, settingsSnapshot] as const)
            );
        })
        .then(([snapshot, settingsSnapshot]) => {
          if (!isMounted) return;
          if (snapshot.empty) {
            applyBannerMessages([]);
            return;
          }

          const settingsData = settingsSnapshot?.exists() ? settingsSnapshot.data() : {};
          const items = snapshot.docs
            .map((d) => ({
              text: d.data().text as string,
              position: (d.data().position as 'left' | 'center' | 'right') || 'center',
              animationMode: normalizeAnnouncementMode(settingsData.animationMode ?? d.data().animationMode),
              animationSpeed: normalizeAnnouncementSpeed((settingsData.animationSpeed as number | undefined) ?? (d.data().animationSpeed as number | undefined)),
              countdownEndsAt: typeof d.data().countdownEndsAt === 'string' ? d.data().countdownEndsAt as string : undefined,
              isSticky: !!d.data().isSticky,
              order: d.data().order as number ?? 0,
            }))
            .sort((a, b) => a.order - b.order);

          applyBannerMessages(items);
        })
        .catch((err) => {
          if (!isMounted) return;
          if (err instanceof Error && err.message === 'unmounted') return;
          console.error('Banner mesajları çekilemedi:', err);
          setBannerLoaded(true);
        });
    };

    fetchFirestoreHomepageSnapshot(true)
      .then((snapshot) => {
        if (!isMounted) return;
        if (applySnapshotAnnouncementMessages(snapshot)) return;
        cancelLegacyLoad = runAfterPageSettled(loadLegacyAnnouncementBanners, BANNER_COLD_FETCH_DELAY_MS);
      })
      .catch(() => {
        if (!isMounted) return;
        cancelLegacyLoad = runAfterPageSettled(loadLegacyAnnouncementBanners, BANNER_COLD_FETCH_DELAY_MS);
      });

    return () => {
      isMounted = false;
      cancelLegacyLoad?.();
    };
  }, [
    applyBannerMessages,
    applySnapshotAnnouncementMessages,
    disableRemoteFetch,
    initialBannerCacheIsFresh,
    initialBannerCacheState,
    initialCachedBannerMessages.length,
    initialSnapshotBannerMessages,
    initialSnapshotLayoutFresh,
    shouldUseInitialSnapshotBanner,
  ]);

  React.useEffect(() => {
    const handleAnnouncementBannersChanged = (event: Event) => {
      const detail = (event as CustomEvent<TopBannerMessage[]>).detail;
      if (Array.isArray(detail)) {
        applyBannerMessages(detail);
      }
    };

    const handleBannerStorageChange = (event: StorageEvent) => {
      if (event.key === 'cachedBannerMessages' || event.key === 'hasBanner' || event.key === ANNOUNCEMENT_CACHE_UPDATED_AT_KEY) {
        applyBannerMessages(readCachedBannerMessages());
      }
    };

    const unsubscribeSnapshot = onHomepageSnapshotCached((snapshot) => {
      applySnapshotAnnouncementMessages(snapshot);
    });

    window.addEventListener('announcementBannersChanged', handleAnnouncementBannersChanged);
    const unsubscribeStorage = subscribeToLocalStorageKeys([
      'cachedBannerMessages',
      'hasBanner',
      ANNOUNCEMENT_CACHE_UPDATED_AT_KEY,
    ], handleBannerStorageChange);

    return () => {
      unsubscribeSnapshot();
      window.removeEventListener('announcementBannersChanged', handleAnnouncementBannersChanged);
      unsubscribeStorage();
    };
  }, [applyBannerMessages, applySnapshotAnnouncementMessages]);

  const hasBannerMessages = bannerMessages.length > 0;
  const activeBannerAnimationMode = hasBannerMessages
    ? normalizeAnnouncementMode(bannerMessages[0]?.animationMode)
    : null;
  const activeBannerAnimationSpeed = hasBannerMessages
    ? normalizeAnnouncementSpeed(bannerMessages[0]?.animationSpeed)
    : 5;
  const shouldUseSingleMarqueeBanner = activeBannerAnimationMode === 'marqueeSingle';
  const shouldUseMarqueeBanner = activeBannerAnimationMode === 'marquee' || activeBannerAnimationMode === 'marqueeReverse';
  const shouldUseSliderBanner = activeBannerAnimationMode === 'slider';
  const shouldUseCountdownBanner = activeBannerAnimationMode === 'countdown';
  const marqueeBannerDuration = React.useMemo(() => {
    if (!shouldUseMarqueeBanner) return 0;
    return Math.max(8, 46 - activeBannerAnimationSpeed * 3.8);
  }, [activeBannerAnimationSpeed, shouldUseMarqueeBanner]);
  const marqueeBannerAnimationName = React.useMemo(
    () => activeBannerAnimationMode === 'marqueeReverse'
      ? 'announcement-marquee-left'
      : 'announcement-marquee-right',
    [activeBannerAnimationMode]
  );

  React.useEffect(() => {
    if (!shouldUseSingleMarqueeBanner) return;
    setBannerIndex(0);
    setSingleMarqueeCycle((prevCycle) => prevCycle + 1);
  }, [activeBannerAnimationMode, activeBannerAnimationSpeed, bannerMessages.length, shouldUseSingleMarqueeBanner]);

  const activeSingleMarqueeMessage = shouldUseSingleMarqueeBanner && bannerMessages.length > 0
    ? bannerMessages[bannerIndex % bannerMessages.length]
    : undefined;
  const activeSingleMarqueeDuration = shouldUseSingleMarqueeBanner
    ? Math.max(5, 15 - activeBannerAnimationSpeed)
    : 0;
  const handleSingleMarqueeEnd = React.useCallback(() => {
    if (bannerMessages.length === 0) return;
    setBannerIndex((prevIndex) => (prevIndex + 1) % bannerMessages.length);
    setSingleMarqueeCycle((prevCycle) => prevCycle + 1);
  }, [bannerMessages.length]);
  const marqueeLoopItems = React.useMemo(() => {
    if (!shouldUseMarqueeBanner || bannerMessages.length === 0) return [];
    const itemRepeatCount = Math.max(1, Math.ceil(MARQUEE_MIN_ITEMS_PER_GROUP / bannerMessages.length));
    const loopItems = Array.from({ length: itemRepeatCount }, () => bannerMessages).flat();

    return Array.from({ length: MARQUEE_LOOP_GROUP_COUNT }, (_, repeat) => ({
      repeat,
      items: loopItems,
      isDuplicateHalf: repeat > 0,
    }));
  }, [bannerMessages, shouldUseMarqueeBanner]);
  const sliderDurationMs = shouldUseSliderBanner
    ? Math.max(1800, 9000 - activeBannerAnimationSpeed * 650)
    : 0;
  const activeSliderMessage = shouldUseSliderBanner && bannerMessages.length > 0
    ? bannerMessages[bannerIndex % bannerMessages.length]
    : undefined;
  const [countdownNow, setCountdownNow] = React.useState(() => Date.now());

  React.useEffect(() => {
    if (!shouldUseSliderBanner || bannerMessages.length <= 1) return;
    const timer = window.setInterval(() => {
      setBannerIndex((prevIndex) => (prevIndex + 1) % bannerMessages.length);
    }, sliderDurationMs);

    return () => window.clearInterval(timer);
  }, [bannerMessages.length, shouldUseSliderBanner, sliderDurationMs]);

  React.useEffect(() => {
    if (!shouldUseCountdownBanner) return;
    const timer = window.setInterval(() => setCountdownNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [shouldUseCountdownBanner]);

  const activeCountdownMessage = shouldUseCountdownBanner
    ? bannerMessages.find((message) => message.countdownEndsAt) || bannerMessages[0]
    : undefined;
  const countdownTargetMs = activeCountdownMessage?.countdownEndsAt
    ? Date.parse(activeCountdownMessage.countdownEndsAt)
    : Number.NaN;
  const countdownRemainingMs = shouldUseCountdownBanner && !Number.isNaN(countdownTargetMs)
    ? Math.max(0, countdownTargetMs - countdownNow)
    : 0;
  const countdownParts = shouldUseCountdownBanner ? {
    days: Math.floor(countdownRemainingMs / 86400000),
    hours: Math.floor((countdownRemainingMs % 86400000) / 3600000),
    minutes: Math.floor((countdownRemainingMs % 3600000) / 60000),
    seconds: Math.floor((countdownRemainingMs % 60000) / 1000),
  } : null;
  const activeCountdownText = activeCountdownMessage && countdownParts
    ? `${activeCountdownMessage.text} ${countdownParts.days}g ${String(countdownParts.hours).padStart(2, '0')}s ${String(countdownParts.minutes).padStart(2, '0')}dk ${String(countdownParts.seconds).padStart(2, '0')}sn`
    : undefined;
  // Duyuru bandi gorunumu sabit — admin paneli metin/mod degistirebilir ama
  // bg/yazi/font degerleri burada constants. Border yok. initial-shell (index.html)
  // ayni constants'i hardcode ederek hidratasyon flash'ini onler.
  const activeBannerStyle = React.useMemo(() => ({
    fontFamily: '"Inter", system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
    fontSize: ANNOUNCEMENT_BANNER_FONT_SIZE,
    fontWeight: ANNOUNCEMENT_BANNER_FONT_WEIGHT,
    letterSpacing: '0.035em',
  }), []);

  return React.useMemo(() => ({
    hadBannerLastSession,
    bannerLoaded,
    bannerMessages,
    shouldUseSingleMarqueeBanner,
    bannerIndex,
    singleMarqueeCycle,
    activeSingleMarqueeDuration,
    activeSingleMarqueeMessage,
    onSingleMarqueeEnd: handleSingleMarqueeEnd,
    shouldUseSliderBanner,
    activeSliderMessage,
    shouldUseCountdownBanner,
    activeCountdownText,
    activeBannerStyle,
    shouldReserveAnnouncementSlot: true,
    shouldUseMarqueeBanner,
    marqueeBannerAnimationName,
    marqueeBannerDuration,
    marqueeLoopItems,
  }), [
    activeBannerStyle,
    activeCountdownText,
    activeSingleMarqueeDuration,
    activeSingleMarqueeMessage,
    activeSliderMessage,
    bannerIndex,
    bannerLoaded,
    bannerMessages,
    handleSingleMarqueeEnd,
    hadBannerLastSession,
    marqueeBannerAnimationName,
    marqueeBannerDuration,
    marqueeLoopItems,
    shouldUseCountdownBanner,
    shouldUseMarqueeBanner,
    shouldUseSingleMarqueeBanner,
    shouldUseSliderBanner,
    singleMarqueeCycle,
  ]);
};
