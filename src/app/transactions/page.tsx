"use client";

import { useMemo, useState } from "react";
import { Plus, Receipt, RotateCcw } from "lucide-react";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { useExpenses } from "@/components/ExpenseProvider";
import {
  TransactionFiltersBar,
  type SortOption,
  type TypeFilter,
} from "@/components/transactions/TransactionFiltersBar";
import {
  TransactionListView,
  type UnifiedRow,
} from "@/components/transactions/TransactionListView";
import { ACCOUNT_OPTIONS, LOAN_KINDS } from "@/lib/constants";
import { formatDateDisplay, formatINR } from "@/lib/format";

const ACCOUNT_LABELS = new Map(ACCOUNT_OPTIONS.map((a) => [a.value, a.label]));
const ACCOUNT_SHORT = new Map(
  ACCOUNT_OPTIONS.map((a) => [a.value, a.shortLabel])
);
const LOAN_KIND_LABELS = new Map(LOAN_KINDS.map((k) => [k.value, k.label]));
const LOAN_PERSON_PREFIX: Record<string, string> = {
  lent: "Lent to",
  repaid_to_me: "Repaid by",
  borrowed: "Borrowed from",
  repaid_by_me: "Repaid to",
};

export default function TransactionsPage() {
  const {
    expenses,
    incomes,
    transfers,
    loans,
    categories,
    categoryMap,
    openAddModal,
    deleteExpense,
    deleteIncome,
    deleteTransfer,
    deleteLoan,
  } = useExpenses();

  const [typeFilter, setTypeFilter] = useState<TypeFilter>("all");
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [sourceFilter, setSourceFilter] = useState("all");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [sortBy, setSortBy] = useState<SortOption>("newest");

  const [deleteTarget, setDeleteTarget] = useState<UnifiedRow | null>(null);
  const [deleting, setDeleting] = useState(false);

  const hasActiveFilters =
    typeFilter !== "all" ||
    search.trim() !== "" ||
    categoryFilter !== "all" ||
    sourceFilter !== "all" ||
    dateFrom !== "" ||
    dateTo !== "" ||
    sortBy !== "newest";

  function clearFilters() {
    setTypeFilter("all");
    setSearch("");
    setCategoryFilter("all");
    setSourceFilter("all");
    setDateFrom("");
    setDateTo("");
    setSortBy("newest");
  }

  const allTransactions: UnifiedRow[] = useMemo(
    () => [
      ...expenses.map((exp) => {
        const cat = categoryMap.get(exp.categoryId);
        return {
          uid: `exp-${exp.id}`,
          type: "expense" as const,
          date: exp.date,
          createdAt: exp.createdAt,
          amount: exp.amount,
          description: exp.description,
          label: cat?.name ?? "Others",
          subLabel: exp.paymentMethod,
          raw: exp,
        };
      }),
      ...incomes.map((inc) => ({
        uid: `inc-${inc.id}`,
        type: "income" as const,
        date: inc.date,
        createdAt: inc.createdAt,
        amount: inc.amount,
        description: inc.description,
        label: inc.source,
        subLabel: "Income",
        raw: inc,
      })),
      ...transfers.map((tr) => ({
        uid: `tr-${tr.id}`,
        type: "transfer" as const,
        date: tr.date,
        createdAt: tr.createdAt,
        amount: tr.amount,
        description: tr.description,
        label: `${ACCOUNT_SHORT.get(tr.fromAccount)} → ${ACCOUNT_SHORT.get(tr.toAccount)}`,
        subLabel: `${ACCOUNT_LABELS.get(tr.fromAccount)} to ${ACCOUNT_LABELS.get(tr.toAccount)}`,
        raw: tr,
      })),
      ...loans.map((ln) => ({
        uid: `loan-${ln.id}`,
        type: "loan" as const,
        date: ln.date,
        createdAt: ln.createdAt,
        amount: ln.amount,
        description: ln.description,
        label: `${LOAN_PERSON_PREFIX[ln.kind]} ${ln.person}`,
        subLabel: LOAN_KIND_LABELS.get(ln.kind) ?? "Debt",
        raw: ln,
      })),
    ],
    [expenses, incomes, transfers, loans, categoryMap]
  );

  const filteredRows = useMemo(() => {
    const query = search.trim().toLowerCase();

    const list = allTransactions.filter((row) => {
      if (typeFilter !== "all" && row.type !== typeFilter) return false;
      if (
        row.type === "expense" &&
        categoryFilter !== "all" &&
        row.raw.categoryId !== categoryFilter
      ) {
        return false;
      }
      if (
        typeFilter === "all" &&
        categoryFilter !== "all" &&
        row.type !== "expense"
      ) {
        return false;
      }
      if (
        row.type === "income" &&
        sourceFilter !== "all" &&
        row.raw.source !== sourceFilter
      ) {
        return false;
      }
      if (
        typeFilter === "income" &&
        sourceFilter !== "all" &&
        row.type !== "income"
      ) {
        return false;
      }
      if (dateFrom && row.date < dateFrom) return false;
      if (dateTo && row.date > dateTo) return false;

      if (query) {
        const haystack =
          `${row.description} ${row.label} ${row.subLabel} ${row.type}`.toLowerCase();
        if (!haystack.includes(query)) return false;
      }
      return true;
    });

    list.sort((a, b) => {
      switch (sortBy) {
        case "oldest":
          return a.date === b.date
            ? a.createdAt.localeCompare(b.createdAt)
            : a.date.localeCompare(b.date);
        case "highest":
          return b.amount - a.amount;
        case "lowest":
          return a.amount - b.amount;
        case "newest":
        default:
          return b.date === a.date
            ? b.createdAt.localeCompare(a.createdAt)
            : b.date.localeCompare(a.date);
      }
    });

    return list;
  }, [
    allTransactions,
    typeFilter,
    categoryFilter,
    sourceFilter,
    dateFrom,
    dateTo,
    search,
    sortBy,
  ]);

  const totals = useMemo(() => {
    let incomeSum = 0;
    let expenseSum = 0;
    let transferSum = 0;
    for (const row of filteredRows) {
      if (row.type === "income") incomeSum += row.amount;
      else if (row.type === "expense") expenseSum += row.amount;
      else if (row.type === "transfer") transferSum += row.amount;
    }
    return { incomeSum, expenseSum, transferSum };
  }, [filteredRows]);

  function handleEditRow(row: UnifiedRow) {
    if (row.type === "expense") openAddModal({ expense: row.raw });
    else if (row.type === "income") openAddModal({ income: row.raw });
    else if (row.type === "loan") openAddModal({ loan: row.raw });
    else openAddModal({ transfer: row.raw });
  }

  async function handleConfirmDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      if (deleteTarget.type === "expense") {
        await deleteExpense(deleteTarget.raw.id);
      } else if (deleteTarget.type === "income") {
        await deleteIncome(deleteTarget.raw.id);
      } else if (deleteTarget.type === "loan") {
        await deleteLoan(deleteTarget.raw.id);
      } else {
        await deleteTransfer(deleteTarget.raw.id);
      }
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
          Transactions
        </h1>
        <p className="mt-0.5 text-xs text-slate-500 sm:text-sm">
          Search, filter, edit, and manage all expenses, income, transfers, and loans
        </p>
      </div>

      <TransactionFiltersBar
        typeFilter={typeFilter}
        search={search}
        categoryFilter={categoryFilter}
        sourceFilter={sourceFilter}
        dateFrom={dateFrom}
        dateTo={dateTo}
        sortBy={sortBy}
        categories={categories}
        filteredCount={filteredRows.length}
        totals={totals}
        hasActiveFilters={hasActiveFilters}
        onTypeChange={(next) => {
          setTypeFilter(next);
          if (next !== "expense" && next !== "all") setCategoryFilter("all");
          if (next !== "income") setSourceFilter("all");
        }}
        onSearchChange={setSearch}
        onCategoryChange={setCategoryFilter}
        onSourceChange={setSourceFilter}
        onDateFromChange={setDateFrom}
        onDateToChange={setDateTo}
        onSortChange={setSortBy}
        onClearFilters={clearFilters}
      />

      {allTransactions.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white p-12 text-center shadow-xs">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-slate-400">
            <Receipt className="h-6 w-6" />
          </div>
          <h2 className="mt-4 text-base font-semibold text-slate-900">
            No transactions yet
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Click Add Transaction to record your first expense, income, or
            transfer.
          </p>
          <button
            type="button"
            onClick={() => openAddModal(null)}
            className="mt-5 inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700"
          >
            <Plus className="h-4 w-4" />
            Add Transaction
          </button>
        </div>
      ) : filteredRows.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white p-10 text-center shadow-xs">
          <p className="text-base font-semibold text-slate-800">
            No matching transactions
          </p>
          <p className="mt-1 text-sm text-slate-500">
            Try adjusting your search term, type, category, or date range.
          </p>
          <button
            type="button"
            onClick={clearFilters}
            className="mt-4 inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            <RotateCcw className="h-4 w-4" />
            Clear Filters
          </button>
        </div>
      ) : (
        <TransactionListView
          rows={filteredRows}
          categoryMap={categoryMap}
          onEdit={handleEditRow}
          onDelete={setDeleteTarget}
        />
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Transaction"
        description={
          deleteTarget
            ? `Are you sure you want to delete this ${deleteTarget.type === "loan" ? "debt entry" : deleteTarget.type} "${
                deleteTarget.description || deleteTarget.label
              }" (${formatINR(deleteTarget.amount)}) on ${formatDateDisplay(
                deleteTarget.date
              )}? This action cannot be undone.`
            : ""
        }
        confirmLabel="Delete Transaction"
        loading={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => !deleting && setDeleteTarget(null)}
      />
    </div>
  );
}
