import crypto from "node:crypto";
import { isSupabaseConfigured } from "@/lib/db/mode";
import { getSqliteDb } from "@/lib/db/sqlite";
import { createSupabaseServerClient } from "@/lib/db/supabase-server";
import type { Budget, CategoryBudget, SavingsGoal } from "@/lib/types";
import {
  type DbBudgetRow,
  type DbCategoryBudgetRow,
  type DbSavingsGoalRow,
  mapBudget,
  mapCategoryBudget,
  mapSavingsGoal,
} from "./mappers";

export async function upsertBudgetRecord(
  userId: string,
  input: {
    year: number;
    month: number;
    amountLimit: number;
    applyAsDefault?: boolean;
  }
): Promise<Budget[]> {
  const now = new Date().toISOString();

  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    const rows = [
      {
        user_id: userId,
        year: input.year,
        month: input.month,
        amount_limit: input.amountLimit,
        updated_at: now,
      },
    ];
    if (input.applyAsDefault && (input.year !== 0 || input.month !== 0)) {
      rows.push({
        user_id: userId,
        year: 0,
        month: 0,
        amount_limit: input.amountLimit,
        updated_at: now,
      });
    }

    const { error } = await supabase
      .from("budgets")
      .upsert(rows, { onConflict: "user_id,year,month" });

    if (error) throw new Error(error.message);

    const { data } = await supabase
      .from("budgets")
      .select("*")
      .eq("user_id", userId);
    return ((data ?? []) as DbBudgetRow[]).map(mapBudget);
  }

  const db = getSqliteDb();
  const stmt = db.prepare(`
    INSERT INTO budgets (id, user_id, year, month, amount_limit, updated_at)
    VALUES (?, ?, ?, ?, ?, ?)
    ON CONFLICT(user_id, year, month) DO UPDATE SET
      amount_limit = excluded.amount_limit,
      updated_at = excluded.updated_at
  `);

  stmt.run(crypto.randomUUID(), userId, input.year, input.month, input.amountLimit, now);

  if (input.applyAsDefault && (input.year !== 0 || input.month !== 0)) {
    stmt.run(crypto.randomUUID(), userId, 0, 0, input.amountLimit, now);
  }

  return (
    db
      .prepare("SELECT * FROM budgets WHERE user_id = ?")
      .all(userId) as unknown as DbBudgetRow[]
  ).map(mapBudget);
}

export async function upsertCategoryBudgetsRecord(
  userId: string,
  input: {
    year: number;
    month: number;
    items: Array<{
      categoryId: string;
      allocatedAmount: number;
      adjustmentAmount: number;
    }>;
  }
): Promise<CategoryBudget[]> {
  const now = new Date().toISOString();

  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    const { data: existingRows } = await supabase
      .from("category_budgets")
      .select("*")
      .eq("user_id", userId)
      .eq("year", input.year)
      .eq("month", input.month);

    const rolloverMap = new Map(
      ((existingRows ?? []) as DbCategoryBudgetRow[]).map((r) => [
        r.category_id,
        Number(r.rollover_amount),
      ])
    );

    const rows = input.items.map((item) => ({
      user_id: userId,
      category_id: item.categoryId,
      year: input.year,
      month: input.month,
      allocated_amount: item.allocatedAmount,
      rollover_amount: rolloverMap.get(item.categoryId) ?? 0,
      adjustment_amount: item.adjustmentAmount,
      updated_at: now,
    }));

    const { error } = await supabase
      .from("category_budgets")
      .upsert(rows, { onConflict: "user_id,category_id,year,month" });

    if (error) throw new Error(error.message);

    const { data } = await supabase
      .from("category_budgets")
      .select("*")
      .eq("user_id", userId);
    return ((data ?? []) as DbCategoryBudgetRow[]).map(mapCategoryBudget);
  }

  const db = getSqliteDb();
  const stmt = db.prepare(`
    INSERT INTO category_budgets (
      id, user_id, category_id, year, month, allocated_amount, rollover_amount, adjustment_amount, updated_at
    )
    VALUES (?, ?, ?, ?, ?, ?, 0, ?, ?)
    ON CONFLICT(user_id, category_id, year, month) DO UPDATE SET
      allocated_amount = excluded.allocated_amount,
      adjustment_amount = excluded.adjustment_amount,
      updated_at = excluded.updated_at
  `);

  for (const item of input.items) {
    stmt.run(
      crypto.randomUUID(),
      userId,
      item.categoryId,
      input.year,
      input.month,
      item.allocatedAmount,
      item.adjustmentAmount,
      now
    );
  }

  return (
    db
      .prepare("SELECT * FROM category_budgets WHERE user_id = ?")
      .all(userId) as unknown as DbCategoryBudgetRow[]
  ).map(mapCategoryBudget);
}

// ============================================================================
// Savings Goals
// ============================================================================

export async function upsertSavingsGoalRecord(
  userId: string,
  input: {
    year: number;
    month: number;
    targetAmount: number;
    applyAsDefault?: boolean;
  }
): Promise<SavingsGoal[]> {
  const now = new Date().toISOString();

  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    const rows = [
      {
        user_id: userId,
        year: input.year,
        month: input.month,
        target_amount: input.targetAmount,
        updated_at: now,
      },
    ];
    if (input.applyAsDefault && (input.year !== 0 || input.month !== 0)) {
      rows.push({
        user_id: userId,
        year: 0,
        month: 0,
        target_amount: input.targetAmount,
        updated_at: now,
      });
    }

    const { error } = await supabase
      .from("savings_goals")
      .upsert(rows, { onConflict: "user_id,year,month" });

    if (error) throw new Error(error.message);

    const { data } = await supabase
      .from("savings_goals")
      .select("*")
      .eq("user_id", userId);
    return ((data ?? []) as DbSavingsGoalRow[]).map(mapSavingsGoal);
  }

  const db = getSqliteDb();
  const stmt = db.prepare(`
    INSERT INTO savings_goals (id, user_id, year, month, target_amount, updated_at)
    VALUES (?, ?, ?, ?, ?, ?)
    ON CONFLICT(user_id, year, month) DO UPDATE SET
      target_amount = excluded.target_amount,
      updated_at = excluded.updated_at
  `);

  stmt.run(crypto.randomUUID(), userId, input.year, input.month, input.targetAmount, now);
  if (input.applyAsDefault && (input.year !== 0 || input.month !== 0)) {
    stmt.run(crypto.randomUUID(), userId, 0, 0, input.targetAmount, now);
  }

  return (
    db
      .prepare("SELECT * FROM savings_goals WHERE user_id = ?")
      .all(userId) as unknown as DbSavingsGoalRow[]
  ).map(mapSavingsGoal);
}
