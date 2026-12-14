import { MONTH_NAMES, MONTH_SHORT_NAMES } from "./constants";

const inrWholeFormatter = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 0,
});

const inrDecimalFormatter = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export function formatINR(amount: number, showDecimalsIfWhole = false): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  if (!showDecimalsIfWhole && Math.abs(safe % 1) < 0.005) {
    return inrWholeFormatter.format(Math.round(safe));
  }
  return inrDecimalFormatter.format(safe);
}

export function formatINRForPdf(amount: number): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  const formatted = new Intl.NumberFormat("en-IN", {
    minimumFractionDigits: Math.abs(safe % 1) < 0.005 ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(safe);
  return `INR ${formatted}`;
}

export function getTodayISO(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function getCurrentYearMonth(): { year: number; month: number } {
  const now = new Date();
  return {
    year: now.getFullYear(),
    month: now.getMonth() + 1,
  };
}

export function parseYearMonthFromISO(isoDate: string): { year: number; month: number; day: number } {
  const [y, m, d] = isoDate.split("-").map(Number);
  return {
    year: y || 1970,
    month: m || 1,
    day: d || 1,
  };
}

export function formatDateDisplay(isoDate: string): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) return isoDate;
  const { year, month, day } = parseYearMonthFromISO(isoDate);
  const shortMonth = MONTH_SHORT_NAMES[month - 1] ?? "";
  return `${String(day).padStart(2, "0")} ${shortMonth} ${year}`;
}

/** "today", "yesterday", "3 days ago", "2 weeks ago", "5 months ago", "1 year ago" */
export function formatRelativeDate(isoDate: string): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) return isoDate;
  const { year, month, day } = parseYearMonthFromISO(isoDate);
  const then = new Date(year, month - 1, day);
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const days = Math.round((today.getTime() - then.getTime()) / 86400000);
  if (days < 0) return formatDateDisplay(isoDate);
  if (days === 0) return "today";
  if (days === 1) return "yesterday";
  const plural = (n: number, unit: string) => `${n} ${unit}${n === 1 ? "" : "s"} ago`;
  if (days < 7) return plural(days, "day");
  if (days < 30) return plural(Math.floor(days / 7), "week");
  if (days < 365) return plural(Math.floor(days / 30), "month");
  return plural(Math.floor(days / 365), "year");
}

export function formatMonthYear(year: number, month: number, short = false): string {
  const name = short ? MONTH_SHORT_NAMES[month - 1] : MONTH_NAMES[month - 1];
  return `${name ?? ""} ${year}`;
}

export function getDaysInMonth(year: number, month: number): number {
  return new Date(year, month, 0).getDate();
}

export function getPreviousYearMonth(year: number, month: number): { year: number; month: number } {
  if (month === 1) {
    return { year: year - 1, month: 12 };
  }
  return { year, month: month - 1 };
}

export function escapeCsvCell(value: string | number): string {
  const str = String(value ?? "");
  if (str.includes(",") || str.includes('"') || str.includes("\n") || str.includes("\r")) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}
