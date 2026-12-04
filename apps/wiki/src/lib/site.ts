import { env } from "cloudflare:workers";
import { createDb, getPostBySlug, getPostBySiteSlug, listCategories, listPosts, parseTags } from "@meark/db";

import { parseToc, type TocItem } from "@meark/content/toc";
import { SITE_KEY } from "@meark/sites";

export const SITE = SITE_KEY.WIKI;
export const SITE_NAME = "Meark Wiki";
export const SITE_DESCRIPTION = "数字花园与开发笔记：前端工程、AI 工具与通用方法的长期记录";

export function dbFrom() {
  return createDb(env.DB);
}

export async function publishedPosts(limit = 100) {
  return listPosts(dbFrom(), { site: SITE, status: "published", limit });
}

export async function postBySlug(category: string, slug: string) {
  return getPostBySlug(dbFrom(), SITE, category, slug);
}

/** 新文章路由按 site + slug 取；posts 的唯一键是 (site, slug) */
export async function postBySiteSlug(slug: string) {
  return getPostBySiteSlug(dbFrom(), SITE, slug);
}

/** 分类主数据在 D1 的 post_categories，key → 显示名在每个页面入口取一次 */
export type CategoryLabels = ReadonlyMap<string, string>;

export async function categoryLabels(): Promise<CategoryLabels> {
  const rows = await listCategories(dbFrom());
  return new Map(rows.map((row) => [row.key, row.label]));
}

export function categoryLabel(labels: CategoryLabels, key: string): string {
  return labels.get(key) ?? key;
}

export function formatDate(value: string | null): string {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return `${date.getFullYear()} 年 ${date.getMonth() + 1} 月 ${date.getDate()} 日`;
}

/** 编辑部目录用点分隔日期，同时给 <time datetime> 一个 ISO 值 */
export function dateParts(value: string | null): { iso: string; label: string } {
  if (!value) return { iso: "", label: "" };
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return { iso: "", label: "" };
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return { iso: `${y}-${m}-${d}`, label: `${y}.${m}.${d}` };
}

export { parseToc };
export type { TocItem };

export { parseTags };
