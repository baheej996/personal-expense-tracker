"use client";

import { useRef, useState } from "react";
import { Download, FileSpreadsheet, Upload } from "lucide-react";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { useExpenses } from "@/components/ExpenseProvider";
import { loanBalanceDelta } from "@/lib/finance";
import { escapeCsvCell, getTodayISO } from "@/lib/format";
import type { BackupPayload, BackupPayloadV2 } from "@/lib/types";

export function BackupRestoreSection() {
  const {
    categories,
    expenses,
    budgets,
    incomes,
    transfers,
    loans,
    categoryBudgets,
    savingsGoals,
    rollovers,
    financeSettings,
    categoryMap,
    restoreBackup,
    showToast,
  } = useExpenses();

  const fileInputRef = useRef<HTMLInputElement>(null);
  const [pendingBackup, setPendingBackup] = useState<BackupPayload | null>(null);
  const [restoreMode, setRestoreMode] = useState<"merge" | "replace">("merge");
  const [restoring, setRestoring] = useState(false);
  const [confirmReplaceOpen, setConfirmReplaceOpen] = useState(false);

  function handleExportAllCsv() {
    const totalCount = expenses.length + incomes.length + transfers.length + loans.length;
    if (totalCount === 0) {
      showToast("info", "No transactions to export yet.");
      return;
    }

    const header = [
      "Date",
      "Type",
      "Category / Source / Route",
      "Description",
      "Payment Method",
      "Amount (INR)",
    ];
    const rows = [
      header.map(escapeCsvCell).join(","),
      ...incomes.map((inc) =>
        [
          inc.date,
          "Income",
          inc.source,
          inc.description || "",
          "-",
          inc.amount.toFixed(2),
        ]
          .map(escapeCsvCell)
          .join(",")
      ),
      ...expenses.map((exp) =>
        [
          exp.date,
          "Expense",
          categoryMap.get(exp.categoryId)?.name ?? "Others",
          exp.description || "",
          exp.paymentMethod,
          exp.amount.toFixed(2),
        ]
          .map(escapeCsvCell)
          .join(",")
      ),
      ...transfers.map((tr) =>
        [
          tr.date,
          "Transfer",
          `${tr.fromAccount} -> ${tr.toAccount}`,
          tr.description || "",
          "-",
          tr.amount.toFixed(2),
        ]
          .map(escapeCsvCell)
          .join(",")
      ),
      ...loans.map((ln) =>
        [
          ln.date,
          "Debt",
          `${ln.kind} (${ln.person})`,
          ln.description || "",
          "-",
          (loanBalanceDelta(ln.kind, ln.amount)).toFixed(2),
        ]
          .map(escapeCsvCell)
          .join(",")
      ),
    ];

    const blob = new Blob([rows.join("\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `fintrack-all-transactions-${getTodayISO()}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    showToast("success", `Exported ${totalCount} transactions to CSV.`);
  }

  function handleExportBackupJson() {
    const payload: BackupPayloadV2 = {
      version: 2,
      exportedAt: new Date().toISOString(),
      categories: categories.map((c) => ({
        id: c.id,
        name: c.name,
        icon: c.icon,
        color: c.color,
        isDefault: c.isDefault,
      })),
      expenses: expenses.map((e) => ({
        id: e.id,
        amount: e.amount,
        categoryName: categoryMap.get(e.categoryId)?.name ?? "Others",
        date: e.date,
        description: e.description,
        paymentMethod: e.paymentMethod,
      })),
      budgets: budgets.map((b) => ({
        year: b.year,
        month: b.month,
        amountLimit: b.amountLimit,
      })),
      incomes: incomes.map((i) => ({
        id: i.id,
        amount: i.amount,
        source: i.source,
        date: i.date,
        description: i.description,
      })),
      transfers: transfers.map((t) => ({
        id: t.id,
        amount: t.amount,
        fromAccount: t.fromAccount,
        toAccount: t.toAccount,
        date: t.date,
        description: t.description,
        rolloverKey: t.rolloverKey ?? null,
      })),
      loans: loans.map((l) => ({
        id: l.id,
        amount: l.amount,
        kind: l.kind,
        person: l.person,
        date: l.date,
        description: l.description,
      })),
      categoryBudgets: categoryBudgets.map((cb) => ({
        categoryName: categoryMap.get(cb.categoryId)?.name ?? "Others",
        year: cb.year,
        month: cb.month,
        allocatedAmount: cb.allocatedAmount,
        rolloverAmount: cb.rolloverAmount,
        adjustmentAmount: cb.adjustmentAmount,
      })),
      savingsGoals: savingsGoals.map((sg) => ({
        year: sg.year,
        month: sg.month,
        targetAmount: sg.targetAmount,
      })),
      rollovers: rollovers.map((r) => ({
        fromYear: r.fromYear,
        fromMonth: r.fromMonth,
        toYear: r.toYear,
        toMonth: r.toMonth,
        categoryName: categoryMap.get(r.categoryId)?.name ?? "Others",
        action: r.action,
        amount: r.amount,
      })),
      financeSettings: financeSettings
        ? {
            openingBalance: financeSettings.openingBalance,
            initialSavingsBalance: financeSettings.initialSavingsBalance,
          }
        : undefined,
    };

    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `fintrack-backup-${getTodayISO()}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast("success", "Full JSON backup downloaded.");
  }

  async function handleBackupFileSelect(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as BackupPayload;
      if (
        !parsed ||
        (parsed.version !== 1 && parsed.version !== 2) ||
        !Array.isArray(parsed.expenses)
      ) {
        showToast("error", "Invalid FinTrack backup JSON file.");
        return;
      }
      setPendingBackup(parsed);
    } catch {
      showToast("error", "Could not read backup file. Ensure it is valid JSON.");
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  }

  async function executeRestore(mode: "merge" | "replace") {
    if (!pendingBackup) return;
    setRestoring(true);
    try {
      await restoreBackup(pendingBackup, mode);
      setPendingBackup(null);
      setConfirmReplaceOpen(false);
    } catch (err) {
      showToast(
        "error",
        err instanceof Error ? err.message : "Failed to restore backup."
      );
    } finally {
      setRestoring(false);
    }
  }

  const totalTxCount = expenses.length + incomes.length + transfers.length + loans.length;

  return (
    <>
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6">
          <h2 className="text-base font-semibold text-slate-900">
            Export Financial Records
          </h2>
          <p className="mt-1 text-xs text-slate-500">
            Download all expenses, income, transfers, and debts as CSV or a complete
            JSON backup.
          </p>

          <div className="mt-5 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={handleExportAllCsv}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50"
            >
              <FileSpreadsheet className="h-4 w-4 text-emerald-600" />
              Export All to CSV ({totalTxCount})
            </button>

            <button
              type="button"
              onClick={handleExportBackupJson}
              className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-medium text-white shadow-xs transition-colors hover:bg-indigo-700"
            >
              <Download className="h-4 w-4" />
              Download JSON Backup
            </button>
          </div>
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6">
          <h2 className="text-base font-semibold text-slate-900">
            Restore from Backup
          </h2>
          <p className="mt-1 text-xs text-slate-500">
            Import a FinTrack v1 or v2 JSON backup file into your account.
          </p>

          <div className="mt-5">
            <input
              ref={fileInputRef}
              type="file"
              accept="application/json,.json"
              onChange={handleBackupFileSelect}
              className="hidden"
              id="backup-file-input"
            />
            <label
              htmlFor="backup-file-input"
              className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50"
            >
              <Upload className="h-4 w-4 text-indigo-600" />
              Choose Backup File (.json)
            </label>
          </div>

          {pendingBackup && (
            <div className="mt-4 space-y-3 rounded-xl border border-indigo-100 bg-indigo-50/60 p-4">
              <p className="text-sm font-medium text-slate-900">
                Backup loaded (v{pendingBackup.version}):{" "}
                {pendingBackup.expenses.length} expenses
                {pendingBackup.version === 2 &&
                  `, ${pendingBackup.incomes?.length ?? 0} incomes, ${
                    pendingBackup.transfers?.length ?? 0
                  } transfers, ${pendingBackup.loans?.length ?? 0} debt entries`}
              </p>
              <div className="flex flex-wrap gap-3 text-xs">
                <label className="flex items-center gap-1.5 text-slate-700">
                  <input
                    type="radio"
                    name="restoreMode"
                    checked={restoreMode === "merge"}
                    onChange={() => setRestoreMode("merge")}
                  />
                  Merge with existing records
                </label>
                <label className="flex items-center gap-1.5 text-slate-700">
                  <input
                    type="radio"
                    name="restoreMode"
                    checked={restoreMode === "replace"}
                    onChange={() => setRestoreMode("replace")}
                  />
                  Replace all existing data
                </label>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={restoring}
                  onClick={() => {
                    if (restoreMode === "replace") {
                      setConfirmReplaceOpen(true);
                    } else {
                      executeRestore("merge");
                    }
                  }}
                  className="rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-medium text-white hover:bg-indigo-700 disabled:opacity-50"
                >
                  {restoring ? "Restoring..." : "Restore Backup"}
                </button>
                <button
                  type="button"
                  onClick={() => setPendingBackup(null)}
                  className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>
              </div>
            </div>
          )}
        </section>
      </div>

      <ConfirmDialog
        open={confirmReplaceOpen}
        title="Replace All Existing Data?"
        description="Restoring in Replace mode will delete all your current expenses, incomes, transfers, debts, budgets, savings goals, and custom categories before importing the backup. This cannot be undone."
        confirmLabel="Replace & Restore"
        loading={restoring}
        onConfirm={() => executeRestore("replace")}
        onCancel={() => !restoring && setConfirmReplaceOpen(false)}
      />
    </>
  );
}
