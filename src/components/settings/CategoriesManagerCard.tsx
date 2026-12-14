"use client";

import { useState } from "react";
import { Check, Pencil, Plus, Trash2 } from "lucide-react";
import { CategoryIcon } from "@/components/CategoryIcon";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { useExpenses } from "@/components/ExpenseProvider";
import {
  CATEGORY_COLOR_OPTIONS,
  CATEGORY_ICON_OPTIONS,
} from "@/lib/constants";
import type { Category } from "@/lib/types";

function CategoryListGroup({
  title,
  items,
  emptyText,
  totalCount,
  onEdit,
  onDelete,
}: {
  title: string;
  items: Category[];
  emptyText: string;
  totalCount: number;
  onEdit: (cat: Category) => void;
  onDelete: (cat: Category) => void;
}) {
  return (
    <div>
      <h3 className="mb-2.5 text-xs font-semibold uppercase tracking-wider text-slate-500">
        {title} ({items.length})
      </h3>
      {items.length === 0 ? (
        <p className="rounded-lg border border-dashed border-slate-200 bg-slate-50/50 px-4 py-4 text-xs text-slate-500">
          {emptyText}
        </p>
      ) : (
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          {items.map((cat) => (
            <div
              key={cat.id}
              className="flex items-center justify-between rounded-lg border border-slate-200 bg-white px-3 py-2"
            >
              <div className="flex min-w-0 items-center gap-2.5">
                <span
                  className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-white"
                  style={{ backgroundColor: cat.color }}
                >
                  <CategoryIcon name={cat.icon} className="h-3.5 w-3.5" />
                </span>
                <span className="truncate text-sm font-medium text-slate-800">
                  {cat.name}
                </span>
              </div>
              <div className="flex shrink-0 items-center gap-1">
                <button
                  type="button"
                  onClick={() => onEdit(cat)}
                  className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-indigo-600"
                  aria-label={`Edit ${cat.name}`}
                  title="Edit category"
                >
                  <Pencil className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => onDelete(cat)}
                  disabled={totalCount <= 1}
                  className="rounded p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600 disabled:cursor-not-allowed disabled:opacity-40"
                  aria-label={`Delete ${cat.name}`}
                  title={
                    totalCount <= 1
                      ? "Keep at least one category"
                      : "Delete category"
                  }
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export function CategoriesManagerCard() {
  const {
    categories,
    addCategory,
    updateCategory,
    deleteCategory,
    showToast,
  } = useExpenses();

  const [editingCat, setEditingCat] = useState<Category | null>(null);
  const [catName, setCatName] = useState("");
  const [catIcon, setCatIcon] = useState<string>(CATEGORY_ICON_OPTIONS[12]);
  const [catColor, setCatColor] = useState<string>(CATEGORY_COLOR_OPTIONS[0]);
  const [catSaving, setCatSaving] = useState(false);

  const [deleteCatTarget, setDeleteCatTarget] = useState<Category | null>(null);
  const [deletingCat, setDeletingCat] = useState(false);

  const customCategories = categories.filter((c) => !c.isDefault);
  const defaultCategories = categories.filter((c) => c.isDefault);

  function startEditCategory(cat: Category) {
    setEditingCat(cat);
    setCatName(cat.name);
    setCatIcon(cat.icon);
    setCatColor(cat.color);
  }

  function cancelEditCategory() {
    setEditingCat(null);
    setCatName("");
    setCatIcon(CATEGORY_ICON_OPTIONS[12]);
    setCatColor(CATEGORY_COLOR_OPTIONS[0]);
  }

  async function handleSaveCategory(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = catName.trim();
    if (trimmed.length < 2) {
      showToast("error", "Category name must be at least 2 characters.");
      return;
    }

    setCatSaving(true);
    try {
      if (editingCat) {
        await updateCategory(editingCat.id, {
          name: trimmed,
          icon: catIcon,
          color: catColor,
        });
        cancelEditCategory();
      } else {
        await addCategory({
          name: trimmed,
          icon: catIcon,
          color: catColor,
        });
        setCatName("");
      }
    } catch (err) {
      showToast(
        "error",
        err instanceof Error ? err.message : "Failed to save category."
      );
    } finally {
      setCatSaving(false);
    }
  }

  async function handleConfirmDeleteCategory() {
    if (!deleteCatTarget) return;
    setDeletingCat(true);
    try {
      await deleteCategory(deleteCatTarget.id);
      if (editingCat?.id === deleteCatTarget.id) cancelEditCategory();
      setDeleteCatTarget(null);
    } catch (err) {
      showToast(
        "error",
        err instanceof Error ? err.message : "Failed to delete category."
      );
    } finally {
      setDeletingCat(false);
    }
  }

  return (
    <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6">
      <div className="mb-5">
        <h2 className="text-base font-semibold text-slate-900">
          Expense Categories
        </h2>
        <p className="text-xs text-slate-500">
          Add, edit, or delete any category—including built-in defaults.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <form
          onSubmit={handleSaveCategory}
          className="space-y-4 rounded-xl border border-slate-200 bg-slate-50/70 p-4 lg:col-span-5"
        >
          <h3 className="text-sm font-semibold text-slate-800">
            {editingCat ? `Edit "${editingCat.name}"` : "Add Custom Category"}
          </h3>

          <div>
            <label
              htmlFor="cat-name"
              className="mb-1 block text-xs font-medium text-slate-600"
            >
              Category Name
            </label>
            <input
              id="cat-name"
              type="text"
              required
              minLength={2}
              maxLength={40}
              value={catName}
              onChange={(e) => setCatName(e.target.value)}
              placeholder="e.g., Subscriptions, Pet Care"
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
            />
          </div>

          <div>
            <span className="mb-1.5 block text-xs font-medium text-slate-600">
              Icon
            </span>
            <div className="flex flex-wrap gap-1.5">
              {CATEGORY_ICON_OPTIONS.map((icon) => (
                <button
                  key={icon}
                  type="button"
                  onClick={() => setCatIcon(icon)}
                  className={`flex h-8 w-8 items-center justify-center rounded-lg border transition-colors ${
                    catIcon === icon
                      ? "border-indigo-600 bg-indigo-50 text-indigo-600"
                      : "border-slate-200 bg-white text-slate-600 hover:bg-slate-100"
                  }`}
                  title={icon}
                >
                  <CategoryIcon name={icon} className="h-4 w-4" />
                </button>
              ))}
            </div>
          </div>

          <div>
            <span className="mb-1.5 block text-xs font-medium text-slate-600">
              Accent Color
            </span>
            <div className="flex flex-wrap gap-2">
              {CATEGORY_COLOR_OPTIONS.map((color) => (
                <button
                  key={color}
                  type="button"
                  onClick={() => setCatColor(color)}
                  className={`flex h-6 w-6 items-center justify-center rounded-full border-2 transition-transform ${
                    catColor === color
                      ? "scale-110 border-slate-900"
                      : "border-white shadow-2xs"
                  }`}
                  style={{ backgroundColor: color }}
                  aria-label={`Color ${color}`}
                >
                  {catColor === color && (
                    <Check className="h-3 w-3 text-white" />
                  )}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-2 pt-1">
            <button
              type="submit"
              disabled={catSaving}
              className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-60"
            >
              <Plus className="h-4 w-4" />
              {catSaving
                ? "Saving..."
                : editingCat
                  ? "Save Changes"
                  : "Add Category"}
            </button>
            {editingCat && (
              <button
                type="button"
                onClick={cancelEditCategory}
                className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50"
              >
                Cancel
              </button>
            )}
          </div>
        </form>

        <div className="space-y-5 lg:col-span-7">
          <CategoryListGroup
            title="Custom Categories"
            items={customCategories}
            emptyText="No custom categories yet. Create one using the form on the left."
            totalCount={categories.length}
            onEdit={startEditCategory}
            onDelete={setDeleteCatTarget}
          />
          <CategoryListGroup
            title="Default Categories"
            items={defaultCategories}
            emptyText="All default categories have been removed."
            totalCount={categories.length}
            onEdit={startEditCategory}
            onDelete={setDeleteCatTarget}
          />
        </div>
      </div>

      <ConfirmDialog
        open={Boolean(deleteCatTarget)}
        title="Delete Category"
        description={
          deleteCatTarget
            ? (() => {
                const remaining = categories.filter(
                  (c) => c.id !== deleteCatTarget.id
                );
                const fallback =
                  remaining.find((c) => c.name.toLowerCase() === "others") ??
                  remaining[0];
                return `Delete category "${deleteCatTarget.name}"?${
                  fallback
                    ? ` Any existing expenses in this category will be safely moved to "${fallback.name}".`
                    : ""
                }`;
              })()
            : ""
        }
        confirmLabel="Delete Category"
        loading={deletingCat}
        onConfirm={handleConfirmDeleteCategory}
        onCancel={() => !deletingCat && setDeleteCatTarget(null)}
      />
    </section>
  );
}
