import { useCallback, useSyncExternalStore } from "react";

const SERVER_SNAPSHOT = Object.freeze({
  canInstall: false,
  isStandalone: false,
});

const listeners = new Set();
let deferredInstallPrompt = null;
let installedOverride = false;
let listenersBound = false;
let registrationPromise = null;

function detectStandaloneDisplay() {
  if (typeof window === "undefined") return false;
  if (installedOverride) return true;
  const mql =
    typeof window.matchMedia === "function"
      ? window.matchMedia("(display-mode: standalone)")
      : null;
  const iosStandalone = Boolean(
    typeof window.navigator !== "undefined" && window.navigator.standalone === true
  );
  return Boolean((mql && mql.matches) || iosStandalone);
}

let currentSnapshot =
  typeof window === "undefined"
    ? SERVER_SNAPSHOT
    : Object.freeze({
        canInstall: false,
        isStandalone: detectStandaloneDisplay(),
      });

function emitChange() {
  const nextStandalone = detectStandaloneDisplay();
  const nextCanInstall = Boolean(deferredInstallPrompt) && !nextStandalone;
  if (
    currentSnapshot.canInstall === nextCanInstall &&
    currentSnapshot.isStandalone === nextStandalone
  ) {
    return;
  }
  currentSnapshot = Object.freeze({
    canInstall: nextCanInstall,
    isStandalone: nextStandalone,
  });
  listeners.forEach((fn) => fn());
}

function ensurePwaListeners() {
  if (listenersBound || typeof window === "undefined") return;
  listenersBound = true;

  window.addEventListener("beforeinstallprompt", (event) => {
    event.preventDefault();
    deferredInstallPrompt = event;
    emitChange();
  });

  window.addEventListener("appinstalled", () => {
    deferredInstallPrompt = null;
    installedOverride = true;
    emitChange();
  });

  if (typeof window.matchMedia === "function") {
    const mql = window.matchMedia("(display-mode: standalone)");
    if (typeof mql.addEventListener === "function") {
      mql.addEventListener("change", emitChange);
    }
  }

  emitChange();
}

if (typeof window !== "undefined") {
  ensurePwaListeners();
}

function subscribePwa(listener) {
  ensurePwaListeners();
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function getPwaSnapshot() {
  return currentSnapshot;
}

function getServerPwaSnapshot() {
  return SERVER_SNAPSHOT;
}

export function registerServiceWorker(swUrl = "/sw.js") {
  if (typeof window === "undefined" || !("serviceWorker" in navigator)) {
    return Promise.resolve(null);
  }
  if (registrationPromise) return registrationPromise;

  const doRegister = () =>
    navigator.serviceWorker
      .register(swUrl, { scope: "/" })
      .catch(() => null);

  if (document.readyState === "complete") {
    registrationPromise = doRegister();
  } else {
    registrationPromise = new Promise((resolve) => {
      window.addEventListener(
        "load",
        () => {
          doRegister().then(resolve);
        },
        { once: true }
      );
    });
  }

  return registrationPromise;
}

export function usePwaInstall() {
  const state = useSyncExternalStore(
    subscribePwa,
    getPwaSnapshot,
    getServerPwaSnapshot
  );

  const promptInstall = useCallback(async () => {
    const promptEvent = deferredInstallPrompt;
    if (!promptEvent || typeof promptEvent.prompt !== "function") {
      return { outcome: "unavailable" };
    }

    try {
      await promptEvent.prompt();
      const choice = await promptEvent.userChoice;
      const outcome = choice?.outcome || "dismissed";
      deferredInstallPrompt = null;
      if (outcome === "accepted") {
        installedOverride = true;
      }
      emitChange();
      return { outcome };
    } catch {
      deferredInstallPrompt = null;
      emitChange();
      return { outcome: "dismissed" };
    }
  }, []);

  return {
    canInstall: state.canInstall,
    promptInstall,
    isStandalone: state.isStandalone,
  };
}
