"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { CategoryIcon } from "@/components/CategoryIcon";
import { formatINR, formatMonthYear } from "@/lib/format";
import type { CategoryBudgetStatus } from "@/lib/finance";

interface CategoryBudgetsCardProps {
  year: number;
  month: number;
  items: CategoryBudgetStatus[];
}

export function CategoryBudgetsCard({
  year,
  month,
  items,
}: CategoryBudgetsCardProps) {
  return (
    <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs lg:col-span-6 sm:p-6">
      <div className="mb-4 flex items-center justify-between">
        <div>
          <h2 className="text-base font-semibold text-slate-900">
            Category-wise Remaining Budgets
          </h2>
          <p className="text-xs text-slate-500">
            {formatMonthYear(year, month)}
          </p>
        </div>
        <Link
          href="/budget"
          className="inline-flex items-center gap-1 text-xs font-medium text-indigo-600 hover:text-indigo-700"
        >
          Allocate
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>

      {items.length === 0 ? (
        <div className="rounded-lg border border-dashed border-slate-200 bg-slate-50/60 p-6 text-center">
          <p className="text-sm font-medium text-slate-700">
            No category budgets allocated for {formatMonthYear(year, month)}
          </p>
          <Link
            href="/budget"
            className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-700"
          >
            Set Category Allocations →
          </Link>
        </div>
      ) : (
        <div className="space-y-3.5">
          {items.slice(0, 7).map((item) => {
            const isOver = item.remaining < 0;
            const isWarn =
              !isOver && item.effectiveBudget > 0 && item.pctUsed >= 80;
            return (
              <div key={item.category.id} className="space-y-1.5">
                <div className="flex items-center justify-between gap-2 text-sm">
                  <div className="flex min-w-0 items-center gap-2.5">
                    <span
                      className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-white"
                      style={{ backgroundColor: item.category.color }}
                    >
                      <CategoryIcon
                        name={item.category.icon}
                        className="h-3.5 w-3.5"
                      />
                    </span>
                    <span className="truncate font-medium text-slate-800">
                      {item.category.name}
                    </span>
                  </div>
                  <div className="shrink-0 text-right tabular-nums text-xs">
                    <span
                      className={`font-semibold ${
                        isOver
                          ? "text-rose-600"
                          : isWarn
                            ? "text-amber-600"
                            : "text-emerald-700"
                      }`}
                    >
                      {item.remaining < 0 ? "-" : ""}
                      {formatINR(Math.abs(item.remaining))}
                    </span>
                    <span className="text-slate-400">
                      {" "}
                      / {formatINR(item.effectiveBudget)}
                    </span>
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
