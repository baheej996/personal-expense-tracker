import type { MonthFinancialSummary } from "@/lib/finance";
import type { MonthlyRollover, RolloverAction } from "@/lib/types";
import type { LiveCategoryRow } from "./CategoryAllocationsSection";
import type { RolloverCandidate } from "./MonthlyRolloverCard";

export interface DraftAlloc {
  allocated: string;
  adjustment: string;
}

export function computeLiveCategoryRows(
  monthSummary: MonthFinancialSummary,
  draftAllocs: Record<string, DraftAlloc>,
  selectedYear: number,
  selectedMonth: number
) {
  const prefix = `${selectedYear}-${selectedMonth}:`;
  const rows: LiveCategoryRow[] = monthSummary.categoryStatuses.map((status) => {
    const key = `${prefix}${status.category.id}`;
    const draft = draftAllocs[key];
    const allocated =
      draft !== undefined
        ? Math.max(0, Number(draft.allocated) || 0)
        : status.allocated;
    const adjustment =
      draft !== undefined ? Number(draft.adjustment) || 0 : status.adjustment;
    const rollover = status.rollover;
    const effectiveBudget = allocated + rollover + adjustment;
    const remaining = effectiveBudget - status.spent;
    const pctUsed =
      effectiveBudget > 0
        ? (status.spent / effectiveBudget) * 100
        : status.spent > 0
          ? 100
          : 0;

    return {
      ...status,
      draftAllocatedStr:
        draft !== undefined
          ? draft.allocated
          : status.allocated > 0
            ? String(status.allocated)
            : "",
      draftAdjustmentStr:
        draft !== undefined
          ? draft.adjustment
          : status.adjustment !== 0
            ? String(status.adjustment)
            : "",
      allocated,
      adjustment,
      effectiveBudget,
      remaining,
      pctUsed,
      isDirty: draft !== undefined,
    };
  });

  const draftTotalAllocated = rows.reduce(
    (sum, r) => sum + r.allocated + r.adjustment,
    0
  );
  const draftTotalRollover = rows.reduce((sum, r) => sum + r.rollover, 0);
  const draftTotalEffective = rows.reduce(
    (sum, r) => sum + r.effectiveBudget,
    0
  );

  const unallocated = monthSummary.availableBudgetFunds - draftTotalAllocated;
  const isOverAllocated = unallocated < -0.005;

  return {
    rows,
    draftTotalAllocated,
    draftTotalRollover,
    draftTotalEffective,
    unallocated,
    isOverAllocated,
    overAllocatedBy: isOverAllocated ? Math.abs(unallocated) : 0,
    hasUnsavedChanges: rows.some((r) => r.isDirty),
  };
}

export function computeRolloverCandidates(
  prevMonthSummary: MonthFinancialSummary,
  rollovers: MonthlyRollover[],
  prevYear: number,
  prevMonth: number,
  draftRolloverActions: Record<string, RolloverAction>
): RolloverCandidate[] {
  const existingMap = new Map(
    rollovers
      .filter((r) => r.fromYear === prevYear && r.fromMonth === prevMonth)
      .map((r) => [r.categoryId, r])
  );

  return prevMonthSummary.categoryStatuses
    .filter((s) => s.remaining > 0.005 || existingMap.has(s.category.id))
    .map((s) => {
      const key = `${prevYear}-${prevMonth}:${s.category.id}`;
      const saved = existingMap.get(s.category.id);
      const unusedAmount = Math.max(0, Math.round(s.remaining * 100) / 100);
      const action: RolloverAction =
        draftRolloverActions[key] ?? saved?.action ?? "carry_forward";
      return {
        category: s.category,
        unusedAmount,
        savedAction: saved?.action ?? null,
        savedAmount: saved?.amount ?? 0,
        action,
      };
    });
}
