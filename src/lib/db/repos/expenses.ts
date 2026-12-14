import crypto from "node:crypto";
import { isSupabaseConfigured } from "@/lib/db/mode";
import { getSqliteDb } from "@/lib/db/sqlite";
import { createSupabaseServerClient } from "@/lib/db/supabase-server";
import type { Expense, PaymentMethod } from "@/lib/types";
import { type DbExpenseRow, mapExpense } from "./mappers";

export async function createExpenseRecord(
  userId: string,
  input: {
    amount: number;
    categoryId: string;
    date: string;
    description: string;
    paymentMethod: PaymentMethod;
  }
): Promise<Expense> {
  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    const { data: cat } = await supabase
      .from("categories")
      .select("id")
      .eq("id", input.categoryId)
      .eq("user_id", userId)
      .single();
    if (!cat) {
      throw new Error("Selected category does not exist.");
    }

    const { data, error } = await supabase
      .from("expenses")
      .insert({
        user_id: userId,
        amount: input.amount,
        category_id: input.categoryId,
        date: input.date,
        description: input.description,
        payment_method: input.paymentMethod,
      })
      .select("*")
      .single();

    if (error || !data) {
      throw new Error(error?.message || "Failed to save expense.");
    }
    return mapExpense(data as DbExpenseRow);
  }

  const db = getSqliteDb();
  const cat = db
    .prepare("SELECT id FROM categories WHERE id = ? AND user_id = ?")
    .get(input.categoryId, userId);
  if (!cat) {
    throw new Error("Selected category does not exist.");
  }

  const id = crypto.randomUUID();
  const now = new Date().toISOString();
  db.prepare(
    `INSERT INTO expenses (id, user_id, amount, category_id, date, description, payment_method, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(
    id,
    userId,
    input.amount,
    input.categoryId,
    input.date,
    input.description,
    input.paymentMethod,
    now,
    now
  );

  return {
    id,
    userId,
    amount: input.amount,
    categoryId: input.categoryId,
    date: input.date,
    description: input.description,
    paymentMethod: input.paymentMethod,
    createdAt: now,
    updatedAt: now,
  };
}

export async function updateExpenseRecord(
  userId: string,
  expenseId: string,
  input: {
    amount: number;
    categoryId: string;
    date: string;
    description: string;
    paymentMethod: PaymentMethod;
  }
): Promise<Expense> {
  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    const { data: cat } = await supabase
      .from("categories")
      .select("id")
      .eq("id", input.categoryId)
      .eq("user_id", userId)
      .single();
    if (!cat) {
      throw new Error("Selected category does not exist.");
    }

    const { data, error } = await supabase
      .from("expenses")
      .update({
        amount: input.amount,
        category_id: input.categoryId,
        date: input.date,
        description: input.description,
        payment_method: input.paymentMethod,
        updated_at: new Date().toISOString(),
      })
      .eq("id", expenseId)
      .eq("user_id", userId)
      .select("*")
      .single();

    if (error || !data) {
      throw new Error(error?.message || "Expense not found or update failed.");
    }
    return mapExpense(data as DbExpenseRow);
  }

  const db = getSqliteDb();
  const cat = db
    .prepare("SELECT id FROM categories WHERE id = ? AND user_id = ?")
    .get(input.categoryId, userId);
  if (!cat) {
    throw new Error("Selected category does not exist.");
  }

  const now = new Date().toISOString();
  const result = db
    .prepare(
      `UPDATE expenses
       SET amount = ?, category_id = ?, date = ?, description = ?, payment_method = ?, updated_at = ?
       WHERE id = ? AND user_id = ?`
    )
    .run(
      input.amount,
      input.categoryId,
      input.date,
      input.description,
      input.paymentMethod,
      now,
      expenseId,
      userId
    );

  if (result.changes === 0) {
    throw new Error("Expense not found.");
  }

  const row = db
    .prepare("SELECT * FROM expenses WHERE id = ? AND user_id = ?")
    .get(expenseId, userId) as unknown as DbExpenseRow;
  return mapExpense(row);
}

export async function deleteExpenseRecord(userId: string, expenseId: string): Promise<void> {
  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    const { error } = await supabase
      .from("expenses")
      .delete()
      .eq("id", expenseId)
      .eq("user_id", userId);
    if (error) throw new Error(error.message);
    return;
  }

  const db = getSqliteDb();
  const res = db
    .prepare("DELETE FROM expenses WHERE id = ? AND user_id = ?")
    .run(expenseId, userId);
  if (res.changes === 0) {
    throw new Error("Expense not found.");
  }
}
