import { DatabaseSync } from "node:sqlite";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { DEFAULT_CATEGORIES } from "@/lib/constants";

const DATA_DIR = path.join(process.cwd(), "data");
const DB_PATH = path.join(DATA_DIR, "expense-tracker.db");

declare global {
  var __expenseTrackerDb: DatabaseSync | undefined;
}

function initDatabase(): DatabaseSync {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }

  const db = new DatabaseSync(DB_PATH);
  db.exec(`
    PRAGMA journal_mode = WAL;
    PRAGMA foreign_keys = ON;

    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      email TEXT UNIQUE NOT NULL,
      name TEXT NOT NULL,
      password_hash TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS categories (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      name TEXT NOT NULL,
      icon TEXT NOT NULL DEFAULT 'Package',
      color TEXT NOT NULL DEFAULT '#4F46E5',
      is_default INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL,
      UNIQUE(user_id, name)
    );

    CREATE TABLE IF NOT EXISTS expenses (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      amount REAL NOT NULL,
      category_id TEXT NOT NULL REFERENCES categories(id) ON DELETE RESTRICT,
      date TEXT NOT NULL,
      description TEXT NOT NULL DEFAULT '',
      payment_method TEXT NOT NULL,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_expenses_user_date
      ON expenses(user_id, date DESC);
    CREATE INDEX IF NOT EXISTS idx_expenses_user_category
      ON expenses(user_id, category_id);

    CREATE TABLE IF NOT EXISTS budgets (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      year INTEGER NOT NULL,
      month INTEGER NOT NULL,
      amount_limit REAL NOT NULL,
      updated_at TEXT NOT NULL,
      UNIQUE(user_id, year, month)
    );

    CREATE TABLE IF NOT EXISTS incomes (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      amount REAL NOT NULL,
      source TEXT NOT NULL,
      date TEXT NOT NULL,
      description TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_incomes_user_date
      ON incomes(user_id, date DESC);

    CREATE TABLE IF NOT EXISTS transfers (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      amount REAL NOT NULL,
      from_account TEXT NOT NULL,
      to_account TEXT NOT NULL,
      date TEXT NOT NULL,
      description TEXT NOT NULL DEFAULT '',
      rollover_key TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_transfers_user_date
      ON transfers(user_id, date DESC);

    CREATE TABLE IF NOT EXISTS loans (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      amount REAL NOT NULL,
      kind TEXT NOT NULL,
      person TEXT NOT NULL,
      date TEXT NOT NULL,
      description TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_loans_user_date
      ON loans(user_id, date DESC);

    CREATE TABLE IF NOT EXISTS category_budgets (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      category_id TEXT NOT NULL REFERENCES categories(id) ON DELETE CASCADE,
      year INTEGER NOT NULL,
      month INTEGER NOT NULL,
      allocated_amount REAL NOT NULL DEFAULT 0,
      rollover_amount REAL NOT NULL DEFAULT 0,
      adjustment_amount REAL NOT NULL DEFAULT 0,
      updated_at TEXT NOT NULL,
      UNIQUE(user_id, category_id, year, month)
    );

    CREATE INDEX IF NOT EXISTS idx_category_budgets_user_ym
      ON category_budgets(user_id, year, month);

    CREATE TABLE IF NOT EXISTS savings_goals (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      year INTEGER NOT NULL,
      month INTEGER NOT NULL,
      target_amount REAL NOT NULL DEFAULT 0,
      updated_at TEXT NOT NULL,
      UNIQUE(user_id, year, month)
    );

    CREATE TABLE IF NOT EXISTS monthly_rollovers (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      from_year INTEGER NOT NULL,
      from_month INTEGER NOT NULL,
      to_year INTEGER NOT NULL,
      to_month INTEGER NOT NULL,
      category_id TEXT NOT NULL REFERENCES categories(id) ON DELETE CASCADE,
      action TEXT NOT NULL,
      amount REAL NOT NULL DEFAULT 0,
      transfer_id TEXT,
      created_at TEXT NOT NULL,
      UNIQUE(user_id, from_year, from_month, category_id)
    );

    CREATE INDEX IF NOT EXISTS idx_rollovers_user_to
      ON monthly_rollovers(user_id, to_year, to_month);

    CREATE TABLE IF NOT EXISTS finance_settings (
      user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
      opening_balance REAL NOT NULL DEFAULT 0,
      initial_savings_balance REAL NOT NULL DEFAULT 0,
      updated_at TEXT NOT NULL
    );
  `);

  return db;
}

export function getSqliteDb(): DatabaseSync {
  if (!globalThis.__expenseTrackerDb) {
    globalThis.__expenseTrackerDb = initDatabase();
  }
  return globalThis.__expenseTrackerDb;
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const [salt, keyHex] = storedHash.split(":");
  if (!salt || !keyHex) return false;
  const keyBuf = Buffer.from(keyHex, "hex");
  const derived = crypto.scryptSync(password, salt, 64);
  if (keyBuf.length !== derived.length) return false;
  return crypto.timingSafeEqual(keyBuf, derived);
}

export function seedDefaultCategoriesSqlite(db: DatabaseSync, userId: string): void {
  const countRow = db
    .prepare("SELECT COUNT(*) as cnt FROM categories WHERE user_id = ?")
    .get(userId) as { cnt: number } | undefined;
  if (countRow && Number(countRow.cnt) > 0) return;

  const now = new Date().toISOString();
  const stmt = db.prepare(`
    INSERT OR IGNORE INTO categories (id, user_id, name, icon, color, is_default, created_at)
    VALUES (?, ?, ?, ?, ?, 1, ?)
  `);

  for (const cat of DEFAULT_CATEGORIES) {
    stmt.run(crypto.randomUUID(), userId, cat.name, cat.icon, cat.color, now);
  }
}
