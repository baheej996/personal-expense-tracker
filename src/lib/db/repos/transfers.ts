import crypto from "node:crypto";
import { isSupabaseConfigured } from "@/lib/db/mode";
import { getSqliteDb } from "@/lib/db/sqlite";
import { createSupabaseServerClient } from "@/lib/db/supabase-server";
import type { AccountType, Transfer } from "@/lib/types";
import { type DbTransferRow, mapTransfer } from "./mappers";

export async function createTransferRecord(
  userId: string,
  input: {
    amount: number;
    fromAccount: AccountType;
    toAccount: AccountType;
    date: string;
    description: string;
    rolloverKey?: string | null;
  }
): Promise<Transfer> {
  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase
      .from("transfers")
      .insert({
        user_id: userId,
        amount: input.amount,
        from_account: input.fromAccount,
        to_account: input.toAccount,
        date: input.date,
        description: input.description,
        rollover_key: input.rolloverKey ?? null,
      })
      .select("*")
      .single();

    if (error || !data) {
      throw new Error(error?.message || "Failed to save transfer.");
    }
    return mapTransfer(data as DbTransferRow);
  }

  const db = getSqliteDb();
  const id = crypto.randomUUID();
  const now = new Date().toISOString();
  db.prepare(
    `INSERT INTO transfers (id, user_id, amount, from_account, to_account, date, description, rollover_key, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(
    id,
    userId,
    input.amount,
    input.fromAccount,
    input.toAccount,
    input.date,
    input.description,
    input.rolloverKey ?? null,
    now,
    now
  );

  return {
    id,
    userId,
    amount: input.amount,
    fromAccount: input.fromAccount,
    toAccount: input.toAccount,
    date: input.date,
    description: input.description,
    rolloverKey: input.rolloverKey ?? null,
    createdAt: now,
    updatedAt: now,
  };
}

export async function updateTransferRecord(
  userId: string,
  transferId: string,
  input: {
    amount: number;
    fromAccount: AccountType;
    toAccount: AccountType;
    date: string;
    description: string;
  }
): Promise<Transfer> {
  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase
      .from("transfers")
      .update({
        amount: input.amount,
        from_account: input.fromAccount,
        to_account: input.toAccount,
        date: input.date,
        description: input.description,
        updated_at: new Date().toISOString(),
      })
      .eq("id", transferId)
      .eq("user_id", userId)
      .select("*")
      .single();

    if (error || !data) {
      throw new Error(error?.message || "Transfer record not found.");
    }
    return mapTransfer(data as DbTransferRow);
  }

  const db = getSqliteDb();
  const now = new Date().toISOString();
  const res = db
    .prepare(
      `UPDATE transfers
       SET amount = ?, from_account = ?, to_account = ?, date = ?, description = ?, updated_at = ?
       WHERE id = ? AND user_id = ?`
    )
    .run(
      input.amount,
      input.fromAccount,
      input.toAccount,
      input.date,
      input.description,
      now,
      transferId,
      userId
    );

  if (res.changes === 0) {
    throw new Error("Transfer record not found.");
  }

  const row = db
    .prepare("SELECT * FROM transfers WHERE id = ? AND user_id = ?")
    .get(transferId, userId) as unknown as DbTransferRow;
  return mapTransfer(row);
}

export async function deleteTransferRecord(userId: string, transferId: string): Promise<void> {
  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    const { error } = await supabase
      .from("transfers")
      .delete()
      .eq("id", transferId)
      .eq("user_id", userId);
    if (error) throw new Error(error.message);
    return;
  }

  const db = getSqliteDb();
  const res = db
    .prepare("DELETE FROM transfers WHERE id = ? AND user_id = ?")
    .run(transferId, userId);
  if (res.changes === 0) {
    throw new Error("Transfer record not found.");
  }
}
