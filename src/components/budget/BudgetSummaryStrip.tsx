"use client";

import { AlertOctagon } from "lucide-react";
import { formatINR, formatMonthYear } from "@/lib/format";

interface BudgetSummaryStripProps {
  year: number;
  month: number;
  totalIncome: number;
  incomeCount: number;
  returnedRolloverFunds: number;
  availableBudgetFunds: number;
  totalExpenses: number;
  draftTotalAllocated: number;
  draftTotalRollover: number;
  draftTotalEffective: number;
  unallocated: number;
  isOverAllocated: boolean;
  overAllocatedBy: number;
}

export function BudgetSummaryStrip({
  year,
  month,
  totalIncome,
  incomeCount,
  returnedRolloverFunds,
  availableBudgetFunds,
  totalExpenses,
  draftTotalAllocated,
  draftTotalRollover,
  draftTotalEffective,
  unallocated,
  isOverAllocated,
  overAllocatedBy,
}: BudgetSummaryStripProps) {
  return (
    <>
      {isOverAllocated && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-xl border border-rose-200 bg-rose-50 p-4 text-rose-900"
        >
          <AlertOctagon className="mt-0.5 h-5 w-5 shrink-0 text-rose-600" />
          <div className="flex-1">
            <h2 className="text-sm font-semibold">
              Allocations Exceed Available Income / Funds
            </h2>
            <p className="mt-0.5 text-sm">
              You have allocated{" "}
              <strong className="tabular-nums">
                {formatINR(draftTotalAllocated)}
              </strong>{" "}
              against{" "}
              <strong className="tabular-nums">
                {formatINR(availableBudgetFunds)}
              </strong>{" "}
              available for {formatMonthYear(year, month)} (exceeded by{" "}
              <strong className="tabular-nums">
                {formatINR(overAllocatedBy)}
              </strong>
              ). Reduce allocations or record additional income.
            </p>
          </div>
        </div>
      )}

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4">
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
          <p className="text-xs font-medium text-slate-500">Monthly Income</p>
          <p className="tabular-nums mt-1.5 text-xl font-bold text-emerald-700 sm:text-2xl">
            {formatINR(totalIncome)}
          </p>
          <p className="mt-1 text-[11px] text-slate-400">
            {returnedRolloverFunds > 0
              ? `+ ${formatINR(returnedRolloverFunds)} returned rollover`
              : `${incomeCount} income entries`}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
          <p className="text-xs font-medium text-slate-500">Total Allocated</p>
          <p className="tabular-nums mt-1.5 text-xl font-bold text-slate-900 sm:text-2xl">
            {formatINR(draftTotalAllocated)}
          </p>
          <p className="mt-1 text-[11px] text-slate-400">
            {draftTotalRollover > 0
              ? `+ ${formatINR(draftTotalRollover)} carried rollover`
              : "Active allocations + adjustments"}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
          <p className="text-xs font-medium text-slate-500">
            Unallocated Balance
          </p>
          <p
            className={`tabular-nums mt-1.5 text-xl font-bold sm:text-2xl ${
              isOverAllocated ? "text-rose-600" : "text-indigo-600"
            }`}
          >
            {unallocated < 0 ? "-" : ""}
            {formatINR(Math.abs(unallocated))}
          </p>
          <p className="mt-1 text-[11px] text-slate-400">
            {isOverAllocated ? "Over-allocated" : "Available to allocate"}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
          <p className="text-xs font-medium text-slate-500">
            Spent vs Effective Budget
          </p>
          <p className="tabular-nums mt-1.5 text-xl font-bold text-slate-900 sm:text-2xl">
            {formatINR(totalExpenses)}
          </p>
          <p className="mt-1 text-[11px] text-slate-400">
            of {formatINR(draftTotalEffective)} budgeted
          </p>
        </div>
      </div>
    </>
  );
}
