"use client";

import { Database, ShieldCheck } from "lucide-react";
import { useExpenses } from "@/components/ExpenseProvider";
import { InstallAppCard } from "@/components/InstallAppCard";
import { BackupRestoreSection } from "@/components/settings/BackupRestoreSection";
import { CategoriesManagerCard } from "@/components/settings/CategoriesManagerCard";
import { OpeningBalancesCard } from "@/components/settings/OpeningBalancesCard";

export default function SettingsPage() {
  const { user, storageMode } = useExpenses();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          Settings & Data Management
        </h1>
        <p className="mt-0.5 text-sm text-slate-500">
          Configure opening balances, manage categories, export CSV, and restore
          backups
        </p>
      </div>

      <OpeningBalancesCard />

      <CategoriesManagerCard />

      <BackupRestoreSection />

      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1">
            <h2 className="text-base font-semibold text-slate-900">
              Account & Storage Security
            </h2>
            <p className="text-xs text-slate-500">
              Signed in as{" "}
              <strong className="text-slate-700">{user?.email}</strong>. All
              records are strictly isolated to your account.
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-1 text-xs text-slate-600">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-2.5 py-1 font-medium">
                <Database className="h-3.5 w-3.5 text-indigo-600" />
                {storageMode === "supabase"
                  ? "Supabase PostgreSQL + RLS"
                  : "Persistent Local SQLite Database"}
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 font-medium text-emerald-700">
                <ShieldCheck className="h-3.5 w-3.5" />
                User-scoped data access
              </span>
            </div>
          </div>
        </div>
      </section>

      <InstallAppCard />
    </div>
  );
}
