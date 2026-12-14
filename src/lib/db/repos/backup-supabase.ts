import {
  ACCOUNT_TYPES,
  INCOME_SOURCE_VALUES,
  LOAN_KIND_VALUES,
  PAYMENT_METHODS,
} from "@/lib/constants";
import { createSupabaseServerClient } from "@/lib/db/supabase-server";
import type { BackupPayload, BackupPayloadV2 } from "@/lib/types";
import { type DbCategoryRow, ensureSupabaseDefaultCategories } from "./mappers";

export async function restoreBackupSupabase(
  userId: string,
  payload: BackupPayload,
  v2: BackupPayloadV2 | null,
  mode: "merge" | "replace",
  now: string
) {
    const supabase = await createSupabaseServerClient();

    if (mode === "replace") {
      await supabase.from("expenses").delete().eq("user_id", userId);
      await supabase.from("budgets").delete().eq("user_id", userId);
      await supabase.from("incomes").delete().eq("user_id", userId);
      await supabase.from("transfers").delete().eq("user_id", userId);
      await supabase.from("loans").delete().eq("user_id", userId);
      await supabase.from("category_budgets").delete().eq("user_id", userId);
      await supabase.from("savings_goals").delete().eq("user_id", userId);
      await supabase.from("monthly_rollovers").delete().eq("user_id", userId);
      await supabase
        .from("categories")
        .delete()
        .eq("user_id", userId)
        .eq("is_default", false);
    }

    await ensureSupabaseDefaultCategories(userId);
    const { data: existingCats } = await supabase
      .from("categories")
      .select("*")
      .eq("user_id", userId);

    const catByName = new Map(
      ((existingCats ?? []) as DbCategoryRow[]).map((c) => [c.name.toLowerCase(), c.id])
    );

    let importedCategories = 0;
    for (const c of payload.categories ?? []) {
      const name = String(c.name ?? "").trim();
      if (!name || catByName.has(name.toLowerCase())) continue;
      const { data: inserted } = await supabase
        .from("categories")
        .insert({
          user_id: userId,
          name,
          icon: c.icon || "Package",
          color: /^#[0-9A-Fa-f]{6}$/.test(c.color || "") ? c.color : "#4F46E5",
          is_default: false,
        })
        .select("*")
        .single();
      if (inserted) {
        catByName.set(name.toLowerCase(), inserted.id);
        importedCategories++;
      }
    }

    const fallbackCatId =
      catByName.get("others") ?? Array.from(catByName.values())[0];

    const expenseRows = payload.expenses
      .filter(
        (e) =>
          Number.isFinite(Number(e.amount)) &&
          Number(e.amount) > 0 &&
          /^\d{4}-\d{2}-\d{2}$/.test(String(e.date))
      )
      .map((e) => {
        const catId =
          catByName.get(String(e.categoryName ?? "").trim().toLowerCase()) ??
          fallbackCatId;
        const pm = PAYMENT_METHODS.includes(e.paymentMethod)
          ? e.paymentMethod
          : "Other";
        return {
          user_id: userId,
          amount: Math.round(Number(e.amount) * 100) / 100,
          category_id: catId,
          date: e.date,
          description: String(e.description ?? "").slice(0, 240),
          payment_method: pm,
        };
      });

    if (expenseRows.length > 0) {
      const { error } = await supabase.from("expenses").insert(expenseRows);
      if (error) throw new Error(error.message);
    }

    let importedBudgets = 0;
    const validBudgets = (payload.budgets ?? []).filter(
      (b) => Number.isFinite(Number(b.amountLimit)) && Number(b.amountLimit) >= 0
    );
    if (validBudgets.length > 0) {
      await supabase.from("budgets").upsert(
        validBudgets.map((b) => ({
          user_id: userId,
          year: Number(b.year),
          month: Number(b.month),
          amount_limit: Number(b.amountLimit),
          updated_at: now,
        })),
        { onConflict: "user_id,year,month" }
      );
      importedBudgets = validBudgets.length;
    }

    let importedIncomes = 0;
    let importedTransfers = 0;

    if (v2) {
      const incomeRows = (v2.incomes ?? [])
        .filter(
          (i) =>
            Number.isFinite(Number(i.amount)) &&
            Number(i.amount) > 0 &&
            /^\d{4}-\d{2}-\d{2}$/.test(String(i.date))
        )
        .map((i) => ({
          user_id: userId,
          amount: Math.round(Number(i.amount) * 100) / 100,
          source: INCOME_SOURCE_VALUES.includes(i.source) ? i.source : "Other",
          date: i.date,
          description: String(i.description ?? "").slice(0, 240),
        }));

      if (incomeRows.length > 0) {
        await supabase.from("incomes").insert(incomeRows);
        importedIncomes = incomeRows.length;
      }

      const transferRows = (v2.transfers ?? [])
        .filter(
          (t) =>
            Number.isFinite(Number(t.amount)) &&
            Number(t.amount) > 0 &&
            /^\d{4}-\d{2}-\d{2}$/.test(String(t.date)) &&
            ACCOUNT_TYPES.includes(t.fromAccount) &&
            ACCOUNT_TYPES.includes(t.toAccount) &&
            t.fromAccount !== t.toAccount
        )
        .map((t) => ({
          user_id: userId,
          amount: Math.round(Number(t.amount) * 100) / 100,
          from_account: t.fromAccount,
          to_account: t.toAccount,
          date: t.date,
          description: String(t.description ?? "").slice(0, 240),
          rollover_key: t.rolloverKey ?? null,
        }));

      if (transferRows.length > 0) {
        await supabase.from("transfers").insert(transferRows);
        importedTransfers = transferRows.length;
      }

      const loanRows = (v2.loans ?? [])
        .filter(
          (l) =>
            Number.isFinite(Number(l.amount)) &&
            Number(l.amount) > 0 &&
            /^\d{4}-\d{2}-\d{2}$/.test(String(l.date)) &&
            LOAN_KIND_VALUES.includes(l.kind) &&
            String(l.person ?? "").trim() !== ""
        )
        .map((l) => ({
          user_id: userId,
          amount: Math.round(Number(l.amount) * 100) / 100,
          kind: l.kind,
          person: String(l.person).trim().slice(0, 60),
          date: l.date,
          description: String(l.description ?? "").slice(0, 240),
        }));

      if (loanRows.length > 0) {
        const { error } = await supabase.from("loans").insert(loanRows);
        if (error) throw new Error(error.message);
      }

      const cbRows = (v2.categoryBudgets ?? [])
        .map((cb) => {
          const catId = catByName.get(String(cb.categoryName ?? "").trim().toLowerCase());
          if (!catId) return null;
          return {
            user_id: userId,
            category_id: catId,
            year: Number(cb.year),
            month: Number(cb.month),
            allocated_amount: Math.max(0, Number(cb.allocatedAmount) || 0),
            rollover_amount: Math.max(0, Number(cb.rolloverAmount) || 0),
            adjustment_amount: Number(cb.adjustmentAmount) || 0,
            updated_at: now,
          };
        })
        .filter((x): x is NonNullable<typeof x> => x !== null);

      if (cbRows.length > 0) {
        await supabase
          .from("category_budgets")
          .upsert(cbRows, { onConflict: "user_id,category_id,year,month" });
      }

      const sgRows = (v2.savingsGoals ?? []).map((sg) => ({
        user_id: userId,
        year: Number(sg.year),
        month: Number(sg.month),
        target_amount: Math.max(0, Number(sg.targetAmount) || 0),
        updated_at: now,
      }));
      if (sgRows.length > 0) {
        await supabase
          .from("savings_goals")
          .upsert(sgRows, { onConflict: "user_id,year,month" });
      }

      if (v2.financeSettings) {
        await supabase.from("finance_settings").upsert(
          {
            user_id: userId,
            opening_balance: Number(v2.financeSettings.openingBalance) || 0,
            initial_savings_balance:
              Math.max(0, Number(v2.financeSettings.initialSavingsBalance) || 0),
            updated_at: now,
          },
          { onConflict: "user_id" }
        );
      }
    }

    return {
      importedExpenses: expenseRows.length,
      importedCategories,
      importedBudgets,
      importedIncomes,
      importedTransfers,
    };
}
