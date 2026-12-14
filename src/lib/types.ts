export type PaymentMethod =
  | "Cash"
  | "UPI"
  | "Debit Card"
  | "Credit Card"
  | "Bank Transfer"
  | "Other";

export type IncomeSource =
  | "Salary"
  | "Freelance"
  | "Business"
  | "Gifts"
  | "Other";

export type AccountType = "main" | "savings" | "external";

export type TransactionType = "expense" | "income" | "transfer" | "loan";

/**
 * lent          – you gave money to someone (they owe you)       → balance down
 * repaid_to_me  – someone paid back money you lent them          → balance up
 * borrowed      – you took money from someone (you owe them)     → balance up
 * repaid_by_me  – you paid back money you borrowed (debt repaid) → balance down
 */
export type LoanKind = "lent" | "repaid_to_me" | "borrowed" | "repaid_by_me";

export type RolloverAction =
  | "carry_forward"
  | "to_savings"
  | "to_unallocated"
  | "skip";

export type StorageMode = "sqlite" | "supabase";

export interface UserProfile {
  id: string;
  email: string;
  name: string;
  createdAt: string;
}

export interface Category {
  id: string;
  userId: string;
  name: string;
  icon: string;
  color: string;
  isDefault: boolean;
  createdAt: string;
}

export interface Expense {
  id: string;
  userId: string;
  amount: number;
  categoryId: string;
  date: string; // YYYY-MM-DD
  description: string;
  paymentMethod: PaymentMethod;
  createdAt: string;
  updatedAt: string;
}

export interface Income {
  id: string;
  userId: string;
  amount: number;
  source: IncomeSource;
  date: string; // YYYY-MM-DD
  description: string;
  createdAt: string;
  updatedAt: string;
}

export interface Transfer {
  id: string;
  userId: string;
  amount: number;
  fromAccount: AccountType;
  toAccount: AccountType;
  date: string; // YYYY-MM-DD
  description: string;
  rolloverKey?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface Loan {
  id: string;
  userId: string;
  amount: number;
  kind: LoanKind;
  person: string;
  date: string; // YYYY-MM-DD
  description: string;
  createdAt: string;
  updatedAt: string;
}

export interface Budget {
  id: string;
  userId: string;
  year: number; // 0 = recurring default
  month: number; // 0 = recurring default, 1..12 = specific month
  amountLimit: number;
  updatedAt: string;
}

export interface CategoryBudget {
  id: string;
  userId: string;
  categoryId: string;
  year: number;
  month: number; // 1..12
  allocatedAmount: number;
  rolloverAmount: number;
  adjustmentAmount: number;
  updatedAt: string;
}

export interface SavingsGoal {
  id: string;
  userId: string;
  year: number; // 0 = recurring default
  month: number; // 0 = recurring default, 1..12 = specific month
  targetAmount: number;
  updatedAt: string;
}

export interface MonthlyRollover {
  id: string;
  userId: string;
  fromYear: number;
  fromMonth: number;
  toYear: number;
  toMonth: number;
  categoryId: string;
  action: RolloverAction;
  amount: number;
  transferId: string | null;
  createdAt: string;
}

export interface FinanceSettings {
  userId: string;
  openingBalance: number;
  initialSavingsBalance: number;
  updatedAt: string;
}

export interface BootstrapData {
  user: UserProfile | null;
  categories: Category[];
  expenses: Expense[];
  budgets: Budget[];
  incomes: Income[];
  transfers: Transfer[];
  loans: Loan[];
  categoryBudgets: CategoryBudget[];
  savingsGoals: SavingsGoal[];
  rollovers: MonthlyRollover[];
  financeSettings: FinanceSettings | null;
  storageMode: StorageMode;
  schemaMigrationRequired?: boolean;
}

export interface BackupPayloadV1 {
  version: 1;
  exportedAt: string;
  categories: Array<{
    id?: string;
    name: string;
    icon: string;
    color: string;
    isDefault?: boolean;
  }>;
  expenses: Array<{
    id?: string;
    amount: number;
    categoryName: string;
    date: string;
    description: string;
    paymentMethod: PaymentMethod;
  }>;
  budgets: Array<{
    year: number;
    month: number;
    amountLimit: number;
  }>;
}

export interface BackupPayloadV2 {
  version: 2;
  exportedAt: string;
  categories: BackupPayloadV1["categories"];
  expenses: BackupPayloadV1["expenses"];
  budgets: BackupPayloadV1["budgets"];
  incomes?: Array<{
    id?: string;
    amount: number;
    source: IncomeSource;
    date: string;
    description: string;
  }>;
  transfers?: Array<{
    id?: string;
    amount: number;
    fromAccount: AccountType;
    toAccount: AccountType;
    date: string;
    description: string;
    rolloverKey?: string | null;
  }>;
  loans?: Array<{
    id?: string;
    amount: number;
    kind: LoanKind;
    person: string;
    date: string;
    description: string;
  }>;
  categoryBudgets?: Array<{
    categoryName: string;
    year: number;
    month: number;
    allocatedAmount: number;
    rolloverAmount: number;
    adjustmentAmount: number;
  }>;
  savingsGoals?: Array<{
    year: number;
    month: number;
    targetAmount: number;
  }>;
  rollovers?: Array<{
    fromYear: number;
    fromMonth: number;
    toYear: number;
    toMonth: number;
    categoryName: string;
    action: RolloverAction;
    amount: number;
  }>;
  financeSettings?: {
    openingBalance: number;
    initialSavingsBalance: number;
  };
}

export type BackupPayload = BackupPayloadV1 | BackupPayloadV2;
