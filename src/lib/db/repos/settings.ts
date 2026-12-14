import { isSupabaseConfigured } from "@/lib/db/mode";
import { getSqliteDb } from "@/lib/db/sqlite";
import { createSupabaseServerClient } from "@/lib/db/supabase-server";
import type { FinanceSettings } from "@/lib/types";
import { type DbFinanceSettingsRow, mapFinanceSettings } from "./mappers";

export async function upsertFinanceSettingsRecord(
  userId: string,
  input: {
    openingBalance: number;
    initialSavingsBalance: number;
  }
): Promise<FinanceSettings> {
  const now = new Date().toISOString();

  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase
      .from("finance_settings")
      .upsert(
        {
          user_id: userId,
          opening_balance: input.openingBalance,
          initial_savings_balance: input.initialSavingsBalance,
          updated_at: now,
        },
        { onConflict: "user_id" }
      )
      .select("*")
      .single();

    if (error || !data) {
      throw new Error(error?.message || "Failed to save financial settings.");
    }
    return mapFinanceSettings(data as DbFinanceSettingsRow);
  }

  const db = getSqliteDb();
  db.prepare(`
    INSERT INTO finance_settings (user_id, opening_balance, initial_savings_balance, updated_at)
    VALUES (?, ?, ?, ?)
    ON CONFLICT(user_id) DO UPDATE SET
      opening_balance = excluded.opening_balance,
      initial_savings_balance = excluded.initial_savings_balance,
      updated_at = excluded.updated_at
  `).run(userId, input.openingBalance, input.initialSavingsBalance, now);

  return {
    userId,
    openingBalance: input.openingBalance,
    initialSavingsBalance: input.initialSavingsBalance,
    updatedAt: now,
  };
}
