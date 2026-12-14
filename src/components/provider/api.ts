import type {
  BackupPayload,
  Budget,
  Category,
  CategoryBudget,
  Expense,
  FinanceSettings,
  Income,
  Loan,
  MonthlyRollover,
  RolloverAction,
  SavingsGoal,
  Transfer,
} from "@/lib/types";
import type {
  ExpenseInputPayload,
  IncomeInputPayload,
  LoanInputPayload,
  RestoreSummary,
  TransferInputPayload,
} from "./types";

export function sortByDateDesc<T extends { date: string; createdAt: string }>(
  items: T[]
): T[] {
  return [...items].sort((a, b) =>
    b.date === a.date
      ? b.createdAt.localeCompare(a.createdAt)
      : b.date.localeCompare(a.date)
  );
}

async function jsonRequest<T>(
  url: string,
  init: RequestInit,
  fallbackError: string
): Promise<T & { error?: string }> {
  const res = await fetch(url, init);
  const json = (await res.json()) as T & { error?: string };
  if (!res.ok) {
    throw new Error(json.error || fallbackError);
  }
  return json;
}

const jsonHeaders = { "Content-Type": "application/json" };

export async function apiCreateExpense(payload: ExpenseInputPayload) {
  const json = await jsonRequest<{ expense?: Expense }>(
    "/api/expenses",
    { method: "POST", headers: jsonHeaders, body: JSON.stringify(payload) },
    "Failed to add expense."
  );
  if (!json.expense) throw new Error(json.error || "Failed to add expense.");
  return json.expense;
}

export async function apiUpdateExpense(id: string, payload: ExpenseInputPayload) {
  const json = await jsonRequest<{ expense?: Expense }>(
    `/api/expenses/${id}`,
    { method: "PATCH", headers: jsonHeaders, body: JSON.stringify(payload) },
    "Failed to update expense."
  );
  if (!json.expense) throw new Error(json.error || "Failed to update expense.");
  return json.expense;
}

export async function apiDeleteExpense(id: string) {
  await jsonRequest<{ ok?: boolean }>(
    `/api/expenses/${id}`,
    { method: "DELETE" },
    "Failed to delete expense."
  );
}

export async function apiCreateIncome(payload: IncomeInputPayload) {
  const json = await jsonRequest<{ income?: Income }>(
    "/api/incomes",
    { method: "POST", headers: jsonHeaders, body: JSON.stringify(payload) },
    "Failed to add income."
  );
  if (!json.income) throw new Error(json.error || "Failed to add income.");
  return json.income;
}

export async function apiUpdateIncome(id: string, payload: IncomeInputPayload) {
  const json = await jsonRequest<{ income?: Income }>(
    `/api/incomes/${id}`,
    { method: "PATCH", headers: jsonHeaders, body: JSON.stringify(payload) },
    "Failed to update income."
  );
  if (!json.income) throw new Error(json.error || "Failed to update income.");
  return json.income;
}

export async function apiDeleteIncome(id: string) {
  await jsonRequest<{ ok?: boolean }>(
    `/api/incomes/${id}`,
    { method: "DELETE" },
    "Failed to delete income."
  );
}

export async function apiCreateTransfer(payload: TransferInputPayload) {
  const json = await jsonRequest<{ transfer?: Transfer }>(
    "/api/transfers",
    { method: "POST", headers: jsonHeaders, body: JSON.stringify(payload) },
    "Failed to record transfer."
  );
  if (!json.transfer) throw new Error(json.error || "Failed to record transfer.");
  return json.transfer;
}

export async function apiUpdateTransfer(id: string, payload: TransferInputPayload) {
  const json = await jsonRequest<{ transfer?: Transfer }>(
    `/api/transfers/${id}`,
    { method: "PATCH", headers: jsonHeaders, body: JSON.stringify(payload) },
    "Failed to update transfer."
  );
  if (!json.transfer) throw new Error(json.error || "Failed to update transfer.");
  return json.transfer;
}

export async function apiDeleteTransfer(id: string) {
  await jsonRequest<{ ok?: boolean }>(
    `/api/transfers/${id}`,
    { method: "DELETE" },
    "Failed to delete transfer."
  );
}

export async function apiCreateLoan(payload: LoanInputPayload) {
  const json = await jsonRequest<{ loan?: Loan }>(
    "/api/loans",
    { method: "POST", headers: jsonHeaders, body: JSON.stringify(payload) },
    "Failed to record loan."
  );
  if (!json.loan) throw new Error(json.error || "Failed to record loan.");
  return json.loan;
}

export async function apiUpdateLoan(id: string, payload: LoanInputPayload) {
  const json = await jsonRequest<{ loan?: Loan }>(
    `/api/loans/${id}`,
    { method: "PATCH", headers: jsonHeaders, body: JSON.stringify(payload) },
    "Failed to update loan."
  );
  if (!json.loan) throw new Error(json.error || "Failed to update loan.");
  return json.loan;
}

export async function apiDeleteLoan(id: string) {
  await jsonRequest<{ ok?: boolean }>(
    `/api/loans/${id}`,
    { method: "DELETE" },
    "Failed to delete loan."
  );
}

export async function apiCreateCategory(input: {
  name: string;
  icon: string;
  color: string;
}) {
  const json = await jsonRequest<{ category?: Category }>(
    "/api/categories",
    { method: "POST", headers: jsonHeaders, body: JSON.stringify(input) },
    "Failed to create category."
  );
  if (!json.category) throw new Error(json.error || "Failed to create category.");
  return json.category;
}

export async function apiUpdateCategory(
  id: string,
  input: { name: string; icon: string; color: string }
) {
  const json = await jsonRequest<{ category?: Category }>(
    `/api/categories/${id}`,
    { method: "PATCH", headers: jsonHeaders, body: JSON.stringify(input) },
    "Failed to update category."
  );
  if (!json.category) throw new Error(json.error || "Failed to update category.");
  return json.category;
}

export async function apiDeleteCategory(id: string) {
  return jsonRequest<{ ok?: boolean; reassignedToId?: string | null }>(
    `/api/categories/${id}`,
    { method: "DELETE" },
    "Failed to delete category."
  );
}

export async function apiSaveBudget(input: {
  year: number;
  month: number;
  amountLimit: number;
  applyAsDefault?: boolean;
}) {
  const json = await jsonRequest<{ budgets?: Budget[] }>(
    "/api/budgets",
    { method: "PUT", headers: jsonHeaders, body: JSON.stringify(input) },
    "Failed to save monthly budget."
  );
  if (!json.budgets) throw new Error(json.error || "Failed to save monthly budget.");
  return json.budgets;
}

export async function apiSaveCategoryBudgets(input: {
  year: number;
  month: number;
  items: Array<{
    categoryId: string;
    allocatedAmount: number;
    adjustmentAmount: number;
  }>;
}) {
  const json = await jsonRequest<{ categoryBudgets?: CategoryBudget[] }>(
    "/api/category-budgets",
    { method: "PUT", headers: jsonHeaders, body: JSON.stringify(input) },
    "Failed to save category budgets."
  );
  if (!json.categoryBudgets) {
    throw new Error(json.error || "Failed to save category budgets.");
  }
  return json.categoryBudgets;
}

export async function apiSaveSavingsGoal(input: {
  year: number;
  month: number;
  targetAmount: number;
  applyAsDefault?: boolean;
}) {
  const json = await jsonRequest<{ savingsGoals?: SavingsGoal[] }>(
    "/api/savings",
    { method: "PUT", headers: jsonHeaders, body: JSON.stringify(input) },
    "Failed to save savings target."
  );
  if (!json.savingsGoals) {
    throw new Error(json.error || "Failed to save savings target.");
  }
  return json.savingsGoals;
}

export async function apiApplyMonthlyRollover(input: {
  fromYear: number;
  fromMonth: number;
  toYear: number;
  toMonth: number;
  items: Array<{
    categoryId: string;
    action: RolloverAction;
    amount: number;
  }>;
}) {
  const json = await jsonRequest<{
    rollovers?: MonthlyRollover[];
    categoryBudgets?: CategoryBudget[];
    transfers?: Transfer[];
  }>(
    "/api/rollover",
    { method: "POST", headers: jsonHeaders, body: JSON.stringify(input) },
    "Failed to apply monthly rollover."
  );
  if (!json.rollovers) {
    throw new Error(json.error || "Failed to apply monthly rollover.");
  }
  return json;
}

export async function apiSaveFinanceSettings(input: {
  openingBalance: number;
  initialSavingsBalance: number;
}) {
  const json = await jsonRequest<{ financeSettings?: FinanceSettings }>(
    "/api/settings",
    { method: "PUT", headers: jsonHeaders, body: JSON.stringify(input) },
    "Failed to save financial settings."
  );
  if (!json.financeSettings) {
    throw new Error(json.error || "Failed to save financial settings.");
  }
  return json.financeSettings;
}

export async function apiRestoreBackup(
  payload: BackupPayload,
  mode: "merge" | "replace"
): Promise<RestoreSummary> {
  const json = await jsonRequest<Partial<RestoreSummary>>(
    "/api/backup/restore",
    {
      method: "POST",
      headers: jsonHeaders,
      body: JSON.stringify({ payload, mode }),
    },
    "Failed to restore backup."
  );
  return {
    importedExpenses: json.importedExpenses ?? 0,
    importedCategories: json.importedCategories ?? 0,
    importedBudgets: json.importedBudgets ?? 0,
    importedIncomes: json.importedIncomes ?? 0,
    importedTransfers: json.importedTransfers ?? 0,
  };
}
