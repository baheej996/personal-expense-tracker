"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { formatINR } from "@/lib/format";
import type {
  AccountType,
  BackupPayload,
  BootstrapData,
  Budget,
  Category,
  CategoryBudget,
  Expense,
  FinanceSettings,
  Income,
  Loan,
  LoanKind,
  MonthlyRollover,
  RolloverAction,
  SavingsGoal,
  StorageMode,
  TransactionType,
  Transfer,
  UserProfile,
} from "@/lib/types";
import {
  apiApplyMonthlyRollover,
  apiCreateCategory,
  apiCreateExpense,
  apiCreateIncome,
  apiCreateLoan,
  apiCreateTransfer,
  apiDeleteCategory,
  apiDeleteExpense,
  apiDeleteIncome,
  apiDeleteLoan,
  apiDeleteTransfer,
  apiRestoreBackup,
  apiSaveBudget,
  apiSaveCategoryBudgets,
  apiSaveFinanceSettings,
  apiSaveSavingsGoal,
  apiUpdateCategory,
  apiUpdateExpense,
  apiUpdateIncome,
  apiUpdateLoan,
  apiUpdateTransfer,
  sortByDateDesc,
} from "./provider/api";
import {
  resolveOpenModalState,
  runExpenseBudgetAlerts,
} from "./provider/helpers";
import type {
  ExpenseContextValue,
  ExpenseInputPayload,
  IncomeInputPayload,
  LoanInputPayload,
  OpenAddModalOptions,
  ToastItem,
  ToastType,
  TransferInputPayload,
} from "./provider/types";

export type {
  ExpenseInputPayload,
  IncomeInputPayload,
  LoanInputPayload,
  OpenAddModalOptions,
  ToastItem,
  ToastType,
  TransferInputPayload,
} from "./provider/types";

const ExpenseContext = createContext<ExpenseContextValue | null>(null);

export function ExpenseProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [budgets, setBudgets] = useState<Budget[]>([]);
  const [incomes, setIncomes] = useState<Income[]>([]);
  const [transfers, setTransfers] = useState<Transfer[]>([]);
  const [loans, setLoans] = useState<Loan[]>([]);
  const [categoryBudgets, setCategoryBudgets] = useState<CategoryBudget[]>([]);
  const [savingsGoals, setSavingsGoals] = useState<SavingsGoal[]>([]);
  const [rollovers, setRollovers] = useState<MonthlyRollover[]>([]);
  const [financeSettings, setFinanceSettings] = useState<FinanceSettings | null>(null);
  const [storageMode, setStorageMode] = useState<StorageMode>("sqlite");
  const [schemaMigrationRequired, setSchemaMigrationRequired] = useState(false);
  const [loading, setLoading] = useState(true);

  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [modalInitialType, setModalInitialType] = useState<TransactionType>("expense");
  const [editingExpense, setEditingExpense] = useState<Expense | null>(null);
  const [editingIncome, setEditingIncome] = useState<Income | null>(null);
  const [editingTransfer, setEditingTransfer] = useState<Transfer | null>(null);
  const [editingLoan, setEditingLoan] = useState<Loan | null>(null);
  const [modalTransferPreset, setModalTransferPreset] = useState<{
    fromAccount: AccountType;
    toAccount: AccountType;
  } | null>(null);
  const [modalLoanPreset, setModalLoanPreset] = useState<{
    kind: LoanKind;
    person?: string;
    amount?: number;
  } | null>(null);
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback(
    (type: ToastType, message: string) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev.slice(-3), { id, type, message }]);
      setTimeout(() => dismissToast(id), 4500);
    },
    [dismissToast]
  );

  const applyBootstrap = useCallback((data: BootstrapData) => {
    setUser(data.user);
    setCategories(data.categories ?? []);
    setExpenses(data.expenses ?? []);
    setBudgets(data.budgets ?? []);
    setIncomes(data.incomes ?? []);
    setTransfers(data.transfers ?? []);
    setLoans(data.loans ?? []);
    setCategoryBudgets(data.categoryBudgets ?? []);
    setSavingsGoals(data.savingsGoals ?? []);
    setRollovers(data.rollovers ?? []);
    setFinanceSettings(data.financeSettings ?? null);
    setStorageMode(data.storageMode);
    setSchemaMigrationRequired(Boolean(data.schemaMigrationRequired));
  }, []);

  const refreshData = useCallback(async () => {
    try {
      const res = await fetch("/api/bootstrap", { cache: "no-store" });
      if (!res.ok) throw new Error("Failed to load account data.");
      applyBootstrap((await res.json()) as BootstrapData);
    } catch (err) {
      showToast("error", err instanceof Error ? err.message : "Unable to load finance data.");
    } finally {
      setLoading(false);
    }
  }, [applyBootstrap, showToast]);

  useEffect(() => {
    let active = true;
    fetch("/api/bootstrap", { cache: "no-store" })
      .then(async (res) => {
        if (!res.ok) throw new Error("Failed to load account data.");
        return (await res.json()) as BootstrapData;
      })
      .then((data) => {
        if (active) applyBootstrap(data);
      })
      .catch((err) => {
        if (active) {
          showToast("error", err instanceof Error ? err.message : "Unable to load finance data.");
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [applyBootstrap, showToast]);

  const categoryMap = useMemo(() => new Map(categories.map((c) => [c.id, c])), [categories]);

  const getBudgetForMonth = useCallback(
    (year: number, month: number) => {
      const specific = budgets.find((b) => b.year === year && b.month === month);
      if (specific) {
        return { limit: specific.amountLimit > 0 ? specific.amountLimit : null, isCustomForMonth: true };
      }
      const fallback = budgets.find((b) => b.year === 0 && b.month === 0);
      if (fallback && fallback.amountLimit > 0) {
        return { limit: fallback.amountLimit, isCustomForMonth: false };
      }
      return { limit: null, isCustomForMonth: false };
    },
    [budgets]
  );

  const openAddModal = useCallback((target: Expense | OpenAddModalOptions | null = null) => {
    const resolved = resolveOpenModalState(target);
    setModalInitialType(resolved.initialType);
    setEditingExpense(resolved.expense);
    setEditingIncome(resolved.income);
    setEditingTransfer(resolved.transfer);
    setEditingLoan(resolved.loan);
    setModalTransferPreset(resolved.transferPreset);
    setModalLoanPreset(resolved.loanPreset ?? null);
    setIsAddModalOpen(true);
  }, []);

  const closeAddModal = useCallback(() => {
    setIsAddModalOpen(false);
    setEditingExpense(null);
    setEditingIncome(null);
    setEditingTransfer(null);
    setEditingLoan(null);
    setModalTransferPreset(null);
    setModalLoanPreset(null);
  }, []);

  const addExpense = useCallback(
    async (payload: ExpenseInputPayload) => {
      const created = await apiCreateExpense(payload);
      const nextExpenses = sortByDateDesc([created, ...expenses]);
      setExpenses(nextExpenses);
      showToast("success", `Recorded ${formatINR(created.amount)} expense.`);
      runExpenseBudgetAlerts({
        updatedExpenses: nextExpenses,
        affectedDate: created.date,
        categoryId: created.categoryId,
        categoryBudgets,
        categoryMap,
        getBudgetForMonth,
        showToast,
      });
      return created;
    },
    [categoryBudgets, categoryMap, expenses, getBudgetForMonth, showToast]
  );

  const updateExpense = useCallback(
    async (id: string, payload: ExpenseInputPayload) => {
      const updated = await apiUpdateExpense(id, payload);
      const nextExpenses = sortByDateDesc(expenses.map((e) => (e.id === id ? updated : e)));
      setExpenses(nextExpenses);
      showToast("success", "Expense updated.");
      runExpenseBudgetAlerts({
        updatedExpenses: nextExpenses,
        affectedDate: updated.date,
        categoryId: updated.categoryId,
        categoryBudgets,
        categoryMap,
        getBudgetForMonth,
        showToast,
      });
      return updated;
    },
    [categoryBudgets, categoryMap, expenses, getBudgetForMonth, showToast]
  );

  const deleteExpense = useCallback(
    async (id: string) => {
      await apiDeleteExpense(id);
      setExpenses((prev) => prev.filter((e) => e.id !== id));
      showToast("success", "Expense deleted.");
    },
    [showToast]
  );

  const addIncome = useCallback(
    async (payload: IncomeInputPayload) => {
      const created = await apiCreateIncome(payload);
      setIncomes((prev) => sortByDateDesc([created, ...prev]));
      showToast("success", `Added ${formatINR(created.amount)} income (${created.source}).`);
      return created;
    },
    [showToast]
  );

  const updateIncome = useCallback(
    async (id: string, payload: IncomeInputPayload) => {
      const updated = await apiUpdateIncome(id, payload);
      setIncomes((prev) => sortByDateDesc(prev.map((i) => (i.id === id ? updated : i))));
      showToast("success", "Income updated.");
      return updated;
    },
    [showToast]
  );

  const deleteIncome = useCallback(
    async (id: string) => {
      await apiDeleteIncome(id);
      setIncomes((prev) => prev.filter((i) => i.id !== id));
      showToast("success", "Income deleted.");
    },
    [showToast]
  );

  const addTransfer = useCallback(
    async (payload: TransferInputPayload) => {
      const created = await apiCreateTransfer(payload);
      setTransfers((prev) => sortByDateDesc([created, ...prev]));
      showToast("success", `Recorded ${formatINR(created.amount)} transfer.`);
      return created;
    },
    [showToast]
  );

  const updateTransfer = useCallback(
    async (id: string, payload: TransferInputPayload) => {
      const updated = await apiUpdateTransfer(id, payload);
      setTransfers((prev) => sortByDateDesc(prev.map((t) => (t.id === id ? updated : t))));
      showToast("success", "Transfer updated.");
      return updated;
    },
    [showToast]
  );

  const deleteTransfer = useCallback(
    async (id: string) => {
      await apiDeleteTransfer(id);
      setTransfers((prev) => prev.filter((t) => t.id !== id));
      showToast("success", "Transfer deleted.");
    },
    [showToast]
  );

  const addLoan = useCallback(
    async (payload: LoanInputPayload) => {
      const created = await apiCreateLoan(payload);
      setLoans((prev) => sortByDateDesc([created, ...prev]));
      const verb =
        created.kind === "lent"
          ? `Recorded ${formatINR(created.amount)} lent to ${created.person}.`
          : created.kind === "repaid_to_me"
            ? `Recorded ${formatINR(created.amount)} repaid by ${created.person}.`
            : created.kind === "borrowed"
              ? `Recorded ${formatINR(created.amount)} borrowed from ${created.person}.`
              : `Recorded ${formatINR(created.amount)} repaid to ${created.person}.`;
      showToast("success", verb);
      return created;
    },
    [showToast]
  );

  const updateLoan = useCallback(
    async (id: string, payload: LoanInputPayload) => {
      const updated = await apiUpdateLoan(id, payload);
      setLoans((prev) => sortByDateDesc(prev.map((l) => (l.id === id ? updated : l))));
      showToast("success", "Loan entry updated.");
      return updated;
    },
    [showToast]
  );

  const deleteLoan = useCallback(
    async (id: string) => {
      await apiDeleteLoan(id);
      setLoans((prev) => prev.filter((l) => l.id !== id));
      showToast("success", "Loan entry deleted.");
    },
    [showToast]
  );

  const addCategory = useCallback(
    async (input: { name: string; icon: string; color: string }) => {
      const cat = await apiCreateCategory(input);
      setCategories((prev) => [...prev, cat]);
      showToast("success", `Category "${cat.name}" created.`);
      return cat;
    },
    [showToast]
  );

  const updateCategory = useCallback(
    async (id: string, input: { name: string; icon: string; color: string }) => {
      const cat = await apiUpdateCategory(id, input);
      setCategories((prev) => prev.map((c) => (c.id === id ? cat : c)));
      showToast("success", `Category "${cat.name}" updated.`);
      return cat;
    },
    [showToast]
  );

  const deleteCategory = useCallback(
    async (id: string) => {
      const json = await apiDeleteCategory(id);
      setCategories((prev) => prev.filter((c) => c.id !== id));
      if (json.reassignedToId) {
        setExpenses((prev) =>
          prev.map((e) => (e.categoryId === id ? { ...e, categoryId: json.reassignedToId! } : e))
        );
      }
      showToast("success", "Category deleted.");
    },
    [showToast]
  );

  const saveBudget = useCallback(
    async (input: { year: number; month: number; amountLimit: number; applyAsDefault?: boolean }) => {
      const nextBudgets = await apiSaveBudget(input);
      setBudgets(nextBudgets);
      showToast(
        "success",
        input.amountLimit > 0
          ? `Overall monthly cap set to ${formatINR(input.amountLimit)}.`
          : "Overall monthly cap cleared."
      );
    },
    [showToast]
  );

  const saveCategoryBudgets = useCallback(
    async (input: {
      year: number;
      month: number;
      items: Array<{ categoryId: string; allocatedAmount: number; adjustmentAmount: number }>;
    }) => {
      const nextCb = await apiSaveCategoryBudgets(input);
      setCategoryBudgets(nextCb);
      showToast("success", "Category budget allocations saved.");
    },
    [showToast]
  );

  const saveSavingsGoal = useCallback(
    async (input: { year: number; month: number; targetAmount: number; applyAsDefault?: boolean }) => {
      const nextGoals = await apiSaveSavingsGoal(input);
      setSavingsGoals(nextGoals);
      showToast(
        "success",
        input.targetAmount > 0
          ? `Monthly savings target set to ${formatINR(input.targetAmount)}.`
          : "Savings target cleared."
      );
    },
    [showToast]
  );

  const applyMonthlyRollover = useCallback(
    async (input: {
      fromYear: number;
      fromMonth: number;
      toYear: number;
      toMonth: number;
      items: Array<{ categoryId: string; action: RolloverAction; amount: number }>;
    }) => {
      const json = await apiApplyMonthlyRollover(input);
      setRollovers(json.rollovers!);
      if (json.categoryBudgets) setCategoryBudgets(json.categoryBudgets);
      if (json.transfers) setTransfers(json.transfers);
      showToast("success", "Monthly rollover applied successfully.");
    },
    [showToast]
  );

  const saveFinanceSettings = useCallback(
    async (input: { openingBalance: number; initialSavingsBalance: number }) => {
      const nextSettings = await apiSaveFinanceSettings(input);
      setFinanceSettings(nextSettings);
      showToast("success", "Opening balance settings saved.");
    },
    [showToast]
  );

  const restoreBackup = useCallback(
    async (payload: BackupPayload, mode: "merge" | "replace") => {
      const summary = await apiRestoreBackup(payload, mode);
      await refreshData();
      showToast(
        "success",
        `Restored ${summary.importedExpenses} expenses, ${summary.importedIncomes} incomes, and ${summary.importedTransfers} transfers.`
      );
      return summary;
    },
    [refreshData, showToast]
  );

  const logout = useCallback(async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    setUser(null);
    setCategories([]);
    setExpenses([]);
    setBudgets([]);
    setIncomes([]);
    setTransfers([]);
    setLoans([]);
    setCategoryBudgets([]);
    setSavingsGoals([]);
    setRollovers([]);
    setFinanceSettings(null);
    showToast("info", "Signed out.");
  }, [showToast]);

  const value: ExpenseContextValue = {
    user,
    categories,
    expenses,
    budgets,
    incomes,
    transfers,
    loans,
    categoryBudgets,
    savingsGoals,
    rollovers,
    financeSettings,
    storageMode,
    schemaMigrationRequired,
    loading,
    isAddModalOpen,
    modalInitialType,
    editingExpense,
    editingIncome,
    editingTransfer,
    editingLoan,
    modalTransferPreset,
    modalLoanPreset,
    toasts,
    categoryMap,
    openAddModal,
    closeAddModal,
    showToast,
    dismissToast,
    refreshData,
    getBudgetForMonth,
    addExpense,
    updateExpense,
    deleteExpense,
    addIncome,
    updateIncome,
    deleteIncome,
    addTransfer,
    updateTransfer,
    deleteTransfer,
    addLoan,
    updateLoan,
    deleteLoan,
    addCategory,
    updateCategory,
    deleteCategory,
    saveBudget,
    saveCategoryBudgets,
    saveSavingsGoal,
    applyMonthlyRollover,
    saveFinanceSettings,
    restoreBackup,
    logout,
  };

  return <ExpenseContext.Provider value={value}>{children}</ExpenseContext.Provider>;
}

export function useExpenses() {
  const ctx = useContext(ExpenseContext);
  if (!ctx) throw new Error("useExpenses must be used within ExpenseProvider");
  return ctx;
}
