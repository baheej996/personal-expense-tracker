import type { AccountType, IncomeSource, LoanKind, PaymentMethod } from "./types";

export const LOAN_KINDS: Array<{
  value: LoanKind;
  label: string;
  shortLabel: string;
  /** +1 when money comes into your balance, -1 when it leaves */
  direction: 1 | -1;
  hint: string;
}> = [
  {
    value: "lent",
    label: "I lent money",
    shortLabel: "Lent",
    direction: -1,
    hint: "Money you gave someone. They now owe you — it lowers your balance but isn't counted as an expense.",
  },
  {
    value: "repaid_to_me",
    label: "I got paid back",
    shortLabel: "Got back",
    direction: 1,
    hint: "Someone returned money you lent them. It raises your balance but isn't counted as income.",
  },
  {
    value: "borrowed",
    label: "I borrowed money",
    shortLabel: "Borrowed",
    direction: 1,
    hint: "Money you took from someone. You now owe them — it raises your balance but isn't counted as income.",
  },
  {
    value: "repaid_by_me",
    label: "I repaid a debt",
    shortLabel: "Repaid",
    direction: -1,
    hint: "Money you paid back on something you borrowed. It lowers your balance but isn't counted as an expense.",
  },
];

export const LOAN_KIND_VALUES: LoanKind[] = LOAN_KINDS.map((k) => k.value);

export const PAYMENT_METHODS: PaymentMethod[] = [
  "UPI",
  "Cash",
  "Debit Card",
  "Credit Card",
  "Bank Transfer",
  "Other",
];

export const INCOME_SOURCES: Array<{
  value: IncomeSource;
  label: string;
  color: string;
}> = [
  { value: "Salary", label: "Salary", color: "#16A34A" },
  { value: "Freelance", label: "Freelance Work", color: "#0284C7" },
  { value: "Business", label: "Business", color: "#4F46E5" },
  { value: "Gifts", label: "Gifts", color: "#DB2777" },
  { value: "Other", label: "Other Income", color: "#64748B" },
];

export const INCOME_SOURCE_VALUES: IncomeSource[] = INCOME_SOURCES.map(
  (s) => s.value
);

export const ACCOUNT_OPTIONS: Array<{
  value: AccountType;
  label: string;
  shortLabel: string;
  description: string;
}> = [
  {
    value: "main",
    label: "Main Balance",
    shortLabel: "Main",
    description: "Primary spending & income pool",
  },
  {
    value: "savings",
    label: "Savings",
    shortLabel: "Savings",
    description: "Dedicated savings reserve",
  },
  {
    value: "external",
    label: "External Account",
    shortLabel: "External",
    description: "Outside bank, investment, or third party",
  },
];

export const ACCOUNT_TYPES: AccountType[] = ["main", "savings", "external"];

export interface DefaultCategorySeed {
  name: string;
  icon: string;
  color: string;
}

export const DEFAULT_CATEGORIES: DefaultCategorySeed[] = [
  { name: "Food & Dining", icon: "Utensils", color: "#EA580C" },
  { name: "Transportation", icon: "Car", color: "#2563EB" },
  { name: "Fuel", icon: "Fuel", color: "#F59E0B" },
  { name: "Shopping", icon: "ShoppingBag", color: "#9333EA" },
  { name: "Groceries", icon: "ShoppingCart", color: "#16A34A" },
  { name: "Education", icon: "GraduationCap", color: "#0284C7" },
  { name: "Entertainment", icon: "Film", color: "#DB2777" },
  { name: "Health", icon: "HeartPulse", color: "#DC2626" },
  { name: "Bills & Utilities", icon: "Zap", color: "#D97706" },
  { name: "Rent", icon: "Home", color: "#4F46E5" },
  { name: "Travel", icon: "Plane", color: "#0D9488" },
  { name: "Personal Care", icon: "Sparkles", color: "#EC4899" },
  { name: "Others", icon: "Package", color: "#64748B" },
];

export const FOOD_DINING_SUBTYPES = [
  "Breakfast",
  "Lunch",
  "Dinner",
  "Snacks & Tea",
  "Others",
] as const;

export const CATEGORY_ICON_OPTIONS = [
  "Utensils",
  "Car",
  "Fuel",
  "ShoppingBag",
  "ShoppingCart",
  "GraduationCap",
  "Film",
  "HeartPulse",
  "Zap",
  "Home",
  "Plane",
  "Sparkles",
  "Package",
  "Coffee",
  "Smartphone",
  "Dumbbell",
  "Gift",
  "BookOpen",
  "Briefcase",
  "Music",
  "Wallet",
] as const;

export const CATEGORY_COLOR_OPTIONS = [
  "#4F46E5", // Indigo
  "#2563EB", // Blue
  "#0284C7", // Sky
  "#0D9488", // Teal
  "#16A34A", // Green
  "#D97706", // Amber
  "#EA580C", // Orange
  "#DC2626", // Red
  "#DB2777", // Pink
  "#9333EA", // Purple
  "#64748B", // Slate
] as const;

export const MONTH_NAMES = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
] as const;

export const MONTH_SHORT_NAMES = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
] as const;
