import React, { useState, useEffect } from 'react';
import type { HeroBanner } from '../admin/AdminHeroBanners';
import HeroBannerItem from './HeroBannerItem';
import {
  fetchPublicHomepageSnapshot,
  preloadHomepageHeroImages,
  readCachedHomepageSnapshot,
} from '../../services/homepageSnapshot';

interface HeroBannersSectionProps {
  hasStories?: boolean;
}

const heroBannerSignature = (banners: HeroBanner[] | undefined) =>
  (banners || []).map((banner) => `${banner.id}:${banner.imageUrl || ''}:${banner.title || ''}:${banner.order || 0}`).join('|');

const HeroBannersSection: React.FC<HeroBannersSectionProps> = ({ hasStories = false }) => {
  const initialSnapshot = React.useMemo(() => readCachedHomepageSnapshot(), []);
  const initialHeroBannersRef = React.useRef<HeroBanner[]>(initialSnapshot?.heroBanners || []);
  const [heroBanners, setHeroBanners] = useState<HeroBanner[]>(() => initialSnapshot?.heroBanners || []);
  const [isLoadingBanners, setIsLoadingBanners] = useState(() => (initialSnapshot?.heroBanners?.length || 0) === 0);

  useEffect(() => {
    preloadHomepageHeroImages({ version: 1, heroBanners: initialHeroBannersRef.current });

    let isMounted = true;
    const applySnapshotBanners = (snapshot: Awaited<ReturnType<typeof fetchPublicHomepageSnapshot>>) => {
      if (!isMounted || !snapshot?.heroBanners?.length) return false;
      const nextHeroBanners = snapshot.heroBanners;
      preloadHomepageHeroImages(snapshot);
      setHeroBanners((prev) => heroBannerSignature(prev) === heroBannerSignature(nextHeroBanners) ? prev : nextHeroBanners);
      setIsLoadingBanners(false);
      return true;
    };

    fetchPublicHomepageSnapshot()
      .then((snapshot) => {
        if (!applySnapshotBanners(snapshot) && isMounted) {
          setIsLoadingBanners(false);
        }
      })
      .catch((err) => {
        console.error('Hero bannerlar yüklenirken hata:', err);
        if (isMounted) setIsLoadingBanners(false);
      });

    return () => {
      isMounted = false;
    };
  }, []);

  const showSkeleton = isLoadingBanners && heroBanners.length === 0;

  const getBannerShellClass = (banner: Partial<HeroBanner>, idx: number) => {
    const isFirst = idx === 0;
    const isLeadBanner = idx === 0;
    let widthClass = isFirst ? 'w-full md:w-[calc(50%-6px)] lg:w-[calc(66.666%-6px)]' : 'w-full md:w-[calc(50%-6px)] lg:w-[calc(33.333%-6px)]';
    if (banner.width && banner.width !== 'auto') {
      if (banner.width === '1/4') { widthClass = `w-full md:w-[calc(50%-6px)] lg:w-[calc(25%-9px)]`; }
      else if (banner.width === '1/3') { widthClass = `w-full md:w-[calc(50%-6px)] lg:w-[calc(33.333333%-8px)]`; }
      else if (banner.width === '1/2') { widthClass = `w-full md:w-[calc(50%-6px)] lg:w-[calc(50%-6px)]`; }
      else if (banner.width === '2/3') { widthClass = `w-full md:w-[calc(50%-6px)] lg:w-[calc(66.666667%-6px)]`; }
      else if (banner.width === '3/4') { widthClass = `w-full md:w-[calc(50%-6px)] lg:w-[calc(75%-4px)]`; }
      else if (banner.width === 'full') { widthClass = `w-full`; }
    } else if (!banner.width || banner.width === 'auto') {
      widthClass = 'w-full md:w-[calc(50%-6px)] lg:flex-1 lg:min-w-[300px]';
    }
    return `${widthClass} ${isLeadBanner ? 'h-[400px]' : 'h-[350px]'} md:h-[420px] lg:h-[560px]`;
  };

  return (
    <header
      className="pb-4 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto w-full overflow-hidden"
      style={{ paddingTop: hasStories ? 16 : 'calc(var(--app-header-height, 112px) + 12px)' }}
    >
      <div className="flex flex-wrap gap-3">
        {showSkeleton ? (
          [{ id: 'skeleton-1', width: 'full' }].map((banner, idx) => {
            return (
              <div key={`skeleton-${banner.id || idx}`} className={`${getBannerShellClass(banner, idx)} bg-transparent animate-pulse rounded-2xl`}></div>
            );
          })
        ) : heroBanners.map((banner, idx) => (
          <HeroBannerItem key={banner.id} banner={banner} isFirst={idx === 0 && heroBanners.length > 1} idx={idx} />
        ))}
      </div>
    </header>
  );
};

export default HeroBannersSection;
