"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  Landmark,
  Layers,
  PiggyBank,
  TrendingDown,
  TrendingUp,
} from "lucide-react";
import { formatINR, formatMonthYear } from "@/lib/format";
import type { MonthFinancialSummary } from "@/lib/finance";

const LONG_PRESS_MS = 400;

/** True only while the element is held down, after a short long-press delay. */
function useHoldToReveal() {
  const [revealed, setRevealed] = useState(false);
  const timer = useRef<number | undefined>(undefined);

  const start = () => {
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setRevealed(true), LONG_PRESS_MS);
  };
  const stop = () => {
    window.clearTimeout(timer.current);
    setRevealed(false);
  };

  // The release event is lost if the user switches away mid-press.
  useEffect(() => {
    const hide = () => {
      window.clearTimeout(timer.current);
      setRevealed(false);
    };
    window.addEventListener("blur", hide);
    document.addEventListener("visibilitychange", hide);
    return () => {
      window.clearTimeout(timer.current);
      window.removeEventListener("blur", hide);
      document.removeEventListener("visibilitychange", hide);
    };
  }, []);

  return { revealed, start, stop };
}

/** Blurs content inside a RevealCard until that card is held down. */
const veil =
  "transition-[filter] duration-150 blur-md group-data-[revealed=true]/reveal:blur-none";

function RevealCard({
  label,
  className,
  children,
}: {
  label: string;
  className: string;
  children: ReactNode;
}) {
  const { revealed, start, stop } = useHoldToReveal();

  return (
    <div
      role="group"
      aria-label={`${label}, press and hold to reveal`}
      title="Press and hold to reveal"
      tabIndex={0}
      data-revealed={revealed}
      onPointerDown={(e) => {
        if (e.isPrimary && e.button === 0) start();
      }}
      onPointerUp={stop}
      onPointerCancel={stop}
      onPointerLeave={stop}
      onContextMenu={(e) => e.preventDefault()}
      onKeyDown={(e) => {
        if (e.key !== " " && e.key !== "Enter") return;
        e.preventDefault();
        if (!e.repeat) start();
      }}
      onKeyUp={stop}
      onBlur={stop}
      className={`group/reveal cursor-pointer select-none [-webkit-touch-callout:none] ${className}`}
    >
      {children}
    </div>
  );
}

interface DashboardKpiSectionProps {
  financials: MonthFinancialSummary;
  prevYear: number;
  prevMonth: number;
  incomePctVsPrev: number | null;
  expensePctVsPrev: number | null;
  allocPct: number;
  savingsPct: number;
}

export function DashboardKpiSection({
  financials,
  prevYear,
  prevMonth,
  incomePctVsPrev,
  expensePctVsPrev,
  allocPct,
  savingsPct,
}: DashboardKpiSectionProps) {

  return (
    <>
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-2 lg:grid-cols-4 sm:gap-4">
        <RevealCard label="Available Balance" className="rounded-xl border border-indigo-200/90 bg-indigo-50/45 p-3 shadow-xs ring-1 ring-indigo-500/10 sm:p-5">
          <div className="flex items-center justify-between gap-1.5 sm:gap-2">
            <span className="text-[10px] font-semibold uppercase tracking-wider text-indigo-700 sm:text-xs">
              Available Balance
            </span>
            <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-indigo-600 text-white sm:h-8 sm:w-8 sm:rounded-lg">
              <Landmark className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            </div>
          </div>
          <p
            className={`tabular-nums mt-1.5 truncate text-lg font-bold tracking-tight sm:mt-2 sm:text-3xl ${veil} ${
              financials.availableBalance < 0
                ? "text-rose-600"
                : "text-slate-900"
            }`}
          >
            {financials.availableBalance < 0 ? "-" : ""}
            {formatINR(Math.abs(financials.availableBalance))}
          </p>
          <p className={`mt-1 flex flex-wrap items-center gap-x-1.5 text-[10px] leading-snug text-slate-600 tabular-nums sm:mt-1.5 sm:text-[11px] ${veil}`}>
            <span>Main {formatINR(financials.mainBalance)}</span>
            <span className="hidden sm:inline">•</span>
            <span>Savings {formatINR(financials.savingsBalance)}</span>
          </p>
        </RevealCard>

        <RevealCard label="Monthly Income" className="rounded-xl border border-slate-200 bg-white p-3 shadow-xs sm:p-5">
          <div className="flex items-center justify-between gap-1.5 sm:gap-2">
            <span className="text-[11px] font-medium text-slate-500 sm:text-xs">
              Monthly Income
            </span>
            <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-emerald-50 text-emerald-600 sm:h-8 sm:w-8 sm:rounded-lg">
              <TrendingUp className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            </div>
          </div>
          <p className={`tabular-nums mt-1.5 truncate text-lg font-bold tracking-tight text-emerald-700 sm:mt-2 sm:text-3xl ${veil}`}>
            {formatINR(financials.totalIncome)}
          </p>
          <div className={`mt-1 flex flex-wrap items-center gap-1 text-[10px] text-slate-500 sm:mt-1.5 sm:gap-2 sm:text-[11px] ${veil}`}>
            <span>
              {financials.incomeCount}{" "}
              {financials.incomeCount === 1 ? "entry" : "entries"}
            </span>
            {incomePctVsPrev !== null && (
              <span
                className={`inline-flex items-center gap-0.5 rounded-full px-1.5 py-0.5 font-medium ${
                  incomePctVsPrev >= 0
                    ? "bg-emerald-50 text-emerald-700"
                    : "bg-rose-50 text-rose-700"
                }`}
              >
                {incomePctVsPrev >= 0 ? (
                  <ArrowUpRight className="h-3 w-3" />
                ) : (
                  <ArrowDownRight className="h-3 w-3" />
                )}
                {Math.abs(incomePctVsPrev).toFixed(0)}%
              </span>
            )}
          </div>
        </RevealCard>

        <RevealCard label="Monthly Expenses" className="rounded-xl border border-slate-200 bg-white p-3 shadow-xs sm:p-5">
          <div className="flex items-center justify-between gap-1.5 sm:gap-2">
            <span className="text-[11px] font-medium text-slate-500 sm:text-xs">
              Monthly Expenses
            </span>
            <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-rose-50 text-rose-600 sm:h-8 sm:w-8 sm:rounded-lg">
              <TrendingDown className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            </div>
          </div>
          <p className={`tabular-nums mt-1.5 truncate text-lg font-bold tracking-tight text-slate-900 sm:mt-2 sm:text-3xl ${veil}`}>
            {formatINR(financials.totalExpenses)}
          </p>
          <div className={`mt-1 flex flex-wrap items-center gap-1 text-[10px] text-slate-500 sm:mt-1.5 sm:gap-2 sm:text-[11px] ${veil}`}>
            <span>
              {financials.expenseCount}{" "}
              {financials.expenseCount === 1 ? "expense" : "expenses"}
            </span>
            {expensePctVsPrev !== null && (
              <span
                className={`inline-flex items-center gap-0.5 rounded-full px-1.5 py-0.5 font-medium ${
                  expensePctVsPrev > 0
                    ? "bg-rose-50 text-rose-700"
                    : "bg-emerald-50 text-emerald-700"
                }`}
              >
                {expensePctVsPrev > 0 ? (
                  <ArrowUpRight className="h-3 w-3" />
                ) : (
                  <ArrowDownRight className="h-3 w-3" />
                )}
                {Math.abs(expensePctVsPrev).toFixed(0)}% vs{" "}
                {formatMonthYear(prevYear, prevMonth, true)}
              </span>
            )}
          </div>
        </RevealCard>

        <RevealCard label="Monthly Savings" className="rounded-xl border border-slate-200 bg-white p-3 shadow-xs sm:p-5">
          <div className="flex items-center justify-between gap-1.5 sm:gap-2">
            <span className="text-[11px] font-medium text-slate-500 sm:text-xs">
              Monthly Savings
            </span>
            <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-sky-50 text-sky-600 sm:h-8 sm:w-8 sm:rounded-lg">
              <PiggyBank className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            </div>
          </div>
          <p className={`tabular-nums mt-1.5 truncate text-lg font-bold tracking-tight text-slate-900 sm:mt-2 sm:text-3xl ${veil}`}>
            {financials.monthlySavingsActual < 0 ? "-" : ""}
            {formatINR(Math.abs(financials.monthlySavingsActual))}
          </p>
          {financials.monthlySavingsTarget &&
          financials.monthlySavingsTarget > 0 ? (
            <div className={`mt-1.5 space-y-1 sm:mt-2 ${veil}`}>
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                <div
                  className="h-full rounded-full bg-emerald-500 transition-all"
                  style={{ width: `${Math.min(100, savingsPct)}%` }}
                />
              </div>
              <p className="text-[10px] leading-snug text-slate-500 tabular-nums sm:text-[11px]">
                {Math.round(savingsPct)}% of{" "}
                {formatINR(financials.monthlySavingsTarget)} target
              </p>
            </div>
          ) : (
            <p className={`mt-1 text-[10px] leading-snug text-slate-400 sm:mt-1.5 sm:text-[11px] ${veil}`}>
              Net surplus:{" "}
              <span className="tabular-nums font-medium text-slate-600">
                {formatINR(financials.monthlySurplus)}
              </span>
            </p>
          )}
        </RevealCard>
      </div>

      <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs sm:p-5">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
              <Layers className="h-4 w-4" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-sm font-semibold text-slate-900">
                  Budget Allocation Summary
                </h2>
                {financials.isOverAllocated && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-rose-50 px-2 py-0.5 text-[11px] font-semibold text-rose-700">
                    <AlertTriangle className="h-3 w-3" />
                    Over-allocated by {formatINR(financials.overAllocatedBy)}
                  </span>
                )}
              </div>
              <p className="mt-0.5 text-xs text-slate-500 tabular-nums">
                Allocated{" "}
                <strong className="text-slate-800">
                  {formatINR(financials.totalAllocatedBudget)}
                </strong>{" "}
                of{" "}
                <strong className="text-slate-800">
                  {formatINR(financials.availableBudgetFunds)}
                </strong>{" "}
                available funds
                {financials.totalRolloverIn > 0 &&
                  ` (+${formatINR(financials.totalRolloverIn)} rollover)`}
              </p>
            </div>
          </div>

          <div className="flex items-center justify-between gap-6 sm:justify-end">
            <div className="text-left sm:text-right">
              <p className="text-[11px] font-medium text-slate-500">
                Unallocated Balance
              </p>
              <p
                className={`tabular-nums text-lg font-bold ${
                  financials.isOverAllocated
                    ? "text-rose-600"
                    : "text-emerald-700"
                }`}
              >
                {financials.unallocatedBudget < 0 ? "-" : ""}
                {formatINR(Math.abs(financials.unallocatedBudget))}
              </p>
            </div>

            <Link
              href="/budget"
              className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-indigo-200 bg-indigo-50/70 px-3.5 py-2 text-xs font-semibold text-indigo-700 transition-colors hover:bg-indigo-100/70"
            >
              Manage Budget
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>

        <div className="mt-3.5">
          <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
            <div
              className={`h-full rounded-full transition-all duration-300 ${
                financials.isOverAllocated ? "bg-rose-600" : "bg-indigo-600"
              }`}
              style={{ width: `${Math.min(100, Math.max(0, allocPct))}%` }}
            />
          </div>
        </div>
      </section>
    </>
  );
}
