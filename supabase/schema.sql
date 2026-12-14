-- Supabase PostgreSQL Schema for Personal Expense Tracker

create extension if not exists "pgcrypto";

-- 1. Categories Table
create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  icon text not null default 'Package',
  color text not null default '#4F46E5',
  is_default boolean not null default false,
  created_at timestamptz not null default now(),
  unique (user_id, name)
);

-- 2. Expenses Table
create table if not exists public.expenses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  amount numeric(12, 2) not null check (amount > 0),
  category_id uuid not null references public.categories(id) on delete restrict,
  date date not null,
  description text not null default '',
  payment_method text not null check (
    payment_method in ('Cash', 'UPI', 'Debit Card', 'Credit Card', 'Bank Transfer', 'Other')
  ),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_expenses_user_date on public.expenses(user_id, date desc);
create index if not exists idx_expenses_user_category on public.expenses(user_id, category_id);
create index if not exists idx_expenses_category_id on public.expenses(category_id);

-- 3. Monthly Budgets Table
create table if not exists public.budgets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  year integer not null, -- 0 indicates default recurring monthly limit
  month integer not null, -- 0 indicates default recurring monthly limit
  amount_limit numeric(12, 2) not null check (amount_limit >= 0),
  updated_at timestamptz not null default now(),
  unique (user_id, year, month)
);

-- Enable Row Level Security (RLS) so users can ONLY access their own records
alter table public.categories enable row level security;
alter table public.expenses enable row level security;
alter table public.budgets enable row level security;

-- RLS Policies for categories
drop policy if exists "Users can view own categories" on public.categories;
create policy "Users can view own categories"
  on public.categories for select
  to authenticated
  using ( (select auth.uid()) = user_id );

drop policy if exists "Users can insert own categories" on public.categories;
create policy "Users can insert own categories"
  on public.categories for insert
  to authenticated
  with check ( (select auth.uid()) = user_id );

drop policy if exists "Users can update own categories" on public.categories;
create policy "Users can update own categories"
  on public.categories for update
  to authenticated
  using ( (select auth.uid()) = user_id )
  with check ( (select auth.uid()) = user_id );

drop policy if exists "Users can delete own categories" on public.categories;
create policy "Users can delete own categories"
  on public.categories for delete
  to authenticated
  using ( (select auth.uid()) = user_id );

-- RLS Policies for expenses
drop policy if exists "Users can view own expenses" on public.expenses;
create policy "Users can view own expenses"
  on public.expenses for select
  to authenticated
  using ( (select auth.uid()) = user_id );

drop policy if exists "Users can insert own expenses" on public.expenses;
create policy "Users can insert own expenses"
  on public.expenses for insert
  to authenticated
  with check ( (select auth.uid()) = user_id );

drop policy if exists "Users can update own expenses" on public.expenses;
create policy "Users can update own expenses"
  on public.expenses for update
  to authenticated
  using ( (select auth.uid()) = user_id )
  with check ( (select auth.uid()) = user_id );

drop policy if exists "Users can delete own expenses" on public.expenses;
create policy "Users can delete own expenses"
  on public.expenses for delete
  to authenticated
  using ( (select auth.uid()) = user_id );

-- RLS Policies for budgets
drop policy if exists "Users can view own budgets" on public.budgets;
create policy "Users can view own budgets"
  on public.budgets for select
  to authenticated
  using ( (select auth.uid()) = user_id );

drop policy if exists "Users can insert own budgets" on public.budgets;
create policy "Users can insert own budgets"
  on public.budgets for insert
  to authenticated
  with check ( (select auth.uid()) = user_id );

drop policy if exists "Users can update own budgets" on public.budgets;
create policy "Users can update own budgets"
  on public.budgets for update
  to authenticated
  using ( (select auth.uid()) = user_id )
  with check ( (select auth.uid()) = user_id );

drop policy if exists "Users can delete own budgets" on public.budgets;
create policy "Users can delete own budgets"
  on public.budgets for delete
  to authenticated
  using ( (select auth.uid()) = user_id );

-- Trigger to auto-seed the default categories when a new user registers
create or replace function public.handle_new_user_categories()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.categories (user_id, name, icon, color, is_default)
  values
    (new.id, 'Food & Dining', 'Utensils', '#EA580C', true),
    (new.id, 'Transportation', 'Car', '#2563EB', true),
    (new.id, 'Fuel', 'Fuel', '#F59E0B', true),
    (new.id, 'Shopping', 'ShoppingBag', '#9333EA', true),
    (new.id, 'Groceries', 'ShoppingCart', '#16A34A', true),
    (new.id, 'Education', 'GraduationCap', '#0284C7', true),
    (new.id, 'Entertainment', 'Film', '#DB2777', true),
    (new.id, 'Health', 'HeartPulse', '#DC2626', true),
    (new.id, 'Bills & Utilities', 'Zap', '#D97706', true),
    (new.id, 'Rent', 'Home', '#4F46E5', true),
    (new.id, 'Travel', 'Plane', '#0D9488', true),
    (new.id, 'Personal Care', 'Sparkles', '#EC4899', true),
    (new.id, 'Others', 'Package', '#64748B', true)
  on conflict (user_id, name) do nothing;
  return new;
end;
$$;

revoke all on function public.handle_new_user_categories() from public, anon, authenticated;

drop trigger if exists on_auth_user_created_categories on auth.users;
create trigger on_auth_user_created_categories
  after insert on auth.users
  for each row execute function public.handle_new_user_categories();

-- ============================================================================
-- Personal Finance Manager Extension Tables
-- ============================================================================

-- 4. Incomes Table
create table if not exists public.incomes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  amount numeric(12, 2) not null check (amount > 0),
  source text not null check (
    source in ('Salary', 'Freelance', 'Business', 'Gifts', 'Other')
  ),
  date date not null,
  description text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_incomes_user_date on public.incomes(user_id, date desc);

-- 5. Transfers Table
create table if not exists public.transfers (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  amount numeric(12, 2) not null check (amount > 0),
  from_account text not null check (from_account in ('main', 'savings', 'external')),
  to_account text not null check (to_account in ('main', 'savings', 'external')),
  date date not null,
  description text not null default '',
  rollover_key text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (from_account <> to_account)
);

create index if not exists idx_transfers_user_date on public.transfers(user_id, date desc);

-- 6. Category Budgets Table
create table if not exists public.category_budgets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  category_id uuid not null references public.categories(id) on delete cascade,
  year integer not null,
  month integer not null check (month >= 1 and month <= 12),
  allocated_amount numeric(12, 2) not null default 0 check (allocated_amount >= 0),
  rollover_amount numeric(12, 2) not null default 0 check (rollover_amount >= 0),
  adjustment_amount numeric(12, 2) not null default 0,
  updated_at timestamptz not null default now(),
  unique (user_id, category_id, year, month)
);

create index if not exists idx_category_budgets_user_ym on public.category_budgets(user_id, year, month);

-- 7. Savings Goals Table
create table if not exists public.savings_goals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  year integer not null,
  month integer not null,
  target_amount numeric(12, 2) not null default 0 check (target_amount >= 0),
  updated_at timestamptz not null default now(),
  unique (user_id, year, month)
);

-- 8. Monthly Rollovers Table
create table if not exists public.monthly_rollovers (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  from_year integer not null,
  from_month integer not null,
  to_year integer not null,
  to_month integer not null,
  category_id uuid not null references public.categories(id) on delete cascade,
  action text not null check (action in ('carry_forward', 'to_savings', 'to_unallocated', 'skip')),
  amount numeric(12, 2) not null default 0 check (amount >= 0),
  transfer_id uuid,
  created_at timestamptz not null default now(),
  unique (user_id, from_year, from_month, category_id)
);

create index if not exists idx_rollovers_user_to on public.monthly_rollovers(user_id, to_year, to_month);

-- 9. Finance Settings Table
create table if not exists public.finance_settings (
  user_id uuid primary key references auth.users(id) on delete cascade,
  opening_balance numeric(12, 2) not null default 0,
  initial_savings_balance numeric(12, 2) not null default 0,
  updated_at timestamptz not null default now()
);

-- Enable RLS for new tables
alter table public.incomes enable row level security;
alter table public.transfers enable row level security;
alter table public.category_budgets enable row level security;
alter table public.savings_goals enable row level security;
alter table public.monthly_rollovers enable row level security;
alter table public.finance_settings enable row level security;

-- RLS Policies for incomes
drop policy if exists "Users can view own incomes" on public.incomes;
create policy "Users can view own incomes" on public.incomes for select to authenticated using ((select auth.uid()) = user_id);
drop policy if exists "Users can insert own incomes" on public.incomes;
create policy "Users can insert own incomes" on public.incomes for insert to authenticated with check ((select auth.uid()) = user_id);
drop policy if exists "Users can update own incomes" on public.incomes;
create policy "Users can update own incomes" on public.incomes for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
drop policy if exists "Users can delete own incomes" on public.incomes;
create policy "Users can delete own incomes" on public.incomes for delete to authenticated using ((select auth.uid()) = user_id);

-- RLS Policies for transfers
drop policy if exists "Users can view own transfers" on public.transfers;
create policy "Users can view own transfers" on public.transfers for select to authenticated using ((select auth.uid()) = user_id);
drop policy if exists "Users can insert own transfers" on public.transfers;
create policy "Users can insert own transfers" on public.transfers for insert to authenticated with check ((select auth.uid()) = user_id);
drop policy if exists "Users can update own transfers" on public.transfers;
create policy "Users can update own transfers" on public.transfers for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
drop policy if exists "Users can delete own transfers" on public.transfers;
create policy "Users can delete own transfers" on public.transfers for delete to authenticated using ((select auth.uid()) = user_id);

-- RLS Policies for category_budgets
drop policy if exists "Users can view own category_budgets" on public.category_budgets;
create policy "Users can view own category_budgets" on public.category_budgets for select to authenticated using ((select auth.uid()) = user_id);
drop policy if exists "Users can insert own category_budgets" on public.category_budgets;
create policy "Users can insert own category_budgets" on public.category_budgets for insert to authenticated with check ((select auth.uid()) = user_id);
drop policy if exists "Users can update own category_budgets" on public.category_budgets;
create policy "Users can update own category_budgets" on public.category_budgets for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
drop policy if exists "Users can delete own category_budgets" on public.category_budgets;
create policy "Users can delete own category_budgets" on public.category_budgets for delete to authenticated using ((select auth.uid()) = user_id);

-- RLS Policies for savings_goals
drop policy if exists "Users can view own savings_goals" on public.savings_goals;
create policy "Users can view own savings_goals" on public.savings_goals for select to authenticated using ((select auth.uid()) = user_id);
drop policy if exists "Users can insert own savings_goals" on public.savings_goals;
create policy "Users can insert own savings_goals" on public.savings_goals for insert to authenticated with check ((select auth.uid()) = user_id);
drop policy if exists "Users can update own savings_goals" on public.savings_goals;
create policy "Users can update own savings_goals" on public.savings_goals for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
drop policy if exists "Users can delete own savings_goals" on public.savings_goals;
create policy "Users can delete own savings_goals" on public.savings_goals for delete to authenticated using ((select auth.uid()) = user_id);

-- RLS Policies for monthly_rollovers
drop policy if exists "Users can view own monthly_rollovers" on public.monthly_rollovers;
create policy "Users can view own monthly_rollovers" on public.monthly_rollovers for select to authenticated using ((select auth.uid()) = user_id);
drop policy if exists "Users can insert own monthly_rollovers" on public.monthly_rollovers;
create policy "Users can insert own monthly_rollovers" on public.monthly_rollovers for insert to authenticated with check ((select auth.uid()) = user_id);
drop policy if exists "Users can update own monthly_rollovers" on public.monthly_rollovers;
create policy "Users can update own monthly_rollovers" on public.monthly_rollovers for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
drop policy if exists "Users can delete own monthly_rollovers" on public.monthly_rollovers;
create policy "Users can delete own monthly_rollovers" on public.monthly_rollovers for delete to authenticated using ((select auth.uid()) = user_id);

-- RLS Policies for finance_settings
drop policy if exists "Users can view own finance_settings" on public.finance_settings;
create policy "Users can view own finance_settings" on public.finance_settings for select to authenticated using ((select auth.uid()) = user_id);
drop policy if exists "Users can insert own finance_settings" on public.finance_settings;
create policy "Users can insert own finance_settings" on public.finance_settings for insert to authenticated with check ((select auth.uid()) = user_id);
drop policy if exists "Users can update own finance_settings" on public.finance_settings;
create policy "Users can update own finance_settings" on public.finance_settings for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
drop policy if exists "Users can delete own finance_settings" on public.finance_settings;
create policy "Users can delete own finance_settings" on public.finance_settings for delete to authenticated using ((select auth.uid()) = user_id);

-- 10. Loans Table (money lent / borrowed and their repayments)
create table if not exists public.loans (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  amount numeric(12, 2) not null check (amount > 0),
  kind text not null check (kind in ('lent', 'repaid_to_me', 'borrowed', 'repaid_by_me')),
  person text not null,
  date date not null,
  description text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_loans_user_date on public.loans(user_id, date desc);

alter table public.loans enable row level security;

drop policy if exists "Users can view own loans" on public.loans;
create policy "Users can view own loans" on public.loans for select to authenticated using ((select auth.uid()) = user_id);
drop policy if exists "Users can insert own loans" on public.loans;
create policy "Users can insert own loans" on public.loans for insert to authenticated with check ((select auth.uid()) = user_id);
drop policy if exists "Users can update own loans" on public.loans;
create policy "Users can update own loans" on public.loans for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
drop policy if exists "Users can delete own loans" on public.loans;
create policy "Users can delete own loans" on public.loans for delete to authenticated using ((select auth.uid()) = user_id);
