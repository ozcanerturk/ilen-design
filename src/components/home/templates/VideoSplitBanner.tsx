import React from 'react';
import LiteYouTube from '../../LiteYouTube';
import { extractYoutubeId } from '../../../utils/youtube';
import type { HeroBanner } from '../../admin/AdminHeroBanners';
import type { HeroBannerThemeTokens } from '../heroBannerThemes';
import {
  HeroContentBlock,
  type SliderAnimationProps,
} from '../heroTemplateShared';

const VideoSplitBanner = React.memo(({
  banner,
  isSliderActive,
  sliderAnimationKey,
  theme,
}: { banner: HeroBanner; theme: HeroBannerThemeTokens } & SliderAnimationProps) => {
  const videoFirst = banner.splitMediaSide === 'left';
  const videoId = extractYoutubeId(banner.youtubeUrl);

  return (
    <div className={`hero-template hero-template-video-split relative flex h-full min-h-0 overflow-hidden flex-row ${theme.rootBgClass}`}>
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_22%_22%,rgba(212,175,55,0.18),transparent_34%),linear-gradient(135deg,rgba(255,255,255,0.06),transparent_32%)]" />
      <div
        className={`hero-template-pad relative flex min-w-0 flex-1 flex-col overflow-hidden ${theme.contentBgClass}`}
        style={{ order: videoFirst ? 2 : 1 }}
      >
        <span className="pointer-events-none absolute -left-10 bottom-0 font-serif text-[110px] sm:text-[150px] md:text-[190px] leading-none text-white/[0.035]" aria-hidden>İ</span>
        <HeroContentBlock
          banner={banner}
          theme={theme}
          sliderAnimationKey={sliderAnimationKey}
          isSliderActive={isSliderActive}
          contentKey="video-split-content"
          primaryButtonFallback="Hemen İncele"
        />
      </div>

      <div
        className="relative flex min-w-0 flex-1 flex-col justify-center p-2 sm:p-4 md:p-7"
        style={{ order: videoFirst ? 1 : 2 }}
      >
        {banner.videoTitle && (
          <div className="mb-1 text-center text-[9px] font-bold uppercase tracking-[0.16em] text-[#D4AF37] sm:mb-3 sm:text-[11px] sm:tracking-[0.22em]">
            {banner.videoTitle}
          </div>
        )}
        <div className="hero-video-frame group relative aspect-video overflow-hidden rounded-[28px] border border-white/12 bg-black/35 shadow-[0_24px_70px_rgba(0,0,0,0.42)] ring-1 ring-[#D4AF37]/25">
          {videoId ? (
            <LiteYouTube
              videoId={videoId}
              title={banner.videoTitle || banner.title || 'Hero video'}
              className="h-full w-full pointer-events-auto"
              thumbnailQuality="maxres"
              playButtonVariant="glass"
            />
          ) : (
            <div className="flex h-full w-full flex-col items-center justify-center bg-[#10271b] px-6 text-center">
              <div className="mb-3 flex h-14 w-14 items-center justify-center rounded-full border border-[#D4AF37]/45 bg-white/8 text-[#D4AF37]">
                <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor" aria-hidden><path d="M8 5v14l11-7z" /></svg>
              </div>
              <span className="text-sm font-semibold text-white">Video bağlantısı ekleyin</span>
              <span className="mt-1 text-xs text-white/45">YouTube URL girildiğinde burada oynatılır</span>
            </div>
          )}
          <div className="pointer-events-none absolute inset-0 rounded-[28px] border border-white/10" />
        </div>
      </div>
    </div>
  );
});

VideoSplitBanner.displayName = 'VideoSplitBanner';

export default VideoSplitBanner;
