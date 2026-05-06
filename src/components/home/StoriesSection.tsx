import React, { useState, useEffect, useCallback } from 'react';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import {
  fetchPublicHomepageSnapshot,
  readCachedHomepageSnapshot,
  snapshotStoriesKnown,
  DEFAULT_HOMEPAGE_STORY_SETTINGS,
  type HomepageStory,
  type HomepageStorySettings,
} from '../../services/homepageSnapshot';
import { extractYoutubeId } from '../../utils/youtube';

interface StoriesSectionProps {
  onStoriesLoaded: (hasStories: boolean) => void;
  reserveHeaderSpace?: boolean;
}

type HomepageStoryItem = NonNullable<HomepageStory['items']>[number];

const storySignature = (stories: HomepageStory[] | undefined) =>
  (stories || []).map((story) => `${story.id}:${story.thumbnailUrl || ''}:${story.imageUrl || ''}:${story.order || 0}`).join('|');

const storySettingsSignature = (settings: HomepageStorySettings | undefined) =>
  `${settings?.showTitles !== false}`;

const MODAL_FOCUSABLE_SELECTOR = [
  'a[href]',
  'button:not([disabled])',
  'iframe',
  'video[controls]',
  '[tabindex]:not([tabindex="-1"])',
].join(',');

const isEditableKeyboardTarget = (target: EventTarget | null) => {
  if (!(target instanceof HTMLElement)) return false;
  const tagName = target.tagName.toLowerCase();
  return tagName === 'input' || tagName === 'textarea' || tagName === 'select' || target.isContentEditable;
};

const StoryThumbnailImage = ({
  src,
  title,
  priority,
}: {
  src: string;
  title: string;
  priority: boolean;
}) => (
  <>
    <img
      src={src}
      alt={title}
      loading={priority ? 'eager' : 'lazy'}
      fetchPriority={priority ? 'high' : 'auto'}
      decoding={priority ? 'sync' : 'async'}
      className="sr-only"
      referrerPolicy="no-referrer"
    />
    <span
      className="block h-full w-full rounded-full bg-cover bg-center bg-no-repeat"
      style={{ backgroundImage: `url("${src}")`, backgroundPosition: '50% 50%' }}
      aria-hidden="true"
    />
  </>
);

const StoriesSection: React.FC<StoriesSectionProps> = ({ onStoriesLoaded, reserveHeaderSpace = true }) => {
  const initialSnapshot = React.useMemo(() => readCachedHomepageSnapshot(), []);
  const initialStoriesKnown = snapshotStoriesKnown(initialSnapshot);
  const [stories, setStories] = useState<HomepageStory[]>(() => initialSnapshot?.stories || []);
  const [storySettings, setStorySettings] = useState<HomepageStorySettings>(() => initialSnapshot?.storySettings || DEFAULT_HOMEPAGE_STORY_SETTINGS);
  const [isLoadingStories, setIsLoadingStories] = useState(() => !initialStoriesKnown && (initialSnapshot?.stories?.length || 0) === 0);
  const [activeStory, setActiveStory] = useState<number | null>(null);
  const [activeStoryItem, setActiveStoryItem] = useState<number>(0);
  const modalRef = React.useRef<HTMLDivElement | null>(null);
  const previousFocusedElementRef = React.useRef<HTMLElement | null>(null);

  useEffect(() => {
    let isMounted = true;
    const applySnapshotStories = (snapshot: Awaited<ReturnType<typeof fetchPublicHomepageSnapshot>>) => {
      if (!isMounted || !snapshotStoriesKnown(snapshot)) return false;
      const nextStories = snapshot?.stories || [];
      const nextStorySettings = snapshot?.storySettings || DEFAULT_HOMEPAGE_STORY_SETTINGS;
      setStories((prev) => storySignature(prev) === storySignature(nextStories) ? prev : nextStories);
      setStorySettings((prev) => storySettingsSignature(prev) === storySettingsSignature(nextStorySettings) ? prev : nextStorySettings);
      onStoriesLoaded(nextStories.length > 0);
      setIsLoadingStories(false);
      return true;
    };

    fetchPublicHomepageSnapshot()
      .then((snapshot) => {
        if (!applySnapshotStories(snapshot) && isMounted) {
          onStoriesLoaded(false);
          setIsLoadingStories(false);
        }
      })
      .catch((err) => {
        console.error('Hikayeler yüklenirken hata:', err);
        onStoriesLoaded(false);
        if (isMounted) setIsLoadingStories(false);
      });

    return () => {
      isMounted = false;
    };
  }, [initialStoriesKnown, onStoriesLoaded]);

  const showNextStoryItem = useCallback(() => {
    if (activeStory === null) return;
    const story = stories[activeStory];
    const itemsCount = story.items && story.items.length > 0 ? story.items.length : 1;
    if (activeStoryItem < itemsCount - 1) {
      setActiveStoryItem(prev => prev + 1);
    } else if (activeStory < stories.length - 1) {
      setActiveStory(activeStory + 1);
      setActiveStoryItem(0);
    } else {
      setActiveStory(null);
    }
  }, [activeStory, activeStoryItem, stories]);

  const showPrevStoryItem = useCallback(() => {
    if (activeStory === null) return;
    if (activeStoryItem > 0) {
      setActiveStoryItem(prev => prev - 1);
    } else if (activeStory > 0) {
      const prevStory = stories[activeStory - 1];
      const prevItemsCount = prevStory.items && prevStory.items.length > 0 ? prevStory.items.length : 1;
      setActiveStory(activeStory - 1);
      setActiveStoryItem(prevItemsCount - 1);
    }
  }, [activeStory, activeStoryItem, stories]);

  const handleNextStoryItem = useCallback((e?: React.MouseEvent) => {
    e?.stopPropagation();
    showNextStoryItem();
  }, [showNextStoryItem]);

  const handlePrevStoryItem = useCallback((e?: React.MouseEvent) => {
    e?.stopPropagation();
    showPrevStoryItem();
  }, [showPrevStoryItem]);

  const showNextStoryItemRef = React.useRef(showNextStoryItem);
  const showPrevStoryItemRef = React.useRef(showPrevStoryItem);

  useEffect(() => {
    showNextStoryItemRef.current = showNextStoryItem;
    showPrevStoryItemRef.current = showPrevStoryItem;
  }, [showNextStoryItem, showPrevStoryItem]);

  useEffect(() => {
    if (activeStory === null) return undefined;

    previousFocusedElementRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const previousBodyOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const focusFrameId = window.requestAnimationFrame(() => {
      modalRef.current?.focus();
    });

    const handleModalKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        setActiveStory(null);
        return;
      }

      if (event.key === 'ArrowRight' && !isEditableKeyboardTarget(event.target)) {
        event.preventDefault();
        showNextStoryItemRef.current();
        return;
      }

      if (event.key === 'ArrowLeft' && !isEditableKeyboardTarget(event.target)) {
        event.preventDefault();
        showPrevStoryItemRef.current();
        return;
      }

      if (event.key !== 'Tab') return;
      const modalElement = modalRef.current;
      if (!modalElement) return;

      const focusableElements = Array.from(
        modalElement.querySelectorAll<HTMLElement>(MODAL_FOCUSABLE_SELECTOR)
      ).filter((element) => !element.hasAttribute('disabled') && element.getAttribute('aria-hidden') !== 'true');

      if (focusableElements.length === 0) {
        event.preventDefault();
        modalElement.focus();
        return;
      }

      const firstElement = focusableElements[0];
      const lastElement = focusableElements[focusableElements.length - 1];
      const activeElement = document.activeElement;

      if (event.shiftKey && activeElement === firstElement) {
        event.preventDefault();
        lastElement.focus();
      } else if (!event.shiftKey && activeElement === lastElement) {
        event.preventDefault();
        firstElement.focus();
      }
    };

    window.addEventListener('keydown', handleModalKeyDown);
    return () => {
      window.cancelAnimationFrame(focusFrameId);
      window.removeEventListener('keydown', handleModalKeyDown);
      document.body.style.overflow = previousBodyOverflow;
      previousFocusedElementRef.current?.focus();
    };
  }, [activeStory]);

  const renderStoryModal = () => {
    if (activeStory === null || stories.length === 0) return null;
    return (
      <>
        <div
          ref={modalRef}
          role="dialog"
          aria-modal="true"
          aria-label="Hikaye görüntüleyici"
          tabIndex={-1}
          className="fixed inset-0 z-[200] bg-black/95 flex items-center justify-center"
          onClick={() => setActiveStory(null)}
        >
          <button
            onClick={() => setActiveStory(null)}
            aria-label="Hikayeyi kapat"
            className="absolute top-4 right-4 text-white/80 hover:text-white p-2 z-10"
          >
            <X className="w-7 h-7" />
          </button>
          
          <button
            onClick={handlePrevStoryItem}
            aria-label="Önceki hikaye"
            className={`absolute left-4 top-1/2 -translate-y-1/2 text-white/70 hover:text-white p-2 bg-white/10 rounded-full z-10 ${activeStory === 0 && activeStoryItem === 0 ? 'opacity-30 cursor-not-allowed' : ''}`}
            disabled={activeStory === 0 && activeStoryItem === 0}
          >
            <ChevronLeft className="w-7 h-7" />
          </button>

          <button
            onClick={handleNextStoryItem}
            aria-label="Sonraki hikaye"
            className={`absolute right-4 top-1/2 -translate-y-1/2 text-white/70 hover:text-white p-2 bg-white/10 rounded-full z-10`}
          >
            <ChevronRight className="w-7 h-7" />
          </button>

          <div className="flex flex-col items-center justify-center max-w-lg w-full h-full max-h-[90vh] px-4">
            <div
              key={`${activeStory}-${activeStoryItem}`}
              className="relative flex-1 min-h-0 w-full rounded-3xl overflow-hidden shadow-2xl bg-stone-900"
              onClick={(e) => { e.stopPropagation(); handleNextStoryItem(); }}
            >
              {(() => {
                const currentStory = stories[activeStory];
                let type = 'image';
                let src = currentStory.imageUrl || '';

                if (currentStory.items && currentStory.items.length > 0) {
                  const item = currentStory.items[activeStoryItem];
                  if (item) {
                    type = item.type || 'image';
                    src = item.url || '';
                  }
                }

                if (type === 'video') {
                  return (
                    <video
                      src={src}
                      autoPlay
                      playsInline
                      muted={false}
                      controls
                      className="w-full h-full object-contain bg-black"
                    />
                  );
                } else if (type === 'youtube') {
                  const videoId = extractYoutubeId(src);
                  return videoId ? (
                    <div className="w-full h-full flex items-center justify-center bg-black" onClick={e => e.stopPropagation()}>
                      <iframe
                        className="w-full aspect-video"
                        src={`https://www.youtube-nocookie.com/embed/${encodeURIComponent(videoId)}?autoplay=1`}
                        title="YouTube video player"
                        frameBorder="0"
                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                        referrerPolicy="strict-origin-when-cross-origin"
                        allowFullScreen
                      ></iframe>
                    </div>
                  ) : null;
                } else {
                  return (
                    <img
                      src={src}
                      alt={currentStory.title || 'Hikaye'}
                      className="w-full h-full object-contain bg-black"
                      referrerPolicy="no-referrer"
                    />
                  );
                }
              })()}

              <div className="absolute top-0 left-0 right-0 p-4 bg-gradient-to-b from-black/80 to-transparent flex flex-col gap-2 pointer-events-none">
                <div className="flex gap-1">
                  {(() => {
                    const currentStory = stories[activeStory];
                    const itemsCount = currentStory.items && currentStory.items.length > 0 ? currentStory.items.length : 1;
                    return Array.from({ length: itemsCount }).map((_, i) => (
                      <div key={i} className={`h-1 flex-1 rounded-full ${i === activeStoryItem ? 'bg-white' : 'bg-white/30'}`} />
                    ));
                  })()}
                </div>
              </div>

              {storySettings.showTitles !== false && stories[activeStory].title && (
                <div className="absolute bottom-0 left-0 right-0 p-6 bg-gradient-to-t from-black/80 to-transparent pointer-events-none">
                  <p className="text-white font-bold text-lg text-center">{stories[activeStory].title}</p>
                </div>
              )}
            </div>

            {/* Alttaki küçük galeri */}
            {stories[activeStory].items && stories[activeStory].items.length > 1 && (
              <div className="mt-4 w-full overflow-x-auto flex gap-2 justify-center pb-2 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden" onClick={e => e.stopPropagation()}>
                {stories[activeStory].items.map((item: HomepageStoryItem, i: number) => {
                  let thumbSrc = item.url || '';
                  if (item.type === 'youtube') {
                    const videoId = extractYoutubeId(thumbSrc);
                    if (videoId) thumbSrc = `https://img.youtube.com/vi/${videoId}/default.jpg`;
                  }

                  return (
                    <button
                      key={i}
                      onClick={() => setActiveStoryItem(i)}
                      className={`relative w-16 h-16 flex-shrink-0 rounded-lg overflow-hidden border-2 transition-all ${activeStoryItem === i ? 'border-[#D4AF37] scale-110' : 'border-transparent opacity-60 hover:opacity-100'}`}
                    >
                      {item.type === 'video' ? (
                        <video src={item.url || ''} className="block h-full w-full object-cover object-center" style={{ objectPosition: 'center center' }} />
                      ) : (
                        <img src={thumbSrc} className="block h-full w-full object-cover object-center" style={{ objectPosition: 'center center' }} alt="thumb" referrerPolicy="no-referrer" />
                      )}
                      {(item.type === 'video' || item.type === 'youtube') && (
                        <div className="absolute inset-0 bg-black/30 flex items-center justify-center">
                          <div className="w-0 h-0 border-t-4 border-t-transparent border-l-[6px] border-l-white border-b-4 border-b-transparent ml-0.5"></div>
                        </div>
                      )}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </>
    );
  };

  if (isLoadingStories) {
    return (
      <>
        {renderStoryModal()}
        <div
          className="bg-white border-b border-stone-100"
          style={{ paddingTop: reserveHeaderSpace ? 'calc(var(--app-header-height, 112px) + 1px)' : undefined }}
          aria-hidden="true"
        >
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 xl:px-0">
            <div className="flex min-h-[110px] items-center gap-6 px-1 py-3">
              {Array.from({ length: 5 }).map((_, index) => (
                <div key={index} className="flex w-16 flex-shrink-0 flex-col items-center gap-1.5">
                  <div className="h-[78px] w-[78px] rounded-full bg-stone-100" />
                  <div className="h-2 w-12 rounded-full bg-stone-100" />
                </div>
              ))}
            </div>
          </div>
        </div>
      </>
    );
  }

  if (stories.length === 0) {
    return <>{renderStoryModal()}</>;
  }

  return (
    <>
      {renderStoryModal()}
      <div
        className="bg-white border-b border-stone-100 transition-colors duration-300"
          style={{ paddingTop: reserveHeaderSpace ? 'calc(var(--app-header-height, 112px) + 1px)' : undefined }}
      >
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 xl:px-0">
          <div className="flex min-h-[110px] items-center gap-6 overflow-x-auto px-1 py-3 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {stories.map((story, idx) => (
              <button
                key={story.id}
                onClick={() => { setActiveStory(idx); setActiveStoryItem(0); }}
                className="flex w-[78px] flex-shrink-0 flex-col items-center gap-1.5 group hover:scale-105 transition-transform duration-300 origin-bottom"
              >
                <div className="relative h-[78px] w-[78px] shrink-0 rounded-full bg-[linear-gradient(90deg,#0A261D_0%,#6F7435_18%,#D4AF37_42%,#E2C04A_50%,#D4AF37_58%,#6F7435_82%,#0A261D_100%)] shadow-sm transition-shadow duration-300 group-hover:shadow-[0_0_14px_rgba(73,99,53,0.45)]">
                  <div className="absolute inset-[3.5px] rounded-full bg-white" aria-hidden="true" />
                  <div className="absolute inset-[6.5px] grid place-items-center overflow-hidden rounded-full bg-stone-100">
                      {story.thumbnailUrl || story.imageUrl || (story.items && story.items.length > 0 && story.items[0].type === 'image' && story.items[0].url) ? (
                        <StoryThumbnailImage
                          src={story.thumbnailUrl || story.imageUrl || (story.items && story.items[0].url) || ''}
                          title={story.title || 'Hikaye'}
                          priority={idx === 0}
                        />
                      ) : (story.items && story.items.length > 0 && story.items[0].type === 'video' ? (
                        <video src={story.items[0].url} className="block h-full w-full object-cover object-center" style={{ objectPosition: 'center center' }} />
                      ) : (
                        <div className="w-full h-full bg-stone-200"></div>
                      ))}
                  </div>
                </div>
                {storySettings.showTitles !== false && (
                  <span className="w-full truncate text-center text-[10px] font-semibold leading-none text-stone-500 transition-colors group-hover:text-[#c09d2f]">
                    {story.title || 'İsimsiz'}
                  </span>
                )}
              </button>
            ))}
          </div>
        </div>
      </div>
    </>
  );
};

export default StoriesSection;
