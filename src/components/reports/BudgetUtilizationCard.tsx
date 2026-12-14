"use client";

import { Download } from "lucide-react";
import { CategoryIcon } from "@/components/CategoryIcon";
import { formatINR, formatMonthYear } from "@/lib/format";
import type { CategoryBudgetStatus } from "@/lib/finance";

interface BudgetUtilizationCardProps {
  year: number;
  month: number;
  items: CategoryBudgetStatus[];
  onExportCsv: () => void;
}

export function BudgetUtilizationCard({
  year,
  month,
  items,
  onExportCsv,
}: BudgetUtilizationCardProps) {
  return (
    <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-base font-semibold text-slate-900">
            Category-wise Budget Utilization
          </h2>
          <p className="text-xs text-slate-500">
            Allocated + Rollover + Adjustments vs Actual Spending for{" "}
            {formatMonthYear(year, month)}
          </p>
        </div>
        <button
          type="button"
          onClick={onExportCsv}
          className="inline-flex items-center gap-1 text-xs font-medium text-indigo-600 hover:text-indigo-700"
        >
          <Download className="h-3.5 w-3.5" />
          Export CSV
        </button>
      </div>

      {items.length === 0 ? (
        <div className="flex h-32 items-center justify-center rounded-lg border border-dashed border-slate-200 bg-slate-50/50 text-sm text-slate-500">
          No category budgets or expenses recorded for{" "}
          {formatMonthYear(year, month)}.
        </div>
      ) : (
        <div className="space-y-4">
          {items.map((item) => {
            const isOver = item.remaining < 0;
            const isWarn =
              !isOver && item.effectiveBudget > 0 && item.pctUsed >= 80;
            return (
              <div key={item.category.id} className="space-y-1.5">
                <div className="flex flex-col gap-1 text-sm sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex items-center gap-2.5">
                    <span
                      className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-white"
                      style={{ backgroundColor: item.category.color }}
                    >
                      <CategoryIcon
                        name={item.category.icon}
                        className="h-3.5 w-3.5"
                      />
                    </span>
                    <div>
                      <span className="font-medium text-slate-800">
                        {item.category.name}
                      </span>
                      {item.rollover > 0 && (
                        <span className="ml-2 rounded-full bg-indigo-50 px-2 py-0.5 text-[11px] font-medium text-indigo-700">
                          +{formatINR(item.rollover)} rollover
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs tabular-nums">
                    <span className="text-slate-500">
                      Budget:{" "}
                      <strong className="text-slate-800">
                        {formatINR(item.effectiveBudget)}
                      </strong>
                    </span>
                    <span className="text-slate-500">
                      Spent:{" "}
                      <strong className="text-slate-900">
                        {formatINR(item.spent)}
                      </strong>
                    </span>
                    <span
                      className={`font-semibold ${
                        isOver
                          ? "text-rose-600"
                          : isWarn
                            ? "text-amber-600"
                            : "text-emerald-700"
                      }`}
                    >
                      {isOver ? "Over by " : "Remaining: "}
                      {formatINR(Math.abs(item.remaining))}
                    </span>
                    {item.effectiveBudget > 0 && (
                      <span className="text-slate-400">
                        ({item.pctUsed.toFixed(0)}%)
                      </span>
                    )}
                  </div>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                  <div
                    className={`h-full rounded-full ${
                      isOver
                        ? "bg-rose-600"
                        : isWarn
                          ? "bg-amber-500"
                          : "bg-indigo-600"
                    }`}
                    style={{
                      width: `${Math.min(100, Math.max(0, item.pctUsed))}%`,
                    }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
