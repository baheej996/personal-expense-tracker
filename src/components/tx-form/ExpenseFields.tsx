"use client";

import { Plus } from "lucide-react";
import {
  CATEGORY_COLOR_OPTIONS,
  CATEGORY_ICON_OPTIONS,
  FOOD_DINING_SUBTYPES,
  PAYMENT_METHODS,
} from "@/lib/constants";
import type { Category, PaymentMethod } from "@/lib/types";
import { CategoryIcon } from "../CategoryIcon";

interface ExpenseFieldsProps {
  categories: Category[];
  categoryId: string;
  onSelectCategory: (id: string) => void;
  date: string;
  onDateChange: (date: string) => void;
  isFoodAndDining: boolean;
  foodSubtype: string;
  onFoodSubtypeChange: (val: string) => void;
  showNewCat: boolean;
  onToggleNewCat: () => void;
  newCatName: string;
  onNewCatNameChange: (val: string) => void;
  newCatIcon: string;
  onNewCatIconChange: (icon: string) => void;
  newCatColor: string;
  onNewCatColorChange: (color: string) => void;
  creatingCat: boolean;
  onCreateCategory: () => void;
  paymentMethod: PaymentMethod;
  onPaymentMethodChange: (pm: PaymentMethod) => void;
}

export function ExpenseFields({
  categories,
  categoryId,
  onSelectCategory,
  date,
  onDateChange,
  isFoodAndDining,
  foodSubtype,
  onFoodSubtypeChange,
  showNewCat,
  onToggleNewCat,
  newCatName,
  onNewCatNameChange,
  newCatIcon,
  onNewCatIconChange,
  newCatColor,
  onNewCatColorChange,
  creatingCat,
  onCreateCategory,
  paymentMethod,
  onPaymentMethodChange,
}: ExpenseFieldsProps) {
  return (
    <>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <div className="mb-1.5 flex items-center justify-between">
            <label
              htmlFor="expense-category"
              className="block text-sm font-medium text-slate-700"
            >
              Category <span className="text-rose-500">*</span>
            </label>
            <button
              type="button"
              onClick={onToggleNewCat}
              className="inline-flex items-center gap-1 text-xs font-medium text-indigo-600 hover:text-indigo-700"
            >
              <Plus className="h-3.5 w-3.5" />
              {showNewCat ? "Close" : "Custom"}
            </button>
          </div>
          <select
            id="expense-category"
            value={categoryId}
            onChange={(e) => onSelectCategory(e.target.value)}
            required
            className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
          >
            {categories.map((cat) => (
              <option key={cat.id} value={cat.id}>
                {cat.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor="tx-date"
            className="mb-1.5 block text-sm font-medium text-slate-700"
          >
            Date <span className="text-rose-500">*</span>
          </label>
          <input
            id="tx-date"
            type="date"
            required
            value={date}
            onChange={(e) => onDateChange(e.target.value)}
            className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
          />
        </div>
      </div>

      {isFoodAndDining && (
        <div className="rounded-xl border border-orange-100 bg-orange-50/50 p-3">
          <div className="mb-2 flex items-center justify-between">
            <span className="text-xs font-medium text-slate-700">
              Meal / Type{" "}
              <span className="font-normal text-slate-400">(optional)</span>
            </span>
            {foodSubtype && (
              <button
                type="button"
                onClick={() => onFoodSubtypeChange("")}
                className="text-[11px] font-medium text-slate-500 hover:text-slate-700"
              >
                Clear
              </button>
            )}
          </div>
          <div className="flex flex-wrap gap-1.5">
            {FOOD_DINING_SUBTYPES.map((option) => {
              const active = foodSubtype === option;
              return (
                <button
                  key={option}
                  type="button"
                  onClick={() => onFoodSubtypeChange(active ? "" : option)}
                  className={`rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors ${
                    active
                      ? "border-orange-500 bg-white text-orange-700 shadow-2xs ring-1 ring-orange-500/20"
                      : "border-slate-200 bg-white/80 text-slate-600 hover:bg-white"
                  }`}
                >
                  {option}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {showNewCat && (
        <div className="space-y-3 rounded-xl border border-indigo-100 bg-indigo-50/50 p-3.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wide text-indigo-700">
              New Custom Category
            </span>
          </div>
          <div className="flex gap-2">
            <input
              type="text"
              value={newCatName}
              onChange={(e) => onNewCatNameChange(e.target.value)}
              placeholder="e.g., Pet Care, Subscriptions"
              className="flex-1 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
            />
            <button
              type="button"
              onClick={onCreateCategory}
              disabled={creatingCat}
              className="rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-medium text-white hover:bg-indigo-700 disabled:opacity-50"
            >
              {creatingCat ? "Adding..." : "Add"}
            </button>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            {CATEGORY_ICON_OPTIONS.slice(12)
              .concat(CATEGORY_ICON_OPTIONS.slice(0, 6))
              .map((icon) => (
                <button
                  key={icon}
                  type="button"
                  onClick={() => onNewCatIconChange(icon)}
                  className={`flex h-7 w-7 items-center justify-center rounded-md border text-slate-600 ${
                    newCatIcon === icon
                      ? "border-indigo-600 bg-white text-indigo-600 ring-1 ring-indigo-600"
                      : "border-slate-200 bg-white/70 hover:bg-white"
                  }`}
                  title={icon}
                >
                  <CategoryIcon name={icon} className="h-3.5 w-3.5" />
                </button>
              ))}
            <span className="mx-1 h-4 w-px bg-slate-200" />
            {CATEGORY_COLOR_OPTIONS.slice(0, 7).map((color) => (
              <button
                key={color}
                type="button"
                onClick={() => onNewCatColorChange(color)}
                className={`h-5 w-5 rounded-full border-2 ${
                  newCatColor === color
                    ? "scale-110 border-slate-900"
                    : "border-white"
                }`}
                style={{ backgroundColor: color }}
                aria-label={`Color ${color}`}
              />
            ))}
          </div>
        </div>
      )}

      <div>
        <label className="mb-1.5 block text-sm font-medium text-slate-700">
          Payment Method
        </label>
        <div className="grid grid-cols-3 gap-2">
          {PAYMENT_METHODS.map((method) => {
            const active = paymentMethod === method;
            return (
              <button
                key={method}
                type="button"
                onClick={() => onPaymentMethodChange(method)}
                className={`rounded-lg border px-2.5 py-2 text-xs font-medium transition-colors ${
                  active
                    ? "border-indigo-600 bg-indigo-50 text-indigo-700"
                    : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                }`}
              >
                {method}
              </button>
            );
          })}
        </div>
      </div>
    </>
  );
}
