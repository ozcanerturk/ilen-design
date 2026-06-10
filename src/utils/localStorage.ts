const jsonStringCache = new WeakMap<object, string>();
const storageWarningKeys = new Set<string>();

const shouldWarnStorageFailure = () => process.env.NODE_ENV !== 'production';

const warnStorageFailureOnce = (operation: string, key: string, error: unknown) => {
  if (!shouldWarnStorageFailure()) return;

  const warningKey = `${operation}:${key}`;
  if (storageWarningKeys.has(warningKey)) return;

  storageWarningKeys.add(warningKey);
  console.warn(`[localStorage] ${operation} failed for "${key}".`, error);
};

const stringifyJsonValue = (value: unknown) => {
  if (value !== null && typeof value === 'object') {
    const cached = jsonStringCache.get(value);
    if (cached !== undefined) return cached;

    const serialized = JSON.stringify(value);
    if (typeof serialized === 'string') {
      jsonStringCache.set(value, serialized);
    }
    return serialized;
  }

  return JSON.stringify(value);
};

export const writeLocalStorageIfChanged = (key: string, value: string) => {
  try {
    if (localStorage.getItem(key) !== value) {
      localStorage.setItem(key, value);
      return true;
    }
    return false;
  } catch (error) {
    warnStorageFailureOnce('write', key, error);
    if (error instanceof Error && error.name === 'QuotaExceededError') {
      throw error;
    }
    return false;
  }
};

export const readLocalStorage = (key: string) => {
  try {
    return localStorage.getItem(key);
  } catch (error) {
    warnStorageFailureOnce('read', key, error);
    return null;
  }
};

export const writeJsonLocalStorageIfChanged = (key: string, value: unknown) => {
  try {
    const serialized = stringifyJsonValue(value);
    if (typeof serialized !== 'string') {
      warnStorageFailureOnce('serialize', key, new TypeError('Value is not JSON serializable.'));
      return false;
    }

    return writeLocalStorageIfChanged(key, serialized);
  } catch (error) {
    warnStorageFailureOnce('serialize', key, error);
    if (error instanceof Error && error.name === 'QuotaExceededError') {
      throw error;
    }
    return false;
  }
};

export const removeLocalStorageIfPresent = (key: string) => {
  try {
    if (localStorage.getItem(key) !== null) {
      localStorage.removeItem(key);
      return true;
    }
    return false;
  } catch (error) {
    warnStorageFailureOnce('remove', key, error);
    return false;
  }
};
