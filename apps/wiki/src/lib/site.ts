import { createDb, getPostBySlug, listPosts, parseTags, posts } from "@meark/db";
import { and, eq } from "drizzle-orm";

export const SITE = "wiki";
export const SITE_NAME = "MeArk 知识库";
export const SITE_DESCRIPTION = "前端、AI 工具与写作方法的长期笔记";

export function dbFrom(locals: App.Locals) {
  return createDb(locals.runtime.env.DB);
}

export async function publishedPosts(locals: App.Locals, limit = 100) {
  return listPosts(dbFrom(locals), { site: SITE, status: "published", limit });
}

export async function postBySlug(locals: App.Locals, category: string, slug: string) {
  return getPostBySlug(dbFrom(locals), SITE, category, slug);
}

/** 旧站首页曾把 /knowledge/<slug>/ 当作链接，这里按 slug 反查以做 301 */
export async function postBySlugOnly(locals: App.Locals, slug: string) {
  const rows = await dbFrom(locals)
    .select()
    .from(posts)
    .where(and(eq(posts.site, SITE), eq(posts.slug, slug)))
    .limit(1);
  return rows[0] ?? null;
}

export function categoryLabel(key: string): string {
  const map: Record<string, string> = {
    frontend: "前端工程",
    "ai-tools": "AI 工具",
    general: "通用方法",
  };
  return map[key] ?? key;
}

export function formatDate(value: string | null): string {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return `${date.getFullYear()} 年 ${date.getMonth() + 1} 月 ${date.getDate()} 日`;
}

export interface TocItem {
  id: string;
  text: string;
  level: number;
}

export function parseToc(raw: string | null): TocItem[] {
  if (!raw) return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((item): item is TocItem => {
        if (typeof item !== "object" || item === null) return false;
        const record = item as Record<string, unknown>;
        return typeof record.id === "string" && typeof record.text === "string";
      })
      .map((item) => ({ id: item.id, text: item.text, level: Number(item.level) || 2 }));
  } catch {
    return [];
  }
}

export { parseTags };
