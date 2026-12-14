# FinTrack — Personal Expense Tracker

A modern, minimal, responsive Personal Expense Tracker built with Next.js, TypeScript, and Tailwind CSS. Supports persistent storage via **Supabase (PostgreSQL + Auth + RLS)** or zero-config **Local SQLite (`node:sqlite`)** out of the box.

## Features

- **Dashboard**: Monthly summary cards (Total This Month, Today's Expenses, Transaction Count, Average Daily Spending), interactive Monthly Expense Overview bar chart with month comparison, Category Breakdown donut chart highlighting the highest spending category, and recent transactions.
- **Quick Add Expense**: Accessible from anywhere via the prominent `+ Add Expense` button with auto-focused Amount (₹) field, today's date pre-selected, 12 default categories + custom categories, and payment method selection.
- **Transaction History**: Search by description, filter by category and date range, sort (newest, oldest, highest, lowest), edit inline via modal, and delete with confirmation.
- **Monthly Reports**: Month/year selector, daily spending trend, category-wise totals, month-over-month percentage comparison, and downloadable **CSV** and **PDF** reports.
- **Budget Management**: Monthly spending limits with visual progress bar, 80% warning alert, and >100% budget exceeded alert.
- **Data Management & Security**: Per-user authentication and data isolation, full CSV export, and JSON backup & restore (merge or replace).

## Running Locally (Zero-Config SQLite)

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). Create your own private account to start tracking expenses. Data persists in `./data/expense-tracker.db`.

## Connecting Supabase (Optional)

1. Create a new Supabase project.
2. Run the SQL in `supabase/schema.sql` inside the Supabase SQL Editor (creates `categories`, `expenses`, `budgets` tables, Row Level Security policies, and default category seeding trigger).
3. Copy `.env.example` to `.env.local` and set:
   ```env
   NEXT_PUBLIC_SUPABASE_URL=your-project-url
   NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
   ```
4. Restart the dev server. The app will automatically switch to Supabase Auth & PostgreSQL with RLS.
