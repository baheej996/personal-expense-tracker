import { formatINR, getCurrentYearMonth, parseYearMonthFromISO } from "@/lib/format";
import type {
  AccountType,
  Category,
  CategoryBudget,
  Expense,
  Income,
  Loan,
  TransactionType,
  Transfer,
} from "@/lib/types";
import type { OpenAddModalOptions, ToastType } from "./types";

export function isExpenseObj(val: unknown): val is Expense {
  return (
    Boolean(val) &&
    typeof val === "object" &&
    "categoryId" in (val as Record<string, unknown>) &&
    "amount" in (val as Record<string, unknown>)
  );
}

export function resolveOpenModalState(
  target: Expense | OpenAddModalOptions | null
) {
  const empty = {
    initialType: "expense" as TransactionType,
    expense: null as Expense | null,
    income: null as Income | null,
    transfer: null as Transfer | null,
    loan: null as Loan | null,
    transferPreset: null as {
      fromAccount: AccountType;
      toAccount: AccountType;
    } | null,
    loanPreset: null as OpenAddModalOptions["loanPreset"],
  };
  if (!target) return empty;
  if (isExpenseObj(target)) {
    return { ...empty, expense: target };
  }
  const initialType: TransactionType = target.income
    ? "income"
    : target.transfer
      ? "transfer"
      : target.loan
        ? "loan"
        : target.expense
          ? "expense"
          : target.loanPreset
            ? "loan"
            : target.type ?? "expense";
  return {
    initialType,
    expense: target.expense ?? null,
    income: target.income ?? null,
    transfer: target.transfer ?? null,
    loan: target.loan ?? null,
    transferPreset:
      target.fromAccount && target.toAccount
        ? { fromAccount: target.fromAccount, toAccount: target.toAccount }
        : null,
    loanPreset: target.loanPreset ?? null,
  };
}

export function runExpenseBudgetAlerts(params: {
  updatedExpenses: Expense[];
  affectedDate: string;
  categoryId: string;
  categoryBudgets: CategoryBudget[];
  categoryMap: Map<string, Category>;
  getBudgetForMonth: (
    year: number,
    month: number
  ) => { limit: number | null; isCustomForMonth: boolean };
  showToast: (type: ToastType, message: string) => void;
}) {
  const {
    updatedExpenses,
    affectedDate,
    categoryId,
    categoryBudgets,
    categoryMap,
    getBudgetForMonth,
    showToast,
  } = params;
  const { year, month } = parseYearMonthFromISO(affectedDate);
  const { year: curYear, month: curMonth } = getCurrentYearMonth();
  if (year !== curYear || month !== curMonth) return;

  const cb = categoryBudgets.find(
    (b) => b.categoryId === categoryId && b.year === year && b.month === month
  );
  if (cb) {
    const effective = cb.allocatedAmount + cb.rolloverAmount + cb.adjustmentAmount;
    if (effective > 0) {
      const catSpent = updatedExpenses
        .filter((e) => {
          const p = parseYearMonthFromISO(e.date);
          return p.year === year && p.month === month && e.categoryId === categoryId;
        })
        .reduce((s, e) => s + e.amount, 0);
      const catName = categoryMap.get(categoryId)?.name ?? "Category";
      const catPct = (catSpent / effective) * 100;
      if (catPct > 100) {
        showToast(
          "error",
          `${catName} budget exceeded! Spent ${formatINR(catSpent)} of ${formatINR(effective)}.`
        );
        return;
      } else if (catPct >= 85) {
        showToast(
          "warning",
          `${catName} budget at ${Math.round(catPct)}% (${formatINR(effective - catSpent)} left).`
        );
      }
    }
  }

  const { limit } = getBudgetForMonth(year, month);
  if (!limit || limit <= 0) return;

  const monthTotal = updatedExpenses
    .filter((e) => {
      const parsed = parseYearMonthFromISO(e.date);
      return parsed.year === year && parsed.month === month;
    })
    .reduce((sum, e) => sum + e.amount, 0);

  const pct = (monthTotal / limit) * 100;
  if (pct > 100) {
    showToast(
      "error",
      `Monthly limit exceeded! You've spent ${formatINR(monthTotal)} of ${formatINR(limit)}.`
    );
  } else if (pct >= 80) {
    showToast(
      "warning",
      `Budget alert: You've reached ${Math.round(pct)}% of your ${formatINR(limit)} monthly limit.`
    );
  }
}
