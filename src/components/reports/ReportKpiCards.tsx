"use client";

import { ArrowDownRight, ArrowUpRight, PiggyBank } from "lucide-react";
import { formatINR, formatMonthYear } from "@/lib/format";
import type { MonthFinancialSummary } from "@/lib/finance";

interface ReportKpiCardsProps {
  year: number;
  month: number;
  prevYear: number;
  prevMonth: number;
  financials: MonthFinancialSummary;
  incomeCount: number;
  totalExpenses: number;
  pctChange: number | null;
  savingsTargetPct: number | null;
  savingsRatePct: number | null;
}

export function ReportKpiCards({
  year,
  month,
  prevYear,
  prevMonth,
  financials,
  incomeCount,
  totalExpenses,
  pctChange,
  savingsTargetPct,
  savingsRatePct,
}: ReportKpiCardsProps) {
  return (
    <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-2 lg:grid-cols-4 sm:gap-4">
      <div className="rounded-xl border border-slate-200 bg-white p-3 shadow-xs sm:p-5">
        <p className="text-[11px] leading-tight font-medium text-slate-500 sm:text-xs">
          Total Income ({formatMonthYear(year, month, true)})
        </p>
        <p className="tabular-nums mt-1.5 truncate text-lg font-bold text-emerald-700 sm:mt-2 sm:text-3xl">
          {formatINR(financials.totalIncome)}
        </p>
        <p className="mt-1 text-[10px] text-slate-400 sm:text-xs">
          {incomeCount} {incomeCount === 1 ? "entry" : "entries"}
        </p>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-3 shadow-xs sm:p-5">
        <p className="text-[11px] leading-tight font-medium text-slate-500 sm:text-xs">
          Total Expenses ({formatMonthYear(year, month, true)})
        </p>
        <p className="tabular-nums mt-1.5 truncate text-lg font-bold text-slate-900 sm:mt-2 sm:text-3xl">
          {formatINR(totalExpenses)}
        </p>
        <div className="mt-1 flex items-center gap-1 text-[10px] text-slate-500 tabular-nums sm:gap-1.5 sm:text-xs">
          {pctChange === null ? (
            <span className="text-slate-400">No prev month</span>
          ) : (
            <span
              className={`inline-flex items-center gap-0.5 font-medium ${
                pctChange > 0 ? "text-rose-600" : "text-emerald-600"
              }`}
            >
              {pctChange > 0 ? (
                <ArrowUpRight className="h-3 w-3 sm:h-3.5 sm:w-3.5" />
              ) : (
                <ArrowDownRight className="h-3 w-3 sm:h-3.5 sm:w-3.5" />
              )}
              {Math.abs(pctChange).toFixed(1)}% vs{" "}
              {formatMonthYear(prevYear, prevMonth, true)}
            </span>
          )}
        </div>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-3 shadow-xs sm:p-5">
        <p className="text-[11px] leading-tight font-medium text-slate-500 sm:text-xs">
          Net Cashflow{" "}
          <span className="hidden sm:inline">(Income − Expenses)</span>
        </p>
        <p
          className={`tabular-nums mt-1.5 truncate text-lg font-bold sm:mt-2 sm:text-3xl ${
            financials.monthlySurplus >= 0 ? "text-indigo-600" : "text-rose-600"
          }`}
        >
          {financials.monthlySurplus < 0 ? "-" : "+"}
          {formatINR(Math.abs(financials.monthlySurplus))}
        </p>
        <p className="mt-1 truncate text-[10px] text-slate-400 tabular-nums sm:text-xs">
          End balance: {formatINR(financials.availableBalance)}
        </p>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-3 shadow-xs sm:p-5">
        <div className="flex items-center justify-between gap-1">
          <p className="text-[11px] leading-tight font-medium text-slate-500 sm:text-xs">
            Savings Progress
          </p>
          <PiggyBank className="h-3.5 w-3.5 shrink-0 text-emerald-600 sm:h-4 sm:w-4" />
        </div>
        <p className="tabular-nums mt-1.5 truncate text-lg font-bold text-slate-900 sm:mt-2 sm:text-3xl">
          {financials.monthlySavingsActual < 0 ? "-" : ""}
          {formatINR(Math.abs(financials.monthlySavingsActual))}
        </p>
        <p className="mt-1 truncate text-[10px] text-slate-500 tabular-nums sm:text-xs">
          {savingsTargetPct !== null
            ? `${Math.round(savingsTargetPct)}% of ${formatINR(
                financials.monthlySavingsTarget!
              )} target`
            : savingsRatePct !== null
              ? `${savingsRatePct.toFixed(1)}% of monthly income`
              : `Total saved: ${formatINR(financials.savingsBalance)}`}
        </p>
      </div>
    </div>
  );
}
