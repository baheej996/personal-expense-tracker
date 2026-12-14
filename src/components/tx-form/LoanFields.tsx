"use client";

import { useMemo } from "react";
import { LOAN_KINDS } from "@/lib/constants";
import { summarizeLoans } from "@/lib/finance";
import { formatINR } from "@/lib/format";
import type { Loan, LoanKind } from "@/lib/types";

interface LoanFieldsProps {
  loans: Loan[];
  /** Loan being edited, excluded from the "outstanding" hint. */
  editingLoanId?: string | null;
  kind: LoanKind;
  onKindChange: (kind: LoanKind) => void;
  person: string;
  onPersonChange: (person: string) => void;
  date: string;
  onDateChange: (date: string) => void;
}

export function LoanFields({
  loans,
  editingLoanId,
  kind,
  onKindChange,
  person,
  onPersonChange,
  date,
  onDateChange,
}: LoanFieldsProps) {
  const summary = useMemo(
    () => summarizeLoans(loans.filter((l) => l.id !== editingLoanId)),
    [loans, editingLoanId]
  );
  const knownPeople = summary.people.map((p) => p.person);
  const current = summary.people.find(
    (p) => p.person.toLowerCase() === person.trim().toLowerCase()
  );
  const activeKind = LOAN_KINDS.find((k) => k.value === kind) ?? LOAN_KINDS[0];
  const personLabel =
    kind === "lent" ? "Lent to" : kind === "repaid_to_me" ? "Repaid by" : kind === "borrowed" ? "Borrowed from" : "Repaid to";

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-1.5" role="radiogroup" aria-label="Debt entry type">
        {LOAN_KINDS.map((k) => {
          const active = kind === k.value;
          return (
            <button
              key={k.value}
              type="button"
              role="radio"
              aria-checked={active}
              onClick={() => onKindChange(k.value)}
              className={`rounded-lg border px-3 py-2 text-left text-xs font-semibold transition-colors sm:text-sm ${
                active
                  ? "border-amber-500 bg-amber-50 text-amber-800"
                  : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
              }`}
            >
              {k.label}
              <span
                className={`block text-[11px] font-medium ${
                  k.direction > 0 ? "text-emerald-600" : "text-rose-600"
                }`}
              >
                {k.direction > 0 ? "Money in" : "Money out"}
              </span>
            </button>
          );
        })}
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="loan-person" className="mb-1.5 block text-sm font-medium text-slate-700">
            {personLabel} <span className="text-rose-500">*</span>
          </label>
          <input
            id="loan-person"
            type="text"
            required
            maxLength={60}
            list="loan-people"
            autoComplete="off"
            value={person}
            onChange={(e) => onPersonChange(e.target.value)}
            placeholder="Person's name"
            className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-amber-500 focus:outline-none focus:ring-2 focus:ring-amber-500/20"
          />
          <datalist id="loan-people">
            {knownPeople.map((name) => (
              <option key={name} value={name} />
            ))}
          </datalist>
        </div>

        <div>
          <label htmlFor="tx-date" className="mb-1.5 block text-sm font-medium text-slate-700">
            Date <span className="text-rose-500">*</span>
          </label>
          <input
            id="tx-date"
            type="date"
            required
            value={date}
            onChange={(e) => onDateChange(e.target.value)}
            className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-900 focus:border-amber-500 focus:outline-none focus:ring-2 focus:ring-amber-500/20"
          />
        </div>
      </div>

      {current && (current.owedToYou !== 0 || current.youOwe !== 0) && (
        <div className="flex flex-wrap gap-x-4 gap-y-1 rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs text-slate-600">
          <span className="font-medium text-slate-800">{current.person} so far:</span>
          {current.owedToYou !== 0 && (
            <span>
              {current.owedToYou > 0 ? "Owes you " : "You were overpaid "}
              <strong className="tabular-nums text-emerald-700">
                {formatINR(Math.abs(current.owedToYou))}
              </strong>
            </span>
          )}
          {current.youOwe !== 0 && (
            <span>
              {current.youOwe > 0 ? "You owe " : "You overpaid "}
              <strong className="tabular-nums text-rose-700">
                {formatINR(Math.abs(current.youOwe))}
              </strong>
            </span>
          )}
        </div>
      )}

      <div className="rounded-lg border border-amber-100 bg-amber-50/70 px-3.5 py-2.5 text-xs text-amber-900">
        {activeKind.hint}
      </div>
    </div>
  );
}
