"use client";

import { useMemo, useState } from "react";
import {
  computeLiveCategoryRows,
  computeRolloverCandidates,
  type DraftAlloc,
} from "@/components/budget/budgetHelpers";
import { BudgetSummaryStrip } from "@/components/budget/BudgetSummaryStrip";
import { CategoryAllocationsSection } from "@/components/budget/CategoryAllocationsSection";
import { MonthlyRolloverCard } from "@/components/budget/MonthlyRolloverCard";
import { OverallCapCard } from "@/components/budget/OverallCapCard";
import { SavingsManagementCard } from "@/components/budget/SavingsManagementCard";
import { useExpenses } from "@/components/ExpenseProvider";
import { MONTH_NAMES } from "@/lib/constants";
import { calculateMonthFinancials } from "@/lib/finance";
import {
  formatMonthYear,
  getCurrentYearMonth,
  getPreviousYearMonth,
  parseYearMonthFromISO,
} from "@/lib/format";
import type { RolloverAction } from "@/lib/types";

export default function BudgetPage() {
  const {
    categories,
    expenses,
    incomes,
    transfers,
    loans,
    categoryBudgets,
    savingsGoals,
    rollovers,
    financeSettings,
    getBudgetForMonth,
    saveBudget,
    saveCategoryBudgets,
    saveSavingsGoal,
    applyMonthlyRollover,
    openAddModal,
    showToast,
  } = useExpenses();

  const { year: curYear, month: curMonth } = getCurrentYearMonth();
  const [selectedYear, setSelectedYear] = useState(curYear);
  const [selectedMonth, setSelectedMonth] = useState(curMonth);

  const prevYM = useMemo(
    () => getPreviousYearMonth(selectedYear, selectedMonth),
    [selectedYear, selectedMonth]
  );

  const [draftAllocs, setDraftAllocs] = useState<Record<string, DraftAlloc>>({});
  const [savingAllocs, setSavingAllocs] = useState(false);

  const { limit: overallCap, isCustomForMonth: overallIsCustom } =
    getBudgetForMonth(selectedYear, selectedMonth);
  const [draftCap, setDraftCap] = useState<string | null>(null);
  const [capAsDefault, setCapAsDefault] = useState(true);
  const [savingCap, setSavingCap] = useState(false);
  const [showCapEditor, setShowCapEditor] = useState(false);

  const [draftSavingsTarget, setDraftSavingsTarget] = useState<string | null>(null);
  const [savingsAsDefault, setSavingsAsDefault] = useState(true);
  const [savingGoal, setSavingGoal] = useState(false);

  const [draftRolloverActions, setDraftRolloverActions] = useState<
    Record<string, RolloverAction>
  >({});
  const [applyingRollover, setApplyingRollover] = useState(false);

  const availableYears = useMemo(() => {
    const years = new Set<number>([curYear, curYear + 1, curYear - 1]);
    for (const exp of expenses) years.add(parseYearMonthFromISO(exp.date).year);
    for (const inc of incomes) years.add(parseYearMonthFromISO(inc.date).year);
    return Array.from(years).sort((a, b) => b - a);
  }, [expenses, incomes, curYear]);

  const monthSummary = useMemo(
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

  const prevMonthSummary = useMemo(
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

  const liveCategoryRows = useMemo(
    () =>
      computeLiveCategoryRows(
        monthSummary,
        draftAllocs,
        selectedYear,
        selectedMonth
      ),
    [monthSummary, draftAllocs, selectedYear, selectedMonth]
  );

  const rolloverCandidates = useMemo(
    () =>
      computeRolloverCandidates(
        prevMonthSummary,
        rollovers,
        prevYM.year,
        prevYM.month,
        draftRolloverActions
      ),
    [prevMonthSummary, rollovers, prevYM.year, prevYM.month, draftRolloverActions]
  );

  function updateCategoryDraft(
    categoryId: string,
    field: "allocated" | "adjustment",
    value: string
  ) {
    const key = `${selectedYear}-${selectedMonth}:${categoryId}`;
    const cur = monthSummary.categoryStatuses.find(
      (s) => s.category.id === categoryId
    );
    setDraftAllocs((prev) => {
      const existing = prev[key] ?? {
        allocated: cur && cur.allocated > 0 ? String(cur.allocated) : "",
        adjustment: cur && cur.adjustment !== 0 ? String(cur.adjustment) : "",
      };
      return { ...prev, [key]: { ...existing, [field]: value } };
    });
  }

  function handleCopyFromPreviousMonth() {
    const prevBudgets = categoryBudgets.filter(
      (cb) => cb.year === prevYM.year && cb.month === prevYM.month
    );
    if (!prevBudgets.some((b) => b.allocatedAmount > 0)) {
      showToast(
        "info",
        `No category allocations found in ${formatMonthYear(prevYM.year, prevYM.month)}.`
      );
      return;
    }

    const nextDrafts: Record<string, DraftAlloc> = { ...draftAllocs };
    for (const cat of categories) {
      const prevCb = prevBudgets.find((b) => b.categoryId === cat.id);
      const curStatus = monthSummary.categoryStatuses.find(
        (s) => s.category.id === cat.id
      );
      nextDrafts[`${selectedYear}-${selectedMonth}:${cat.id}`] = {
        allocated:
          prevCb && prevCb.allocatedAmount > 0
            ? String(prevCb.allocatedAmount)
            : "",
        adjustment:
          curStatus && curStatus.adjustment !== 0
            ? String(curStatus.adjustment)
            : "",
      };
    }
    setDraftAllocs(nextDrafts);
    showToast(
      "info",
      `Copied allocations from ${formatMonthYear(prevYM.year, prevYM.month)}. Click Save Allocations to apply.`
    );
  }

  async function handleSaveAllAllocations(e: React.FormEvent) {
    e.preventDefault();
    setSavingAllocs(true);
    try {
      await saveCategoryBudgets({
        year: selectedYear,
        month: selectedMonth,
        items: liveCategoryRows.rows.map((r) => ({
          categoryId: r.category.id,
          allocatedAmount: Math.max(0, r.allocated),
          adjustmentAmount: r.adjustment,
        })),
      });
      const prefix = `${selectedYear}-${selectedMonth}:`;
      setDraftAllocs((prev) => {
        const next: Record<string, DraftAlloc> = {};
        for (const [k, v] of Object.entries(prev)) {
          if (!k.startsWith(prefix)) next[k] = v;
        }
        return next;
      });
    } catch (err) {
      showToast(
        "error",
        err instanceof Error ? err.message : "Failed to save allocations."
      );
    } finally {
      setSavingAllocs(false);
    }
  }

  const savingsTargetInput =
    draftSavingsTarget !== null
      ? draftSavingsTarget
      : monthSummary.monthlySavingsTarget
        ? String(monthSummary.monthlySavingsTarget)
        : "";

  async function handleSaveSavingsTarget(e: React.FormEvent) {
    e.preventDefault();
    const parsed = Number(savingsTargetInput || 0);
    if (!Number.isFinite(parsed) || parsed < 0) {
      showToast("error", "Please enter a valid savings target.");
      return;
    }
    setSavingGoal(true);
    try {
      await saveSavingsGoal({
        year: selectedYear,
        month: selectedMonth,
        targetAmount: parsed,
        applyAsDefault: savingsAsDefault,
      });
      setDraftSavingsTarget(null);
    } catch (err) {
      showToast(
        "error",
        err instanceof Error ? err.message : "Failed to save savings target."
      );
    } finally {
      setSavingGoal(false);
    }
  }

  const capInput =
    draftCap !== null ? draftCap : overallCap ? String(overallCap) : "";

  async function handleSaveOverallCap(e: React.FormEvent) {
    e.preventDefault();
    const parsed = Number(capInput || 0);
    if (!Number.isFinite(parsed) || parsed < 0) {
      showToast("error", "Please enter a valid monthly cap.");
      return;
    }
    setSavingCap(true);
    try {
      await saveBudget({
        year: selectedYear,
        month: selectedMonth,
        amountLimit: parsed,
        applyAsDefault: capAsDefault,
      });
      setDraftCap(null);
    } catch (err) {
      showToast(
        "error",
        err instanceof Error ? err.message : "Failed to save monthly cap."
      );
    } finally {
      setSavingCap(false);
    }
  }

  function setAllRolloverActions(action: RolloverAction) {
    const next: Record<string, RolloverAction> = { ...draftRolloverActions };
    for (const c of rolloverCandidates) {
      next[`${prevYM.year}-${prevYM.month}:${c.category.id}`] = action;
    }
    setDraftRolloverActions(next);
  }

  async function handleApplyRollover() {
    if (rolloverCandidates.length === 0) return;
    setApplyingRollover(true);
    try {
      await applyMonthlyRollover({
        fromYear: prevYM.year,
        fromMonth: prevYM.month,
        toYear: selectedYear,
        toMonth: selectedMonth,
        items: rolloverCandidates.map((c) => ({
          categoryId: c.category.id,
          action: c.action,
          amount: c.unusedAmount,
        })),
      });
      const prefix = `${prevYM.year}-${prevYM.month}:`;
      setDraftRolloverActions((prev) => {
        const next: Record<string, RolloverAction> = {};
        for (const [k, v] of Object.entries(prev)) {
          if (!k.startsWith(prefix)) next[k] = v;
        }
        return next;
      });
    } catch (err) {
      showToast(
        "error",
        err instanceof Error ? err.message : "Failed to apply monthly rollover."
      );
    } finally {
      setApplyingRollover(false);
    }
  }

  const savingsPct =
    monthSummary.monthlySavingsTarget && monthSummary.monthlySavingsTarget > 0
      ? Math.max(
          0,
          (monthSummary.monthlySavingsActual / monthSummary.monthlySavingsTarget) *
            100
        )
      : 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Budget Allocation & Savings
          </h1>
          <p className="mt-0.5 text-sm text-slate-500">
            Distribute monthly income across categories, track savings targets,
            and roll over unused funds
          </p>
        </div>

        <div className="flex items-center gap-2">
          <select
            aria-label="Budget month"
            value={selectedMonth}
            onChange={(e) => {
              setSelectedMonth(Number(e.target.value));
              setDraftCap(null);
              setDraftSavingsTarget(null);
            }}
            className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 focus:border-indigo-500 focus:outline-none"
          >
            {MONTH_NAMES.map((name, idx) => (
              <option key={name} value={idx + 1}>
                {name}
              </option>
            ))}
          </select>
          <select
            aria-label="Budget year"
            value={selectedYear}
            onChange={(e) => {
              setSelectedYear(Number(e.target.value));
              setDraftCap(null);
              setDraftSavingsTarget(null);
            }}
            className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 focus:border-indigo-500 focus:outline-none"
          >
            {availableYears.map((y) => (
              <option key={y} value={y}>
                {y}
              </option>
            ))}
          </select>
        </div>
      </div>

      <BudgetSummaryStrip
        year={selectedYear}
        month={selectedMonth}
        totalIncome={monthSummary.totalIncome}
        incomeCount={monthSummary.incomeCount}
        returnedRolloverFunds={monthSummary.returnedRolloverFunds}
        availableBudgetFunds={monthSummary.availableBudgetFunds}
        totalExpenses={monthSummary.totalExpenses}
        draftTotalAllocated={liveCategoryRows.draftTotalAllocated}
        draftTotalRollover={liveCategoryRows.draftTotalRollover}
        draftTotalEffective={liveCategoryRows.draftTotalEffective}
        unallocated={liveCategoryRows.unallocated}
        isOverAllocated={liveCategoryRows.isOverAllocated}
        overAllocatedBy={liveCategoryRows.overAllocatedBy}
      />

      <CategoryAllocationsSection
        year={selectedYear}
        month={selectedMonth}
        prevYear={prevYM.year}
        prevMonth={prevYM.month}
        rows={liveCategoryRows.rows}
        hasUnsavedChanges={liveCategoryRows.hasUnsavedChanges}
        savingAllocs={savingAllocs}
        onUpdateDraft={updateCategoryDraft}
        onCopyPrevious={handleCopyFromPreviousMonth}
        onSave={handleSaveAllAllocations}
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <SavingsManagementCard
          savingsBalance={monthSummary.savingsBalance}
          monthlySavingsActual={monthSummary.monthlySavingsActual}
          monthlySavingsTarget={monthSummary.monthlySavingsTarget}
          savingsPct={savingsPct}
          savingsTargetInput={savingsTargetInput}
          savingsAsDefault={savingsAsDefault}
          savingGoal={savingGoal}
          onTargetChange={setDraftSavingsTarget}
          onAsDefaultChange={setSavingsAsDefault}
          onSaveTarget={handleSaveSavingsTarget}
          onOpenTransfer={openAddModal}
        />

        <MonthlyRolloverCard
          prevYear={prevYM.year}
          prevMonth={prevYM.month}
          targetYear={selectedYear}
          targetMonth={selectedMonth}
          candidates={rolloverCandidates}
          applyingRollover={applyingRollover}
          onSetAllActions={setAllRolloverActions}
          onChangeAction={(key, action) =>
            setDraftRolloverActions((prev) => ({ ...prev, [key]: action }))
          }
          onApply={handleApplyRollover}
        />
      </div>

      <OverallCapCard
        year={selectedYear}
        month={selectedMonth}
        overallCap={overallCap}
        overallIsCustom={overallIsCustom}
        totalExpenses={monthSummary.totalExpenses}
        showCapEditor={showCapEditor}
        capInput={capInput}
        capAsDefault={capAsDefault}
        savingCap={savingCap}
        onToggleEditor={() => setShowCapEditor((v) => !v)}
        onCapChange={setDraftCap}
        onAsDefaultChange={setCapAsDefault}
        onSaveCap={handleSaveOverallCap}
      />
    </div>
  );
}
