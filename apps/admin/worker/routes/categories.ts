import {
  countPostsByCategory,
  createCategory,
  deleteCategory,
  getCategoryByKey,
  listCategories,
  updateCategory,
  writeAudit,
} from "@meark/db";
import { SITE_KEY } from "@meark/sites";
import { z } from "zod";
import type { ApiContext } from "../lib/env";
import { error, json, readJson } from "../lib/respond";

const keyPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

/** 分类 key 由前端按显示名生成拼音后传入；label 是用户看到的中文名 */
const createSchema = z.object({
  key: z.string().trim().min(1).max(40).regex(keyPattern, "分类 key 只能用 a-z0-9-"),
  label: z.string().trim().min(1).max(24),
});

export async function listRoute(ctx: ApiContext): Promise<Response> {
  const rows = await listCategories(ctx.db);
  const withCounts = await Promise.all(
    rows.map(async (row) => ({
      ...row,
      postCount: await countPostsByCategory(ctx.db, SITE_KEY.WIKI, row.key),
    })),
  );
  return json({ categories: withCounts });
}

export async function createRoute(ctx: ApiContext, request: Request): Promise<Response> {
  const body = await readJson(request);
  const parsed = createSchema.safeParse(body);
  if (!parsed.success) {
    return error("分类不合法", 400, { issues: parsed.error.issues });
  }

  const existing = await getCategoryByKey(ctx.db, parsed.data.key);
  if (existing) {
    return error(`分类 ${parsed.data.key} 已存在`, 409, { category: existing });
  }

  const category = await createCategory(ctx.db, {
    key: parsed.data.key,
    label: parsed.data.label,
    sortOrder: await nextSortOrder(ctx),
  });

  await writeAudit(ctx.db, {
    actor: ctx.identity.email,
    action: "category.create",
    target: `wiki/${category.key}`,
    detail: { label: category.label },
  });

  return json({ category }, 201);
}

/** 只改显示名，或同时改 key（key 变化会把该分类下所有 wiki 文章一起改到新 key） */
const updateSchema = z
  .object({
    key: z.string().trim().min(1).max(40).regex(keyPattern, "分类 key 只能用 a-z0-9-").optional(),
    label: z.string().trim().min(1).max(24).optional(),
  })
  .refine((value) => value.key !== undefined || value.label !== undefined, {
    message: "至少提供 label 或 key",
  });

export async function updateRoute(ctx: ApiContext, key: string, request: Request): Promise<Response> {
  if (!keyPattern.test(key)) return error("分类 key 不合法", 400);

  const existing = await getCategoryByKey(ctx.db, key);
  if (!existing) return error("分类不存在", 404);

  const body = await readJson(request);
  const parsed = updateSchema.safeParse(body);
  if (!parsed.success) {
    return error("分类不合法", 400, { issues: parsed.error.issues });
  }

  const nextKey = parsed.data.key;
  if (nextKey && nextKey !== key) {
    const clash = await getCategoryByKey(ctx.db, nextKey);
    if (clash) return error(`分类 ${nextKey} 已存在`, 409, { category: clash });
  }

  const label = parsed.data.label ?? existing.label;
  await updateCategory(ctx.db, key, { label, newKey: nextKey && nextKey !== key ? nextKey : undefined });

  const category = await getCategoryByKey(ctx.db, nextKey ?? key);
  await writeAudit(ctx.db, {
    actor: ctx.identity.email,
    action: "category.update",
    target: `wiki/${nextKey ?? key}`,
    detail: { from: { key: existing.key, label: existing.label }, to: { key: nextKey ?? key, label } },
  });

  return json({ category });
}

export async function removeRoute(ctx: ApiContext, key: string): Promise<Response> {
  if (!keyPattern.test(key)) return error("分类 key 不合法", 400);

  const existing = await getCategoryByKey(ctx.db, key);
  if (!existing) return error("分类不存在", 404);

  const used = await countPostsByCategory(ctx.db, SITE_KEY.WIKI, key);
  if (used > 0) {
    return error(`该分类下还有 ${used} 篇文章，先改分类再删除`, 409, { postCount: used });
  }

  await deleteCategory(ctx.db, key);
  await writeAudit(ctx.db, {
    actor: ctx.identity.email,
    action: "category.delete",
    target: `wiki/${existing.key}`,
    detail: { label: existing.label },
  });
  return json({ ok: true });
}

async function nextSortOrder(ctx: ApiContext): Promise<number> {
  const rows = await listCategories(ctx.db);
  const max = rows.reduce((value, item) => Math.max(value, item.sortOrder), 0);
  return max + 10;
}
