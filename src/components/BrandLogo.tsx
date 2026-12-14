"use client";

interface BrandLogoProps {
  size?: "sm" | "md" | "lg" | "xl";
  showText?: boolean;
  animated?: boolean;
  className?: string;
}

const SIZE_MAP = {
  sm: { box: "h-7 w-7 rounded-lg", svg: 28, text: "text-base" },
  md: { box: "h-8 w-8 rounded-lg", svg: 32, text: "text-lg" },
  lg: { box: "h-12 w-12 rounded-xl", svg: 48, text: "text-2xl" },
  xl: { box: "h-16 w-16 rounded-2xl", svg: 64, text: "text-3xl" },
} as const;

export function BrandLogo({
  size = "md",
  showText = false,
  animated = false,
  className = "",
}: BrandLogoProps) {
  const cfg = SIZE_MAP[size];

  return (
    <div className={`inline-flex items-center gap-2.5 ${className}`}>
      <div
        className={`relative flex shrink-0 items-center justify-center bg-indigo-600 shadow-xs ${cfg.box} ${
          animated ? "animate-logo-pop" : ""
        }`}
      >
        <svg
          width={cfg.svg}
          height={cfg.svg}
          viewBox="0 0 40 40"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          aria-hidden="true"
        >
          {/* Minimalist ledger + Rupee geometric emblem */}
          <path
            d="M13 12.5H27"
            stroke="#FFFFFF"
            strokeWidth="2.5"
            strokeLinecap="round"
            className={animated ? "logo-stroke logo-stroke-1" : ""}
          />
          <path
            d="M13 18H27"
            stroke="#C7D2FE"
            strokeWidth="2.5"
            strokeLinecap="round"
            className={animated ? "logo-stroke logo-stroke-2" : ""}
          />
          <path
            d="M17.5 12.5C22.8 12.5 23.2 23 16 23H13.5L23.5 30.5"
            stroke="#FFFFFF"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            className={animated ? "logo-stroke logo-stroke-3" : ""}
          />
          <circle
            cx="27.5"
            cy="28"
            r="2"
            fill="#34D399"
            className={animated ? "animate-logo-dot" : ""}
          />
        </svg>
      </div>

      {showText && (
        <span
          className={`font-bold tracking-tight text-slate-900 ${cfg.text}`}
          style={{ fontFamily: "var(--font-display)" }}
        >
          FinTrack
        </span>
      )}
    </div>
  );
}
