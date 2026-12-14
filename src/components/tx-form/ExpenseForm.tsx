"use client";

import { useEffect, useRef, useState } from "react";
import {
  CATEGORY_COLOR_OPTIONS,
  CATEGORY_ICON_OPTIONS,
  FOOD_DINING_SUBTYPES,
} from "@/lib/constants";
import { getTodayISO } from "@/lib/format";
import type {
  AccountType,
  Expense,
  Income,
  IncomeSource,
  Loan,
  LoanKind,
  PaymentMethod,
  TransactionType,
  Transfer,
} from "@/lib/types";
import { useExpenses } from "../ExpenseProvider";
import { ExpenseFields } from "./ExpenseFields";
import { IncomeFields } from "./IncomeFields";
import { LoanFields } from "./LoanFields";
import { TransferFields } from "./TransferFields";
import { TxTypeTabs } from "./TxTypeTabs";

export interface ExpenseFormProps {
  initialType?: TransactionType;
  initialExpense?: Expense | null;
  initialIncome?: Income | null;
  initialTransfer?: Transfer | null;
  initialLoan?: Loan | null;
  transferPreset?: { fromAccount: AccountType; toAccount: AccountType } | null;
  loanPreset?: { kind: LoanKind; person?: string; amount?: number } | null;
  onSuccess?: () => void;
  onCancel?: () => void;
  isModal?: boolean;
}

function parseFoodDescription(rawDescription: string): {
  subtype: string;
  note: string;
} {
  const trimmed = rawDescription.trim();
  for (const option of FOOD_DINING_SUBTYPES) {
    if (trimmed === option) return { subtype: option, note: "" };
    const prefix = `${option} — `;
    if (trimmed.startsWith(prefix)) {
      return { subtype: option, note: trimmed.slice(prefix.length) };
    }
  }
  return { subtype: "", note: rawDescription };
}

export function ExpenseForm({
  initialType = "expense",
  initialExpense,
  initialIncome,
  initialTransfer,
  initialLoan,
  transferPreset,
  loanPreset,
  onSuccess,
  onCancel,
  isModal = false,
}: ExpenseFormProps) {
  const {
    categories,
    loans,
    addExpense,
    updateExpense,
    addIncome,
    updateIncome,
    addTransfer,
    updateTransfer,
    addLoan,
    updateLoan,
    addCategory,
  } = useExpenses();
  const amountInputRef = useRef<HTMLInputElement>(null);

  const isEditing = Boolean(initialExpense || initialIncome || initialTransfer || initialLoan);
  const resolvedInitialType: TransactionType = initialIncome
    ? "income"
    : initialTransfer
      ? "transfer"
      : initialLoan
        ? "loan"
        : initialExpense
          ? "expense"
          : initialType;

  const [txType, setTxType] = useState<TransactionType>(resolvedInitialType);

  const initialCategory = categories.find(
    (c) => c.id === initialExpense?.categoryId
  );
  const parsedInitialFood =
    initialCategory?.name === "Food & Dining" && initialExpense?.description
      ? parseFoodDescription(initialExpense.description)
      : { subtype: "", note: initialExpense?.description || "" };

  const [amount, setAmount] = useState(
    initialExpense
      ? String(initialExpense.amount)
      : initialIncome
        ? String(initialIncome.amount)
        : initialTransfer
          ? String(initialTransfer.amount)
          : initialLoan
            ? String(initialLoan.amount)
            : loanPreset?.amount
              ? String(loanPreset.amount)
              : ""
  );
  const [date, setDate] = useState(
    initialExpense?.date ||
      initialIncome?.date ||
      initialTransfer?.date ||
      initialLoan?.date ||
      getTodayISO()
  );
  const [description, setDescription] = useState(
    initialExpense
      ? parsedInitialFood.note
      : initialIncome?.description ||
          initialTransfer?.description ||
          initialLoan?.description ||
          ""
  );
  const [loanKind, setLoanKind] = useState<LoanKind>(
    initialLoan?.kind || loanPreset?.kind || "lent"
  );
  const [loanPerson, setLoanPerson] = useState(
    initialLoan?.person || loanPreset?.person || ""
  );

  const [selectedCategoryId, setSelectedCategoryId] = useState(
    initialExpense?.categoryId || ""
  );
  const categoryId = selectedCategoryId || categories[0]?.id || "";
  const isFoodAndDining =
    categories.find((c) => c.id === categoryId)?.name === "Food & Dining";
  const [foodSubtype, setFoodSubtype] = useState(parsedInitialFood.subtype);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>(
    initialExpense?.paymentMethod || "UPI"
  );

  const [incomeSource, setIncomeSource] = useState<IncomeSource>(
    initialIncome?.source || "Salary"
  );
  const [fromAccount, setFromAccount] = useState<AccountType>(
    initialTransfer?.fromAccount || transferPreset?.fromAccount || "main"
  );
  const [toAccount, setToAccount] = useState<AccountType>(
    initialTransfer?.toAccount || transferPreset?.toAccount || "savings"
  );

  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const [showNewCat, setShowNewCat] = useState(false);
  const [newCatName, setNewCatName] = useState("");
  const [newCatIcon, setNewCatIcon] = useState<string>(CATEGORY_ICON_OPTIONS[12]);
  const [newCatColor, setNewCatColor] = useState<string>(CATEGORY_COLOR_OPTIONS[0]);
  const [creatingCat, setCreatingCat] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => amountInputRef.current?.focus(), 30);
    return () => clearTimeout(timer);
  }, [initialExpense, initialIncome, initialTransfer, initialLoan, txType]);

  async function handleCreateCategory() {
    const trimmed = newCatName.trim();
    if (trimmed.length < 2) {
      setError("Custom category name must be at least 2 characters.");
      return;
    }
    setCreatingCat(true);
    setError(null);
    try {
      const created = await addCategory({
        name: trimmed,
        icon: newCatIcon,
        color: newCatColor,
      });
      setSelectedCategoryId(created.id);
      setNewCatName("");
      setShowNewCat(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create category.");
    } finally {
      setCreatingCat(false);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    const parsedAmount = Number(amount);
    if (!Number.isFinite(parsedAmount) || parsedAmount <= 0) {
      setError("Please enter a valid amount greater than ₹0.");
      amountInputRef.current?.focus();
      return;
    }
    if (!date) {
      setError("Please choose a date.");
      return;
    }

    setSaving(true);
    try {
      const trimmedNote = description.trim();

      if (txType === "expense") {
        if (!categoryId) {
          setError("Please choose a category.");
          setSaving(false);
          return;
        }
        const finalDescription =
          isFoodAndDining && foodSubtype
            ? trimmedNote
              ? `${foodSubtype} — ${trimmedNote}`
              : foodSubtype
            : trimmedNote;

        const payload = {
          amount: parsedAmount,
          categoryId,
          date,
          description: finalDescription.slice(0, 240),
          paymentMethod,
        };
        if (initialExpense) await updateExpense(initialExpense.id, payload);
        else await addExpense(payload);
      } else if (txType === "income") {
        const payload = {
          amount: parsedAmount,
          source: incomeSource,
          date,
          description: trimmedNote.slice(0, 240),
        };
        if (initialIncome) await updateIncome(initialIncome.id, payload);
        else await addIncome(payload);
      } else if (txType === "loan") {
        const person = loanPerson.trim();
        if (!person) {
          setError("Please enter the person's name.");
          setSaving(false);
          return;
        }
        const payload = {
          amount: parsedAmount,
          kind: loanKind,
          person,
          date,
          description: trimmedNote.slice(0, 240),
        };
        if (initialLoan) await updateLoan(initialLoan.id, payload);
        else await addLoan(payload);
      } else {
        if (fromAccount === toAccount) {
          setError("Source and destination accounts must be different.");
          setSaving(false);
          return;
        }
        const payload = {
          amount: parsedAmount,
          fromAccount,
          toAccount,
          date,
          description: trimmedNote.slice(0, 240),
        };
        if (initialTransfer) await updateTransfer(initialTransfer.id, payload);
        else await addTransfer(payload);
      }

      if (!isEditing && !isModal) {
        setAmount("");
        setFoodSubtype("");
        setDescription("");
        setLoanPerson("");
        setDate(getTodayISO());
        amountInputRef.current?.focus();
      }
      onSuccess?.();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to save transaction.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {!isEditing && (
        <TxTypeTabs
          txType={txType}
          onChange={(next) => {
            setTxType(next);
            setError(null);
          }}
        />
      )}

      {error && (
        <div className="rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700">
          {error}
        </div>
      )}

      <div>
        <label htmlFor="tx-amount" className="mb-1.5 block text-sm font-medium text-slate-700">
          Amount (₹) <span className="text-rose-500">*</span>
        </label>
        <div className="relative">
          <span className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-4 text-xl font-semibold text-slate-400">
            ₹
          </span>
          <input
            ref={amountInputRef}
            id="tx-amount"
            type="number"
            inputMode="decimal"
            step="0.01"
            min="0.01"
            required
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            placeholder="0"
            className="tabular-nums w-full rounded-xl border border-slate-200 bg-white py-3 pl-10 pr-4 text-2xl font-semibold text-slate-900 placeholder:text-slate-300 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
          />
        </div>
      </div>

      {txType === "expense" && (
        <ExpenseFields
          categories={categories}
          categoryId={categoryId}
          onSelectCategory={(nextId) => {
            setSelectedCategoryId(nextId);
            const nextCat = categories.find((c) => c.id === nextId);
            if (nextCat?.name !== "Food & Dining") setFoodSubtype("");
          }}
          date={date}
          onDateChange={setDate}
          isFoodAndDining={isFoodAndDining}
          foodSubtype={foodSubtype}
          onFoodSubtypeChange={setFoodSubtype}
          showNewCat={showNewCat}
          onToggleNewCat={() => setShowNewCat((v) => !v)}
          newCatName={newCatName}
          onNewCatNameChange={setNewCatName}
          newCatIcon={newCatIcon}
          onNewCatIconChange={setNewCatIcon}
          newCatColor={newCatColor}
          onNewCatColorChange={setNewCatColor}
          creatingCat={creatingCat}
          onCreateCategory={handleCreateCategory}
          paymentMethod={paymentMethod}
          onPaymentMethodChange={setPaymentMethod}
        />
      )}

      {txType === "income" && (
        <IncomeFields
          incomeSource={incomeSource}
          onSourceChange={setIncomeSource}
          date={date}
          onDateChange={setDate}
        />
      )}

      {txType === "transfer" && (
        <TransferFields
          fromAccount={fromAccount}
          toAccount={toAccount}
          onFromAccountChange={setFromAccount}
          onToAccountChange={setToAccount}
          onSwapAccounts={() => {
            setFromAccount(toAccount);
            setToAccount(fromAccount);
          }}
          isInternalTransfer={fromAccount !== "external" && toAccount !== "external"}
          date={date}
          onDateChange={setDate}
        />
      )}

      {txType === "loan" && (
        <LoanFields
          loans={loans}
          editingLoanId={initialLoan?.id ?? null}
          kind={loanKind}
          onKindChange={setLoanKind}
          person={loanPerson}
          onPersonChange={setLoanPerson}
          date={date}
          onDateChange={setDate}
        />
      )}

      <div>
        <label htmlFor="tx-description" className="mb-1.5 block text-sm font-medium text-slate-700">
          Description / Note <span className="font-normal text-slate-400">(optional)</span>
        </label>
        <input
          id="tx-description"
          type="text"
          maxLength={240}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder={
            txType === "income"
              ? "e.g., Monthly salary, Client invoice #12"
              : txType === "transfer"
                ? "e.g., Monthly emergency fund deposit"
                : txType === "loan"
                  ? "e.g., For rent, to be returned next month"
                  : "e.g., Lunch with team, Metro card recharge"
          }
          className="w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
        />
      </div>

      <div className="flex items-center justify-end gap-2.5 pt-2">
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            disabled={saving}
            className="rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50"
          >
            Cancel
          </button>
        )}
        <button
          type="submit"
          disabled={saving}
          className={`inline-flex items-center justify-center gap-2 rounded-lg px-5 py-2.5 text-sm font-medium text-white shadow-xs transition-colors disabled:opacity-60 ${
            txType === "income"
              ? "bg-emerald-600 hover:bg-emerald-700"
              : txType === "transfer"
                ? "bg-sky-600 hover:bg-sky-700"
                : txType === "loan"
                  ? "bg-amber-600 hover:bg-amber-700"
                  : "bg-indigo-600 hover:bg-indigo-700"
          }`}
        >
          {saving
            ? "Saving..."
            : isEditing
              ? "Save Changes"
              : txType === "income"
                ? "Add Income"
                : txType === "transfer"
                  ? "Record Transfer"
                  : txType === "loan"
                    ? loanKind === "repaid_to_me" || loanKind === "repaid_by_me"
                      ? "Record Repayment"
                      : loanKind === "lent"
                        ? "Record Lending"
                        : "Record Borrowing"
                    : "Add Expense"}
        </button>
      </div>
    </form>
  );
}
