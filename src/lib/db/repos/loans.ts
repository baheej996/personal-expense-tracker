import crypto from "node:crypto";
import { isSupabaseConfigured } from "@/lib/db/mode";
import { getSqliteDb } from "@/lib/db/sqlite";
import { createSupabaseServerClient } from "@/lib/db/supabase-server";
import type { Loan, LoanKind } from "@/lib/types";
import { type DbLoanRow, mapLoan } from "./mappers";

export interface LoanInput {
  amount: number;
  kind: LoanKind;
  person: string;
  date: string;
  description: string;
}

export async function createLoanRecord(userId: string, input: LoanInput): Promise<Loan> {
  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase
      .from("loans")
      .insert({
        user_id: userId,
        amount: input.amount,
        kind: input.kind,
        person: input.person,
        date: input.date,
        description: input.description,
      })
      .select("*")
      .single();

    if (error || !data) {
      throw new Error(error?.message || "Failed to save debt record.");
    }
    return mapLoan(data as DbLoanRow);
  }

  const db = getSqliteDb();
  const id = crypto.randomUUID();
  const now = new Date().toISOString();
  db.prepare(
    `INSERT INTO loans (id, user_id, amount, kind, person, date, description, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(id, userId, input.amount, input.kind, input.person, input.date, input.description, now, now);

  return {
    id,
    userId,
    amount: input.amount,
    kind: input.kind,
    person: input.person,
    date: input.date,
    description: input.description,
    createdAt: now,
    updatedAt: now,
  };
}

export async function updateLoanRecord(
  userId: string,
  loanId: string,
  input: LoanInput
): Promise<Loan> {
  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase
      .from("loans")
      .update({
        amount: input.amount,
        kind: input.kind,
        person: input.person,
        date: input.date,
        description: input.description,
        updated_at: new Date().toISOString(),
      })
      .eq("id", loanId)
      .eq("user_id", userId)
      .select("*")
      .single();

    if (error || !data) {
      throw new Error(error?.message || "Debt record not found.");
    }
    return mapLoan(data as DbLoanRow);
  }

  const db = getSqliteDb();
  const now = new Date().toISOString();
  const res = db
    .prepare(
      `UPDATE loans
       SET amount = ?, kind = ?, person = ?, date = ?, description = ?, updated_at = ?
       WHERE id = ? AND user_id = ?`
    )
    .run(
      input.amount,
      input.kind,
      input.person,
      input.date,
      input.description,
      now,
      loanId,
      userId
    );

  if (res.changes === 0) {
    throw new Error("Debt record not found.");
  }

  const row = db
    .prepare("SELECT * FROM loans WHERE id = ? AND user_id = ?")
    .get(loanId, userId) as unknown as DbLoanRow;
  return mapLoan(row);
}

export async function deleteLoanRecord(userId: string, loanId: string): Promise<void> {
  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    const { error } = await supabase
      .from("loans")
      .delete()
      .eq("id", loanId)
      .eq("user_id", userId);
    if (error) throw new Error(error.message);
    return;
  }

  const db = getSqliteDb();
  const res = db.prepare("DELETE FROM loans WHERE id = ? AND user_id = ?").run(loanId, userId);
  if (res.changes === 0) {
    throw new Error("Debt record not found.");
  }
}
