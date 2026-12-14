import type {
  AccountType,
  BackupPayload,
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
  StorageMode,
  TransactionType,
  Transfer,
  UserProfile,
} from "@/lib/types";

export type ToastType = "success" | "error" | "warning" | "info";

export interface ToastItem {
  id: string;
  type: ToastType;
  message: string;
}

export interface ExpenseInputPayload {
  amount: number;
  categoryId: string;
  date: string;
  description: string;
  paymentMethod: PaymentMethod;
}

export interface IncomeInputPayload {
  amount: number;
  source: IncomeSource;
  date: string;
  description: string;
}

export interface TransferInputPayload {
  amount: number;
  fromAccount: AccountType;
  toAccount: AccountType;
  date: string;
  description: string;
}

export interface LoanInputPayload {
  amount: number;
  kind: LoanKind;
  person: string;
  date: string;
  description: string;
}

export interface OpenAddModalOptions {
  type?: TransactionType;
  expense?: Expense | null;
  income?: Income | null;
  transfer?: Transfer | null;
  loan?: Loan | null;
  fromAccount?: AccountType;
  toAccount?: AccountType;
  /** Prefill for a new loan entry, e.g. "record a repayment from Ravi". */
  loanPreset?: { kind: LoanKind; person?: string; amount?: number } | null;
}

export interface RestoreSummary {
  importedExpenses: number;
  importedCategories: number;
  importedBudgets: number;
  importedIncomes: number;
  importedTransfers: number;
}

export interface ExpenseContextValue {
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
  schemaMigrationRequired: boolean;
  loading: boolean;
  isAddModalOpen: boolean;
  modalInitialType: TransactionType;
  editingExpense: Expense | null;
  editingIncome: Income | null;
  editingTransfer: Transfer | null;
  editingLoan: Loan | null;
  modalTransferPreset: { fromAccount: AccountType; toAccount: AccountType } | null;
  modalLoanPreset: { kind: LoanKind; person?: string; amount?: number } | null;
  toasts: ToastItem[];
  categoryMap: Map<string, Category>;
  openAddModal: (target?: Expense | OpenAddModalOptions | null) => void;
  closeAddModal: () => void;
  showToast: (type: ToastType, message: string) => void;
  dismissToast: (id: string) => void;
  refreshData: () => Promise<void>;
  getBudgetForMonth: (year: number, month: number) => {
    limit: number | null;
    isCustomForMonth: boolean;
  };
  addExpense: (payload: ExpenseInputPayload) => Promise<Expense>;
  updateExpense: (id: string, payload: ExpenseInputPayload) => Promise<Expense>;
  deleteExpense: (id: string) => Promise<void>;
  addIncome: (payload: IncomeInputPayload) => Promise<Income>;
  updateIncome: (id: string, payload: IncomeInputPayload) => Promise<Income>;
  deleteIncome: (id: string) => Promise<void>;
  addTransfer: (payload: TransferInputPayload) => Promise<Transfer>;
  updateTransfer: (id: string, payload: TransferInputPayload) => Promise<Transfer>;
  deleteTransfer: (id: string) => Promise<void>;
  addLoan: (payload: LoanInputPayload) => Promise<Loan>;
  updateLoan: (id: string, payload: LoanInputPayload) => Promise<Loan>;
  deleteLoan: (id: string) => Promise<void>;
  addCategory: (input: {
    name: string;
    icon: string;
    color: string;
  }) => Promise<Category>;
  updateCategory: (
    id: string,
    input: { name: string; icon: string; color: string }
  ) => Promise<Category>;
  deleteCategory: (id: string) => Promise<void>;
  saveBudget: (input: {
    year: number;
    month: number;
    amountLimit: number;
    applyAsDefault?: boolean;
  }) => Promise<void>;
  saveCategoryBudgets: (input: {
    year: number;
    month: number;
    items: Array<{
      categoryId: string;
      allocatedAmount: number;
      adjustmentAmount: number;
    }>;
  }) => Promise<void>;
  saveSavingsGoal: (input: {
    year: number;
    month: number;
    targetAmount: number;
    applyAsDefault?: boolean;
  }) => Promise<void>;
  applyMonthlyRollover: (input: {
    fromYear: number;
    fromMonth: number;
    toYear: number;
    toMonth: number;
    items: Array<{
      categoryId: string;
      action: RolloverAction;
      amount: number;
    }>;
  }) => Promise<void>;
  saveFinanceSettings: (input: {
    openingBalance: number;
    initialSavingsBalance: number;
  }) => Promise<void>;
  restoreBackup: (
    payload: BackupPayload,
    mode: "merge" | "replace"
  ) => Promise<RestoreSummary>;
  logout: () => Promise<void>;
}
