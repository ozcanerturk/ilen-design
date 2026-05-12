import React, { createContext, useContext, ReactNode } from 'react';
import type { TopBannerMessage } from '../components/layout/appHeaderTypes';

type MarqueeLoopItem = {
  repeat: number;
  items: TopBannerMessage[];
  isDuplicateHalf: boolean;
};

export interface AnnouncementContextType {
  bannerLoaded: boolean;
  bannerMessages: TopBannerMessage[];
  shouldUseSingleMarqueeBanner: boolean;
  bannerIndex: number;
  singleMarqueeCycle: number;
  activeSingleMarqueeDuration: number;
  activeSingleMarqueeMessage?: TopBannerMessage;
  onSingleMarqueeEnd: () => void;
  shouldUseSliderBanner: boolean;
  activeSliderMessage?: TopBannerMessage;
  shouldUseCountdownBanner: boolean;
  activeCountdownText?: string;
  activeBannerStyle: React.CSSProperties;
  shouldReserveAnnouncementSlot: boolean;
  shouldUseMarqueeBanner: boolean;
  marqueeBannerAnimationName: string;
  marqueeBannerDuration: number;
  marqueeLoopItems: MarqueeLoopItem[];
}

const AnnouncementContext = createContext<AnnouncementContextType | undefined>(undefined);

export function AnnouncementProvider({
  children,
  value,
}: {
  children: ReactNode;
  value: AnnouncementContextType;
}) {
  return (
    <AnnouncementContext.Provider value={value}>
      {children}
    </AnnouncementContext.Provider>
  );
}

export function useAnnouncementContext() {
  const context = useContext(AnnouncementContext);
  if (context === undefined) {
    throw new Error('useAnnouncementContext must be used within an AnnouncementProvider');
  }
  return context;
}