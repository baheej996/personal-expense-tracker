"use client";

import { Copy, Save } from "lucide-react";
import { CategoryIcon } from "@/components/CategoryIcon";
import { formatINR, formatMonthYear } from "@/lib/format";
import type { Category } from "@/lib/types";

export interface LiveCategoryRow {
  category: Category;
  spent: number;
  rollover: number;
  allocated: number;
  adjustment: number;
  effectiveBudget: number;
  remaining: number;
  pctUsed: number;
  draftAllocatedStr: string;
  draftAdjustmentStr: string;
  isDirty: boolean;
}

interface CategoryAllocationsSectionProps {
  year: number;
  month: number;
  prevYear: number;
  prevMonth: number;
  rows: LiveCategoryRow[];
  hasUnsavedChanges: boolean;
  savingAllocs: boolean;
  onUpdateDraft: (
    categoryId: string,
    field: "allocated" | "adjustment",
    value: string
  ) => void;
  onCopyPrevious: () => void;
  onSave: (e: React.FormEvent) => void;
}

export function CategoryAllocationsSection({
  year,
  month,
  prevYear,
  prevMonth,
  rows,
  hasUnsavedChanges,
  savingAllocs,
  onUpdateDraft,
  onCopyPrevious,
  onSave,
}: CategoryAllocationsSectionProps) {
  return (
    <section className="rounded-xl border border-slate-200 bg-white shadow-xs">
      <form onSubmit={onSave}>
        <div className="flex flex-col gap-3 border-b border-slate-100 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Category Budget Allocations — {formatMonthYear(year, month)}
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Remaining = Allocated + Rollover + Adjustments − Expenses. Budget
              changes never alter historical expenses.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onCopyPrevious}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50"
            >
              <Copy className="h-3.5 w-3.5 text-slate-500" />
              Copy from {formatMonthYear(prevYear, prevMonth, true)}
            </button>
            <button
              type="submit"
              disabled={savingAllocs}
              className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-indigo-700 disabled:opacity-60 sm:text-sm"
            >
              <Save className="h-4 w-4" />
              {savingAllocs
                ? "Saving..."
                : hasUnsavedChanges
                  ? "Save Allocations*"
                  : "Save Allocations"}
            </button>
          </div>
        </div>

        <div className="hidden overflow-x-auto md:block">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50/70 text-xs font-semibold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-5 py-3">Category</th>
                <th className="px-4 py-3">Allocated (₹)</th>
                <th className="px-4 py-3 text-right">Rollover</th>
                <th className="px-4 py-3">Adjustment (±₹)</th>
                <th className="px-4 py-3 text-right">Spent</th>
                <th className="px-4 py-3 text-right">Remaining</th>
                <th className="w-36 px-5 py-3">Usage</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {rows.map((row) => {
                const isOver = row.remaining < 0;
                const isWarn =
                  !isOver && row.effectiveBudget > 0 && row.pctUsed >= 80;
                return (
                  <tr key={row.category.id} className="hover:bg-slate-50/60">
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-2.5">
                        <span
                          className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-white"
                          style={{ backgroundColor: row.category.color }}
                        >
                          <CategoryIcon
                            name={row.category.icon}
                            className="h-3.5 w-3.5"
                          />
                        </span>
                        <span className="font-medium text-slate-800">
                          {row.category.name}
                        </span>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <input
                        type="number"
                        min="0"
                        step="1"
                        placeholder="0"
                        aria-label={`${row.category.name} allocated budget`}
                        value={row.draftAllocatedStr}
                        onChange={(e) =>
                          onUpdateDraft(
                            row.category.id,
                            "allocated",
                            e.target.value
                          )
                        }
                        className="tabular-nums w-28 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-sm font-medium text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                      />
                    </td>
                    <td className="px-4 py-3 text-right tabular-nums text-slate-600">
                      {row.rollover > 0 ? (
                        <span className="inline-flex rounded-full bg-indigo-50 px-2 py-0.5 text-xs font-medium text-indigo-700">
                          +{formatINR(row.rollover)}
                        </span>
                      ) : (
                        <span className="text-slate-300">—</span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <input
                        type="number"
                        step="1"
                        placeholder="0"
                        aria-label={`${row.category.name} budget adjustment`}
                        value={row.draftAdjustmentStr}
                        onChange={(e) =>
                          onUpdateDraft(
                            row.category.id,
                            "adjustment",
                            e.target.value
                          )
                        }
                        className="tabular-nums w-24 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-sm text-slate-700 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                      />
                    </td>
                    <td className="px-4 py-3 text-right tabular-nums font-medium text-slate-800">
                      {formatINR(row.spent)}
                    </td>
                    <td
                      className={`px-4 py-3 text-right tabular-nums font-semibold ${
                        isOver
                          ? "text-rose-600"
                          : isWarn
                            ? "text-amber-600"
                            : row.effectiveBudget > 0
                              ? "text-emerald-600"
                              : "text-slate-400"
                      }`}
                    >
                      {row.remaining < 0 ? "-" : ""}
                      {formatINR(Math.abs(row.remaining))}
                    </td>
                    <td className="px-5 py-3">
                      <div className="space-y-1">
                        <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                          <div
                            className={`h-full rounded-full transition-all ${
                              isOver
                                ? "bg-rose-600"
                                : isWarn
                                  ? "bg-amber-500"
                                  : "bg-indigo-600"
                            }`}
                            style={{
                              width: `${Math.min(100, Math.max(0, row.pctUsed))}%`,
                            }}
                          />
                        </div>
                        <p className="text-right text-[11px] text-slate-400 tabular-nums">
                          {row.effectiveBudget > 0
                            ? `${Math.round(row.pctUsed)}%`
                            : "No limit"}
                        </p>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <div className="divide-y divide-slate-100 md:hidden">
          {rows.map((row) => {
            const isOver = row.remaining < 0;
            const isWarn =
              !isOver && row.effectiveBudget > 0 && row.pctUsed >= 80;
            return (
              <div key={row.category.id} className="space-y-3 p-4">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <span
                      className="flex h-8 w-8 items-center justify-center rounded-lg text-white"
                      style={{ backgroundColor: row.category.color }}
                    >
                      <CategoryIcon
                        name={row.category.icon}
                        className="h-4 w-4"
                      />
                    </span>
                    <div>
                      <p className="text-sm font-semibold text-slate-900">
                        {row.category.name}
                      </p>
                      <p className="text-xs text-slate-500 tabular-nums">
                        Spent {formatINR(row.spent)}
                        {row.rollover > 0 &&
                          ` • +${formatINR(row.rollover)} rollover`}
                      </p>
                    </div>
                  </div>

                  <div className="text-right">
                    <p className="text-[11px] text-slate-400">Remaining</p>
                    <p
                      className={`tabular-nums text-sm font-bold ${
                        isOver
                          ? "text-rose-600"
                          : isWarn
                            ? "text-amber-600"
                            : row.effectiveBudget > 0
                              ? "text-emerald-600"
                              : "text-slate-400"
                      }`}
                    >
                      {row.remaining < 0 ? "-" : ""}
                      {formatINR(Math.abs(row.remaining))}
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="mb-1 block text-[11px] font-medium text-slate-500">
                      Allocated (₹)
                    </label>
                    <input
                      type="number"
                      min="0"
                      step="1"
                      placeholder="0"
                      value={row.draftAllocatedStr}
                      onChange={(e) =>
                        onUpdateDraft(
                          row.category.id,
                          "allocated",
                          e.target.value
                        )
                      }
                      className="tabular-nums w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm font-medium text-slate-900 focus:border-indigo-500 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-medium text-slate-500">
                      Adjustment (±₹)
                    </label>
                    <input
                      type="number"
                      step="1"
                      placeholder="0"
                      value={row.draftAdjustmentStr}
                      onChange={(e) =>
                        onUpdateDraft(
                          row.category.id,
                          "adjustment",
                          e.target.value
                        )
                      }
                      className="tabular-nums w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm text-slate-700 focus:border-indigo-500 focus:outline-none"
                    />
                  </div>
                </div>

                <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                  <div
                    className={`h-full rounded-full ${
                      isOver
                        ? "bg-rose-600"
                        : isWarn
                          ? "bg-amber-500"
                          : "bg-indigo-600"
                    }`}
                    style={{
                      width: `${Math.min(100, Math.max(0, row.pctUsed))}%`,
                    }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </form>
    </section>
  );
}
