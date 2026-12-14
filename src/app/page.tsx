"use client";

import { useMemo, useState } from "react";
import { Plus, Wallet } from "lucide-react";
import {
  CategoryDonutChart,
  type CategoryBreakdownItem,
} from "@/components/charts/CategoryDonutChart";
import {
  MonthlyBarChart,
  type MonthlyBarDatum,
} from "@/components/charts/MonthlyBarChart";
import { CategoryBudgetsCard } from "@/components/dashboard/CategoryBudgetsCard";
import { DashboardKpiSection } from "@/components/dashboard/DashboardKpiSection";
import { LoansCard } from "@/components/dashboard/LoansCard";
import {
  RecentTransactionsCard,
  type RecentTxItem,
} from "@/components/dashboard/RecentTransactionsCard";
import { useExpenses } from "@/components/ExpenseProvider";
import { MonthYearPicker } from "@/components/MonthYearPicker";
import { calculateMonthFinancials } from "@/lib/finance";
import {
  formatMonthYear,
  getCurrentYearMonth,
  getPreviousYearMonth,
  parseYearMonthFromISO,
} from "@/lib/format";

export default function DashboardPage() {
  const {
    expenses,
    incomes,
    transfers,
    loans,
    categories,
    categoryBudgets,
    savingsGoals,
    rollovers,
    financeSettings,
    categoryMap,
    openAddModal,
  } = useExpenses();

  const { year: curYear, month: curMonth } = getCurrentYearMonth();
  const [selectedYear, setSelectedYear] = useState(curYear);
  const [selectedMonth, setSelectedMonth] = useState(curMonth);

  const prevYM = useMemo(
    () => getPreviousYearMonth(selectedYear, selectedMonth),
    [selectedYear, selectedMonth]
  );

  const financials = useMemo(
    () =>
      calculateMonthFinancials({
        year: selectedYear,
        month: selectedMonth,
        categories,
        expenses,
        incomes,
        transfers,
        loans,
        categoryBudgets,
        savingsGoals,
        rollovers,
        financeSettings,
      }),
    [
      selectedYear,
      selectedMonth,
      categories,
      expenses,
      incomes,
      transfers,
      loans,
      categoryBudgets,
      savingsGoals,
      rollovers,
      financeSettings,
    ]
  );

  const prevFinancials = useMemo(
    () =>
      calculateMonthFinancials({
        year: prevYM.year,
        month: prevYM.month,
        categories,
        expenses,
        incomes,
        transfers,
        loans,
        categoryBudgets,
        savingsGoals,
        rollovers,
        financeSettings,
      }),
    [
      prevYM.year,
      prevYM.month,
      categories,
      expenses,
      incomes,
      transfers,
      loans,
      categoryBudgets,
      savingsGoals,
      rollovers,
      financeSettings,
    ]
  );

  const expensePctVsPrev =
    prevFinancials.totalExpenses > 0
      ? ((financials.totalExpenses - prevFinancials.totalExpenses) /
          prevFinancials.totalExpenses) *
        100
      : null;

  const incomePctVsPrev =
    prevFinancials.totalIncome > 0
      ? ((financials.totalIncome - prevFinancials.totalIncome) /
          prevFinancials.totalIncome) *
        100
      : null;

  const monthlySeries: MonthlyBarDatum[] = useMemo(() => {
    const buckets = Array.from({ length: 12 }, (_, idx) => ({
      year: selectedYear,
      month: idx + 1,
      total: 0,
      income: 0,
      count: 0,
    }));

    for (const exp of expenses) {
      const { year, month } = parseYearMonthFromISO(exp.date);
      if (year === selectedYear && month >= 1 && month <= 12) {
        buckets[month - 1].total += exp.amount;
        buckets[month - 1].count += 1;
      }
    }

    for (const inc of incomes) {
      const { year, month } = parseYearMonthFromISO(inc.date);
      if (year === selectedYear && month >= 1 && month <= 12) {
        buckets[month - 1].income += inc.amount;
      }
    }

    return buckets;
  }, [expenses, incomes, selectedYear]);

  const categoryBreakdown: CategoryBreakdownItem[] = useMemo(() => {
    const totals = new Map<string, { amount: number; count: number }>();

    for (const exp of expenses) {
      const { year, month } = parseYearMonthFromISO(exp.date);
      if (year === selectedYear && month === selectedMonth) {
        const prev = totals.get(exp.categoryId) ?? { amount: 0, count: 0 };
        totals.set(exp.categoryId, {
          amount: prev.amount + exp.amount,
          count: prev.count + 1,
        });
      }
    }

    const totalSum = Array.from(totals.values()).reduce(
      (sum, v) => sum + v.amount,
      0
    );

    const items: CategoryBreakdownItem[] = [];
    for (const [catId, val] of totals.entries()) {
      const cat = categoryMap.get(catId) ?? categories[0];
      if (!cat) continue;
      items.push({
        category: cat,
        amount: val.amount,
        count: val.count,
        percentage: totalSum > 0 ? (val.amount / totalSum) * 100 : 0,
      });
    }

    return items.sort((a, b) => b.amount - a.amount);
  }, [expenses, selectedYear, selectedMonth, categoryMap, categories]);

  const activeCategoryBudgets = useMemo(
    () =>
      financials.categoryStatuses
        .filter((s) => s.effectiveBudget > 0 || s.spent > 0)
        .sort((a, b) => b.effectiveBudget - a.effectiveBudget || b.spent - a.spent),
    [financials.categoryStatuses]
  );

  const recentTransactions = useMemo(() => {
    const merged: RecentTxItem[] = [
      ...expenses.map((e) => ({
        kind: "expense" as const,
        sortDate: e.date,
        createdAt: e.createdAt,
        data: e,
      })),
      ...incomes.map((i) => ({
        kind: "income" as const,
        sortDate: i.date,
        createdAt: i.createdAt,
        data: i,
      })),
      ...transfers.map((t) => ({
        kind: "transfer" as const,
        sortDate: t.date,
        createdAt: t.createdAt,
        data: t,
      })),
      ...loans.map((l) => ({
        kind: "loan" as const,
        sortDate: l.date,
        createdAt: l.createdAt,
        data: l,
      })),
    ];

    merged.sort((a, b) =>
      b.sortDate === a.sortDate
        ? b.createdAt.localeCompare(a.createdAt)
        : b.sortDate.localeCompare(a.sortDate)
    );

    return merged.slice(0, 6);
  }, [expenses, incomes, transfers, loans]);

  const hasAnyTransactions =
    expenses.length > 0 ||
    incomes.length > 0 ||
    transfers.length > 0 ||
    loans.length > 0;

  const allocPct =
    financials.availableBudgetFunds > 0
      ? (financials.totalAllocatedBudget / financials.availableBudgetFunds) * 100
      : financials.totalAllocatedBudget > 0
        ? 100
        : 0;

  const savingsPct =
    financials.monthlySavingsTarget && financials.monthlySavingsTarget > 0
      ? Math.max(
          0,
          (financials.monthlySavingsActual / financials.monthlySavingsTarget) *
            100
        )
      : 0;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-2 sm:gap-4">
        <div className="min-w-0">
          <h1 className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
            Financial Dashboard
          </h1>
          <p className="mt-0.5 text-xs text-slate-500 sm:text-sm">
            Summary for {formatMonthYear(selectedYear, selectedMonth)}
          </p>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <MonthYearPicker
            year={selectedYear}
            month={selectedMonth}
            onChange={(nextYear, nextMonth) => {
              setSelectedYear(nextYear);
              setSelectedMonth(nextMonth);
            }}
          />
          <button
            type="button"
            onClick={() => openAddModal(null)}
            className="hidden items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white shadow-xs transition-colors hover:bg-indigo-700 sm:inline-flex"
          >
            <Plus className="h-4 w-4" />
            Add Transaction
          </button>
        </div>
      </div>

      {!hasAnyTransactions ? (
        <div className="rounded-xl border border-slate-200 bg-white p-8 text-center shadow-xs sm:p-12">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-indigo-50 text-indigo-600">
            <Wallet className="h-6 w-6" />
          </div>
          <h2 className="mt-4 text-lg font-semibold text-slate-900">
            Welcome to your Personal Finance Manager
          </h2>
          <p className="mx-auto mt-1.5 max-w-md text-sm text-slate-500">
            Start by recording your monthly income, logging daily expenses, or
            allocating budgets across categories.
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => openAddModal({ type: "income" })}
              className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-emerald-700"
            >
              <Plus className="h-4 w-4" />
              Add Income
            </button>
            <button
              type="button"
              onClick={() => openAddModal({ type: "expense" })}
              className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-indigo-700"
            >
              <Plus className="h-4 w-4" />
              Add Expense
            </button>
            <button
              type="button"
              onClick={() => openAddModal({ type: "loan" })}
              className="inline-flex items-center gap-2 rounded-lg bg-amber-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-amber-700"
            >
              <Plus className="h-4 w-4" />
              Record Loan
            </button>
          </div>
        </div>
      ) : (
        <>
          <DashboardKpiSection
            financials={financials}
            prevYear={prevYM.year}
            prevMonth={prevYM.month}
            incomePctVsPrev={incomePctVsPrev}
            expensePctVsPrev={expensePctVsPrev}
            allocPct={allocPct}
            savingsPct={savingsPct}
          />

          <div className="grid grid-cols-1 gap-4 sm:gap-6 lg:grid-cols-12">
            <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs lg:col-span-7 sm:p-6">
              <div className="mb-4 flex items-center justify-between">
                <div>
                  <h2 className="text-base font-semibold text-slate-900">
                    Monthly Income vs Expenses ({selectedYear})
                  </h2>
                  <p className="text-xs text-slate-500">
                    Click any month bar to inspect its dashboard summary
                  </p>
                </div>
              </div>

              <MonthlyBarChart
                data={monthlySeries}
                selectedMonth={selectedMonth}
                onSelectMonth={setSelectedMonth}
              />
            </section>

            <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs lg:col-span-5 sm:p-6">
              <div className="mb-4 flex items-center justify-between">
                <div>
                  <h2 className="text-base font-semibold text-slate-900">
                    Category Breakdown
                  </h2>
                  <p className="text-xs text-slate-500">
                    Expenses in {formatMonthYear(selectedYear, selectedMonth)}
                  </p>
                </div>
              </div>

              <CategoryDonutChart
                items={categoryBreakdown}
                totalAmount={financials.totalExpenses}
              />
            </section>
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <CategoryBudgetsCard
              year={selectedYear}
              month={selectedMonth}
              items={activeCategoryBudgets}
            />
            <RecentTransactionsCard
              items={recentTransactions}
              categoryMap={categoryMap}
              onEdit={openAddModal}
            />
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <LoansCard loans={loans} onOpen={openAddModal} />
          </div>
        </>
      )}
    </div>
  );
}
