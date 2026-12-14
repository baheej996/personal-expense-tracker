"use client";

import { useMemo, useState } from "react";
import { ArrowLeft, MessageCircle, Pencil, Trash2 } from "lucide-react";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { useExpenses } from "@/components/ExpenseProvider";
import { LOAN_KINDS } from "@/lib/constants";
import { loanBalanceDelta } from "@/lib/finance";
import { formatDateDisplay, formatINR, formatRelativeDate } from "@/lib/format";
import type { Loan } from "@/lib/types";
import { PersonAvatar, buildReminderLink } from "./loanUi";

const KIND_LABEL = new Map(LOAN_KINDS.map((k) => [k.value, k.label]));

interface PersonLedgerProps {
  person: string;
  entries: Loan[];
  onBack: () => void;
}

export function PersonLedger({ person, entries, onBack }: PersonLedgerProps) {
  const { openAddModal, deleteLoan } = useExpenses();
  const [deleteTarget, setDeleteTarget] = useState<Loan | null>(null);
  const [deleting, setDeleting] = useState(false);

  // Running balance from your point of view: + they owe you, - you owe them.
  const rows = useMemo(() => {
    const asc = [...entries].sort((a, b) =>
      a.date === b.date ? a.createdAt.localeCompare(b.createdAt) : a.date.localeCompare(b.date)
    );
    const withBalance: Array<{ loan: Loan; balance: number }> = [];
    for (const loan of asc) {
      const prev = withBalance.length ? withBalance[withBalance.length - 1].balance : 0;
      // Money you gave (lent / repaid) raises what they owe you.
      const balance = prev - loanBalanceDelta(loan.kind, loan.amount);
      withBalance.push({ loan, balance: Math.round(balance * 100) / 100 });
    }
    return withBalance.reverse();
  }, [entries]);

  const net = rows[0]?.balance ?? 0;
  const totalGave = entries
    .filter((l) => loanBalanceDelta(l.kind, l.amount) < 0)
    .reduce((s, l) => s + l.amount, 0);
  const totalGot = entries
    .filter((l) => loanBalanceDelta(l.kind, l.amount) > 0)
    .reduce((s, l) => s + l.amount, 0);

  function openGave() {
    // If you owe them, giving money is a repayment; otherwise it's a new loan.
    openAddModal({
      loanPreset: net < 0 ? { kind: "repaid_by_me", person, amount: -net } : { kind: "lent", person },
    });
  }

  function openGot() {
    // If they owe you, receiving money is a repayment; otherwise you're borrowing.
    openAddModal({
      loanPreset: net > 0 ? { kind: "repaid_to_me", person, amount: net } : { kind: "borrowed", person },
    });
  }

  async function confirmDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteLoan(deleteTarget.id);
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="space-y-4 pb-20">
      <div className="overflow-hidden rounded-2xl bg-indigo-700 text-white shadow-sm">
        <div className="flex items-center gap-3 px-4 pt-4 pb-3 sm:px-5">
          <button
            type="button"
            onClick={onBack}
            className="rounded-lg p-1.5 text-indigo-100 hover:bg-white/10"
            aria-label="Back to all people"
          >
            <ArrowLeft className="h-5 w-5" />
          </button>
          <PersonAvatar name={person} className="h-10 w-10 bg-white/15 text-white" />
          <div className="min-w-0">
            <h1 className="truncate text-lg font-semibold">{person}</h1>
            <p className="text-xs text-indigo-200">
              {entries.length} {entries.length === 1 ? "entry" : "entries"}
              {rows[0] && ` • last ${formatRelativeDate(rows[0].loan.date)}`}
            </p>
          </div>
        </div>

        <div className="mx-3 mb-3 rounded-xl bg-white px-4 py-3 text-slate-900 sm:mx-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-sm text-slate-600">
                {net > 0 ? "You will get" : net < 0 ? "You will give" : "Settled up"}
              </p>
              <p
                className={`text-2xl font-bold tabular-nums ${
                  net > 0 ? "text-emerald-600" : net < 0 ? "text-rose-600" : "text-slate-500"
                }`}
              >
                {formatINR(Math.abs(net))}
              </p>
            </div>
            {net > 0 && (
              <a
                href={buildReminderLink(person, net)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-200 px-3 py-2 text-xs font-semibold text-indigo-700 hover:bg-indigo-50"
              >
                <MessageCircle className="h-4 w-4" />
                Remind
              </a>
            )}
          </div>
          <div className="mt-2 flex gap-4 border-t border-slate-100 pt-2 text-xs text-slate-500">
            <span>
              You gave <strong className="tabular-nums text-rose-600">{formatINR(totalGave)}</strong>
            </span>
            <span>
              You got <strong className="tabular-nums text-emerald-600">{formatINR(totalGot)}</strong>
            </span>
          </div>
        </div>
      </div>

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
        <div className="grid grid-cols-12 border-b border-slate-200 bg-slate-50 px-4 py-2 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
          <span className="col-span-6">Entries</span>
          <span className="col-span-3 text-right">You gave</span>
          <span className="col-span-3 text-right">You got</span>
        </div>
        {rows.length === 0 ? (
          <p className="px-4 py-8 text-center text-sm text-slate-500">No entries left for {person}.</p>
        ) : (
          <ul className="divide-y divide-slate-100">
            {rows.map(({ loan, balance }) => {
              const gave = loanBalanceDelta(loan.kind, loan.amount) < 0;
              return (
                <li key={loan.id} className="group grid grid-cols-12 items-stretch">
                  <div className="col-span-6 min-w-0 px-4 py-3">
                    <p className="text-xs text-slate-500">{formatDateDisplay(loan.date)}</p>
                    <p className="truncate text-sm font-medium text-slate-900">
                      {loan.description || KIND_LABEL.get(loan.kind)}
                    </p>
                    <p className="text-[11px] text-slate-400">
                      Bal.{" "}
                      <span
                        className={
                          balance > 0 ? "text-emerald-600" : balance < 0 ? "text-rose-600" : ""
                        }
                      >
                        {formatINR(Math.abs(balance))}
                        {balance > 0 ? " to get" : balance < 0 ? " to give" : ""}
                      </span>
                    </p>
                    <div className="mt-1 flex gap-1">
                      <button
                        type="button"
                        onClick={() => openAddModal({ loan })}
                        className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[11px] font-medium text-slate-500 hover:bg-slate-100 hover:text-indigo-600"
                      >
                        <Pencil className="h-3 w-3" />
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(loan)}
                        className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[11px] font-medium text-slate-500 hover:bg-rose-50 hover:text-rose-600"
                      >
                        <Trash2 className="h-3 w-3" />
                        Delete
                      </button>
                    </div>
                  </div>
                  <div
                    className={`col-span-3 flex items-center justify-end px-3 text-sm font-semibold tabular-nums ${
                      gave ? "bg-rose-50/70 text-rose-600" : ""
                    }`}
                  >
                    {gave ? formatINR(loan.amount) : ""}
                  </div>
                  <div
                    className={`col-span-3 flex items-center justify-end px-3 text-sm font-semibold tabular-nums ${
                      !gave ? "bg-emerald-50/70 text-emerald-600" : ""
                    }`}
                  >
                    {!gave ? formatINR(loan.amount) : ""}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      {/* Sticky action bar, like a ledger app */}
      <div className="fixed inset-x-3 bottom-20 z-20 mx-auto grid max-w-md grid-cols-2 gap-3 lg:static lg:inset-auto lg:mx-0 lg:max-w-none">
        <button
          type="button"
          onClick={openGave}
          className="rounded-xl bg-rose-600 py-3 text-sm font-bold uppercase tracking-wide text-white shadow-lg shadow-rose-900/20 hover:bg-rose-700 lg:shadow-xs"
        >
          You gave ₹
        </button>
        <button
          type="button"
          onClick={openGot}
          className="rounded-xl bg-emerald-600 py-3 text-sm font-bold uppercase tracking-wide text-white shadow-lg shadow-emerald-900/20 hover:bg-emerald-700 lg:shadow-xs"
        >
          You got ₹
        </button>
      </div>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Entry"
        description={
          deleteTarget
            ? `Delete "${deleteTarget.description || KIND_LABEL.get(deleteTarget.kind)}" (${formatINR(
                deleteTarget.amount
              )}) on ${formatDateDisplay(deleteTarget.date)}? This cannot be undone.`
            : ""
        }
        confirmLabel="Delete Entry"
        loading={deleting}
        onConfirm={confirmDelete}
        onCancel={() => !deleting && setDeleteTarget(null)}
      />
    </div>
  );
}
