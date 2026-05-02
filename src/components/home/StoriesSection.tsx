import React, { useState, useEffect, useCallback } from 'react';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import {
  fetchFirestoreHomepageSnapshot,
  fetchPublicHomepageSnapshot,
  readCachedHomepageSnapshot,
  snapshotStoriesKnown,
} from '../../services/homepageSnapshot';
import { runAfterPageSettled } from '../../utils/runAfterCriticalPaint';

interface StoriesSectionProps {
  onStoriesLoaded: (hasStories: boolean) => void;
}

const storySignature = (stories: any[] | undefined) =>
  (stories || []).map((story) => `${story.id}:${story.thumbnailUrl || ''}:${story.imageUrl || ''}:${story.order || 0}`).join('|');

const StoriesSection: React.FC<StoriesSectionProps> = ({ onStoriesLoaded }) => {
  const initialSnapshot = React.useMemo(() => readCachedHomepageSnapshot(), []);
  const initialStoriesKnown = snapshotStoriesKnown(initialSnapshot);
  const [stories, setStories] = useState<any[]>(() => initialSnapshot?.stories || []);
  const [isLoadingStories, setIsLoadingStories] = useState(() => !initialStoriesKnown && (initialSnapshot?.stories?.length || 0) === 0);
  const [activeStory, setActiveStory] = useState<number | null>(null);
  const [activeStoryItem, setActiveStoryItem] = useState<number>(0);

  useEffect(() => {
    let isMounted = true;

    const applySnapshotStories = (snapshot: Awaited<ReturnType<typeof fetchPublicHomepageSnapshot>>) => {
      if (!isMounted || !snapshotStoriesKnown(snapshot)) return false;
      const nextStories = snapshot?.stories || [];
      setStories((prev) => storySignature(prev) === storySignature(nextStories) ? prev : nextStories);
      onStoriesLoaded(nextStories.length > 0);
      setIsLoadingStories(false);
      return true;
    };

    fetchPublicHomepageSnapshot().then(applySnapshotStories);

    const cancel = runAfterPageSettled(() => {
      fetchFirestoreHomepageSnapshot()
        .then((snapshot) => {
          if (applySnapshotStories(snapshot)) return null;
          return Promise.all([
            import('firebase/firestore/lite'),
            import('../../services/firebaseDbLite'),
            import('../../services/firebaseAppCheck'),
          ]).then(([{ collection, getDocs }, { dbLite }, { ensureAppCheck }]) =>
            ensureAppCheck().then(() => getDocs(collection(dbLite, 'stories')))
          );
        })
        .then((snapshot) => {
          if (!snapshot || !isMounted) return;
          const items: any[] = [];
          snapshot.forEach(doc => items.push({ id: doc.id, ...doc.data() }));
          const sorted = items.sort((a, b) => (a.order || 0) - (b.order || 0));
          setStories(sorted);
          onStoriesLoaded(sorted.length > 0);
        })
        .catch((err) => {
          console.error('Hikayeler yuklenirken hata:', err);
          onStoriesLoaded(false);
        })
        .finally(() => {
          if (isMounted) setIsLoadingStories(false);
        });
    });

    return () => {
      isMounted = false;
      cancel();
    };
  }, [onStoriesLoaded]);

  const handleNextStoryItem = useCallback((e?: React.MouseEvent) => {
    e?.stopPropagation();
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

  const handlePrevStoryItem = useCallback((e?: React.MouseEvent) => {
    e?.stopPropagation();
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

  const renderStoryModal = () => {
    if (activeStory === null || stories.length === 0) return null;
    return (
      <>
        <div
          className="fixed inset-0 z-[200] bg-black/95 flex items-center justify-center"
          onClick={() => setActiveStory(null)}
        >
          <button
            onClick={() => setActiveStory(null)}
            className="absolute top-4 right-4 text-white/80 hover:text-white p-2 z-10"
          >
            <X className="w-7 h-7" />
          </button>
          
          <button
            onClick={handlePrevStoryItem}
            className={`absolute left-4 top-1/2 -translate-y-1/2 text-white/70 hover:text-white p-2 bg-white/10 rounded-full z-10 ${activeStory === 0 && activeStoryItem === 0 ? 'opacity-30 cursor-not-allowed' : ''}`}
            disabled={activeStory === 0 && activeStoryItem === 0}
          >
            <ChevronLeft className="w-7 h-7" />
          </button>

          <button
            onClick={handleNextStoryItem}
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
                let src = currentStory.imageUrl;

                if (currentStory.items && currentStory.items.length > 0) {
                  const item = currentStory.items[activeStoryItem];
                  if (item) {
                    type = item.type;
                    src = item.url;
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
                  const videoId = src.match(/(?:youtu\.be\/|youtube\.com\/(?:embed\/|v\/|watch\?v=|watch\?.+&v=))([^&?]+)/)?.[1];
                  return videoId ? (
                    <div className="w-full h-full flex items-center justify-center bg-black" onClick={e => e.stopPropagation()}>
                      <iframe
                        className="w-full aspect-video"
                        src={`https://www.youtube.com/embed/${videoId}?autoplay=1`}
                        title="YouTube video player"
                        frameBorder="0"
                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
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

              {stories[activeStory].title && (
                <div className="absolute bottom-0 left-0 right-0 p-6 bg-gradient-to-t from-black/80 to-transparent pointer-events-none">
                  <p className="text-white font-bold text-lg text-center">{stories[activeStory].title}</p>
                </div>
              )}
            </div>

            {/* Alttaki küçük galeri */}
            {stories[activeStory].items && stories[activeStory].items.length > 1 && (
              <div className="mt-4 w-full overflow-x-auto flex gap-2 justify-center pb-2 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden" onClick={e => e.stopPropagation()}>
                {stories[activeStory].items.map((item: any, i: number) => {
                  let thumbSrc = item.url;
                  if (item.type === 'youtube') {
                    const videoId = item.url.match(/(?:youtu\.be\/|youtube\.com\/(?:embed\/|v\/|watch\?v=|watch\?.+&v=))([^&?]+)/)?.[1];
                    if (videoId) thumbSrc = `https://img.youtube.com/vi/${videoId}/default.jpg`;
                  }

                  return (
                    <button
                      key={i}
                      onClick={() => setActiveStoryItem(i)}
                      className={`relative w-16 h-16 flex-shrink-0 rounded-lg overflow-hidden border-2 transition-all ${activeStoryItem === i ? 'border-[#D4AF37] scale-110' : 'border-transparent opacity-60 hover:opacity-100'}`}
                    >
                      {item.type === 'video' ? (
                        <video src={item.url} className="w-full h-full object-cover" />
                      ) : (
                        <img src={thumbSrc} className="w-full h-full object-cover" alt="thumb" referrerPolicy="no-referrer" />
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
          className="bg-white dark:bg-stone-900 border-b border-stone-100 dark:border-stone-800"
          style={{ paddingTop: 'calc(var(--app-header-height, 112px) + 8px)' }}
          aria-hidden="true"
        >
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex min-h-[118px] items-center gap-6 px-1 py-4">
              {Array.from({ length: 5 }).map((_, index) => (
                <div key={index} className="flex w-16 flex-shrink-0 flex-col items-center gap-1.5">
                  <div className="h-[78px] w-[78px] rounded-full bg-stone-100 dark:bg-stone-800" />
                  <div className="h-2 w-12 rounded-full bg-stone-100 dark:bg-stone-800" />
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
        className="bg-white dark:bg-stone-900 border-b border-stone-100 dark:border-stone-800 transition-colors duration-300"
        style={{ paddingTop: 'calc(var(--app-header-height, 112px) + 8px)' }}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex min-h-[118px] items-center gap-6 overflow-x-auto px-1 py-4 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {stories.map((story, idx) => (
              <button
                key={story.id}
                onClick={() => { setActiveStory(idx); setActiveStoryItem(0); }}
                className="flex flex-col items-center gap-1.5 flex-shrink-0 group hover:scale-105 transition-transform duration-300 origin-bottom"
              >
                <div className="p-[3px] rounded-full bg-gradient-to-tr from-[#D4AF37] via-amber-400 to-[#0a261d] dark:from-[#D4AF37] dark:to-[#0a261d] shadow-sm group-hover:shadow-[0_0_14px_rgba(212,175,55,0.55)] transition-shadow duration-300">
                  <div className="p-[3px] bg-white dark:bg-stone-900 rounded-full flex items-center justify-center">
                    <div className="w-16 h-16 rounded-full overflow-hidden flex items-center justify-center bg-stone-100 dark:bg-stone-800">
                      {story.thumbnailUrl || story.imageUrl || (story.items && story.items.length > 0 && story.items[0].type === 'image' && story.items[0].url) ? (
                        <img
                          src={story.thumbnailUrl || story.imageUrl || (story.items && story.items[0].url)}
                          alt={story.title || 'Hikaye'}
                          loading={idx === 0 ? 'eager' : 'lazy'}
                          fetchPriority={idx === 0 ? 'high' : 'auto'}
                          decoding={idx === 0 ? 'sync' : 'async'}
                          className="w-full h-full object-cover"
                          referrerPolicy="no-referrer"
                        />
                      ) : (story.items && story.items.length > 0 && story.items[0].type === 'video' ? (
                        <video src={story.items[0].url} className="w-full h-full object-cover" />
                      ) : (
                        <div className="w-full h-full bg-stone-200 dark:bg-stone-700"></div>
                      ))}
                    </div>
                  </div>
                </div>
                <span className="text-[10px] font-semibold text-stone-500 dark:text-stone-400 group-hover:text-[#c09d2f] dark:group-hover:text-[#D4AF37] transition-colors text-center w-16 truncate leading-none">
                  {story.title || 'İsimsiz'}
                </span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </>
  );
};

export default StoriesSection;
