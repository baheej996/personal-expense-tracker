"use client";

import {
  AlertTriangle,
  CheckCircle2,
  SlidersHorizontal,
  Wallet,
} from "lucide-react";
import { formatINR, formatMonthYear } from "@/lib/format";

interface OverallCapCardProps {
  year: number;
  month: number;
  overallCap: number | null;
  overallIsCustom: boolean;
  totalExpenses: number;
  showCapEditor: boolean;
  capInput: string;
  capAsDefault: boolean;
  savingCap: boolean;
  onToggleEditor: () => void;
  onCapChange: (val: string) => void;
  onAsDefaultChange: (val: boolean) => void;
  onSaveCap: (e: React.FormEvent) => void;
}

export function OverallCapCard({
  year,
  month,
  overallCap,
  overallIsCustom,
  totalExpenses,
  showCapEditor,
  capInput,
  capAsDefault,
  savingCap,
  onToggleEditor,
  onCapChange,
  onAsDefaultChange,
  onSaveCap,
}: OverallCapCardProps) {
  return (
    <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-slate-100 text-slate-600">
            <Wallet className="h-4 w-4" />
          </div>
          <div>
            <h2 className="text-sm font-semibold text-slate-900">
              Overall Monthly Spending Cap (Optional)
            </h2>
            <p className="text-xs text-slate-500">
              {overallCap && overallCap > 0
                ? `Active cap for ${formatMonthYear(year, month)}: ${formatINR(overallCap)} (${overallIsCustom ? "custom" : "default"}) — ${formatINR(totalExpenses)} spent`
                : "Set an optional total spending ceiling in addition to category allocations"}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onToggleEditor}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
        >
          <SlidersHorizontal className="h-3.5 w-3.5" />
          {showCapEditor ? "Hide" : "Configure Cap"}
        </button>
      </div>

      {overallCap && overallCap > 0 && (
        <div className="mt-3">
          {totalExpenses > overallCap ? (
            <div className="flex items-center gap-2 text-xs font-medium text-rose-600">
              <AlertTriangle className="h-3.5 w-3.5" />
              Overall monthly cap exceeded by{" "}
              {formatINR(totalExpenses - overallCap)}.
            </div>
          ) : (
            <div className="flex items-center gap-2 text-xs font-medium text-emerald-700">
              <CheckCircle2 className="h-3.5 w-3.5" />
              {formatINR(overallCap - totalExpenses)} remaining under overall
              cap.
            </div>
          )}
        </div>
      )}

      {showCapEditor && (
        <form
          onSubmit={onSaveCap}
          className="mt-4 flex flex-col gap-3 border-t border-slate-100 pt-4 sm:flex-row sm:items-end"
        >
          <div className="flex-1">
            <label
              htmlFor="overall-cap-input"
              className="mb-1 block text-xs font-medium text-slate-700"
            >
              Monthly Cap (₹) — set 0 to clear
            </label>
            <input
              id="overall-cap-input"
              type="number"
              min="0"
              step="1"
              value={capInput}
              onChange={(e) => onCapChange(e.target.value)}
              placeholder="40000"
              className="tabular-nums w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-slate-900 focus:border-indigo-500 focus:outline-none"
            />
          </div>
          <label className="flex items-center gap-2 pb-2 text-xs text-slate-600">
            <input
              type="checkbox"
              checked={capAsDefault}
              onChange={(e) => onAsDefaultChange(e.target.checked)}
              className="h-3.5 w-3.5 rounded border-slate-300 text-indigo-600"
            />
            Set as default
          </label>
          <button
            type="submit"
            disabled={savingCap}
            className="rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
          >
            {savingCap ? "Saving..." : "Save Cap"}
          </button>
        </form>
      )}
    </section>
  );
}
