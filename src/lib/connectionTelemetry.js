// Lightweight connection telemetry & latency tracker for Oris Frontier.
// Tracks online/reconnecting/offline state, last active model, and time-to-first-token (ms).

let listeners = new Set();
let snapshot = {
  state: typeof navigator !== "undefined" && !navigator.onLine ? "offline" : "online", // "online" | "reconnecting" | "offline"
  attempt: 0,
  maxAttempts: 3,
  ttftMs: null,
  model: null,
  updatedAt: null,
};

function notify() {
  listeners.forEach((fn) => fn(snapshot));
}

export function getConnectionSnapshot() {
  return snapshot;
}

export function updateConnectionTelemetry(patch) {
  snapshot = {
    ...snapshot,
    ...patch,
    updatedAt: Date.now(),
  };
  notify();
}

export function subscribeConnectionTelemetry(listener) {
  listeners.add(listener);
  if (typeof window !== "undefined") {
    const onOnline = () => updateConnectionTelemetry({ state: "online", attempt: 0 });
    const onOffline = () => updateConnectionTelemetry({ state: "offline", attempt: 0 });
    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);
    return () => {
      listeners.delete(listener);
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
    };
  }
  return () => listeners.delete(listener);
}
