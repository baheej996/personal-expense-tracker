"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import {
  AlertCircle,
  BarChart3,
  CheckCircle2,
  Database,
  HandCoins,
  LayoutDashboard,
  ListOrdered,
  LogOut,
  Menu,
  PiggyBank,
  Plus,
  PlusCircle,
  Settings,
  X,
} from "lucide-react";
import { AuthScreen } from "./AuthScreen";
import { BrandLogo } from "./BrandLogo";
import { ExpenseModal } from "./ExpenseModal";
import { useExpenses } from "./ExpenseProvider";

const NAV_ITEMS = [
  { label: "Dashboard", href: "/", icon: LayoutDashboard, isAdd: false },
  { label: "Add Transaction", href: "/add", icon: PlusCircle, isAdd: true },
  { label: "Transactions", href: "/transactions", icon: ListOrdered, isAdd: false },
  { label: "Loans & Debts", href: "/loans", icon: HandCoins, isAdd: false },
  { label: "Monthly Reports", href: "/reports", icon: BarChart3, isAdd: false },
  { label: "Budget & Savings", href: "/budget", icon: PiggyBank, isAdd: false },
  { label: "Settings", href: "/settings", icon: Settings, isAdd: false },
] as const;

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const {
    user,
    loading,
    storageMode,
    schemaMigrationRequired,
    openAddModal,
    logout,
    toasts,
    dismissToast,
  } = useExpenses();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50">
        <div className="flex flex-col items-center gap-3">
          <BrandLogo size="lg" />
          <p className="text-xs font-medium text-slate-400">Loading...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <>
        <AuthScreen />
        <ToastStack toasts={toasts} dismissToast={dismissToast} />
      </>
    );
  }

  return (
    <div className="flex min-h-screen bg-slate-50 text-slate-900">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:fixed lg:inset-y-0 lg:left-0 lg:flex lg:w-64 lg:flex-col lg:border-r lg:border-slate-200 lg:bg-white">
        <div className="flex h-16 items-center border-b border-slate-100 px-6">
          <BrandLogo size="md" showText />
        </div>

        <div className="p-4">
          <button
            type="button"
            onClick={() => openAddModal(null)}
            className="flex w-full items-center justify-center gap-2 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-medium text-white shadow-xs transition-colors hover:bg-indigo-700"
          >
            <Plus className="h-4 w-4" />
            Add Transaction
          </button>
        </div>

        <nav className="flex-1 space-y-1 px-3 py-1" aria-label="Primary Navigation">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = pathname === item.href;

            if (item.isAdd) {
              return (
                <button
                  key={item.href}
                  type="button"
                  onClick={() => openAddModal(null)}
                  className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm font-medium transition-colors ${
                    active
                      ? "bg-indigo-50 text-indigo-700"
                      : "text-slate-600 hover:bg-slate-100/80 hover:text-slate-900"
                  }`}
                >
                  <Icon
                    className={`h-4 w-4 ${
                      active ? "text-indigo-600" : "text-slate-400"
                    }`}
                  />
                  {item.label}
                </button>
              );
            }

            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
                  active
                    ? "bg-indigo-50 text-indigo-700"
                    : "text-slate-600 hover:bg-slate-100/80 hover:text-slate-900"
                }`}
              >
                <Icon
                  className={`h-4 w-4 ${
                    active ? "text-indigo-600" : "text-slate-400"
                  }`}
                />
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="border-t border-slate-100 p-4 space-y-3">
          <div className="flex items-center gap-2 rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-500">
            <Database className="h-3.5 w-3.5 text-indigo-500" />
            <span>
              Storage:{" "}
              <strong className="font-medium text-slate-700">
                {storageMode === "supabase" ? "Supabase" : "Local SQLite"}
              </strong>
            </span>
          </div>

          <div className="flex items-center justify-between gap-2 px-1">
            <div className="min-w-0">
              <p className="truncate text-sm font-medium text-slate-900">
                {user.name}
              </p>
              <p className="truncate text-xs text-slate-500">{user.email}</p>
            </div>
            <button
              type="button"
              onClick={logout}
              title="Sign Out"
              aria-label="Sign Out"
              className="rounded-lg p-2 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content Column */}
      <div className="flex flex-1 flex-col lg:pl-64">
        {/* Top Header */}
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-slate-200 bg-white/90 px-4 backdrop-blur-sm sm:px-6 lg:px-8">
          <div className="flex items-center gap-3 lg:hidden">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="rounded-lg p-2 text-slate-600 hover:bg-slate-100"
              aria-label="Open navigation menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <Link href="/" className="flex items-center">
              <BrandLogo size="sm" showText />
            </Link>
          </div>

          <div className="hidden lg:block">
            <p className="text-sm font-medium text-slate-500">
              Personal Finance Manager
            </p>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => openAddModal(null)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-2 text-sm font-medium text-white shadow-xs transition-colors hover:bg-indigo-700"
            >
              <Plus className="h-4 w-4" />
              <span>Add Transaction</span>
            </button>
          </div>
        </header>

        {/* Page Content */}
        <main className="flex-1 px-4 py-6 pb-24 sm:px-6 lg:px-8 lg:pb-10">
          <div className="mx-auto max-w-6xl space-y-5">
            {schemaMigrationRequired && (
              <div
                role="alert"
                className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900 sm:text-sm"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                <div>
                  <span className="font-semibold">Supabase schema update needed:</span>{" "}
                  Run the updated <code className="rounded bg-amber-100 px-1 py-0.5 font-mono text-xs">supabase/schema.sql</code> in your Supabase SQL Editor to enable persistent Income, Category Budgets, Savings, and Rollover tables.
                </div>
              </div>
            )}
            {children}
          </div>
        </main>
      </div>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            className="fixed inset-0 bg-slate-900/40 backdrop-blur-[1px]"
            onClick={() => setMobileMenuOpen(false)}
          />
          <div className="fixed inset-y-0 left-0 flex w-72 flex-col bg-white shadow-xl">
            <div className="flex h-16 items-center justify-between border-b border-slate-100 px-5">
              <BrandLogo size="md" showText />
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100"
                aria-label="Close menu"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <nav className="flex-1 space-y-1 p-3">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = pathname === item.href;

                if (item.isAdd) {
                  return (
                    <button
                      key={item.href}
                      type="button"
                      onClick={() => {
                        setMobileMenuOpen(false);
                        openAddModal(null);
                      }}
                      className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm font-medium text-slate-700 hover:bg-slate-100"
                    >
                      <Icon className="h-4 w-4 text-indigo-600" />
                      {item.label}
                    </button>
                  );
                }

                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileMenuOpen(false)}
                    className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium ${
                      active
                        ? "bg-indigo-50 text-indigo-700"
                        : "text-slate-600 hover:bg-slate-100"
                    }`}
                  >
                    <Icon
                      className={`h-4 w-4 ${
                        active ? "text-indigo-600" : "text-slate-400"
                      }`}
                    />
                    {item.label}
                  </Link>
                );
              })}
            </nav>

            <div className="border-t border-slate-100 p-4">
              <div className="mb-3">
                <p className="text-sm font-medium text-slate-900">{user.name}</p>
                <p className="text-xs text-slate-500">{user.email}</p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  logout();
                }}
                className="flex w-full items-center justify-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                <LogOut className="h-4 w-4" />
                Sign Out
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Mobile Floating Pill Bottom Navigation */}
      <nav
        className="fixed inset-x-3 bottom-3 z-30 mx-auto flex max-w-md items-center justify-around rounded-2xl border border-slate-200/90 bg-white/95 px-2 py-1.5 shadow-lg shadow-slate-900/10 backdrop-blur-md lg:hidden"
        aria-label="Mobile Bottom Navigation"
      >
        <Link
          href="/"
          className={`flex flex-col items-center gap-0.5 rounded-xl px-2.5 py-1.5 text-[11px] font-medium transition-colors ${
            pathname === "/"
              ? "bg-indigo-50 text-indigo-600"
              : "text-slate-500 hover:text-slate-800"
          }`}
        >
          <LayoutDashboard className="h-4 w-4" />
          Home
        </Link>
        <Link
          href="/transactions"
          className={`flex flex-col items-center gap-0.5 rounded-xl px-2.5 py-1.5 text-[11px] font-medium transition-colors ${
            pathname === "/transactions"
              ? "bg-indigo-50 text-indigo-600"
              : "text-slate-500 hover:text-slate-800"
          }`}
        >
          <ListOrdered className="h-4 w-4" />
          History
        </Link>
        <button
          type="button"
          onClick={() => openAddModal(null)}
          className="flex flex-col items-center gap-0.5 rounded-xl bg-indigo-600 px-3 py-1.5 text-[11px] font-semibold text-white shadow-xs transition-colors hover:bg-indigo-700"
        >
          <Plus className="h-4 w-4" />
          Add
        </button>
        <Link
          href="/loans"
          className={`flex flex-col items-center gap-0.5 rounded-xl px-2.5 py-1.5 text-[11px] font-medium transition-colors ${
            pathname === "/loans"
              ? "bg-indigo-50 text-indigo-600"
              : "text-slate-500 hover:text-slate-800"
          }`}
        >
          <HandCoins className="h-4 w-4" />
          Loans
        </Link>
        <Link
          href="/reports"
          className={`flex flex-col items-center gap-0.5 rounded-xl px-2.5 py-1.5 text-[11px] font-medium transition-colors ${
            pathname === "/reports"
              ? "bg-indigo-50 text-indigo-600"
              : "text-slate-500 hover:text-slate-800"
          }`}
        >
          <BarChart3 className="h-4 w-4" />
          Reports
        </Link>
        <Link
          href="/budget"
          className={`flex flex-col items-center gap-0.5 rounded-xl px-2.5 py-1.5 text-[11px] font-medium transition-colors ${
            pathname === "/budget"
              ? "bg-indigo-50 text-indigo-600"
              : "text-slate-500 hover:text-slate-800"
          }`}
        >
          <PiggyBank className="h-4 w-4" />
          Budget
        </Link>
      </nav>

      <ExpenseModal />
      <ToastStack toasts={toasts} dismissToast={dismissToast} />
    </div>
  );
}

function ToastStack({
  toasts,
  dismissToast,
}: {
  toasts: ReturnType<typeof useExpenses>["toasts"];
  dismissToast: (id: string) => void;
}) {
  if (toasts.length === 0) return null;

  return (
    <div className="fixed bottom-20 right-4 z-50 flex max-w-sm flex-col gap-2 lg:bottom-6 lg:right-6">
      {toasts.map((toast) => {
        const styles =
          toast.type === "error"
            ? "border-rose-200 bg-rose-50 text-rose-800"
            : toast.type === "warning"
              ? "border-amber-200 bg-amber-50 text-amber-800"
              : toast.type === "info"
                ? "border-slate-200 bg-white text-slate-800"
                : "border-emerald-200 bg-emerald-50 text-emerald-800";

        return (
          <div
            key={toast.id}
            className={`flex items-start gap-2.5 rounded-xl border px-4 py-3 text-sm shadow-md ${styles}`}
          >
            {toast.type === "success" ? (
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
            ) : (
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            )}
            <span className="flex-1 leading-snug">{toast.message}</span>
            <button
              type="button"
              onClick={() => dismissToast(toast.id)}
              className="rounded p-0.5 opacity-60 hover:opacity-100"
              aria-label="Dismiss notification"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
