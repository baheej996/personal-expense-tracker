"use client";

import { useMemo, useState } from "react";
import { FileSpreadsheet, FileText } from "lucide-react";
import {
  CategoryDonutChart,
  type CategoryBreakdownItem,
} from "@/components/charts/CategoryDonutChart";
import {
  DailySpendingChart,
  type DailySpendingDatum,
} from "@/components/charts/DailySpendingChart";
import {
  MonthlyBarChart,
  type MonthlyBarDatum,
} from "@/components/charts/MonthlyBarChart";
import { useExpenses } from "@/components/ExpenseProvider";
import { MonthYearPicker } from "@/components/MonthYearPicker";
import { BudgetUtilizationCard } from "@/components/reports/BudgetUtilizationCard";
import {
  exportMonthlyReportCsv,
  exportMonthlyReportPdf,
} from "@/components/reports/reportExports";
import { ReportKpiCards } from "@/components/reports/ReportKpiCards";
import { calculateMonthFinancials } from "@/lib/finance";
import {
  formatINR,
  formatMonthYear,
  getCurrentYearMonth,
  getDaysInMonth,
  getPreviousYearMonth,
  parseYearMonthFromISO,
} from "@/lib/format";

export default function ReportsPage() {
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
    showToast,
  } = useExpenses();

  const { year: curYear, month: curMonth } = getCurrentYearMonth();
  const [selectedYear, setSelectedYear] = useState(curYear);
  const [selectedMonth, setSelectedMonth] = useState(curMonth);
  const [exportingPdf, setExportingPdf] = useState(false);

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

  const yearlyComparisonSeries: MonthlyBarDatum[] = useMemo(() => {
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

  const reportData = useMemo(() => {
    const monthExpenses = expenses
      .filter((e) => {
        const parsed = parseYearMonthFromISO(e.date);
        return parsed.year === selectedYear && parsed.month === selectedMonth;
      })
      .sort((a, b) => b.date.localeCompare(a.date));

    const monthIncomes = incomes
      .filter((i) => {
        const parsed = parseYearMonthFromISO(i.date);
        return parsed.year === selectedYear && parsed.month === selectedMonth;
      })
      .sort((a, b) => b.date.localeCompare(a.date));

    const total = financials.totalExpenses;
    const prevTotal = prevFinancials.totalExpenses;
    const pctChange =
      prevTotal > 0 ? ((total - prevTotal) / prevTotal) * 100 : null;

    const catTotals = new Map<string, { amount: number; count: number }>();
    for (const exp of monthExpenses) {
      const cur = catTotals.get(exp.categoryId) ?? { amount: 0, count: 0 };
      catTotals.set(exp.categoryId, {
        amount: cur.amount + exp.amount,
        count: cur.count + 1,
      });
    }

    const categoryItems: CategoryBreakdownItem[] = [];
    for (const [catId, val] of catTotals.entries()) {
      const cat = categoryMap.get(catId) ?? categories[0];
      if (!cat) continue;
      categoryItems.push({
        category: cat,
        amount: val.amount,
        count: val.count,
        percentage: total > 0 ? (val.amount / total) * 100 : 0,
      });
    }
    categoryItems.sort((a, b) => b.amount - a.amount);

    const budgetUtilization = financials.categoryStatuses
      .filter((s) => s.effectiveBudget > 0 || s.spent > 0)
      .sort((a, b) => b.effectiveBudget - a.effectiveBudget || b.spent - a.spent);

    const daysCount = getDaysInMonth(selectedYear, selectedMonth);
    const daily: DailySpendingDatum[] = Array.from(
      { length: daysCount },
      (_, idx) => ({ day: idx + 1, total: 0, count: 0 })
    );

    for (const exp of monthExpenses) {
      const { day } = parseYearMonthFromISO(exp.date);
      if (day >= 1 && day <= daysCount) {
        daily[day - 1].total += exp.amount;
        daily[day - 1].count += 1;
      }
    }

    return {
      monthExpenses,
      monthIncomes,
      total,
      prevTotal,
      pctChange,
      categoryItems,
      budgetUtilization,
      daily,
      daysCount,
    };
  }, [
    expenses,
    incomes,
    selectedYear,
    selectedMonth,
    financials,
    prevFinancials,
    categoryMap,
    categories,
  ]);

  const savingsRatePct =
    financials.totalIncome > 0
      ? (financials.monthlySavingsActual / financials.totalIncome) * 100
      : null;

  const savingsTargetPct =
    financials.monthlySavingsTarget && financials.monthlySavingsTarget > 0
      ? (financials.monthlySavingsActual / financials.monthlySavingsTarget) * 100
      : null;

  function handleDownloadCsv() {
    const label = exportMonthlyReportCsv({
      year: selectedYear,
      month: selectedMonth,
      prevYear: prevYM.year,
      prevMonth: prevYM.month,
      financials,
      prevTotal: reportData.prevTotal,
      pctChange: reportData.pctChange,
      budgetUtilization: reportData.budgetUtilization,
      monthIncomes: reportData.monthIncomes,
      monthExpenses: reportData.monthExpenses,
      categoryMap,
    });
    showToast("success", `Downloaded CSV report for ${label}.`);
  }

  async function handleDownloadPdf() {
    setExportingPdf(true);
    try {
      const label = await exportMonthlyReportPdf({
        year: selectedYear,
        month: selectedMonth,
        prevYear: prevYM.year,
        prevMonth: prevYM.month,
        financials,
        prevTotal: reportData.prevTotal,
        pctChange: reportData.pctChange,
        budgetUtilization: reportData.budgetUtilization,
        monthIncomes: reportData.monthIncomes,
        monthExpenses: reportData.monthExpenses,
        categoryMap,
      });
      showToast("success", `Downloaded PDF report for ${label}.`);
    } catch {
      showToast("error", "Unable to generate PDF report.");
    } finally {
      setExportingPdf(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
            Monthly Reports
          </h1>
          <p className="mt-0.5 text-xs text-slate-500 sm:text-sm">
            Income vs expenses, budget utilization, savings progress, and
            historical comparisons
          </p>
        </div>

        <div className="flex items-center justify-between gap-2 lg:justify-end">
          <MonthYearPicker
            year={selectedYear}
            month={selectedMonth}
            align="left-mobile"
            onChange={(nextYear, nextMonth) => {
              setSelectedYear(nextYear);
              setSelectedMonth(nextMonth);
            }}
          />

          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              onClick={handleDownloadCsv}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 sm:px-3.5 sm:py-2 sm:text-sm"
            >
              <FileSpreadsheet className="h-3.5 w-3.5 text-emerald-600 sm:h-4 sm:w-4" />
              CSV
            </button>

            <button
              type="button"
              onClick={handleDownloadPdf}
              disabled={exportingPdf}
              className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-2.5 py-1.5 text-xs font-medium text-white shadow-xs transition-colors hover:bg-indigo-700 disabled:opacity-60 sm:px-3.5 sm:py-2 sm:text-sm"
            >
              <FileText className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
              <span className="sm:hidden">
                {exportingPdf ? "..." : "PDF"}
              </span>
              <span className="hidden sm:inline">
                {exportingPdf ? "Generating..." : "Download PDF"}
              </span>
            </button>
          </div>
        </div>
      </div>

      <ReportKpiCards
        year={selectedYear}
        month={selectedMonth}
        prevYear={prevYM.year}
        prevMonth={prevYM.month}
        financials={financials}
        incomeCount={reportData.monthIncomes.length}
        totalExpenses={reportData.total}
        pctChange={reportData.pctChange}
        savingsTargetPct={savingsTargetPct}
        savingsRatePct={savingsRatePct}
      />

      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6">
        <div className="mb-4 flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Income vs Expenses Comparison ({selectedYear})
            </h2>
            <p className="text-xs text-slate-500">
              Click any month bar to switch to that historical report
            </p>
          </div>
        </div>
        <MonthlyBarChart
          data={yearlyComparisonSeries}
          selectedMonth={selectedMonth}
          onSelectMonth={setSelectedMonth}
        />
      </section>

      <BudgetUtilizationCard
        year={selectedYear}
        month={selectedMonth}
        items={reportData.budgetUtilization}
        onExportCsv={handleDownloadCsv}
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs lg:col-span-7 sm:p-6">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Daily Spending Trend
              </h2>
              <p className="text-xs text-slate-500">
                Day-by-day spending across{" "}
                {formatMonthYear(selectedYear, selectedMonth)}
              </p>
            </div>
            <span className="tabular-nums text-xs font-medium text-slate-500">
              Avg/day:{" "}
              <strong className="text-slate-800">
                {formatINR(reportData.total / reportData.daysCount)}
              </strong>
            </span>
          </div>

          <DailySpendingChart data={reportData.daily} />
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs lg:col-span-5 sm:p-6">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Expense Distribution
              </h2>
              <p className="text-xs text-slate-500">
                {formatMonthYear(selectedYear, selectedMonth)}
              </p>
            </div>
          </div>
          <CategoryDonutChart
            items={reportData.categoryItems}
            totalAmount={reportData.total}
          />
        </section>
      </div>
    </div>
  );
}
