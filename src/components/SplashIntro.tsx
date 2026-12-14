"use client";

import { useEffect, useState } from "react";
import { BrandLogo } from "./BrandLogo";

export function SplashIntro() {
  const [phase, setPhase] = useState<"visible" | "fading" | "hidden">("visible");

  useEffect(() => {
    const prefersReduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    const fadeDelay = prefersReduced ? 120 : 950;
    const hideDelay = prefersReduced ? 260 : 1300;

    const fadeTimer = setTimeout(() => {
      setPhase("fading");
    }, fadeDelay);

    const hideTimer = setTimeout(() => {
      setPhase("hidden");
    }, hideDelay);

    return () => {
      clearTimeout(fadeTimer);
      clearTimeout(hideTimer);
    };
  }, []);

  if (phase === "hidden") return null;

  return (
    <div
      aria-hidden="true"
      className={`fixed inset-0 z-[70] flex flex-col items-center justify-center bg-slate-50 transition-opacity duration-300 ease-out ${
        phase === "fading" ? "pointer-events-none opacity-0" : "opacity-100"
      }`}
    >
      <div className="flex flex-col items-center">
        <BrandLogo size="xl" animated />
        <div className="mt-4 text-center animate-logo-wordmark">
          <p
            className="text-xl font-bold tracking-tight text-slate-900"
            style={{ fontFamily: "var(--font-display)" }}
          >
            FinTrack
          </p>
          <p className="mt-0.5 text-xs font-medium tracking-wide text-slate-400">
            Personal Expense Tracker
          </p>
        </div>
      </div>
    </div>
  );
}
