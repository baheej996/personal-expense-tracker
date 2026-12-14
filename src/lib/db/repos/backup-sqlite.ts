import crypto from "node:crypto";
import {
  ACCOUNT_TYPES,
  INCOME_SOURCE_VALUES,
  LOAN_KIND_VALUES,
  PAYMENT_METHODS,
} from "@/lib/constants";
import { getSqliteDb, seedDefaultCategoriesSqlite } from "@/lib/db/sqlite";
import type { BackupPayload, BackupPayloadV2 } from "@/lib/types";

export function restoreBackupSqlite(
  userId: string,
  payload: BackupPayload,
  v2: BackupPayloadV2 | null,
  mode: "merge" | "replace",
  now: string
) {
  const db = getSqliteDb();

  if (mode === "replace") {
    db.prepare("DELETE FROM expenses WHERE user_id = ?").run(userId);
    db.prepare("DELETE FROM budgets WHERE user_id = ?").run(userId);
    db.prepare("DELETE FROM incomes WHERE user_id = ?").run(userId);
    db.prepare("DELETE FROM transfers WHERE user_id = ?").run(userId);
    db.prepare("DELETE FROM loans WHERE user_id = ?").run(userId);
    db.prepare("DELETE FROM category_budgets WHERE user_id = ?").run(userId);
    db.prepare("DELETE FROM savings_goals WHERE user_id = ?").run(userId);
    db.prepare("DELETE FROM monthly_rollovers WHERE user_id = ?").run(userId);
    db.prepare("DELETE FROM categories WHERE user_id = ? AND is_default = 0").run(userId);
  }

  seedDefaultCategoriesSqlite(db, userId);

  const existingCats = db
    .prepare("SELECT id, name FROM categories WHERE user_id = ?")
    .all(userId) as Array<{ id: string; name: string }>;
  const catByName = new Map(existingCats.map((c) => [c.name.toLowerCase(), c.id]));

  let importedCategories = 0;
  const insertCat = db.prepare(`
    INSERT OR IGNORE INTO categories (id, user_id, name, icon, color, is_default, created_at)
    VALUES (?, ?, ?, ?, ?, 0, ?)
  `);

  for (const c of payload.categories ?? []) {
    const name = String(c.name ?? "").trim();
    if (!name || catByName.has(name.toLowerCase())) continue;
    const id = crypto.randomUUID();
    const color = /^#[0-9A-Fa-f]{6}$/.test(c.color || "") ? c.color : "#4F46E5";
    insertCat.run(id, userId, name, c.icon || "Package", color, now);
    catByName.set(name.toLowerCase(), id);
    importedCategories++;
  }

  const fallbackCatId =
    catByName.get("others") ?? Array.from(catByName.values())[0];

  const insertExp = db.prepare(`
    INSERT INTO expenses (id, user_id, amount, category_id, date, description, payment_method, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  let importedExpenses = 0;
  for (const e of payload.expenses) {
    const amount = Number(e.amount);
    if (!Number.isFinite(amount) || amount <= 0 || !/^\d{4}-\d{2}-\d{2}$/.test(String(e.date))) {
      continue;
    }
    const catId =
      catByName.get(String(e.categoryName ?? "").trim().toLowerCase()) ?? fallbackCatId;
    const pm = PAYMENT_METHODS.includes(e.paymentMethod) ? e.paymentMethod : "Other";
    insertExp.run(
      crypto.randomUUID(),
      userId,
      Math.round(amount * 100) / 100,
      catId,
      e.date,
      String(e.description ?? "").slice(0, 240),
      pm,
      now,
      now
    );
    importedExpenses++;
  }

  const upsertBud = db.prepare(`
    INSERT INTO budgets (id, user_id, year, month, amount_limit, updated_at)
    VALUES (?, ?, ?, ?, ?, ?)
    ON CONFLICT(user_id, year, month) DO UPDATE SET
      amount_limit = excluded.amount_limit,
      updated_at = excluded.updated_at
  `);

  let importedBudgets = 0;
  for (const b of payload.budgets ?? []) {
    const limit = Number(b.amountLimit);
    if (!Number.isFinite(limit) || limit < 0) continue;
    upsertBud.run(crypto.randomUUID(), userId, Number(b.year), Number(b.month), limit, now);
    importedBudgets++;
  }

  let importedIncomes = 0;
  let importedTransfers = 0;

  if (v2) {
    const insertInc = db.prepare(`
      INSERT INTO incomes (id, user_id, amount, source, date, description, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `);
    for (const i of v2.incomes ?? []) {
      const amount = Number(i.amount);
      if (!Number.isFinite(amount) || amount <= 0 || !/^\d{4}-\d{2}-\d{2}$/.test(String(i.date))) {
        continue;
      }
      const source = INCOME_SOURCE_VALUES.includes(i.source) ? i.source : "Other";
      insertInc.run(
        crypto.randomUUID(),
        userId,
        Math.round(amount * 100) / 100,
        source,
        i.date,
        String(i.description ?? "").slice(0, 240),
        now,
        now
      );
      importedIncomes++;
    }

    const insertTr = db.prepare(`
      INSERT INTO transfers (id, user_id, amount, from_account, to_account, date, description, rollover_key, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    for (const t of v2.transfers ?? []) {
      const amount = Number(t.amount);
      if (
        !Number.isFinite(amount) ||
        amount <= 0 ||
        !/^\d{4}-\d{2}-\d{2}$/.test(String(t.date)) ||
        !ACCOUNT_TYPES.includes(t.fromAccount) ||
        !ACCOUNT_TYPES.includes(t.toAccount) ||
        t.fromAccount === t.toAccount
      ) {
        continue;
      }
      insertTr.run(
        crypto.randomUUID(),
        userId,
        Math.round(amount * 100) / 100,
        t.fromAccount,
        t.toAccount,
        t.date,
        String(t.description ?? "").slice(0, 240),
        t.rolloverKey ?? null,
        now,
        now
      );
      importedTransfers++;
    }

    const insertLoan = db.prepare(`
      INSERT INTO loans (id, user_id, amount, kind, person, date, description, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    for (const l of v2.loans ?? []) {
      const amount = Number(l.amount);
      const person = String(l.person ?? "").trim().slice(0, 60);
      if (
        !Number.isFinite(amount) ||
        amount <= 0 ||
        !/^\d{4}-\d{2}-\d{2}$/.test(String(l.date)) ||
        !LOAN_KIND_VALUES.includes(l.kind) ||
        !person
      ) {
        continue;
      }
      insertLoan.run(
        crypto.randomUUID(),
        userId,
        Math.round(amount * 100) / 100,
        l.kind,
        person,
        l.date,
        String(l.description ?? "").slice(0, 240),
        now,
        now
      );
    }

    const upsertCb = db.prepare(`
      INSERT INTO category_budgets (
        id, user_id, category_id, year, month, allocated_amount, rollover_amount, adjustment_amount, updated_at
      )
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(user_id, category_id, year, month) DO UPDATE SET
        allocated_amount = excluded.allocated_amount,
        rollover_amount = excluded.rollover_amount,
        adjustment_amount = excluded.adjustment_amount,
        updated_at = excluded.updated_at
    `);
    for (const cb of v2.categoryBudgets ?? []) {
      const catId = catByName.get(String(cb.categoryName ?? "").trim().toLowerCase());
      if (!catId) continue;
      upsertCb.run(
        crypto.randomUUID(),
        userId,
        catId,
        Number(cb.year),
        Number(cb.month),
        Math.max(0, Number(cb.allocatedAmount) || 0),
        Math.max(0, Number(cb.rolloverAmount) || 0),
        Number(cb.adjustmentAmount) || 0,
        now
      );
    }

    const upsertSg = db.prepare(`
      INSERT INTO savings_goals (id, user_id, year, month, target_amount, updated_at)
      VALUES (?, ?, ?, ?, ?, ?)
      ON CONFLICT(user_id, year, month) DO UPDATE SET
        target_amount = excluded.target_amount,
        updated_at = excluded.updated_at
    `);
    for (const sg of v2.savingsGoals ?? []) {
      upsertSg.run(
        crypto.randomUUID(),
        userId,
        Number(sg.year),
        Number(sg.month),
        Math.max(0, Number(sg.targetAmount) || 0),
        now
      );
    }

    if (v2.financeSettings) {
      db.prepare(`
        INSERT INTO finance_settings (user_id, opening_balance, initial_savings_balance, updated_at)
        VALUES (?, ?, ?, ?)
        ON CONFLICT(user_id) DO UPDATE SET
          opening_balance = excluded.opening_balance,
          initial_savings_balance = excluded.initial_savings_balance,
          updated_at = excluded.updated_at
      `).run(
        userId,
        Number(v2.financeSettings.openingBalance) || 0,
        Math.max(0, Number(v2.financeSettings.initialSavingsBalance) || 0),
        now
      );
    }
  }

  return {
    importedExpenses,
    importedCategories,
    importedBudgets,
    importedIncomes,
    importedTransfers,
  };
}
