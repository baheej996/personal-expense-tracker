import { getStorageMode, isSupabaseConfigured } from "@/lib/db/mode";
import { getSqliteDb, seedDefaultCategoriesSqlite } from "@/lib/db/sqlite";
import { createSupabaseServerClient } from "@/lib/db/supabase-server";
import type { BootstrapData, UserProfile } from "@/lib/types";
import {
  type DbBudgetRow,
  type DbCategoryBudgetRow,
  type DbCategoryRow,
  type DbExpenseRow,
  type DbFinanceSettingsRow,
  type DbIncomeRow,
  type DbLoanRow,
  type DbMonthlyRolloverRow,
  type DbSavingsGoalRow,
  type DbTransferRow,
  ensureSupabaseDefaultCategories,
  isMissingRelationError,
  mapBudget,
  mapCategory,
  mapCategoryBudget,
  mapExpense,
  mapFinanceSettings,
  mapIncome,
  mapLoan,
  mapRollover,
  mapSavingsGoal,
  mapTransfer,
} from "./mappers";

export async function getBootstrapData(user: UserProfile | null): Promise<BootstrapData> {
  const storageMode = getStorageMode();
  if (!user) {
    return {
      user: null,
      categories: [],
      expenses: [],
      budgets: [],
      incomes: [],
      transfers: [],
      loans: [],
      categoryBudgets: [],
      savingsGoals: [],
      rollovers: [],
      financeSettings: null,
      storageMode,
    };
  }

  if (isSupabaseConfigured()) {
    await ensureSupabaseDefaultCategories(user.id);
    const supabase = await createSupabaseServerClient();

    const [
      catRes,
      expRes,
      budRes,
      incRes,
      trRes,
      cbRes,
      sgRes,
      roRes,
      fsRes,
      loanRes,
    ] = await Promise.all([
      supabase
        .from("categories")
        .select("*")
        .eq("user_id", user.id)
        .order("is_default", { ascending: false })
        .order("name", { ascending: true }),
      supabase
        .from("expenses")
        .select("*")
        .eq("user_id", user.id)
        .order("date", { ascending: false })
        .order("created_at", { ascending: false }),
      supabase.from("budgets").select("*").eq("user_id", user.id),
      supabase
        .from("incomes")
        .select("*")
        .eq("user_id", user.id)
        .order("date", { ascending: false })
        .order("created_at", { ascending: false }),
      supabase
        .from("transfers")
        .select("*")
        .eq("user_id", user.id)
        .order("date", { ascending: false })
        .order("created_at", { ascending: false }),
      supabase.from("category_budgets").select("*").eq("user_id", user.id),
      supabase.from("savings_goals").select("*").eq("user_id", user.id),
      supabase.from("monthly_rollovers").select("*").eq("user_id", user.id),
      supabase
        .from("finance_settings")
        .select("*")
        .eq("user_id", user.id)
        .maybeSingle(),
      supabase
        .from("loans")
        .select("*")
        .eq("user_id", user.id)
        .order("date", { ascending: false })
        .order("created_at", { ascending: false }),
    ]);

    const schemaMigrationRequired = [incRes, trRes, cbRes, sgRes, roRes, fsRes, loanRes].some(
      (r) => isMissingRelationError(r.error)
    );

    return {
      user,
      categories: ((catRes.data ?? []) as DbCategoryRow[]).map(mapCategory),
      expenses: ((expRes.data ?? []) as DbExpenseRow[]).map(mapExpense),
      budgets: ((budRes.data ?? []) as DbBudgetRow[]).map(mapBudget),
      incomes: incRes.error ? [] : ((incRes.data ?? []) as DbIncomeRow[]).map(mapIncome),
      transfers: trRes.error ? [] : ((trRes.data ?? []) as DbTransferRow[]).map(mapTransfer),
      loans: loanRes.error ? [] : ((loanRes.data ?? []) as DbLoanRow[]).map(mapLoan),
      categoryBudgets: cbRes.error
        ? []
        : ((cbRes.data ?? []) as DbCategoryBudgetRow[]).map(mapCategoryBudget),
      savingsGoals: sgRes.error
        ? []
        : ((sgRes.data ?? []) as DbSavingsGoalRow[]).map(mapSavingsGoal),
      rollovers: roRes.error
        ? []
        : ((roRes.data ?? []) as DbMonthlyRolloverRow[]).map(mapRollover),
      financeSettings:
        fsRes.error || !fsRes.data
          ? null
          : mapFinanceSettings(fsRes.data as DbFinanceSettingsRow),
      storageMode,
      schemaMigrationRequired,
    };
  }

  const db = getSqliteDb();
  seedDefaultCategoriesSqlite(db, user.id);

  const categories = (
    db
      .prepare(
        "SELECT * FROM categories WHERE user_id = ? ORDER BY is_default DESC, name ASC"
      )
      .all(user.id) as unknown as DbCategoryRow[]
  ).map(mapCategory);

  const expenses = (
    db
      .prepare(
        "SELECT * FROM expenses WHERE user_id = ? ORDER BY date DESC, created_at DESC"
      )
      .all(user.id) as unknown as DbExpenseRow[]
  ).map(mapExpense);

  const budgets = (
    db
      .prepare("SELECT * FROM budgets WHERE user_id = ?")
      .all(user.id) as unknown as DbBudgetRow[]
  ).map(mapBudget);

  const incomes = (
    db
      .prepare(
        "SELECT * FROM incomes WHERE user_id = ? ORDER BY date DESC, created_at DESC"
      )
      .all(user.id) as unknown as DbIncomeRow[]
  ).map(mapIncome);

  const transfers = (
    db
      .prepare(
        "SELECT * FROM transfers WHERE user_id = ? ORDER BY date DESC, created_at DESC"
      )
      .all(user.id) as unknown as DbTransferRow[]
  ).map(mapTransfer);

  const loans = (
    db
      .prepare(
        "SELECT * FROM loans WHERE user_id = ? ORDER BY date DESC, created_at DESC"
      )
      .all(user.id) as unknown as DbLoanRow[]
  ).map(mapLoan);

  const categoryBudgets = (
    db
      .prepare("SELECT * FROM category_budgets WHERE user_id = ?")
      .all(user.id) as unknown as DbCategoryBudgetRow[]
  ).map(mapCategoryBudget);

  const savingsGoals = (
    db
      .prepare("SELECT * FROM savings_goals WHERE user_id = ?")
      .all(user.id) as unknown as DbSavingsGoalRow[]
  ).map(mapSavingsGoal);

  const rollovers = (
    db
      .prepare("SELECT * FROM monthly_rollovers WHERE user_id = ?")
      .all(user.id) as unknown as DbMonthlyRolloverRow[]
  ).map(mapRollover);

  const settingsRow = db
    .prepare("SELECT * FROM finance_settings WHERE user_id = ?")
    .get(user.id) as unknown as DbFinanceSettingsRow | undefined;

  return {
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
    financeSettings: settingsRow ? mapFinanceSettings(settingsRow) : null,
    storageMode,
  };
}
