// Versioned localStorage helpers with corruption recovery and QuotaExceeded guards.

const STORAGE_VERSION = 2;

export const STORAGE_KEYS = {
  marks: `oris.marks.v${STORAGE_VERSION}`,
  schedule: `oris.schedule.v${STORAGE_VERSION}`,
  mistakes: `oris.mistakes.v${STORAGE_VERSION}`,
  examDates: `oris.examDates.v${STORAGE_VERSION}`,
  plateOverrides: `oris.plateOverrides.v${STORAGE_VERSION}`,
  customCourses: `oris.customCourses.v${STORAGE_VERSION}`,
  hiddenCourses: `oris.hiddenCourses.v${STORAGE_VERSION}`,
  sources: `oris.sources.v${STORAGE_VERSION}`,
  calibration: `oris.calibration.v${STORAGE_VERSION}`,
  learnerMeta: `oris.learnerMeta.v${STORAGE_VERSION}`,
  onboarded: `oris.onboarded.v${STORAGE_VERSION}`,
  chat: `oris.chat.v${STORAGE_VERSION}`,
  nav: `oris.nav.v${STORAGE_VERSION}`,
  syncCreds: `oris.sync.v${STORAGE_VERSION}`,
  activity: `oris.activity.v${STORAGE_VERSION}`,
  focusTimer: `oris.focusTimer.v${STORAGE_VERSION}`,
};

export function readStorage(key, fallback, validator) {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    if (validator && !validator(parsed)) return fallback;
    return parsed;
  } catch {
    return fallback;
  }
}

export function writeStorage(key, value) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    // Handle QuotaExceededError or restricted storage without crashing the UI
    return false;
  }
}

export function clearOrisStorage() {
  try {
    Object.values(STORAGE_KEYS).forEach((k) => window.localStorage.removeItem(k));
  } catch {
    // Ignore restricted storage errors
  }
}
