"use client";

import { ArrowLeftRight, ArrowUpCircle, HandCoins, Receipt } from "lucide-react";
import type { TransactionType } from "@/lib/types";

export function TxTypeTabs({
  txType,
  onChange,
}: {
  txType: TransactionType;
  onChange: (next: TransactionType) => void;
}) {
  return (
    <div
      className="grid grid-cols-4 rounded-xl bg-slate-100 p-1"
      role="tablist"
      aria-label="Transaction Type"
    >
      <button
        type="button"
        role="tab"
        aria-selected={txType === "expense"}
        onClick={() => onChange("expense")}
        className={`flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-semibold transition-all sm:text-sm ${
          txType === "expense"
            ? "bg-white text-indigo-600 shadow-xs"
            : "text-slate-600 hover:text-slate-900"
        }`}
      >
        <Receipt className="h-3.5 w-3.5" />
        Expense
      </button>
      <button
        type="button"
        role="tab"
        aria-selected={txType === "income"}
        onClick={() => onChange("income")}
        className={`flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-semibold transition-all sm:text-sm ${
          txType === "income"
            ? "bg-white text-emerald-600 shadow-xs"
            : "text-slate-600 hover:text-slate-900"
        }`}
      >
        <ArrowUpCircle className="h-3.5 w-3.5" />
        Income
      </button>
      <button
        type="button"
        role="tab"
        aria-selected={txType === "transfer"}
        onClick={() => onChange("transfer")}
        className={`flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-semibold transition-all sm:text-sm ${
          txType === "transfer"
            ? "bg-white text-sky-600 shadow-xs"
            : "text-slate-600 hover:text-slate-900"
        }`}
      >
        <ArrowLeftRight className="h-3.5 w-3.5" />
        Transfer
      </button>
      <button
        type="button"
        role="tab"
        aria-selected={txType === "loan"}
        onClick={() => onChange("loan")}
        className={`flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-semibold transition-all sm:text-sm ${
          txType === "loan"
            ? "bg-white text-amber-600 shadow-xs"
            : "text-slate-600 hover:text-slate-900"
        }`}
      >
        <HandCoins className="h-3.5 w-3.5" />
        Loan
      </button>
    </div>
  );
}
