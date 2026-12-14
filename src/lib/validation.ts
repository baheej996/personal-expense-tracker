import {
  ACCOUNT_TYPES,
  INCOME_SOURCE_VALUES,
  LOAN_KIND_VALUES,
  PAYMENT_METHODS,
} from "./constants";
import type {
  AccountType,
  IncomeSource,
  LoanKind,
  PaymentMethod,
  RolloverAction,
} from "./types";

function validateIsoDate(rawDate: unknown): { valid: boolean; date?: string; error?: string } {
  const date = typeof rawDate === "string" ? rawDate.trim() : "";
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    return { valid: false, error: "Please select a valid date (YYYY-MM-DD)." };
  }
  const [y, m, d] = date.split("-").map(Number);
  const parsed = new Date(y, m - 1, d);
  if (
    parsed.getFullYear() !== y ||
    parsed.getMonth() !== m - 1 ||
    parsed.getDate() !== d
  ) {
    return { valid: false, error: "Please enter a valid calendar date." };
  }
  return { valid: true, date };
}

function validatePositiveAmount(raw: unknown): { valid: boolean; amount?: number; error?: string } {
  const rawAmount = Number(raw);
  if (!Number.isFinite(rawAmount) || rawAmount <= 0) {
    return { valid: false, error: "Please enter a valid amount greater than ₹0." };
  }
  if (rawAmount > 100000000) {
    return { valid: false, error: "Amount exceeds maximum allowed limit." };
  }
  return { valid: true, amount: Math.round(rawAmount * 100) / 100 };
}

export function validateExpenseInput(input: unknown): {
  valid: boolean;
  error?: string;
  data?: {
    amount: number;
    categoryId: string;
    date: string;
    description: string;
    paymentMethod: PaymentMethod;
  };
} {
  if (!input || typeof input !== "object") {
    return { valid: false, error: "Invalid request payload." };
  }

  const body = input as Record<string, unknown>;
  const amtCheck = validatePositiveAmount(body.amount);
  if (!amtCheck.valid || amtCheck.amount === undefined) {
    return { valid: false, error: amtCheck.error };
  }

  const categoryId = typeof body.categoryId === "string" ? body.categoryId.trim() : "";
  if (!categoryId) {
    return { valid: false, error: "Please select an expense category." };
  }

  const dateCheck = validateIsoDate(body.date);
  if (!dateCheck.valid || !dateCheck.date) {
    return { valid: false, error: dateCheck.error };
  }

  const description =
    typeof body.description === "string" ? body.description.trim().slice(0, 240) : "";

  const paymentMethod = body.paymentMethod as PaymentMethod;
  if (!PAYMENT_METHODS.includes(paymentMethod)) {
    return { valid: false, error: "Please select a valid payment method." };
  }

  return {
    valid: true,
    data: {
      amount: amtCheck.amount,
      categoryId,
      date: dateCheck.date,
      description,
      paymentMethod,
    },
  };
}

export function validateIncomeInput(input: unknown): {
  valid: boolean;
  error?: string;
  data?: {
    amount: number;
    source: IncomeSource;
    date: string;
    description: string;
  };
} {
  if (!input || typeof input !== "object") {
    return { valid: false, error: "Invalid request payload." };
  }

  const body = input as Record<string, unknown>;
  const amtCheck = validatePositiveAmount(body.amount);
  if (!amtCheck.valid || amtCheck.amount === undefined) {
    return { valid: false, error: amtCheck.error };
  }

  const source = body.source as IncomeSource;
  if (!INCOME_SOURCE_VALUES.includes(source)) {
    return { valid: false, error: "Please select a valid income source." };
  }

  const dateCheck = validateIsoDate(body.date);
  if (!dateCheck.valid || !dateCheck.date) {
    return { valid: false, error: dateCheck.error };
  }

  const description =
    typeof body.description === "string" ? body.description.trim().slice(0, 240) : "";

  return {
    valid: true,
    data: {
      amount: amtCheck.amount,
      source,
      date: dateCheck.date,
      description,
    },
  };
}

export function validateTransferInput(input: unknown): {
  valid: boolean;
  error?: string;
  data?: {
    amount: number;
    fromAccount: AccountType;
    toAccount: AccountType;
    date: string;
    description: string;
  };
} {
  if (!input || typeof input !== "object") {
    return { valid: false, error: "Invalid request payload." };
  }

  const body = input as Record<string, unknown>;
  const amtCheck = validatePositiveAmount(body.amount);
  if (!amtCheck.valid || amtCheck.amount === undefined) {
    return { valid: false, error: amtCheck.error };
  }

  const fromAccount = body.fromAccount as AccountType;
  const toAccount = body.toAccount as AccountType;

  if (!ACCOUNT_TYPES.includes(fromAccount) || !ACCOUNT_TYPES.includes(toAccount)) {
    return { valid: false, error: "Please select valid transfer accounts." };
  }

  if (fromAccount === toAccount) {
    return { valid: false, error: "Source and destination accounts must be different." };
  }

  const dateCheck = validateIsoDate(body.date);
  if (!dateCheck.valid || !dateCheck.date) {
    return { valid: false, error: dateCheck.error };
  }

  const description =
    typeof body.description === "string" ? body.description.trim().slice(0, 240) : "";

  return {
    valid: true,
    data: {
      amount: amtCheck.amount,
      fromAccount,
      toAccount,
      date: dateCheck.date,
      description,
    },
  };
}

export function validateLoanInput(input: unknown): {
  valid: boolean;
  error?: string;
  data?: {
    amount: number;
    kind: LoanKind;
    person: string;
    date: string;
    description: string;
  };
} {
  if (!input || typeof input !== "object") {
    return { valid: false, error: "Invalid request payload." };
  }

  const body = input as Record<string, unknown>;
  const amtCheck = validatePositiveAmount(body.amount);
  if (!amtCheck.valid || amtCheck.amount === undefined) {
    return { valid: false, error: amtCheck.error };
  }

  const kind = body.kind as LoanKind;
  if (!LOAN_KIND_VALUES.includes(kind)) {
    return { valid: false, error: "Please choose what kind of debt entry this is." };
  }

  const person =
    typeof body.person === "string" ? body.person.trim().replace(/\s+/g, " ").slice(0, 60) : "";
  if (!person) {
    return { valid: false, error: "Please enter the person's name." };
  }

  const dateCheck = validateIsoDate(body.date);
  if (!dateCheck.valid || !dateCheck.date) {
    return { valid: false, error: dateCheck.error };
  }

  const description =
    typeof body.description === "string" ? body.description.trim().slice(0, 240) : "";

  return {
    valid: true,
    data: { amount: amtCheck.amount, kind, person, date: dateCheck.date, description },
  };
}

export function validateCategoryInput(input: unknown): {
  valid: boolean;
  error?: string;
  data?: {
    name: string;
    icon: string;
    color: string;
  };
} {
  if (!input || typeof input !== "object") {
    return { valid: false, error: "Invalid category payload." };
  }

  const body = input as Record<string, unknown>;
  const name = typeof body.name === "string" ? body.name.trim() : "";
  if (name.length < 2 || name.length > 40) {
    return { valid: false, error: "Category name must be between 2 and 40 characters." };
  }

  const icon = typeof body.icon === "string" && body.icon.trim() ? body.icon.trim() : "Package";
  const color =
    typeof body.color === "string" && /^#[0-9A-Fa-f]{6}$/.test(body.color.trim())
      ? body.color.trim()
      : "#4F46E5";

  return {
    valid: true,
    data: { name, icon, color },
  };
}

export function validateBudgetInput(input: unknown): {
  valid: boolean;
  error?: string;
  data?: {
    year: number;
    month: number;
    amountLimit: number;
    applyAsDefault?: boolean;
  };
} {
  if (!input || typeof input !== "object") {
    return { valid: false, error: "Invalid budget payload." };
  }

  const body = input as Record<string, unknown>;
  const year = Number(body.year);
  const month = Number(body.month);
  const amountLimit = Number(body.amountLimit);
  const applyAsDefault = Boolean(body.applyAsDefault);

  const isDefaultSlot = year === 0 && month === 0;
  const isMonthSlot =
    Number.isInteger(year) &&
    year >= 2000 &&
    year <= 2100 &&
    Number.isInteger(month) &&
    month >= 1 &&
    month <= 12;

  if (!isDefaultSlot && !isMonthSlot) {
    return { valid: false, error: "Invalid budget month or year." };
  }

  if (!Number.isFinite(amountLimit) || amountLimit < 0 || amountLimit > 100000000) {
    return { valid: false, error: "Please enter a valid budget amount." };
  }

  return {
    valid: true,
    data: {
      year,
      month,
      amountLimit: Math.round(amountLimit * 100) / 100,
      applyAsDefault,
    },
  };
}

export function validateCategoryBudgetsInput(input: unknown): {
  valid: boolean;
  error?: string;
  data?: {
    year: number;
    month: number;
    items: Array<{
      categoryId: string;
      allocatedAmount: number;
      adjustmentAmount: number;
    }>;
  };
} {
  if (!input || typeof input !== "object") {
    return { valid: false, error: "Invalid category budget payload." };
  }

  const body = input as Record<string, unknown>;
  const year = Number(body.year);
  const month = Number(body.month);

  if (
    !Number.isInteger(year) ||
    year < 2000 ||
    year > 2100 ||
    !Number.isInteger(month) ||
    month < 1 ||
    month > 12
  ) {
    return { valid: false, error: "Invalid month or year." };
  }

  if (!Array.isArray(body.items) || body.items.length === 0) {
    return { valid: false, error: "No category budget allocations provided." };
  }

  const items: Array<{
    categoryId: string;
    allocatedAmount: number;
    adjustmentAmount: number;
  }> = [];

  for (const raw of body.items) {
    if (!raw || typeof raw !== "object") {
      return { valid: false, error: "Invalid category allocation entry." };
    }
    const item = raw as Record<string, unknown>;
    const categoryId = typeof item.categoryId === "string" ? item.categoryId.trim() : "";
    if (!categoryId) {
      return { valid: false, error: "Missing category ID." };
    }

    const allocatedAmount = Number(item.allocatedAmount ?? 0);
    const adjustmentAmount = Number(item.adjustmentAmount ?? 0);

    if (
      !Number.isFinite(allocatedAmount) ||
      allocatedAmount < 0 ||
      allocatedAmount > 100000000
    ) {
      return { valid: false, error: "Allocated budget must be ₹0 or greater." };
    }

    if (
      !Number.isFinite(adjustmentAmount) ||
      adjustmentAmount < -100000000 ||
      adjustmentAmount > 100000000
    ) {
      return { valid: false, error: "Invalid budget adjustment amount." };
    }

    items.push({
      categoryId,
      allocatedAmount: Math.round(allocatedAmount * 100) / 100,
      adjustmentAmount: Math.round(adjustmentAmount * 100) / 100,
    });
  }

  return { valid: true, data: { year, month, items } };
}

export function validateSavingsGoalInput(input: unknown): {
  valid: boolean;
  error?: string;
  data?: {
    year: number;
    month: number;
    targetAmount: number;
    applyAsDefault?: boolean;
  };
} {
  if (!input || typeof input !== "object") {
    return { valid: false, error: "Invalid savings goal payload." };
  }

  const body = input as Record<string, unknown>;
  const year = Number(body.year);
  const month = Number(body.month);
  const targetAmount = Number(body.targetAmount);
  const applyAsDefault = Boolean(body.applyAsDefault);

  const isDefaultSlot = year === 0 && month === 0;
  const isMonthSlot =
    Number.isInteger(year) &&
    year >= 2000 &&
    year <= 2100 &&
    Number.isInteger(month) &&
    month >= 1 &&
    month <= 12;

  if (!isDefaultSlot && !isMonthSlot) {
    return { valid: false, error: "Invalid savings goal month or year." };
  }

  if (!Number.isFinite(targetAmount) || targetAmount < 0 || targetAmount > 100000000) {
    return { valid: false, error: "Please enter a valid savings target amount." };
  }

  return {
    valid: true,
    data: {
      year,
      month,
      targetAmount: Math.round(targetAmount * 100) / 100,
      applyAsDefault,
    },
  };
}

const ROLLOVER_ACTIONS: RolloverAction[] = [
  "carry_forward",
  "to_savings",
  "to_unallocated",
  "skip",
];

export function validateRolloverInput(input: unknown): {
  valid: boolean;
  error?: string;
  data?: {
    fromYear: number;
    fromMonth: number;
    toYear: number;
    toMonth: number;
    items: Array<{
      categoryId: string;
      action: RolloverAction;
      amount: number;
    }>;
  };
} {
  if (!input || typeof input !== "object") {
    return { valid: false, error: "Invalid rollover payload." };
  }

  const body = input as Record<string, unknown>;
  const fromYear = Number(body.fromYear);
  const fromMonth = Number(body.fromMonth);
  const toYear = Number(body.toYear);
  const toMonth = Number(body.toMonth);

  if (
    !Number.isInteger(fromYear) ||
    fromYear < 2000 ||
    fromYear > 2100 ||
    !Number.isInteger(fromMonth) ||
    fromMonth < 1 ||
    fromMonth > 12 ||
    !Number.isInteger(toYear) ||
    toYear < 2000 ||
    toYear > 2100 ||
    !Number.isInteger(toMonth) ||
    toMonth < 1 ||
    toMonth > 12
  ) {
    return { valid: false, error: "Invalid source or target month." };
  }

  if (fromYear === toYear && fromMonth === toMonth) {
    return { valid: false, error: "Source and target months must be different." };
  }

  if (!Array.isArray(body.items) || body.items.length === 0) {
    return { valid: false, error: "No rollover items provided." };
  }

  const items: Array<{ categoryId: string; action: RolloverAction; amount: number }> = [];
  for (const raw of body.items) {
    if (!raw || typeof raw !== "object") {
      return { valid: false, error: "Invalid rollover entry." };
    }
    const item = raw as Record<string, unknown>;
    const categoryId = typeof item.categoryId === "string" ? item.categoryId.trim() : "";
    const action = item.action as RolloverAction;
    const amount = Number(item.amount ?? 0);

    if (!categoryId || !ROLLOVER_ACTIONS.includes(action)) {
      return { valid: false, error: "Invalid rollover category or action." };
    }

    if (!Number.isFinite(amount) || amount < 0 || amount > 100000000) {
      return { valid: false, error: "Invalid rollover amount." };
    }

    items.push({
      categoryId,
      action,
      amount: Math.round(amount * 100) / 100,
    });
  }

  return {
    valid: true,
    data: { fromYear, fromMonth, toYear, toMonth, items },
  };
}

export function validateFinanceSettingsInput(input: unknown): {
  valid: boolean;
  error?: string;
  data?: {
    openingBalance: number;
    initialSavingsBalance: number;
  };
} {
  if (!input || typeof input !== "object") {
    return { valid: false, error: "Invalid settings payload." };
  }
  const body = input as Record<string, unknown>;
  const openingBalance = Number(body.openingBalance ?? 0);
  const initialSavingsBalance = Number(body.initialSavingsBalance ?? 0);

  if (
    !Number.isFinite(openingBalance) ||
    openingBalance < -100000000 ||
    openingBalance > 100000000
  ) {
    return { valid: false, error: "Invalid opening balance." };
  }

  if (
    !Number.isFinite(initialSavingsBalance) ||
    initialSavingsBalance < 0 ||
    initialSavingsBalance > 100000000
  ) {
    return { valid: false, error: "Initial savings balance must be ₹0 or greater." };
  }

  return {
    valid: true,
    data: {
      openingBalance: Math.round(openingBalance * 100) / 100,
      initialSavingsBalance: Math.round(initialSavingsBalance * 100) / 100,
    },
  };
}
