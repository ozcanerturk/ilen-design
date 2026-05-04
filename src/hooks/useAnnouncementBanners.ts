import React from 'react';
import type { BannerAnimationMode, TopBannerMessage } from '../components/layout/appHeaderTypes';
import { removeLocalStorageIfPresent, writeJsonLocalStorageIfChanged, writeLocalStorageIfChanged } from '../utils/localStorage';
import { runAfterPageSettled } from '../utils/runAfterCriticalPaint';

const BANNER_COLD_FETCH_DELAY_MS = 2400;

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

const areBannerMessagesEqual = (a: TopBannerMessage[], b: TopBannerMessage[]) =>
  a.length === b.length &&
  a.every((item, index) =>
    item.text === b[index]?.text &&
    item.position === b[index]?.position &&
    item.animationMode === b[index]?.animationMode &&
    item.animationSpeed === b[index]?.animationSpeed &&
    item.isSticky === b[index]?.isSticky &&
    item.order === b[index]?.order
  );

const normalizeAnnouncementSpeed = (speed?: number) => {
  if (typeof speed !== 'number' || Number.isNaN(speed)) return 5;
  return Math.min(10, Math.max(1, Math.round(speed)));
};

const normalizeAnnouncementMode = (mode?: unknown): BannerAnimationMode => {
  if (
    mode === 'marquee' ||
    mode === 'marqueeFast' ||
    mode === 'marqueeSlow' ||
    mode === 'marqueeReverse' ||
    mode === 'marqueeSingle' ||
    mode === 'marqueeSingleFast'
  ) {
    return mode;
  }
  return 'marquee';
};

const cacheBannerMessages = (items: TopBannerMessage[]) => {
  try {
    if (items.length > 0) {
      writeLocalStorageIfChanged('hasBanner', 'true');
      writeJsonLocalStorageIfChanged('cachedBannerMessages', items);
    } else {
      writeLocalStorageIfChanged('hasBanner', 'false');
      removeLocalStorageIfPresent('cachedBannerMessages');
    }
  } catch {
    // Cache is only a visual fast-path; Firestore remains the source of truth.
  }
};

export const useAnnouncementBanners = (disableRemoteFetch = false) => {
  const initialBannerCacheState = React.useMemo(() => readBannerCacheState(), []);
  const initialBannerMessages = React.useMemo(() => readCachedBannerMessages(), []);
  const [bannerMessages, setBannerMessages] = React.useState<TopBannerMessage[]>(initialBannerMessages);
  const [bannerLoaded, setBannerLoaded] = React.useState(initialBannerMessages.length > 0 || initialBannerCacheState === 'false');
  const [bannerIndex, setBannerIndex] = React.useState(0);
  const [singleMarqueeCycle, setSingleMarqueeCycle] = React.useState(0);
  const [hadBannerLastSession] = React.useState<boolean>(initialBannerCacheState === 'true');

  const applyBannerMessages = React.useCallback((items: TopBannerMessage[]) => {
    const normalizedItems = items
      .filter((item) => typeof item?.text === 'string' && item.text.trim().length > 0)
      .map((item) => ({
        ...item,
        position: item.position || 'center',
        animationMode: normalizeAnnouncementMode(item.animationMode),
        animationSpeed: normalizeAnnouncementSpeed(item.animationSpeed),
        order: item.order ?? 0,
      }))
      .sort((a, b) => (a.order ?? 0) - (b.order ?? 0));

    setBannerMessages((prev) => areBannerMessagesEqual(prev, normalizedItems) ? prev : normalizedItems);
    setBannerLoaded(true);
    setBannerIndex(0);
    cacheBannerMessages(normalizedItems);
  }, []);

  React.useEffect(() => {
    const hasKnownLocalBannerState = initialBannerCacheState === 'false' || initialBannerMessages.length > 0;
    if (hasKnownLocalBannerState || disableRemoteFetch) {
      setBannerLoaded(true);
      return;
    }

    let isMounted = true;
    const cancel = runAfterPageSettled(() => {
      Promise.all([
        import('firebase/firestore/lite'),
        import('../services/firebaseDbLite'),
        import('../services/firebaseAppCheck'),
      ])
        .then(([{ collection, getDocs, limit, orderBy, query }, { dbLite }, { ensureAppCheck }]) =>
          ensureAppCheck().then(() => getDocs(query(collection(dbLite, 'banners'), orderBy('order', 'asc'), limit(8))))
        )
        .then((snapshot) => {
          if (!isMounted) return;
          if (snapshot.empty) {
            applyBannerMessages([]);
            return;
          }

          const items = snapshot.docs
            .map((d) => ({
              text: d.data().text as string,
              position: (d.data().position as 'left' | 'center' | 'right') || 'center',
              animationMode: normalizeAnnouncementMode(d.data().animationMode),
              animationSpeed: normalizeAnnouncementSpeed(d.data().animationSpeed as number | undefined),
              isSticky: !!d.data().isSticky,
              order: d.data().order as number ?? 0,
            }))
            .sort((a, b) => a.order - b.order);

          applyBannerMessages(items);
        })
        .catch((err) => {
          console.error('Banner mesajları çekilemedi:', err);
          setBannerLoaded(true);
        });
    }, BANNER_COLD_FETCH_DELAY_MS);

    return () => {
      isMounted = false;
      cancel();
    };
  }, [applyBannerMessages, disableRemoteFetch, initialBannerCacheState, initialBannerMessages.length]);

  React.useEffect(() => {
    const handleAnnouncementBannersChanged = (event: Event) => {
      const detail = (event as CustomEvent<TopBannerMessage[]>).detail;
      if (Array.isArray(detail)) {
        applyBannerMessages(detail);
      }
    };

    const handleBannerStorageChange = (event: StorageEvent) => {
      if (event.key === 'cachedBannerMessages' || event.key === 'hasBanner') {
        applyBannerMessages(readCachedBannerMessages());
      }
    };

    window.addEventListener('announcementBannersChanged', handleAnnouncementBannersChanged);
    window.addEventListener('storage', handleBannerStorageChange);

    return () => {
      window.removeEventListener('announcementBannersChanged', handleAnnouncementBannersChanged);
      window.removeEventListener('storage', handleBannerStorageChange);
    };
  }, [applyBannerMessages]);

  const activeBannerAnimationMode = normalizeAnnouncementMode(bannerMessages[0]?.animationMode);
  const activeBannerAnimationSpeed = normalizeAnnouncementSpeed(bannerMessages[0]?.animationSpeed);
  const shouldUseSingleMarqueeBanner = ['marqueeSingle', 'marqueeSingleFast'].includes(activeBannerAnimationMode);
  const shouldUseMarqueeBanner = ['marquee', 'marqueeFast', 'marqueeSlow', 'marqueeReverse'].includes(activeBannerAnimationMode);
  const marqueeBannerDuration = React.useMemo(() => {
    if (activeBannerAnimationMode === 'marqueeFast') return 9;
    if (activeBannerAnimationMode === 'marqueeSlow') return 35;
    return Math.max(8, 46 - activeBannerAnimationSpeed * 3.8);
  }, [activeBannerAnimationMode, activeBannerAnimationSpeed]);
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

  const activeSingleMarqueeMessage = bannerMessages.length > 0
    ? bannerMessages[bannerIndex % bannerMessages.length]
    : undefined;
  const activeSingleMarqueeDuration = activeBannerAnimationMode === 'marqueeSingleFast'
    ? 6
    : Math.max(5, 15 - activeBannerAnimationSpeed);
  const handleSingleMarqueeEnd = React.useCallback(() => {
    if (bannerMessages.length === 0) return;
    setBannerIndex((prevIndex) => (prevIndex + 1) % bannerMessages.length);
    setSingleMarqueeCycle((prevCycle) => prevCycle + 1);
  }, [bannerMessages.length]);
  const marqueeLoopItems = React.useMemo(() => {
    if (bannerMessages.length === 0) return [];
    return Array.from({ length: 16 }, (_, repeat) => ({
      repeat,
      items: bannerMessages,
      isDuplicateHalf: repeat >= 8,
    }));
  }, [bannerMessages]);

  return {
    hadBannerLastSession,
    bannerLoaded,
    bannerMessages,
    shouldUseSingleMarqueeBanner,
    bannerIndex,
    singleMarqueeCycle,
    activeSingleMarqueeDuration,
    activeSingleMarqueeMessage,
    handleSingleMarqueeEnd,
    shouldUseMarqueeBanner,
    marqueeBannerAnimationName,
    marqueeBannerDuration,
    marqueeLoopItems,
  };
};
