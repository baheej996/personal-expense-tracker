import { parseYearMonthFromISO } from "./format";
import type {
  Category,
  CategoryBudget,
  Expense,
  FinanceSettings,
  Income,
  Loan,
  LoanKind,
  MonthlyRollover,
  SavingsGoal,
  Transfer,
} from "./types";

/** Effect of a loan entry on your tracked balance: + money in, - money out. */
export function loanBalanceDelta(kind: LoanKind, amount: number): number {
  return kind === "borrowed" || kind === "repaid_to_me" ? amount : -amount;
}

export interface PersonLoanBalance {
  person: string;
  /** Lent minus repayments received. > 0 means they still owe you. */
  owedToYou: number;
  /** Borrowed minus repayments made. > 0 means you still owe them. */
  youOwe: number;
  lastDate: string;
  entryCount: number;
}

export interface LoanSummary {
  people: PersonLoanBalance[];
  totalOwedToYou: number;
  totalYouOwe: number;
}

/** Outstanding balances per person (names matched case-insensitively). */
export function summarizeLoans(loans: Loan[]): LoanSummary {
  const byPerson = new Map<string, PersonLoanBalance>();
  for (const loan of loans) {
    const key = loan.person.trim().toLowerCase();
    const entry =
      byPerson.get(key) ??
      { person: loan.person.trim(), owedToYou: 0, youOwe: 0, lastDate: "", entryCount: 0 };
    if (loan.kind === "lent") entry.owedToYou += loan.amount;
    else if (loan.kind === "repaid_to_me") entry.owedToYou -= loan.amount;
    else if (loan.kind === "borrowed") entry.youOwe += loan.amount;
    else entry.youOwe -= loan.amount;
    if (loan.date > entry.lastDate) entry.lastDate = loan.date;
    entry.entryCount += 1;
    byPerson.set(key, entry);
  }

  const people = Array.from(byPerson.values()).map((p) => ({
    ...p,
    owedToYou: Math.round(p.owedToYou * 100) / 100,
    youOwe: Math.round(p.youOwe * 100) / 100,
  }));
  people.sort(
    (a, b) =>
      Math.abs(b.owedToYou) + Math.abs(b.youOwe) - (Math.abs(a.owedToYou) + Math.abs(a.youOwe)) ||
      b.lastDate.localeCompare(a.lastDate)
  );

  return {
    people,
    totalOwedToYou: people.reduce((s, p) => s + Math.max(0, p.owedToYou), 0),
    totalYouOwe: people.reduce((s, p) => s + Math.max(0, p.youOwe), 0),
  };
}

export interface CategoryBudgetStatus {
  category: Category;
  allocated: number;
  rollover: number;
  adjustment: number;
  effectiveBudget: number;
  spent: number;
  remaining: number;
  pctUsed: number;
}

export interface MonthFinancialSummary {
  year: number;
  month: number;
  openingBalance: number;
  totalIncome: number;
  totalExpenses: number;
  externalTransferNet: number;
  /** Net balance effect of loans/debts this month (+ received, - paid out). */
  loanNet: number;
  availableBalance: number;
  mainBalance: number;
  savingsBalance: number;
  returnedRolloverFunds: number;
  availableBudgetFunds: number;
  totalAllocatedBudget: number;
  totalRolloverIn: number;
  totalEffectiveBudget: number;
  unallocatedBudget: number;
  isOverAllocated: boolean;
  overAllocatedBy: number;
  monthlySurplus: number;
  monthlySavingsTarget: number | null;
  monthlySavingsTargetIsCustom: boolean;
  monthlySavingsIn: number;
  monthlySavingsOut: number;
  monthlySavingsActual: number;
  categoryStatuses: CategoryBudgetStatus[];
  incomeCount: number;
  expenseCount: number;
  transferCount: number;
}

export function compareYearMonth(
  aYear: number,
  aMonth: number,
  bYear: number,
  bMonth: number
): number {
  if (aYear !== bYear) return aYear - bYear;
  return aMonth - bMonth;
}

export function getNextYearMonth(
  year: number,
  month: number
): { year: number; month: number } {
  if (month === 12) return { year: year + 1, month: 1 };
  return { year, month: month + 1 };
}

export function resolveSavingsTargetForMonth(
  savingsGoals: SavingsGoal[],
  year: number,
  month: number
): { target: number | null; isCustomForMonth: boolean } {
  const specific = savingsGoals.find((g) => g.year === year && g.month === month);
  if (specific) {
    return {
      target: specific.targetAmount > 0 ? specific.targetAmount : null,
      isCustomForMonth: true,
    };
  }
  const fallback = savingsGoals.find((g) => g.year === 0 && g.month === 0);
  if (fallback && fallback.targetAmount > 0) {
    return {
      target: fallback.targetAmount,
      isCustomForMonth: false,
    };
  }
  return { target: null, isCustomForMonth: false };
}

export function calculateMonthFinancials(params: {
  year: number;
  month: number;
  categories: Category[];
  expenses: Expense[];
  incomes: Income[];
  transfers: Transfer[];
  loans?: Loan[];
  categoryBudgets: CategoryBudget[];
  savingsGoals: SavingsGoal[];
  rollovers: MonthlyRollover[];
  financeSettings: FinanceSettings | null;
}): MonthFinancialSummary {
  const {
    year,
    month,
    categories,
    expenses,
    incomes,
    transfers,
    loans = [],
    categoryBudgets,
    savingsGoals,
    rollovers,
    financeSettings,
  } = params;

  const initialMain = financeSettings?.openingBalance ?? 0;
  const initialSavings = financeSettings?.initialSavingsBalance ?? 0;
  const initialTotalOpening = initialMain + initialSavings;

  let priorIncome = 0;
  let totalIncome = 0;
  let incomeCount = 0;

  for (const inc of incomes) {
    const parsed = parseYearMonthFromISO(inc.date);
    const cmp = compareYearMonth(parsed.year, parsed.month, year, month);
    if (cmp < 0) {
      priorIncome += inc.amount;
    } else if (cmp === 0) {
      totalIncome += inc.amount;
      incomeCount += 1;
    }
  }

  let priorExpenses = 0;
  let totalExpenses = 0;
  let expenseCount = 0;
  const spentByCategory = new Map<string, number>();

  for (const exp of expenses) {
    const parsed = parseYearMonthFromISO(exp.date);
    const cmp = compareYearMonth(parsed.year, parsed.month, year, month);
    if (cmp < 0) {
      priorExpenses += exp.amount;
    } else if (cmp === 0) {
      totalExpenses += exp.amount;
      expenseCount += 1;
      spentByCategory.set(
        exp.categoryId,
        (spentByCategory.get(exp.categoryId) ?? 0) + exp.amount
      );
    }
  }

  let priorExternalNet = 0;
  let externalTransferNet = 0;
  let transferCount = 0;
  let cumulativeSavingsNet = 0;
  let monthlySavingsIn = 0;
  let monthlySavingsOut = 0;

  for (const tr of transfers) {
    const parsed = parseYearMonthFromISO(tr.date);
    const cmp = compareYearMonth(parsed.year, parsed.month, year, month);

    // Tracked <-> External balance adjustments (Rule 8)
    let extDelta = 0;
    if (tr.fromAccount === "external" && tr.toAccount !== "external") {
      extDelta = tr.amount;
    } else if (tr.fromAccount !== "external" && tr.toAccount === "external") {
      extDelta = -tr.amount;
    }

    if (cmp < 0) {
      priorExternalNet += extDelta;
    } else if (cmp === 0) {
      externalTransferNet += extDelta;
      transferCount += 1;
    }

    // Savings account balance up to end of selected month
    if (cmp <= 0) {
      if (tr.toAccount === "savings") {
        cumulativeSavingsNet += tr.amount;
      }
      if (tr.fromAccount === "savings") {
        cumulativeSavingsNet -= tr.amount;
      }
    }

    if (cmp === 0) {
      if (tr.toAccount === "savings") {
        monthlySavingsIn += tr.amount;
      }
      if (tr.fromAccount === "savings") {
        monthlySavingsOut += tr.amount;
      }
    }
  }

  // Money lent/borrowed and repayments move the tracked balance,
  // but never count as income or expenses.
  let priorLoanNet = 0;
  let loanNet = 0;
  for (const loan of loans) {
    const parsed = parseYearMonthFromISO(loan.date);
    const cmp = compareYearMonth(parsed.year, parsed.month, year, month);
    const delta = loanBalanceDelta(loan.kind, loan.amount);
    if (cmp < 0) priorLoanNet += delta;
    else if (cmp === 0) loanNet += delta;
  }

  const openingBalance =
    initialTotalOpening + priorIncome - priorExpenses + priorExternalNet + priorLoanNet;
  const availableBalance =
    openingBalance + totalIncome - totalExpenses + externalTransferNet + loanNet;
  const savingsBalance = initialSavings + cumulativeSavingsNet;
  const mainBalance = availableBalance - savingsBalance;

  // Rollover amounts returned to unallocated funds (do NOT double-count as income)
  const returnedRolloverFunds = rollovers
    .filter(
      (r) =>
        r.toYear === year &&
        r.toMonth === month &&
        r.action === "to_unallocated"
    )
    .reduce((sum, r) => sum + r.amount, 0);

  const availableBudgetFunds = totalIncome + returnedRolloverFunds;

  const cbByCat = new Map<string, CategoryBudget>();
  for (const cb of categoryBudgets) {
    if (cb.year === year && cb.month === month) {
      cbByCat.set(cb.categoryId, cb);
    }
  }

  let totalAllocatedBudget = 0;
  let totalRolloverIn = 0;
  let totalEffectiveBudget = 0;

  const categoryStatuses: CategoryBudgetStatus[] = categories.map((cat) => {
    const cb = cbByCat.get(cat.id);
    const allocated = cb?.allocatedAmount ?? 0;
    const rollover = cb?.rolloverAmount ?? 0;
    const adjustment = cb?.adjustmentAmount ?? 0;
    const effectiveBudget = allocated + rollover + adjustment;
    const spent = spentByCategory.get(cat.id) ?? 0;
    const remaining = effectiveBudget - spent;
    const pctUsed =
      effectiveBudget > 0 ? (spent / effectiveBudget) * 100 : spent > 0 ? 100 : 0;

    totalAllocatedBudget += allocated + adjustment;
    totalRolloverIn += rollover;
    totalEffectiveBudget += effectiveBudget;

    return {
      category: cat,
      allocated,
      rollover,
      adjustment,
      effectiveBudget,
      spent,
      remaining,
      pctUsed,
    };
  });

  const unallocatedBudget = availableBudgetFunds - totalAllocatedBudget;
  const isOverAllocated = unallocatedBudget < -0.005;
  const overAllocatedBy = isOverAllocated ? Math.abs(unallocatedBudget) : 0;

  const { target: monthlySavingsTarget, isCustomForMonth: monthlySavingsTargetIsCustom } =
    resolveSavingsTargetForMonth(savingsGoals, year, month);
  const monthlySavingsActual = monthlySavingsIn - monthlySavingsOut;
  const monthlySurplus = totalIncome - totalExpenses;

  return {
    year,
    month,
    openingBalance,
    totalIncome,
    totalExpenses,
    externalTransferNet,
    loanNet,
    availableBalance,
    mainBalance,
    savingsBalance,
    returnedRolloverFunds,
    availableBudgetFunds,
    totalAllocatedBudget,
    totalRolloverIn,
    totalEffectiveBudget,
    unallocatedBudget,
    isOverAllocated,
    overAllocatedBy,
    monthlySurplus,
    monthlySavingsTarget,
    monthlySavingsTargetIsCustom,
    monthlySavingsIn,
    monthlySavingsOut,
    monthlySavingsActual,
    categoryStatuses,
    incomeCount,
    expenseCount,
    transferCount,
  };
}
