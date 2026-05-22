import { useEffect } from 'react';
import { onHomepageSnapshotCached, getHomepageSnapshotFreshness } from '../services/homepageSnapshot';
import { runAfterCriticalPaint } from '../utils/runAfterCriticalPaint';

let lastSnapshotVersion: number | null = null;
let lastSnapshotFreshness: number | null = null;

type ClearProductQueryCaches = typeof import('../services/productQueryCache')['clearProductQueryCaches'];
type UpdatePublicContentCacheFromSnapshot = typeof import('../services/publicContentQueries')['updatePublicContentCacheFromSnapshot'];

let clearProductQueryCachesPromise: Promise<ClearProductQueryCaches> | null = null;
let updatePublicContentCacheFromSnapshotPromise: Promise<UpdatePublicContentCacheFromSnapshot> | null = null;

const loadClearProductQueryCaches = () => {
  if (!clearProductQueryCachesPromise) {
    clearProductQueryCachesPromise = import('../services/productQueryCache')
      .then(({ clearProductQueryCaches }) => clearProductQueryCaches);
  }
  return clearProductQueryCachesPromise;
};

const loadUpdatePublicContentCacheFromSnapshot = () => {
  if (!updatePublicContentCacheFromSnapshotPromise) {
    updatePublicContentCacheFromSnapshotPromise = import('../services/publicContentQueries')
      .then(({ updatePublicContentCacheFromSnapshot }) => updatePublicContentCacheFromSnapshot);
  }
  return updatePublicContentCacheFromSnapshotPromise;
};

export const useSnapshotSync = () => {
  useEffect(() => {
    const cleanupTasks = new Set<() => void>();
    const scheduleSyncTask = (task: () => void) => {
      const cleanup = runAfterCriticalPaint(() => {
        cleanupTasks.delete(cleanup);
        task();
      }, 2600);
      cleanupTasks.add(cleanup);
    };

    const unsubscribe = onHomepageSnapshotCached((snapshot) => {
      if (snapshot) {
        const currentVersion = snapshot.version;
        const currentFreshness = getHomepageSnapshotFreshness(snapshot);
        
        if (currentVersion !== lastSnapshotVersion || currentFreshness !== lastSnapshotFreshness) {
          lastSnapshotVersion = currentVersion;
          lastSnapshotFreshness = currentFreshness;
          scheduleSyncTask(() => {
            void loadClearProductQueryCaches()
              .then((clearProductQueryCaches) => clearProductQueryCaches());
          });
        }
      } else {
        scheduleSyncTask(() => {
          void loadClearProductQueryCaches()
            .then((clearProductQueryCaches) => clearProductQueryCaches());
        });
      }

      scheduleSyncTask(() => {
        void loadUpdatePublicContentCacheFromSnapshot()
          .then((updatePublicContentCacheFromSnapshot) => updatePublicContentCacheFromSnapshot(snapshot));
      });
    });

    return () => {
      unsubscribe();
      cleanupTasks.forEach((cleanup) => cleanup());
      cleanupTasks.clear();
    };
  }, []);
};
