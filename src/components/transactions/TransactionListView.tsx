"use client";

import { ArrowLeftRight, ArrowUpCircle, HandCoins, Pencil, Trash2 } from "lucide-react";
import { CategoryIcon } from "@/components/CategoryIcon";
import { loanBalanceDelta } from "@/lib/finance";
import { formatDateDisplay, formatINR } from "@/lib/format";
import type { Category, Expense, Income, Loan, Transfer } from "@/lib/types";

export type UnifiedRow =
  | {
      uid: string;
      type: "expense";
      date: string;
      createdAt: string;
      amount: number;
      description: string;
      label: string;
      subLabel: string;
      raw: Expense;
    }
  | {
      uid: string;
      type: "income";
      date: string;
      createdAt: string;
      amount: number;
      description: string;
      label: string;
      subLabel: string;
      raw: Income;
    }
  | {
      uid: string;
      type: "transfer";
      date: string;
      createdAt: string;
      amount: number;
      description: string;
      label: string;
      subLabel: string;
      raw: Transfer;
    }
  | {
      uid: string;
      type: "loan";
      date: string;
      createdAt: string;
      amount: number;
      description: string;
      label: string;
      subLabel: string;
      raw: Loan;
    };

function amountText(row: UnifiedRow): string {
  if (row.type === "income") return `+${formatINR(row.amount)}`;
  if (row.type === "expense") return `-${formatINR(row.amount)}`;
  if (row.type === "loan") {
    return `${loanBalanceDelta(row.raw.kind, row.amount) > 0 ? "+" : "-"}${formatINR(row.amount)}`;
  }
  return formatINR(row.amount);
}

function amountColor(row: UnifiedRow): string {
  if (row.type === "income") return "text-emerald-700";
  if (row.type === "transfer") return "text-sky-700";
  if (row.type === "loan") return "text-amber-700";
  return "text-slate-900";
}

interface TransactionListViewProps {
  rows: UnifiedRow[];
  categoryMap: Map<string, Category>;
  onEdit: (row: UnifiedRow) => void;
  onDelete: (row: UnifiedRow) => void;
}

export function TransactionListView({
  rows,
  categoryMap,
  onEdit,
  onDelete,
}: TransactionListViewProps) {
  return (
    <>
      <div className="hidden overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs md:block">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50/80 text-xs font-semibold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-5 py-3.5">Date</th>
                <th className="px-4 py-3.5">Type</th>
                <th className="px-5 py-3.5">Description</th>
                <th className="px-5 py-3.5">Category / Source</th>
                <th className="px-5 py-3.5">Details</th>
                <th className="px-5 py-3.5 text-right">Amount</th>
                <th className="px-5 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {rows.map((row) => {
                const cat =
                  row.type === "expense"
                    ? categoryMap.get(row.raw.categoryId)
                    : null;

                return (
                  <tr
                    key={row.uid}
                    className="transition-colors hover:bg-slate-50/70"
                  >
                    <td className="whitespace-nowrap px-5 py-3.5 text-slate-600 tabular-nums">
                      {formatDateDisplay(row.date)}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5">
                      <span
                        className={`inline-flex rounded-full px-2 py-0.5 text-[11px] font-semibold capitalize ${
                          row.type === "income"
                            ? "bg-emerald-50 text-emerald-700"
                            : row.type === "transfer"
                              ? "bg-sky-50 text-sky-700"
                              : row.type === "loan"
                                ? "bg-amber-50 text-amber-700"
                                : "bg-slate-100 text-slate-700"
                        }`}
                      >
                        {row.type}
                      </span>
                    </td>
                    <td className="max-w-xs px-5 py-3.5">
                      <p className="truncate font-medium text-slate-900">
                        {row.description || (
                          <span className="italic text-slate-400">
                            {row.label}
                          </span>
                        )}
                      </p>
                    </td>
                    <td className="whitespace-nowrap px-5 py-3.5">
                      {row.type === "expense" ? (
                        <span className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700">
                          <span
                            className="flex h-4 w-4 items-center justify-center rounded-full text-white"
                            style={{ backgroundColor: cat?.color ?? "#64748B" }}
                          >
                            <CategoryIcon
                              name={cat?.icon ?? "Package"}
                              className="h-2.5 w-2.5"
                            />
                          </span>
                          {cat?.name ?? "Others"}
                        </span>
                      ) : row.type === "income" ? (
                        <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50/60 px-2.5 py-1 text-xs font-medium text-emerald-800">
                          <ArrowUpCircle className="h-3.5 w-3.5 text-emerald-600" />
                          {row.label}
                        </span>
                      ) : row.type === "loan" ? (
                        <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-200 bg-amber-50/60 px-2.5 py-1 text-xs font-medium text-amber-800">
                          <HandCoins className="h-3.5 w-3.5 text-amber-600" />
                          {row.label}
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 rounded-full border border-sky-200 bg-sky-50/60 px-2.5 py-1 text-xs font-medium text-sky-800">
                          <ArrowLeftRight className="h-3.5 w-3.5 text-sky-600" />
                          {row.label}
                        </span>
                      )}
                    </td>
                    <td className="whitespace-nowrap px-5 py-3.5 text-xs text-slate-500">
                      {row.subLabel}
                    </td>
                    <td
                      className={`whitespace-nowrap px-5 py-3.5 text-right font-semibold tabular-nums ${amountColor(row)}`}
                    >
                      {amountText(row)}
                    </td>
                    <td className="whitespace-nowrap px-5 py-3.5 text-right">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => onEdit(row)}
                          className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-slate-100 hover:text-indigo-600"
                          aria-label="Edit transaction"
                          title="Edit"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDelete(row)}
                          className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-rose-50 hover:text-rose-600"
                          aria-label="Delete transaction"
                          title="Delete"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      <div className="space-y-3 md:hidden">
        {rows.map((row) => {
          const cat =
            row.type === "expense"
              ? categoryMap.get(row.raw.categoryId)
              : null;

          return (
            <div
              key={row.uid}
              className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex min-w-0 items-center gap-3">
                  {row.type === "expense" ? (
                    <div
                      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-white"
                      style={{ backgroundColor: cat?.color ?? "#64748B" }}
                    >
                      <CategoryIcon
                        name={cat?.icon ?? "Package"}
                        className="h-4 w-4"
                      />
                    </div>
                  ) : row.type === "income" ? (
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600">
                      <ArrowUpCircle className="h-5 w-5" />
                    </div>
                  ) : row.type === "loan" ? (
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-amber-50 text-amber-600">
                      <HandCoins className="h-5 w-5" />
                    </div>
                  ) : (
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-sky-50 text-sky-600">
                      <ArrowLeftRight className="h-5 w-5" />
                    </div>
                  )}
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-slate-900">
                      {row.description || row.label}
                    </p>
                    <p className="text-xs text-slate-500">
                      {row.label} • {formatDateDisplay(row.date)}
                    </p>
                  </div>
                </div>
                <span
                  className={`tabular-nums shrink-0 text-base font-bold ${amountColor(row)}`}
                >
                  {amountText(row)}
                </span>
              </div>

              <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-2.5 text-xs text-slate-500">
                <span>{row.subLabel}</span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onEdit(row)}
                    className="inline-flex items-center gap-1 rounded-md px-2 py-1 font-medium text-slate-600 hover:bg-slate-100"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => onDelete(row)}
                    className="inline-flex items-center gap-1 rounded-md px-2 py-1 font-medium text-rose-600 hover:bg-rose-50"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Delete
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </>
  );
}
