import { useEffect } from 'react';
import { onHomepageSnapshotCached, getHomepageSnapshotFreshness } from '../services/homepageSnapshot';
import { clearProductQueryCaches } from '../services/productQueries';
import { updatePublicContentCacheFromSnapshot } from '../services/publicContentQueries';

let lastSnapshotVersion: number | null = null;
let lastSnapshotFreshness: number | null = null;

export const useSnapshotSync = () => {
  useEffect(() => {
    const unsubscribe = onHomepageSnapshotCached((snapshot) => {
      if (snapshot) {
        const currentVersion = snapshot.version;
        const currentFreshness = getHomepageSnapshotFreshness(snapshot);
        
        if (currentVersion !== lastSnapshotVersion || currentFreshness !== lastSnapshotFreshness) {
          lastSnapshotVersion = currentVersion;
          lastSnapshotFreshness = currentFreshness;
          clearProductQueryCaches();
        }
      } else {
        clearProductQueryCaches();
      }

      updatePublicContentCacheFromSnapshot(snapshot);
    });

    return unsubscribe;
  }, []);
};
