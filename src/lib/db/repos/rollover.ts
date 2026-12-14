import crypto from "node:crypto";
import { MONTH_SHORT_NAMES } from "@/lib/constants";
import { isSupabaseConfigured } from "@/lib/db/mode";
import { getSqliteDb } from "@/lib/db/sqlite";
import { createSupabaseServerClient } from "@/lib/db/supabase-server";
import type { CategoryBudget, MonthlyRollover, RolloverAction, Transfer } from "@/lib/types";
import {
  type DbCategoryBudgetRow,
  type DbMonthlyRolloverRow,
  type DbTransferRow,
  mapCategoryBudget,
  mapRollover,
  mapTransfer,
} from "./mappers";

export async function applyMonthlyRolloverRecord(
  userId: string,
  input: {
    fromYear: number;
    fromMonth: number;
    toYear: number;
    toMonth: number;
    items: Array<{
      categoryId: string;
      action: RolloverAction;
      amount: number;
    }>;
  }
): Promise<{
  rollovers: MonthlyRollover[];
  categoryBudgets: CategoryBudget[];
  transfers: Transfer[];
}> {
  const now = new Date().toISOString();
  const rolloverKey = `rollover-${input.fromYear}-${String(input.fromMonth).padStart(2, "0")}`;
  const transferDate = `${input.toYear}-${String(input.toMonth).padStart(2, "0")}-01`;
  const totalToSavings = input.items
    .filter((i) => i.action === "to_savings" && i.amount > 0)
    .reduce((sum, i) => sum + i.amount, 0);

  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();

    // 1. Replace any previous savings transfer created by this source month's rollover
    await supabase
      .from("transfers")
      .delete()
      .eq("user_id", userId)
      .eq("rollover_key", rolloverKey);

    let savingsTransferId: string | null = null;
    if (totalToSavings > 0) {
      const { data: trData, error: trErr } = await supabase
        .from("transfers")
        .insert({
          user_id: userId,
          amount: Math.round(totalToSavings * 100) / 100,
          from_account: "main",
          to_account: "savings",
          date: transferDate,
          description: `Budget rollover to savings (${MONTH_SHORT_NAMES[input.fromMonth - 1]} ${input.fromYear})`,
          rollover_key: rolloverKey,
        })
        .select("*")
        .single();
      if (trErr) throw new Error(trErr.message);
      savingsTransferId = trData?.id ?? null;
    }

    // 2. Upsert monthly_rollovers
    const rolloverRows = input.items.map((item) => ({
      user_id: userId,
      from_year: input.fromYear,
      from_month: input.fromMonth,
      to_year: input.toYear,
      to_month: input.toMonth,
      category_id: item.categoryId,
      action: item.action,
      amount: item.action === "skip" ? 0 : item.amount,
      transfer_id: item.action === "to_savings" ? savingsTransferId : null,
      created_at: now,
    }));

    const { error: roErr } = await supabase
      .from("monthly_rollovers")
      .upsert(rolloverRows, {
        onConflict: "user_id,from_year,from_month,category_id",
      });
    if (roErr) throw new Error(roErr.message);

    // 3. Recompute target month category_budgets.rollover_amount from all carry_forward rollovers targeting (toYear, toMonth)
    const { data: allTargetRollovers } = await supabase
      .from("monthly_rollovers")
      .select("*")
      .eq("user_id", userId)
      .eq("to_year", input.toYear)
      .eq("to_month", input.toMonth);

    const carryTotals = new Map<string, number>();
    for (const r of (allTargetRollovers ?? []) as DbMonthlyRolloverRow[]) {
      if (r.action === "carry_forward") {
        carryTotals.set(
          r.category_id,
          (carryTotals.get(r.category_id) ?? 0) + Number(r.amount)
        );
      }
    }

    const { data: existingTargetBudgets } = await supabase
      .from("category_budgets")
      .select("*")
      .eq("user_id", userId)
      .eq("year", input.toYear)
      .eq("month", input.toMonth);

    const existingMap = new Map(
      ((existingTargetBudgets ?? []) as DbCategoryBudgetRow[]).map((cb) => [
        cb.category_id,
        cb,
      ])
    );

    const affectedCatIds = new Set<string>([
      ...input.items.map((i) => i.categoryId),
      ...Array.from(existingMap.keys()),
    ]);

    const cbUpserts = Array.from(affectedCatIds).map((catId) => {
      const existing = existingMap.get(catId);
      return {
        user_id: userId,
        category_id: catId,
        year: input.toYear,
        month: input.toMonth,
        allocated_amount: existing ? Number(existing.allocated_amount) : 0,
        rollover_amount: Math.round((carryTotals.get(catId) ?? 0) * 100) / 100,
        adjustment_amount: existing ? Number(existing.adjustment_amount) : 0,
        updated_at: now,
      };
    });

    if (cbUpserts.length > 0) {
      const { error: cbErr } = await supabase
        .from("category_budgets")
        .upsert(cbUpserts, { onConflict: "user_id,category_id,year,month" });
      if (cbErr) throw new Error(cbErr.message);
    }

    const [roRes, cbRes, trRes] = await Promise.all([
      supabase.from("monthly_rollovers").select("*").eq("user_id", userId),
      supabase.from("category_budgets").select("*").eq("user_id", userId),
      supabase
        .from("transfers")
        .select("*")
        .eq("user_id", userId)
        .order("date", { ascending: false })
        .order("created_at", { ascending: false }),
    ]);

    return {
      rollovers: ((roRes.data ?? []) as DbMonthlyRolloverRow[]).map(mapRollover),
      categoryBudgets: ((cbRes.data ?? []) as DbCategoryBudgetRow[]).map(mapCategoryBudget),
      transfers: ((trRes.data ?? []) as DbTransferRow[]).map(mapTransfer),
    };
  }

  // SQLite implementation
  const db = getSqliteDb();

  db.prepare("DELETE FROM transfers WHERE user_id = ? AND rollover_key = ?").run(
    userId,
    rolloverKey
  );

  let savingsTransferId: string | null = null;
  if (totalToSavings > 0) {
    savingsTransferId = crypto.randomUUID();
    db.prepare(
      `INSERT INTO transfers (id, user_id, amount, from_account, to_account, date, description, rollover_key, created_at, updated_at)
       VALUES (?, ?, ?, 'main', 'savings', ?, ?, ?, ?, ?)`
    ).run(
      savingsTransferId,
      userId,
      Math.round(totalToSavings * 100) / 100,
      transferDate,
      `Budget rollover to savings (${MONTH_SHORT_NAMES[input.fromMonth - 1]} ${input.fromYear})`,
      rolloverKey,
      now,
      now
    );
  }

  const upsertRollover = db.prepare(`
    INSERT INTO monthly_rollovers (
      id, user_id, from_year, from_month, to_year, to_month, category_id, action, amount, transfer_id, created_at
    )
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(user_id, from_year, from_month, category_id) DO UPDATE SET
      to_year = excluded.to_year,
      to_month = excluded.to_month,
      action = excluded.action,
      amount = excluded.amount,
      transfer_id = excluded.transfer_id,
      created_at = excluded.created_at
  `);

  for (const item of input.items) {
    upsertRollover.run(
      crypto.randomUUID(),
      userId,
      input.fromYear,
      input.fromMonth,
      input.toYear,
      input.toMonth,
      item.categoryId,
      item.action,
      item.action === "skip" ? 0 : item.amount,
      item.action === "to_savings" ? savingsTransferId : null,
      now
    );
  }

  const targetRollovers = db
    .prepare(
      "SELECT * FROM monthly_rollovers WHERE user_id = ? AND to_year = ? AND to_month = ?"
    )
    .all(userId, input.toYear, input.toMonth) as unknown as DbMonthlyRolloverRow[];

  const carryTotals = new Map<string, number>();
  for (const r of targetRollovers) {
    if (r.action === "carry_forward") {
      carryTotals.set(
        r.category_id,
        (carryTotals.get(r.category_id) ?? 0) + Number(r.amount)
      );
    }
  }

  const existingTargetBudgets = db
    .prepare(
      "SELECT * FROM category_budgets WHERE user_id = ? AND year = ? AND month = ?"
    )
    .all(userId, input.toYear, input.toMonth) as unknown as DbCategoryBudgetRow[];

  const existingCatIds = existingTargetBudgets.map((b) => b.category_id);
  const affectedCatIds = new Set<string>([
    ...input.items.map((i) => i.categoryId),
    ...existingCatIds,
  ]);

  const upsertCbRollover = db.prepare(`
    INSERT INTO category_budgets (
      id, user_id, category_id, year, month, allocated_amount, rollover_amount, adjustment_amount, updated_at
    )
    VALUES (?, ?, ?, ?, ?, 0, ?, 0, ?)
    ON CONFLICT(user_id, category_id, year, month) DO UPDATE SET
      rollover_amount = excluded.rollover_amount,
      updated_at = excluded.updated_at
  `);

  for (const catId of affectedCatIds) {
    const carryAmt = Math.round((carryTotals.get(catId) ?? 0) * 100) / 100;
    upsertCbRollover.run(
      crypto.randomUUID(),
      userId,
      catId,
      input.toYear,
      input.toMonth,
      carryAmt,
      now
    );
  }

  return {
    rollovers: (
      db
        .prepare("SELECT * FROM monthly_rollovers WHERE user_id = ?")
        .all(userId) as unknown as DbMonthlyRolloverRow[]
    ).map(mapRollover),
    categoryBudgets: (
      db
        .prepare("SELECT * FROM category_budgets WHERE user_id = ?")
        .all(userId) as unknown as DbCategoryBudgetRow[]
    ).map(mapCategoryBudget),
    transfers: (
      db
        .prepare(
          "SELECT * FROM transfers WHERE user_id = ? ORDER BY date DESC, created_at DESC"
        )
        .all(userId) as unknown as DbTransferRow[]
    ).map(mapTransfer),
  };
}
