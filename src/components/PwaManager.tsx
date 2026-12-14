"use client";

import { useEffect } from "react";

export interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed"; platform: string }>;
}

declare global {
  interface Window {
    __fintrackInstallPrompt?: BeforeInstallPromptEvent | null;
  }
}

export function PwaManager() {
  useEffect(() => {
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker
        .register("/sw.js", {
          scope: "/",
          updateViaCache: "none",
        })
        .catch(() => {
          // Ignore registration failures in restricted environments
        });
    }

    function handleBeforeInstallPrompt(e: Event) {
      e.preventDefault();
      window.__fintrackInstallPrompt = e as BeforeInstallPromptEvent;
      window.dispatchEvent(new Event("fintrack:install-available"));
    }

    function handleAppInstalled() {
      window.__fintrackInstallPrompt = null;
      window.dispatchEvent(new Event("fintrack:app-installed"));
    }

    window.addEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
    window.addEventListener("appinstalled", handleAppInstalled);

    return () => {
      window.removeEventListener(
        "beforeinstallprompt",
        handleBeforeInstallPrompt
      );
      window.removeEventListener("appinstalled", handleAppInstalled);
    };
  }, []);

  return null;
}
