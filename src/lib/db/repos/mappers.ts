import { DEFAULT_CATEGORIES } from "@/lib/constants";
import { createSupabaseServerClient } from "@/lib/db/supabase-server";
import type {
  AccountType,
  Budget,
  Category,
  CategoryBudget,
  Expense,
  FinanceSettings,
  Income,
  IncomeSource,
  Loan,
  LoanKind,
  MonthlyRollover,
  PaymentMethod,
  RolloverAction,
  SavingsGoal,
  Transfer,
} from "@/lib/types";

export interface DbCategoryRow {
  id: string;
  user_id: string;
  name: string;
  icon: string;
  color: string;
  is_default: number | boolean;
  created_at: string;
}

export interface DbExpenseRow {
  id: string;
  user_id: string;
  amount: number | string;
  category_id: string;
  date: string;
  description: string;
  payment_method: PaymentMethod;
  created_at: string;
  updated_at: string;
}

export interface DbBudgetRow {
  id: string;
  user_id: string;
  year: number;
  month: number;
  amount_limit: number | string;
  updated_at: string;
}

export interface DbIncomeRow {
  id: string;
  user_id: string;
  amount: number | string;
  source: IncomeSource;
  date: string;
  description: string;
  created_at: string;
  updated_at: string;
}

export interface DbTransferRow {
  id: string;
  user_id: string;
  amount: number | string;
  from_account: AccountType;
  to_account: AccountType;
  date: string;
  description: string;
  rollover_key: string | null;
  created_at: string;
  updated_at: string;
}

export interface DbCategoryBudgetRow {
  id: string;
  user_id: string;
  category_id: string;
  year: number;
  month: number;
  allocated_amount: number | string;
  rollover_amount: number | string;
  adjustment_amount: number | string;
  updated_at: string;
}

export interface DbSavingsGoalRow {
  id: string;
  user_id: string;
  year: number;
  month: number;
  target_amount: number | string;
  updated_at: string;
}

export interface DbMonthlyRolloverRow {
  id: string;
  user_id: string;
  from_year: number;
  from_month: number;
  to_year: number;
  to_month: number;
  category_id: string;
  action: RolloverAction;
  amount: number | string;
  transfer_id: string | null;
  created_at: string;
}

export interface DbFinanceSettingsRow {
  user_id: string;
  opening_balance: number | string;
  initial_savings_balance: number | string;
  updated_at: string;
}

export function mapCategory(row: DbCategoryRow): Category {
  return {
    id: row.id,
    userId: row.user_id,
    name: row.name,
    icon: row.icon,
    color: row.color,
    isDefault: Boolean(row.is_default),
    createdAt: row.created_at,
  };
}

export function mapExpense(row: DbExpenseRow): Expense {
  return {
    id: row.id,
    userId: row.user_id,
    amount: Number(row.amount),
    categoryId: row.category_id,
    date: row.date,
    description: row.description ?? "",
    paymentMethod: row.payment_method,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function mapBudget(row: DbBudgetRow): Budget {
  return {
    id: row.id,
    userId: row.user_id,
    year: Number(row.year),
    month: Number(row.month),
    amountLimit: Number(row.amount_limit),
    updatedAt: row.updated_at,
  };
}

export function mapIncome(row: DbIncomeRow): Income {
  return {
    id: row.id,
    userId: row.user_id,
    amount: Number(row.amount),
    source: row.source,
    date: row.date,
    description: row.description ?? "",
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function mapTransfer(row: DbTransferRow): Transfer {
  return {
    id: row.id,
    userId: row.user_id,
    amount: Number(row.amount),
    fromAccount: row.from_account,
    toAccount: row.to_account,
    date: row.date,
    description: row.description ?? "",
    rolloverKey: row.rollover_key ?? null,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export interface DbLoanRow {
  id: string;
  user_id: string;
  amount: number | string;
  kind: LoanKind;
  person: string;
  date: string;
  description: string;
  created_at: string;
  updated_at: string;
}

export function mapLoan(row: DbLoanRow): Loan {
  return {
    id: row.id,
    userId: row.user_id,
    amount: Number(row.amount),
    kind: row.kind,
    person: row.person ?? "",
    date: row.date,
    description: row.description ?? "",
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function mapCategoryBudget(row: DbCategoryBudgetRow): CategoryBudget {
  return {
    id: row.id,
    userId: row.user_id,
    categoryId: row.category_id,
    year: Number(row.year),
    month: Number(row.month),
    allocatedAmount: Number(row.allocated_amount),
    rolloverAmount: Number(row.rollover_amount),
    adjustmentAmount: Number(row.adjustment_amount),
    updatedAt: row.updated_at,
  };
}

export function mapSavingsGoal(row: DbSavingsGoalRow): SavingsGoal {
  return {
    id: row.id,
    userId: row.user_id,
    year: Number(row.year),
    month: Number(row.month),
    targetAmount: Number(row.target_amount),
    updatedAt: row.updated_at,
  };
}

export function mapRollover(row: DbMonthlyRolloverRow): MonthlyRollover {
  return {
    id: row.id,
    userId: row.user_id,
    fromYear: Number(row.from_year),
    fromMonth: Number(row.from_month),
    toYear: Number(row.to_year),
    toMonth: Number(row.to_month),
    categoryId: row.category_id,
    action: row.action,
    amount: Number(row.amount),
    transferId: row.transfer_id ?? null,
    createdAt: row.created_at,
  };
}

export function mapFinanceSettings(row: DbFinanceSettingsRow): FinanceSettings {
  return {
    userId: row.user_id,
    openingBalance: Number(row.opening_balance),
    initialSavingsBalance: Number(row.initial_savings_balance),
    updatedAt: row.updated_at,
  };
}

export function isMissingRelationError(err: { code?: string; message?: string } | null | undefined): boolean {
  if (!err) return false;
  if (err.code === "42P01" || err.code === "PGRST205") return true;
  const msg = err.message ?? "";
  return (
    msg.includes("does not exist") ||
    msg.includes("Could not find the table")
  );
}

export async function ensureSupabaseDefaultCategories(userId: string) {
  const supabase = await createSupabaseServerClient();
  const { data: existing } = await supabase
    .from("categories")
    .select("id")
    .eq("user_id", userId)
    .limit(1);

  if (!existing || existing.length === 0) {
    await supabase.from("categories").insert(
      DEFAULT_CATEGORIES.map((cat) => ({
        user_id: userId,
        name: cat.name,
        icon: cat.icon,
        color: cat.color,
        is_default: true,
      }))
    );
  }
}
