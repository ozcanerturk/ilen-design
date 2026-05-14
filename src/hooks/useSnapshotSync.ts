import { useEffect } from 'react';
import { onHomepageSnapshotCached, getHomepageSnapshotFreshness } from '../services/homepageSnapshot';
import { runAfterCriticalPaint } from '../utils/runAfterCriticalPaint';

let lastSnapshotVersion: number | null = null;
let lastSnapshotFreshness: number | null = null;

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
            void import('../services/productQueries')
              .then(({ clearProductQueryCaches }) => clearProductQueryCaches());
          });
        }
      } else {
        scheduleSyncTask(() => {
          void import('../services/productQueries')
            .then(({ clearProductQueryCaches }) => clearProductQueryCaches());
        });
      }

      scheduleSyncTask(() => {
        void import('../services/publicContentQueries')
          .then(({ updatePublicContentCacheFromSnapshot }) => updatePublicContentCacheFromSnapshot(snapshot));
      });
    });

    return () => {
      unsubscribe();
      cleanupTasks.forEach((cleanup) => cleanup());
      cleanupTasks.clear();
    };
  }, []);
};
