"use client";

import { ArrowDownLeft, ArrowUpRight, PiggyBank } from "lucide-react";
import type { OpenAddModalOptions } from "@/components/ExpenseProvider";
import { formatINR } from "@/lib/format";

interface SavingsManagementCardProps {
  savingsBalance: number;
  monthlySavingsActual: number;
  monthlySavingsTarget: number | null;
  savingsPct: number;
  savingsTargetInput: string;
  savingsAsDefault: boolean;
  savingGoal: boolean;
  onTargetChange: (val: string) => void;
  onAsDefaultChange: (val: boolean) => void;
  onSaveTarget: (e: React.FormEvent) => void;
  onOpenTransfer: (opts: OpenAddModalOptions) => void;
}

export function SavingsManagementCard({
  savingsBalance,
  monthlySavingsActual,
  monthlySavingsTarget,
  savingsPct,
  savingsTargetInput,
  savingsAsDefault,
  savingGoal,
  onTargetChange,
  onAsDefaultChange,
  onSaveTarget,
  onOpenTransfer,
}: SavingsManagementCardProps) {
  return (
    <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs lg:col-span-6 sm:p-6">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-slate-900">
            Savings Management
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Track actual savings transfers separately from budget allocations
          </p>
        </div>
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600">
          <PiggyBank className="h-5 w-5" />
        </div>
      </div>

      <div className="mt-5 grid grid-cols-3 gap-2.5 rounded-xl bg-slate-50 p-3.5">
        <div className="min-w-0">
          <p className="text-[11px] text-slate-500">Total Savings</p>
          <p className="tabular-nums mt-0.5 truncate text-base font-bold text-slate-900 sm:text-lg">
            {formatINR(savingsBalance)}
          </p>
        </div>
        <div className="min-w-0">
          <p className="text-[11px] text-slate-500">This Month Net</p>
          <p
            className={`tabular-nums mt-0.5 truncate text-base font-bold sm:text-lg ${
              monthlySavingsActual >= 0 ? "text-emerald-600" : "text-rose-600"
            }`}
          >
            {monthlySavingsActual >= 0 ? "+" : "-"}
            {formatINR(Math.abs(monthlySavingsActual))}
          </p>
        </div>
        <div className="min-w-0">
          <p className="text-[11px] text-slate-500">Monthly Target</p>
          <p className="tabular-nums mt-0.5 truncate text-base font-bold text-indigo-600 sm:text-lg">
            {monthlySavingsTarget ? formatINR(monthlySavingsTarget) : "Not set"}
          </p>
        </div>
      </div>

      {monthlySavingsTarget && monthlySavingsTarget > 0 && (
        <div className="mt-4">
          <div className="mb-1.5 flex items-center justify-between text-xs">
            <span className="font-medium text-slate-600">
              Monthly Target Progress
            </span>
            <span className="tabular-nums font-semibold text-emerald-700">
              {Math.round(savingsPct)}%
            </span>
          </div>
          <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
            <div
              className="h-full rounded-full bg-emerald-600 transition-all"
              style={{ width: `${Math.min(100, savingsPct)}%` }}
            />
          </div>
        </div>
      )}

      <div className="mt-4 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() =>
            onOpenTransfer({
              type: "transfer",
              fromAccount: "main",
              toAccount: "savings",
            })
          }
          className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-emerald-700"
        >
          <ArrowUpRight className="h-3.5 w-3.5" />
          Transfer to Savings
        </button>
        <button
          type="button"
          onClick={() =>
            onOpenTransfer({
              type: "transfer",
              fromAccount: "savings",
              toAccount: "main",
            })
          }
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50"
        >
          <ArrowDownLeft className="h-3.5 w-3.5" />
          Withdraw from Savings
        </button>
      </div>

      <form
        onSubmit={onSaveTarget}
        className="mt-5 space-y-3 border-t border-slate-100 pt-4"
      >
        <div className="flex items-end gap-2.5">
          <div className="flex-1">
            <label
              htmlFor="savings-target-input"
              className="mb-1 block text-xs font-medium text-slate-700"
            >
              Set Monthly Savings Target (₹)
            </label>
            <input
              id="savings-target-input"
              type="number"
              min="0"
              step="1"
              placeholder="10000"
              value={savingsTargetInput}
              onChange={(e) => onTargetChange(e.target.value)}
              className="tabular-nums w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-slate-900 focus:border-emerald-500 focus:outline-none"
            />
          </div>
          <button
            type="submit"
            disabled={savingGoal}
            className="rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-50"
          >
            {savingGoal ? "Saving..." : "Save Target"}
          </button>
        </div>
        <label className="flex items-center gap-2 text-xs text-slate-600">
          <input
            type="checkbox"
            checked={savingsAsDefault}
            onChange={(e) => onAsDefaultChange(e.target.checked)}
            className="h-3.5 w-3.5 rounded border-slate-300 text-emerald-600"
          />
          Also apply as default recurring target for other months
        </label>
      </form>
    </section>
  );
}
