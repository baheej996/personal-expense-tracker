"use client";

import { RefreshCw } from "lucide-react";
import { CategoryIcon } from "@/components/CategoryIcon";
import { formatINR, formatMonthYear } from "@/lib/format";
import type { Category, RolloverAction } from "@/lib/types";

export interface RolloverCandidate {
  category: Category;
  unusedAmount: number;
  savedAction: RolloverAction | null;
  savedAmount: number;
  action: RolloverAction;
}

interface MonthlyRolloverCardProps {
  prevYear: number;
  prevMonth: number;
  targetYear: number;
  targetMonth: number;
  candidates: RolloverCandidate[];
  applyingRollover: boolean;
  onSetAllActions: (action: RolloverAction) => void;
  onChangeAction: (key: string, action: RolloverAction) => void;
  onApply: () => void;
}

export function MonthlyRolloverCard({
  prevYear,
  prevMonth,
  targetYear,
  targetMonth,
  candidates,
  applyingRollover,
  onSetAllActions,
  onChangeAction,
  onApply,
}: MonthlyRolloverCardProps) {
  return (
    <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs lg:col-span-6 sm:p-6">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-slate-900">
            Monthly Rollover ({formatMonthYear(prevYear, prevMonth, true)} →{" "}
            {formatMonthYear(targetYear, targetMonth, true)})
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Carry forward unused category budgets, move to savings, or return to
            unallocated funds without double-counting as income
          </p>
        </div>
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
          <RefreshCw className="h-4 w-4" />
        </div>
      </div>

      {candidates.length === 0 ? (
        <div className="mt-5 rounded-xl border border-dashed border-slate-200 bg-slate-50/60 p-6 text-center">
          <p className="text-sm font-medium text-slate-700">
            No unused category budgets from{" "}
            {formatMonthYear(prevYear, prevMonth)}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Categories with unspent budget in the previous month will appear
            here for rollover.
          </p>
        </div>
      ) : (
        <div className="mt-4 space-y-4">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="mr-1 text-[11px] font-medium text-slate-500">
              Set all:
            </span>
            <button
              type="button"
              onClick={() => onSetAllActions("carry_forward")}
              className="rounded-md border border-slate-200 bg-slate-50 px-2 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-100"
            >
              Carry Forward
            </button>
            <button
              type="button"
              onClick={() => onSetAllActions("to_savings")}
              className="rounded-md border border-slate-200 bg-slate-50 px-2 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-100"
            >
              To Savings
            </button>
            <button
              type="button"
              onClick={() => onSetAllActions("to_unallocated")}
              className="rounded-md border border-slate-200 bg-slate-50 px-2 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-100"
            >
              Return to Unallocated
            </button>
          </div>

          <div className="max-h-64 space-y-2 overflow-y-auto pr-1">
            {candidates.map((c) => {
              const key = `${prevYear}-${prevMonth}:${c.category.id}`;
              return (
                <div
                  key={c.category.id}
                  className="flex flex-col gap-2 rounded-lg border border-slate-200 bg-slate-50/50 p-3 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="flex items-center gap-2.5">
                    <span
                      className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-white"
                      style={{ backgroundColor: c.category.color }}
                    >
                      <CategoryIcon
                        name={c.category.icon}
                        className="h-3.5 w-3.5"
                      />
                    </span>
                    <div>
                      <p className="text-xs font-semibold text-slate-800">
                        {c.category.name}
                      </p>
                      <p className="tabular-nums text-[11px] text-slate-500">
                        Unused: {formatINR(c.unusedAmount)}
                        {c.savedAction && (
                          <span className="ml-1.5 text-emerald-600">
                            • Applied ({c.savedAction.replace("_", " ")})
                          </span>
                        )}
                      </p>
                    </div>
                  </div>

                  <select
                    aria-label={`Rollover action for ${c.category.name}`}
                    value={c.action}
                    onChange={(e) =>
                      onChangeAction(key, e.target.value as RolloverAction)
                    }
                    className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 focus:border-indigo-500 focus:outline-none"
                  >
                    <option value="carry_forward">
                      Carry Forward to{" "}
                      {formatMonthYear(targetYear, targetMonth, true)}
                    </option>
                    <option value="to_savings">Transfer to Savings</option>
                    <option value="to_unallocated">
                      Return to Unallocated Funds
                    </option>
                    <option value="skip">Skip</option>
                  </select>
                </div>
              );
            })}
          </div>

          <button
            type="button"
            disabled={applyingRollover}
            onClick={onApply}
            className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-medium text-white shadow-xs transition-colors hover:bg-indigo-700 disabled:opacity-60"
          >
            <RefreshCw className="h-4 w-4" />
            {applyingRollover
              ? "Applying Rollover..."
              : `Apply Rollover to ${formatMonthYear(targetYear, targetMonth)}`}
          </button>
        </div>
      )}
    </section>
  );
}
