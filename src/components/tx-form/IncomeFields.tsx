"use client";

import { INCOME_SOURCES } from "@/lib/constants";
import type { IncomeSource } from "@/lib/types";

interface IncomeFieldsProps {
  incomeSource: IncomeSource;
  onSourceChange: (src: IncomeSource) => void;
  date: string;
  onDateChange: (date: string) => void;
}

export function IncomeFields({
  incomeSource,
  onSourceChange,
  date,
  onDateChange,
}: IncomeFieldsProps) {
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label
            htmlFor="income-source"
            className="mb-1.5 block text-sm font-medium text-slate-700"
          >
            Income Source <span className="text-rose-500">*</span>
          </label>
          <select
            id="income-source"
            value={incomeSource}
            onChange={(e) => onSourceChange(e.target.value as IncomeSource)}
            className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-900 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
          >
            {INCOME_SOURCES.map((src) => (
              <option key={src.value} value={src.value}>
                {src.label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor="tx-date"
            className="mb-1.5 block text-sm font-medium text-slate-700"
          >
            Date <span className="text-rose-500">*</span>
          </label>
          <input
            id="tx-date"
            type="date"
            required
            value={date}
            onChange={(e) => onDateChange(e.target.value)}
            className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-900 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
          />
        </div>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {INCOME_SOURCES.map((src) => {
          const active = incomeSource === src.value;
          return (
            <button
              key={src.value}
              type="button"
              onClick={() => onSourceChange(src.value)}
              className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
                active
                  ? "border-emerald-600 bg-emerald-50 text-emerald-700"
                  : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
              }`}
            >
              {src.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}
