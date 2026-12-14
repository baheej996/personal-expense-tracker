import crypto from "node:crypto";
import { isSupabaseConfigured } from "@/lib/db/mode";
import { getSqliteDb } from "@/lib/db/sqlite";
import { createSupabaseServerClient } from "@/lib/db/supabase-server";
import type { Income, IncomeSource } from "@/lib/types";
import { type DbIncomeRow, mapIncome } from "./mappers";

export async function createIncomeRecord(
  userId: string,
  input: {
    amount: number;
    source: IncomeSource;
    date: string;
    description: string;
  }
): Promise<Income> {
  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase
      .from("incomes")
      .insert({
        user_id: userId,
        amount: input.amount,
        source: input.source,
        date: input.date,
        description: input.description,
      })
      .select("*")
      .single();

    if (error || !data) {
      throw new Error(error?.message || "Failed to save income.");
    }
    return mapIncome(data as DbIncomeRow);
  }

  const db = getSqliteDb();
  const id = crypto.randomUUID();
  const now = new Date().toISOString();
  db.prepare(
    `INSERT INTO incomes (id, user_id, amount, source, date, description, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(id, userId, input.amount, input.source, input.date, input.description, now, now);

  return {
    id,
    userId,
    amount: input.amount,
    source: input.source,
    date: input.date,
    description: input.description,
    createdAt: now,
    updatedAt: now,
  };
}

export async function updateIncomeRecord(
  userId: string,
  incomeId: string,
  input: {
    amount: number;
    source: IncomeSource;
    date: string;
    description: string;
  }
): Promise<Income> {
  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase
      .from("incomes")
      .update({
        amount: input.amount,
        source: input.source,
        date: input.date,
        description: input.description,
        updated_at: new Date().toISOString(),
      })
      .eq("id", incomeId)
      .eq("user_id", userId)
      .select("*")
      .single();

    if (error || !data) {
      throw new Error(error?.message || "Income record not found.");
    }
    return mapIncome(data as DbIncomeRow);
  }

  const db = getSqliteDb();
  const now = new Date().toISOString();
  const res = db
    .prepare(
      `UPDATE incomes
       SET amount = ?, source = ?, date = ?, description = ?, updated_at = ?
       WHERE id = ? AND user_id = ?`
    )
    .run(input.amount, input.source, input.date, input.description, now, incomeId, userId);

  if (res.changes === 0) {
    throw new Error("Income record not found.");
  }

  const row = db
    .prepare("SELECT * FROM incomes WHERE id = ? AND user_id = ?")
    .get(incomeId, userId) as unknown as DbIncomeRow;
  return mapIncome(row);
}

export async function deleteIncomeRecord(userId: string, incomeId: string): Promise<void> {
  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    const { error } = await supabase
      .from("incomes")
      .delete()
      .eq("id", incomeId)
      .eq("user_id", userId);
    if (error) throw new Error(error.message);
    return;
  }

  const db = getSqliteDb();
  const res = db
    .prepare("DELETE FROM incomes WHERE id = ? AND user_id = ?")
    .run(incomeId, userId);
  if (res.changes === 0) {
    throw new Error("Income record not found.");
  }
}
