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

type PageSettledTask = {
  id: number;
  task: () => void;
  dueAt: number;
};

let nextPageSettledTaskId = 0;
let pageSettledTasks: PageSettledTask[] = [];
let pageSettledTimeoutId: number | null = null;
let pageSettledIdleId: number | null = null;

const clearPageSettledSchedule = () => {
  if (pageSettledTimeoutId !== null) {
    window.clearTimeout(pageSettledTimeoutId);
    pageSettledTimeoutId = null;
  }
  if (pageSettledIdleId !== null && 'cancelIdleCallback' in window) {
    window.cancelIdleCallback(pageSettledIdleId);
    pageSettledIdleId = null;
  }
};

const schedulePageSettledFlush = () => {
  if (pageSettledTasks.length === 0) {
    clearPageSettledSchedule();
    return;
  }

  if (pageSettledIdleId !== null) return;

  if (pageSettledTimeoutId !== null) {
    window.clearTimeout(pageSettledTimeoutId);
    pageSettledTimeoutId = null;
  }

  const nextDueAt = Math.min(...pageSettledTasks.map(({ dueAt }) => dueAt));
  const timeoutDelay = Math.max(0, nextDueAt - Date.now());

  pageSettledTimeoutId = window.setTimeout(() => {
    pageSettledTimeoutId = null;

    const flushReadyTasks = () => {
      pageSettledIdleId = null;
      const now = Date.now();
      const readyTasks = pageSettledTasks.filter(({ dueAt }) => dueAt <= now);
      pageSettledTasks = pageSettledTasks.filter(({ dueAt }) => dueAt > now);

      readyTasks.forEach(({ task }) => task());
      schedulePageSettledFlush();
    };

    if ('requestIdleCallback' in window) {
      pageSettledIdleId = window.requestIdleCallback(flushReadyTasks, { timeout: 3000 });
    } else {
      flushReadyTasks();
    }
  }, timeoutDelay);
};

export const runAfterPageSettled = (task: () => void, delay = 2000) => {
  const id = nextPageSettledTaskId++;
  pageSettledTasks.push({
    id,
    task,
    dueAt: Date.now() + delay,
  });
  schedulePageSettledFlush();

  return () => {
    pageSettledTasks = pageSettledTasks.filter((queuedTask) => queuedTask.id !== id);
    schedulePageSettledFlush();
  };
};
