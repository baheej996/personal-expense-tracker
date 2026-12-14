"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, HandCoins, Plus } from "lucide-react";
import type { OpenAddModalOptions } from "@/components/ExpenseProvider";
import { summarizeLoans } from "@/lib/finance";
import { formatDateDisplay, formatINR } from "@/lib/format";
import type { Loan } from "@/lib/types";

interface LoansCardProps {
  loans: Loan[];
  onOpen: (target: OpenAddModalOptions) => void;
}

export function LoansCard({ loans, onOpen }: LoansCardProps) {
  const [showSettled, setShowSettled] = useState(false);
  const summary = useMemo(() => summarizeLoans(loans), [loans]);

  const open = summary.people.filter((p) => p.owedToYou !== 0 || p.youOwe !== 0);
  const settled = summary.people.filter((p) => p.owedToYou === 0 && p.youOwe === 0);
  const visible = showSettled ? summary.people : open;

  return (
    <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6 lg:col-span-12">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-slate-900">Loans &amp; Debts</h2>
          <p className="text-xs text-slate-500">
            Money you lent or borrowed, and what is still outstanding
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => onOpen({ loanPreset: { kind: "lent" } })}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            <Plus className="h-3.5 w-3.5" />
            Lend
          </button>
          <button
            type="button"
            onClick={() => onOpen({ loanPreset: { kind: "borrowed" } })}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            <Plus className="h-3.5 w-3.5" />
            Borrow
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="rounded-lg border border-emerald-100 bg-emerald-50/60 px-4 py-3">
          <p className="text-xs font-medium text-emerald-800">Owed to you</p>
          <p className="mt-0.5 text-lg font-bold tabular-nums text-emerald-700">
            {formatINR(summary.totalOwedToYou)}
          </p>
        </div>
        <div className="rounded-lg border border-rose-100 bg-rose-50/60 px-4 py-3">
          <p className="text-xs font-medium text-rose-800">You owe</p>
          <p className="mt-0.5 text-lg font-bold tabular-nums text-rose-700">
            {formatINR(summary.totalYouOwe)}
          </p>
        </div>
      </div>

      {summary.people.length === 0 ? (
        <div className="mt-4 flex items-center gap-3 rounded-lg border border-dashed border-slate-200 px-4 py-4 text-sm text-slate-500">
          <HandCoins className="h-5 w-5 shrink-0 text-amber-500" />
          No loans yet. Use Lend or Borrow to start tracking money between you and others.
        </div>
      ) : (
        <div className="mt-4 divide-y divide-slate-100">
          {visible.length === 0 && (
            <p className="py-3 text-sm text-slate-500">Everything is settled. 🎉</p>
          )}
          {visible.map((p) => (
            <div
              key={p.person.toLowerCase()}
              className="flex flex-wrap items-center justify-between gap-3 py-3"
            >
              <div className="flex min-w-0 items-center gap-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-amber-50 text-sm font-semibold text-amber-700">
                  {p.person.charAt(0).toUpperCase()}
                </div>
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-slate-900">{p.person}</p>
                  <p className="text-xs text-slate-500">
                    {p.owedToYou > 0 && (
                      <span className="text-emerald-700">
                        Owes you {formatINR(p.owedToYou)}
                      </span>
                    )}
                    {p.owedToYou > 0 && p.youOwe > 0 && " • "}
                    {p.youOwe > 0 && (
                      <span className="text-rose-700">You owe {formatINR(p.youOwe)}</span>
                    )}
                    {p.owedToYou < 0 && (
                      <span>Overpaid you by {formatINR(-p.owedToYou)}</span>
                    )}
                    {p.youOwe < 0 && <span>You overpaid by {formatINR(-p.youOwe)}</span>}
                    {p.owedToYou === 0 && p.youOwe === 0 && <span>Settled</span>}
                    {" • "}last {formatDateDisplay(p.lastDate)}
                  </p>
                </div>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                {p.owedToYou > 0 && (
                  <button
                    type="button"
                    onClick={() =>
                      onOpen({
                        loanPreset: {
                          kind: "repaid_to_me",
                          person: p.person,
                          amount: p.owedToYou,
                        },
                      })
                    }
                    className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-emerald-700"
                  >
                    Got paid back
                  </button>
                )}
                {p.youOwe > 0 && (
                  <button
                    type="button"
                    onClick={() =>
                      onOpen({
                        loanPreset: {
                          kind: "repaid_by_me",
                          person: p.person,
                          amount: p.youOwe,
                        },
                      })
                    }
                    className="rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-rose-700"
                  >
                    Repay
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="mt-3 flex items-center justify-between text-xs">
        {settled.length > 0 ? (
          <button
            type="button"
            onClick={() => setShowSettled((v) => !v)}
            className="font-medium text-slate-500 hover:text-slate-700"
          >
            {showSettled ? "Hide settled" : `Show ${settled.length} settled`}
          </button>
        ) : (
          <span />
        )}
        {loans.length > 0 && (
          <Link
            href="/loans"
            className="inline-flex items-center gap-1 font-medium text-indigo-600 hover:text-indigo-700"
          >
            Open Loans &amp; Debts
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        )}
      </div>
    </section>
  );
}
