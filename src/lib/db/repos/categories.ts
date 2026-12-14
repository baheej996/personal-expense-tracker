import crypto from "node:crypto";
import { isSupabaseConfigured } from "@/lib/db/mode";
import { getSqliteDb } from "@/lib/db/sqlite";
import { createSupabaseServerClient } from "@/lib/db/supabase-server";
import type { Category } from "@/lib/types";
import { type DbCategoryRow, mapCategory } from "./mappers";

export async function createCategoryRecord(
  userId: string,
  input: { name: string; icon: string; color: string }
): Promise<Category> {
  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase
      .from("categories")
      .insert({
        user_id: userId,
        name: input.name,
        icon: input.icon,
        color: input.color,
        is_default: false,
      })
      .select("*")
      .single();

    if (error || !data) {
      if (error?.code === "23505") {
        throw new Error("A category with that name already exists.");
      }
      throw new Error(error?.message || "Failed to create category.");
    }
    return mapCategory(data as DbCategoryRow);
  }

  const db = getSqliteDb();
  const existing = db
    .prepare("SELECT id FROM categories WHERE user_id = ? AND LOWER(name) = LOWER(?)")
    .get(userId, input.name);
  if (existing) {
    throw new Error("A category with that name already exists.");
  }

  const id = crypto.randomUUID();
  const now = new Date().toISOString();
  db.prepare(
    `INSERT INTO categories (id, user_id, name, icon, color, is_default, created_at)
     VALUES (?, ?, ?, ?, ?, 0, ?)`
  ).run(id, userId, input.name, input.icon, input.color, now);

  return {
    id,
    userId,
    name: input.name,
    icon: input.icon,
    color: input.color,
    isDefault: false,
    createdAt: now,
  };
}

export async function updateCategoryRecord(
  userId: string,
  categoryId: string,
  input: { name: string; icon: string; color: string }
): Promise<Category> {
  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    const { data: existing } = await supabase
      .from("categories")
      .select("*")
      .eq("id", categoryId)
      .eq("user_id", userId)
      .single();

    if (!existing) throw new Error("Category not found.");

    const { data, error } = await supabase
      .from("categories")
      .update({
        name: input.name,
        icon: input.icon,
        color: input.color,
      })
      .eq("id", categoryId)
      .eq("user_id", userId)
      .select("*")
      .single();

    if (error || !data) {
      if (error?.code === "23505") {
        throw new Error("A category with that name already exists.");
      }
      throw new Error(error?.message || "Failed to update category.");
    }
    return mapCategory(data as DbCategoryRow);
  }

  const db = getSqliteDb();
  const existing = db
    .prepare("SELECT * FROM categories WHERE id = ? AND user_id = ?")
    .get(categoryId, userId) as unknown as DbCategoryRow | undefined;

  if (!existing) throw new Error("Category not found.");

  const duplicate = db
    .prepare(
      "SELECT id FROM categories WHERE user_id = ? AND LOWER(name) = LOWER(?) AND id != ?"
    )
    .get(userId, input.name, categoryId);
  if (duplicate) {
    throw new Error("A category with that name already exists.");
  }

  db.prepare(
    "UPDATE categories SET name = ?, icon = ?, color = ? WHERE id = ? AND user_id = ?"
  ).run(input.name, input.icon, input.color, categoryId, userId);

  const updated = db
    .prepare("SELECT * FROM categories WHERE id = ? AND user_id = ?")
    .get(categoryId, userId) as unknown as DbCategoryRow;
  return mapCategory(updated);
}

export async function deleteCategoryRecord(
  userId: string,
  categoryId: string
): Promise<{ reassignedToId: string | null }> {
  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    const { data: cat } = await supabase
      .from("categories")
      .select("*")
      .eq("id", categoryId)
      .eq("user_id", userId)
      .single();

    if (!cat) throw new Error("Category not found.");

    const { data: remaining } = await supabase
      .from("categories")
      .select("id, name")
      .eq("user_id", userId)
      .neq("id", categoryId)
      .order("name", { ascending: true });

    const remainingList = (remaining ?? []) as Array<{ id: string; name: string }>;
    const fallbackCat =
      remainingList.find((c) => c.name.toLowerCase() === "others") ??
      remainingList[0];

    if (!fallbackCat) {
      throw new Error("You must keep at least one category.");
    }

    await supabase
      .from("expenses")
      .update({ category_id: fallbackCat.id })
      .eq("user_id", userId)
      .eq("category_id", categoryId);

    const { error } = await supabase
      .from("categories")
      .delete()
      .eq("id", categoryId)
      .eq("user_id", userId);
    if (error) throw new Error(error.message);

    return { reassignedToId: fallbackCat.id };
  }

  const db = getSqliteDb();
  const cat = db
    .prepare("SELECT * FROM categories WHERE id = ? AND user_id = ?")
    .get(categoryId, userId) as unknown as DbCategoryRow | undefined;

  if (!cat) throw new Error("Category not found.");

  const othersCat = db
    .prepare(
      "SELECT id FROM categories WHERE user_id = ? AND LOWER(name) = 'others' AND id != ?"
    )
    .get(userId, categoryId) as { id: string } | undefined;

  const fallbackCat =
    othersCat ??
    (db
      .prepare("SELECT id FROM categories WHERE user_id = ? AND id != ? LIMIT 1")
      .get(userId, categoryId) as { id: string } | undefined);

  if (!fallbackCat) {
    throw new Error("You must keep at least one category.");
  }

  db.prepare(
    "UPDATE expenses SET category_id = ? WHERE user_id = ? AND category_id = ?"
  ).run(fallbackCat.id, userId, categoryId);

  db.prepare("DELETE FROM categories WHERE id = ? AND user_id = ?").run(
    categoryId,
    userId
  );

  return { reassignedToId: fallbackCat.id };
}
