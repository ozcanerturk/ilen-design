type LocalStorageSubscriber = (event: StorageEvent) => void;

const subscribersByKey = new Map<string, Set<LocalStorageSubscriber>>();
let isStorageDispatcherRegistered = false;

const dispatchLocalStorageEvent = (event: StorageEvent) => {
  if (event.storageArea !== localStorage || !event.key) return;

  subscribersByKey.get(event.key)?.forEach((subscriber) => {
    subscriber(event);
  });
};

const ensureStorageDispatcher = () => {
  if (isStorageDispatcherRegistered || typeof window === 'undefined') return;

  window.addEventListener('storage', dispatchLocalStorageEvent);
  isStorageDispatcherRegistered = true;
};

const removeStorageDispatcherIfIdle = () => {
  if (!isStorageDispatcherRegistered || subscribersByKey.size > 0 || typeof window === 'undefined') return;

  window.removeEventListener('storage', dispatchLocalStorageEvent);
  isStorageDispatcherRegistered = false;
};

export const subscribeToLocalStorageKey = (
  key: string,
  subscriber: LocalStorageSubscriber
) => {
  ensureStorageDispatcher();

  let subscribers = subscribersByKey.get(key);
  if (!subscribers) {
    subscribers = new Set();
    subscribersByKey.set(key, subscribers);
  }

  subscribers.add(subscriber);

  return () => {
    const currentSubscribers = subscribersByKey.get(key);
    if (!currentSubscribers) return;

    currentSubscribers.delete(subscriber);
    if (currentSubscribers.size === 0) {
      subscribersByKey.delete(key);
    }
    removeStorageDispatcherIfIdle();
  };
};

export const subscribeToLocalStorageKeys = (
  keys: string[],
  subscriber: LocalStorageSubscriber
) => {
  const unsubscribers = keys.map((key) => subscribeToLocalStorageKey(key, subscriber));
  return () => {
    unsubscribers.forEach((unsubscribe) => unsubscribe());
  };
};
