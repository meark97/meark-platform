import { and, count, eq } from "drizzle-orm";
import { SITE_KEY } from "@meark/sites";
import type { Db } from "./client";
import { postCategories, posts } from "./schema";
import { nowIso } from "./time";

export interface CategoryRow {
  key: string;
  label: string;
  sortOrder: number;
}

export async function listCategories(db: Db): Promise<CategoryRow[]> {
  return db
    .select({
      key: postCategories.key,
      label: postCategories.label,
      sortOrder: postCategories.sortOrder,
    })
    .from(postCategories)
    .orderBy(postCategories.sortOrder, postCategories.id);
}

export async function getCategoryByKey(db: Db, key: string): Promise<CategoryRow | null> {
  const rows = await db
    .select({
      key: postCategories.key,
      label: postCategories.label,
      sortOrder: postCategories.sortOrder,
    })
    .from(postCategories)
    .where(eq(postCategories.key, key))
    .limit(1);
  return rows[0] ?? null;
}

export async function countPostsByCategory(db: Db, site: string, category: string): Promise<number> {
  const rows = await db
    .select({ value: count() })
    .from(posts)
    .where(and(eq(posts.site, site), eq(posts.category, category)));
  return rows[0]?.value ?? 0;
}

export async function deleteCategory(db: Db, key: string): Promise<void> {
  await db.delete(postCategories).where(eq(postCategories.key, key));
}

export async function updateCategory(
  db: Db,
  key: string,
  input: { label?: string; newKey?: string },
): Promise<void> {
  const nextKey = input.newKey && input.newKey !== key ? input.newKey : null;

  if (nextKey) {
    // 改 key 必须和文章迁移同一批次，避免分类表与文章指向不一致
    await db.batch([
      db
        .update(posts)
        .set({ category: nextKey })
        .where(and(eq(posts.site, SITE_KEY.WIKI), eq(posts.category, key))),
      db
        .update(postCategories)
        .set({ key: nextKey, ...(input.label !== undefined ? { label: input.label } : {}) })
        .where(eq(postCategories.key, key)),
    ]);
    return;
  }

  if (input.label !== undefined) {
    await db.update(postCategories).set({ label: input.label }).where(eq(postCategories.key, key));
  }
}

export async function createCategory(
  db: Db,
  input: { key: string; label: string; sortOrder?: number },
): Promise<CategoryRow> {
  const row = {
    key: input.key,
    label: input.label,
    sortOrder: input.sortOrder ?? 0,
    createdAt: nowIso(),
  };
  await db.insert(postCategories).values(row);
  return { key: row.key, label: row.label, sortOrder: row.sortOrder };
}
