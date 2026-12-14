"use client";

import { useState } from "react";
import { Landmark } from "lucide-react";
import { useExpenses } from "@/components/ExpenseProvider";

export function OpeningBalancesCard() {
  const { financeSettings, saveFinanceSettings, showToast } = useExpenses();
  const [draftOpening, setDraftOpening] = useState<string | null>(null);
  const [draftInitSavings, setDraftInitSavings] = useState<string | null>(null);
  const [savingBalance, setSavingBalance] = useState(false);

  const openingInput =
    draftOpening !== null
      ? draftOpening
      : String(financeSettings?.openingBalance ?? 0);
  const initSavingsInput =
    draftInitSavings !== null
      ? draftInitSavings
      : String(financeSettings?.initialSavingsBalance ?? 0);

  async function handleSaveBalanceSettings(e: React.FormEvent) {
    e.preventDefault();
    const opening = Number(openingInput || 0);
    const initSav = Number(initSavingsInput || 0);
    if (!Number.isFinite(opening) || !Number.isFinite(initSav) || initSav < 0) {
      showToast("error", "Please enter valid balance amounts.");
      return;
    }
    setSavingBalance(true);
    try {
      await saveFinanceSettings({
        openingBalance: opening,
        initialSavingsBalance: initSav,
      });
      setDraftOpening(null);
      setDraftInitSavings(null);
    } catch (err) {
      showToast(
        "error",
        err instanceof Error ? err.message : "Failed to save opening balances."
      );
    } finally {
      setSavingBalance(false);
    }
  }

  return (
    <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-slate-900">
            Opening Balances
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Starting balances before your recorded transactions (Available
            Balance = Opening Balance + Income − Expenses ± External Transfers).
          </p>
        </div>
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
          <Landmark className="h-4 w-4" />
        </div>
      </div>

      <form
        onSubmit={handleSaveBalanceSettings}
        className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-3 sm:items-end"
      >
        <div>
          <label
            htmlFor="opening-balance"
            className="mb-1 block text-xs font-medium text-slate-700"
          >
            Opening Main Balance (₹)
          </label>
          <input
            id="opening-balance"
            type="number"
            step="0.01"
            value={openingInput}
            onChange={(e) => setDraftOpening(e.target.value)}
            className="tabular-nums w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-slate-900 focus:border-indigo-500 focus:outline-none"
          />
        </div>

        <div>
          <label
            htmlFor="initial-savings"
            className="mb-1 block text-xs font-medium text-slate-700"
          >
            Initial Savings Balance (₹)
          </label>
          <input
            id="initial-savings"
            type="number"
            min="0"
            step="0.01"
            value={initSavingsInput}
            onChange={(e) => setDraftInitSavings(e.target.value)}
            className="tabular-nums w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-slate-900 focus:border-indigo-500 focus:outline-none"
          />
        </div>

        <div>
          <button
            type="submit"
            disabled={savingBalance}
            className="w-full rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white shadow-xs transition-colors hover:bg-indigo-700 disabled:opacity-60"
          >
            {savingBalance ? "Saving..." : "Save Balances"}
          </button>
        </div>
      </form>
    </section>
  );
}
