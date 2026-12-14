"use client";

import { useEffect } from "react";
import { X } from "lucide-react";
import { useExpenses } from "./ExpenseProvider";
import { ExpenseForm } from "./tx-form/ExpenseForm";

export { ExpenseForm } from "./tx-form/ExpenseForm";

export function ExpenseModal() {
  const {
    isAddModalOpen,
    modalInitialType,
    editingExpense,
    editingIncome,
    editingTransfer,
    editingLoan,
    modalTransferPreset,
    modalLoanPreset,
    closeAddModal,
  } = useExpenses();

  useEffect(() => {
    if (!isAddModalOpen) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") closeAddModal();
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isAddModalOpen, closeAddModal]);

  if (!isAddModalOpen) return null;

  const isEditing = Boolean(editingExpense || editingIncome || editingTransfer || editingLoan);
  const modalTitle = editingExpense
    ? "Edit Expense"
    : editingIncome
      ? "Edit Income"
      : editingTransfer
        ? "Edit Transfer"
        : editingLoan
          ? "Edit Debt Entry"
          : "Add Transaction";

  const modalKey =
    editingExpense?.id ||
    editingIncome?.id ||
    editingTransfer?.id ||
    editingLoan?.id ||
    `${modalInitialType}-${modalTransferPreset?.fromAccount ?? ""}-${modalTransferPreset?.toAccount ?? ""}-${modalLoanPreset?.kind ?? ""}-${modalLoanPreset?.person ?? ""}`;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/40 p-0 backdrop-blur-[1px] sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="tx-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) closeAddModal();
      }}
    >
      <div className="max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-t-2xl border border-slate-200 bg-white p-6 shadow-xl sm:rounded-xl">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h2
              id="tx-modal-title"
              className="text-lg font-semibold text-slate-900"
            >
              {modalTitle}
            </h2>
            <p className="text-xs text-slate-500">
              {isEditing
                ? "Update transaction details below"
                : "Record an expense, income, transfer, or debt"}
            </p>
          </div>
          <button
            type="button"
            onClick={closeAddModal}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
            aria-label="Close modal"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <ExpenseForm
          key={modalKey}
          initialType={modalInitialType}
          initialExpense={editingExpense}
          initialIncome={editingIncome}
          initialTransfer={editingTransfer}
          initialLoan={editingLoan}
          transferPreset={modalTransferPreset}
          loanPreset={modalLoanPreset}
          onSuccess={closeAddModal}
          onCancel={closeAddModal}
          isModal
        />
      </div>
    </div>
  );
}
