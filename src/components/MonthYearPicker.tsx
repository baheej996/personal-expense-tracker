"use client";

import { useEffect, useRef, useState } from "react";
import { Calendar, ChevronDown, ChevronLeft, ChevronRight } from "lucide-react";
import { MONTH_SHORT_NAMES } from "@/lib/constants";
import { formatMonthYear, getCurrentYearMonth } from "@/lib/format";

interface MonthYearPickerProps {
  year: number;
  month: number;
  onChange: (year: number, month: number) => void;
  align?: "right" | "left-mobile";
}

/** Single-button month & year picker with an inline calendar grid popover. */
export function MonthYearPicker({
  year,
  month,
  onChange,
  align = "right",
}: MonthYearPickerProps) {
  const [open, setOpen] = useState(false);
  const [viewYear, setViewYear] = useState(year);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;

    function handlePointerDown(event: MouseEvent | TouchEvent) {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setOpen(false);
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpen(false);
      }
    }

    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("touchstart", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("touchstart", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  function handleToggle() {
    if (!open) {
      setViewYear(year);
    }
    setOpen((prev) => !prev);
  }

  function handleSelectMonth(selectedMonth: number) {
    onChange(viewYear, selectedMonth);
    setOpen(false);
  }

  function handleCurrentMonth() {
    const cur = getCurrentYearMonth();
    onChange(cur.year, cur.month);
    setOpen(false);
  }

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        aria-label="Select month and year"
        aria-expanded={open}
        aria-haspopup="dialog"
        onClick={handleToggle}
        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 shadow-xs transition-colors hover:bg-slate-50 focus:border-indigo-500 focus:outline-none sm:px-3 sm:py-2 sm:text-sm"
      >
        <Calendar className="h-3.5 w-3.5 shrink-0 text-slate-500 sm:h-4 sm:w-4" />
        <span className="sm:hidden tabular-nums">
          {formatMonthYear(year, month, true)}
        </span>
        <span className="hidden sm:inline tabular-nums">
          {formatMonthYear(year, month)}
        </span>
        <ChevronDown
          className={`h-3.5 w-3.5 shrink-0 text-slate-400 transition-transform ${
            open ? "rotate-180" : ""
          }`}
        />
      </button>

      {open && (
        <div
          role="dialog"
          aria-label="Choose month and year"
          className={`absolute top-full z-40 mt-1.5 w-64 rounded-xl border border-slate-200 bg-white p-3 shadow-lg ${
            align === "left-mobile"
              ? "left-0 lg:left-auto lg:right-0"
              : "right-0"
          }`}
        >
          <div className="mb-2.5 flex items-center justify-between">
            <button
              type="button"
              aria-label="Previous year"
              onClick={() => setViewYear((y) => y - 1)}
              className="flex h-7 w-7 items-center justify-center rounded-lg text-slate-600 transition-colors hover:bg-slate-100"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <span className="text-sm font-semibold text-slate-900 tabular-nums">
              {viewYear}
            </span>
            <button
              type="button"
              aria-label="Next year"
              onClick={() => setViewYear((y) => y + 1)}
              className="flex h-7 w-7 items-center justify-center rounded-lg text-slate-600 transition-colors hover:bg-slate-100"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>

          <div className="grid grid-cols-3 gap-1.5">
            {MONTH_SHORT_NAMES.map((label, idx) => {
              const monthNum = idx + 1;
              const isSelected = viewYear === year && monthNum === month;
              return (
                <button
                  key={label}
                  type="button"
                  onClick={() => handleSelectMonth(monthNum)}
                  className={`rounded-lg py-1.5 text-xs font-medium transition-colors ${
                    isSelected
                      ? "bg-indigo-600 font-semibold text-white shadow-xs"
                      : "text-slate-700 hover:bg-slate-100"
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </div>

          <div className="mt-2.5 border-t border-slate-100 pt-2">
            <button
              type="button"
              onClick={handleCurrentMonth}
              className="w-full rounded-lg py-1 text-center text-xs font-medium text-indigo-600 transition-colors hover:bg-indigo-50"
            >
              Current month
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
