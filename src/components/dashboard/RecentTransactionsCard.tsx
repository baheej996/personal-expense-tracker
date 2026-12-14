"use client";

import Link from "next/link";
import {
  ArrowLeftRight,
  ArrowRight,
  ArrowUpCircle,
  HandCoins,
  Pencil,
} from "lucide-react";
import { CategoryIcon } from "@/components/CategoryIcon";
import type { OpenAddModalOptions } from "@/components/ExpenseProvider";
import { ACCOUNT_OPTIONS } from "@/lib/constants";
import { loanBalanceDelta } from "@/lib/finance";
import { formatDateDisplay, formatINR } from "@/lib/format";
import type { Category, Expense, Income, Loan, Transfer } from "@/lib/types";

export type RecentTxItem =
  | { kind: "expense"; sortDate: string; createdAt: string; data: Expense }
  | { kind: "income"; sortDate: string; createdAt: string; data: Income }
  | { kind: "transfer"; sortDate: string; createdAt: string; data: Transfer }
  | { kind: "loan"; sortDate: string; createdAt: string; data: Loan };

const LOAN_PERSON_PREFIX: Record<string, string> = {
  lent: "Lent to",
  repaid_to_me: "Repaid by",
  borrowed: "Borrowed from",
  repaid_by_me: "Repaid to",
};

const ACCOUNT_SHORT_LABEL = new Map(
  ACCOUNT_OPTIONS.map((a) => [a.value, a.shortLabel])
);

interface RecentTransactionsCardProps {
  items: RecentTxItem[];
  categoryMap: Map<string, Category>;
  onEdit: (target: OpenAddModalOptions) => void;
}

export function RecentTransactionsCard({
  items,
  categoryMap,
  onEdit,
}: RecentTransactionsCardProps) {
  return (
    <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs lg:col-span-6 sm:p-6">
      <div className="mb-4 flex items-center justify-between">
        <div>
          <h2 className="text-base font-semibold text-slate-900">
            Recent Transactions
          </h2>
          <p className="text-xs text-slate-500">
            Latest expenses, income, transfers, and loans
          </p>
        </div>
        <Link
          href="/transactions"
          className="inline-flex items-center gap-1 text-xs font-medium text-indigo-600 hover:text-indigo-700"
        >
          View all
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>

      <div className="divide-y divide-slate-100">
        {items.map((tx) => {
          if (tx.kind === "expense") {
            const exp = tx.data;
            const cat = categoryMap.get(exp.categoryId);
            return (
              <div
                key={`exp-${exp.id}`}
                className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <div
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-white"
                    style={{ backgroundColor: cat?.color ?? "#64748B" }}
                  >
                    <CategoryIcon
                      name={cat?.icon ?? "Package"}
                      className="h-4 w-4"
                    />
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-slate-900">
                      {exp.description || cat?.name || "Expense"}
                    </p>
                    <p className="truncate text-xs text-slate-500">
                      {cat?.name ?? "Others"} • {formatDateDisplay(exp.date)}
                    </p>
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <span className="tabular-nums text-sm font-semibold text-slate-900">
                    -{formatINR(exp.amount)}
                  </span>
                  <button
                    type="button"
                    onClick={() => onEdit({ expense: exp })}
                    className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
                    aria-label="Edit expense"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            );
          }

          if (tx.kind === "income") {
            const inc = tx.data;
            return (
              <div
                key={`inc-${inc.id}`}
                className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600">
                    <ArrowUpCircle className="h-4 w-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-slate-900">
                      {inc.description || `${inc.source} Income`}
                    </p>
                    <p className="truncate text-xs text-slate-500">
                      Income • {inc.source} • {formatDateDisplay(inc.date)}
                    </p>
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <span className="tabular-nums text-sm font-semibold text-emerald-700">
                    +{formatINR(inc.amount)}
                  </span>
                  <button
                    type="button"
                    onClick={() => onEdit({ income: inc })}
                    className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
                    aria-label="Edit income"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            );
          }

          if (tx.kind === "loan") {
            const ln = tx.data;
            const isIn = loanBalanceDelta(ln.kind, ln.amount) > 0;
            const title = `${LOAN_PERSON_PREFIX[ln.kind]} ${ln.person}`;
            return (
              <div
                key={`loan-${ln.id}`}
                className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-amber-50 text-amber-600">
                    <HandCoins className="h-4 w-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-slate-900">
                      {ln.description || title}
                    </p>
                    <p className="truncate text-xs text-slate-500">
                      Loan • {title} • {formatDateDisplay(ln.date)}
                    </p>
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <span className="tabular-nums text-sm font-semibold text-amber-700">
                    {isIn ? "+" : "-"}
                    {formatINR(ln.amount)}
                  </span>
                  <button
                    type="button"
                    onClick={() => onEdit({ loan: ln })}
                    className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
                    aria-label="Edit loan entry"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            );
          }

          const tr = tx.data;
          return (
            <div
              key={`tr-${tr.id}`}
              className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
            >
              <div className="flex min-w-0 items-center gap-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-sky-50 text-sky-600">
                  <ArrowLeftRight className="h-4 w-4" />
                </div>
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-slate-900">
                    {tr.description ||
                      `${ACCOUNT_SHORT_LABEL.get(tr.fromAccount)} → ${ACCOUNT_SHORT_LABEL.get(tr.toAccount)}`}
                  </p>
                  <p className="truncate text-xs text-slate-500">
                    Transfer • {ACCOUNT_SHORT_LABEL.get(tr.fromAccount)} →{" "}
                    {ACCOUNT_SHORT_LABEL.get(tr.toAccount)} •{" "}
                    {formatDateDisplay(tr.date)}
                  </p>
                </div>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                <span className="tabular-nums text-sm font-semibold text-sky-700">
                  {formatINR(tr.amount)}
                </span>
                <button
                  type="button"
                  onClick={() => onEdit({ transfer: tr })}
                  className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
                  aria-label="Edit transfer"
                >
                  <Pencil className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
