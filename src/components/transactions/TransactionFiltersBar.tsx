"use client";

import { ArrowUpDown, Filter, RotateCcw, Search } from "lucide-react";
import { INCOME_SOURCES } from "@/lib/constants";
import { formatINR } from "@/lib/format";
import type { Category, TransactionType } from "@/lib/types";

export type SortOption = "newest" | "oldest" | "highest" | "lowest";
export type TypeFilter = "all" | TransactionType;

interface TransactionFiltersBarProps {
  typeFilter: TypeFilter;
  search: string;
  categoryFilter: string;
  sourceFilter: string;
  dateFrom: string;
  dateTo: string;
  sortBy: SortOption;
  categories: Category[];
  filteredCount: number;
  totals: {
    incomeSum: number;
    expenseSum: number;
    transferSum: number;
  };
  hasActiveFilters: boolean;
  onTypeChange: (next: TypeFilter) => void;
  onSearchChange: (val: string) => void;
  onCategoryChange: (val: string) => void;
  onSourceChange: (val: string) => void;
  onDateFromChange: (val: string) => void;
  onDateToChange: (val: string) => void;
  onSortChange: (val: SortOption) => void;
  onClearFilters: () => void;
}

export function TransactionFiltersBar({
  typeFilter,
  search,
  categoryFilter,
  sourceFilter,
  dateFrom,
  dateTo,
  sortBy,
  categories,
  filteredCount,
  totals,
  hasActiveFilters,
  onTypeChange,
  onSearchChange,
  onCategoryChange,
  onSourceChange,
  onDateFromChange,
  onDateToChange,
  onSortChange,
  onClearFilters,
}: TransactionFiltersBarProps) {
  return (
    <div className="space-y-2.5 rounded-xl border border-slate-200 bg-white p-3 shadow-xs sm:space-y-3 sm:p-4">
      <div className="grid grid-cols-5 gap-1.5 sm:flex sm:flex-wrap sm:items-center">
        {(
          [
            { value: "all", label: "All" },
            { value: "expense", label: "Expenses" },
            { value: "income", label: "Income" },
            { value: "transfer", label: "Transfers" },
            { value: "loan", label: "Loans" },
          ] as const
        ).map((t) => {
          const active = typeFilter === t.value;
          return (
            <button
              key={t.value}
              type="button"
              onClick={() => onTypeChange(t.value)}
              className={`rounded-lg px-1.5 py-1.5 text-center text-[11px] font-semibold transition-colors sm:px-3 sm:text-xs ${
                active
                  ? "bg-indigo-600 text-white"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200/70"
              }`}
            >
              {t.label}
            </button>
          );
        })}
      </div>

      <div className="grid grid-cols-12 gap-2 sm:gap-2.5">
        <div className="relative col-span-12 lg:col-span-4">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400 sm:left-3 sm:h-4 sm:w-4" />
          <input
            type="text"
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search description, category, source, person..."
            aria-label="Search transactions"
            className="w-full rounded-lg border border-slate-200 bg-white py-1.5 pl-8 pr-2.5 text-xs text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 sm:py-2 sm:pl-9 sm:pr-3 sm:text-sm"
          />
        </div>

        <div className="relative order-1 col-span-7 sm:col-span-6 lg:order-none lg:col-span-3">
          <Filter className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400 sm:left-3 sm:h-4 sm:w-4" />
          {typeFilter === "income" ? (
            <select
              value={sourceFilter}
              onChange={(e) => onSourceChange(e.target.value)}
              aria-label="Filter by income source"
              className="w-full rounded-lg border border-slate-200 bg-white py-1.5 pl-8 pr-2 text-xs text-slate-700 focus:border-indigo-500 focus:outline-none sm:py-2 sm:pl-9 sm:pr-3 sm:text-sm"
            >
              <option value="all">All Income Sources</option>
              {INCOME_SOURCES.map((s) => (
                <option key={s.value} value={s.value}>
                  {s.label}
                </option>
              ))}
            </select>
          ) : (
            <select
              value={categoryFilter}
              disabled={typeFilter === "transfer" || typeFilter === "loan"}
              onChange={(e) => onCategoryChange(e.target.value)}
              aria-label="Filter by category"
              className="w-full rounded-lg border border-slate-200 bg-white py-1.5 pl-8 pr-2 text-xs text-slate-700 focus:border-indigo-500 focus:outline-none disabled:opacity-50 sm:py-2 sm:pl-9 sm:pr-3 sm:text-sm"
            >
              <option value="all">All Categories</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          )}
        </div>

        <div className="order-3 col-span-6 min-w-0 lg:order-none lg:col-span-2">
          <span className="mb-0.5 block text-[10px] font-medium text-slate-400 lg:hidden">
            From
          </span>
          <input
            type="date"
            value={dateFrom}
            onChange={(e) => onDateFromChange(e.target.value)}
            aria-label="From date"
            title="From date"
            className="w-full min-w-0 rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs text-slate-700 focus:border-indigo-500 focus:outline-none sm:px-3 sm:py-2 sm:text-sm"
          />
        </div>

        <div className="order-4 col-span-6 min-w-0 lg:order-none lg:col-span-2">
          <span className="mb-0.5 block text-[10px] font-medium text-slate-400 lg:hidden">
            To
          </span>
          <input
            type="date"
            value={dateTo}
            onChange={(e) => onDateToChange(e.target.value)}
            aria-label="To date"
            title="To date"
            className="w-full min-w-0 rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs text-slate-700 focus:border-indigo-500 focus:outline-none sm:px-3 sm:py-2 sm:text-sm"
          />
        </div>

        <div className="relative order-2 col-span-5 sm:col-span-6 lg:order-none lg:col-span-1">
          <select
            value={sortBy}
            onChange={(e) => onSortChange(e.target.value as SortOption)}
            aria-label="Sort transactions"
            title="Sort transactions"
            className="w-full rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs text-slate-700 focus:border-indigo-500 focus:outline-none sm:px-2.5 sm:py-2 sm:text-sm"
          >
            <option value="newest">Newest</option>
            <option value="oldest">Oldest</option>
            <option value="highest">Highest</option>
            <option value="lowest">Lowest</option>
          </select>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-2.5 text-[11px] text-slate-500 sm:pt-3 sm:text-xs">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 sm:gap-x-4">
          <span>
            Showing{" "}
            <strong className="font-semibold text-slate-800">
              {filteredCount}
            </strong>{" "}
            {filteredCount === 1 ? "tx" : "txs"}
          </span>
          {totals.incomeSum > 0 && (
            <span>
              In:{" "}
              <strong className="tabular-nums font-semibold text-emerald-700">
                +{formatINR(totals.incomeSum)}
              </strong>
            </span>
          )}
          {totals.expenseSum > 0 && (
            <span>
              Out:{" "}
              <strong className="tabular-nums font-semibold text-slate-900">
                -{formatINR(totals.expenseSum)}
              </strong>
            </span>
          )}
          {totals.transferSum > 0 && (
            <span>
              Transfer:{" "}
              <strong className="tabular-nums font-semibold text-sky-700">
                {formatINR(totals.transferSum)}
              </strong>
            </span>
          )}
        </div>

        <div className="flex items-center gap-3">
          <span className="hidden items-center gap-1 text-slate-400 sm:inline-flex">
            <ArrowUpDown className="h-3.5 w-3.5" />
            Sort:{" "}
            {sortBy === "newest"
              ? "Newest first"
              : sortBy === "oldest"
                ? "Oldest first"
                : sortBy === "highest"
                  ? "Highest amount"
                  : "Lowest amount"}
          </span>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={onClearFilters}
              className="inline-flex items-center gap-1 font-medium text-indigo-600 hover:text-indigo-700"
            >
              <RotateCcw className="h-3 w-3" />
              Reset
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
