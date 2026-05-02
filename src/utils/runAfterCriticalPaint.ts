export const runAfterCriticalPaint = (task: () => void, delay = 2200) => {
  let idleId: number | null = null;
  const timeoutId = window.setTimeout(() => {
    if ('requestIdleCallback' in window) {
      idleId = window.requestIdleCallback(task, { timeout: 1800 });
    } else {
      task();
    }
  }, delay);

  return () => {
    window.clearTimeout(timeoutId);
    if (idleId !== null && 'cancelIdleCallback' in window) {
      window.cancelIdleCallback(idleId);
    }
  };
};

export const runAfterPageSettled = (task: () => void, delay = 9000) => {
  let idleId: number | null = null;
  const timeoutId = window.setTimeout(() => {
    if ('requestIdleCallback' in window) {
      idleId = window.requestIdleCallback(task, { timeout: 3000 });
    } else {
      task();
    }
  }, delay);

  return () => {
    window.clearTimeout(timeoutId);
    if (idleId !== null && 'cancelIdleCallback' in window) {
      window.cancelIdleCallback(idleId);
    }
  };
};
