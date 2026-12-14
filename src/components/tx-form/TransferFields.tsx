"use client";

import { ArrowLeftRight, ArrowRight } from "lucide-react";
import { ACCOUNT_OPTIONS } from "@/lib/constants";
import type { AccountType } from "@/lib/types";

interface TransferFieldsProps {
  fromAccount: AccountType;
  toAccount: AccountType;
  onFromAccountChange: (acc: AccountType) => void;
  onToAccountChange: (acc: AccountType) => void;
  onSwapAccounts: () => void;
  isInternalTransfer: boolean;
  date: string;
  onDateChange: (date: string) => void;
}

export function TransferFields({
  fromAccount,
  toAccount,
  onFromAccountChange,
  onToAccountChange,
  onSwapAccounts,
  isInternalTransfer,
  date,
  onDateChange,
}: TransferFieldsProps) {
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-11 sm:items-end">
        <div className="sm:col-span-5">
          <label
            htmlFor="transfer-from"
            className="mb-1.5 block text-sm font-medium text-slate-700"
          >
            From Account
          </label>
          <select
            id="transfer-from"
            value={fromAccount}
            onChange={(e) => onFromAccountChange(e.target.value as AccountType)}
            className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-900 focus:border-sky-500 focus:outline-none focus:ring-2 focus:ring-sky-500/20"
          >
            {ACCOUNT_OPTIONS.map((acc) => (
              <option key={acc.value} value={acc.value}>
                {acc.label}
              </option>
            ))}
          </select>
        </div>

        <div className="flex justify-center sm:col-span-1 sm:pb-1">
          <button
            type="button"
            onClick={onSwapAccounts}
            title="Swap accounts"
            aria-label="Swap source and destination accounts"
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-slate-600 transition-colors hover:bg-slate-100"
          >
            <ArrowRight className="h-4 w-4 sm:hidden" />
            <ArrowLeftRight className="hidden h-4 w-4 sm:block" />
          </button>
        </div>

        <div className="sm:col-span-5">
          <label
            htmlFor="transfer-to"
            className="mb-1.5 block text-sm font-medium text-slate-700"
          >
            To Account
          </label>
          <select
            id="transfer-to"
            value={toAccount}
            onChange={(e) => onToAccountChange(e.target.value as AccountType)}
            className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-900 focus:border-sky-500 focus:outline-none focus:ring-2 focus:ring-sky-500/20"
          >
            {ACCOUNT_OPTIONS.map((acc) => (
              <option key={acc.value} value={acc.value}>
                {acc.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="rounded-lg border border-sky-100 bg-sky-50/70 px-3.5 py-2.5 text-xs text-sky-800">
        {fromAccount === toAccount
          ? "Please select two different accounts."
          : isInternalTransfer
            ? "Internal transfer between your tracked balances — updates Savings without counting as income or expense."
            : fromAccount === "external"
              ? "Inflow from an external account — increases your Available Balance without counting as new monthly income."
              : "Outflow to an external account — adjusts your Available Balance without counting as category expense."}
      </div>

      <div>
        <label
          htmlFor="tx-date"
          className="mb-1.5 block text-sm font-medium text-slate-700"
        >
          Date <span className="text-rose-500">*</span>
        </label>
        <input
          id="tx-date"
          type="date"
          required
          value={date}
          onChange={(e) => onDateChange(e.target.value)}
          className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-900 focus:border-sky-500 focus:outline-none focus:ring-2 focus:ring-sky-500/20"
        />
      </div>
    </div>
  );
}
