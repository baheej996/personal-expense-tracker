import { isSupabaseConfigured } from "@/lib/db/mode";
import type { BackupPayload, BackupPayloadV2 } from "@/lib/types";
import { restoreBackupSqlite } from "./backup-sqlite";
import { restoreBackupSupabase } from "./backup-supabase";

export async function restoreBackupRecords(
  userId: string,
  payload: BackupPayload,
  mode: "merge" | "replace"
): Promise<{
  importedExpenses: number;
  importedCategories: number;
  importedBudgets: number;
  importedIncomes: number;
  importedTransfers: number;
}> {
  if (
    !payload ||
    (payload.version !== 1 && payload.version !== 2) ||
    !Array.isArray(payload.expenses)
  ) {
    throw new Error("Invalid backup file format.");
  }

  const v2 = payload.version === 2 ? (payload as BackupPayloadV2) : null;
  const now = new Date().toISOString();

  if (isSupabaseConfigured()) {
    return restoreBackupSupabase(userId, payload, v2, mode, now);
  }
  return restoreBackupSqlite(userId, payload, v2, mode, now);
}
