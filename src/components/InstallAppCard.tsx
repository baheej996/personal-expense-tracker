"use client";

import { useSyncExternalStore } from "react";
import { CheckCircle2, Smartphone } from "lucide-react";

function subscribeInstall(callback: () => void) {
  window.addEventListener("fintrack:install-available", callback);
  window.addEventListener("fintrack:app-installed", callback);
  return () => {
    window.removeEventListener("fintrack:install-available", callback);
    window.removeEventListener("fintrack:app-installed", callback);
  };
}

function getCanInstallSnapshot() {
  return Boolean(window.__fintrackInstallPrompt);
}

function getServerFalse() {
  return false;
}

function subscribeEmpty() {
  return () => {};
}

function getStandaloneSnapshot() {
  return (
    window.matchMedia("(display-mode: standalone)").matches ||
    Boolean((navigator as { standalone?: boolean }).standalone)
  );
}

function getIosSnapshot() {
  return /iphone|ipad|ipod/i.test(navigator.userAgent);
}

export function InstallAppCard() {
  const canInstall = useSyncExternalStore(
    subscribeInstall,
    getCanInstallSnapshot,
    getServerFalse
  );
  const isStandalone = useSyncExternalStore(
    subscribeEmpty,
    getStandaloneSnapshot,
    getServerFalse
  );
  const isIos = useSyncExternalStore(
    subscribeEmpty,
    getIosSnapshot,
    getServerFalse
  );

  async function handleInstall() {
    const promptEvent = window.__fintrackInstallPrompt;
    if (!promptEvent) return;
    await promptEvent.prompt();
    await promptEvent.userChoice;
    window.__fintrackInstallPrompt = null;
    window.dispatchEvent(new Event("fintrack:app-installed"));
  }

  return (
    <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          <h2 className="text-base font-semibold text-slate-900">
            Install FinTrack App (PWA)
          </h2>
          <p className="text-xs text-slate-500">
            {isStandalone
              ? "FinTrack is running in standalone app mode on your device."
              : isIos
                ? 'On iPhone/iPad Safari, tap Share and choose "Add to Home Screen" to install.'
                : "Install FinTrack on your phone or desktop home screen for quick 1-tap access."}
          </p>
        </div>

        {isStandalone ? (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1.5 text-xs font-medium text-emerald-700">
            <CheckCircle2 className="h-4 w-4" />
            Installed
          </span>
        ) : canInstall ? (
          <button
            type="button"
            onClick={handleInstall}
            className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white shadow-xs transition-colors hover:bg-indigo-700"
          >
            <Smartphone className="h-4 w-4" />
            Install App
          </button>
        ) : (
          <span className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-600">
            <Smartphone className="h-3.5 w-3.5 text-indigo-600" />
            {isIos ? "Use Share → Add to Home Screen" : "Use Browser Menu → Install"}
          </span>
        )}
      </div>
    </section>
  );
}
