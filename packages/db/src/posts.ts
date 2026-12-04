import { and, count, desc, eq, like } from "drizzle-orm";
import type { Db } from "./client";
import { posts } from "./schema";
import { nowIso } from "./time";

export type PostStatus = "draft" | "published" | "archived";

export interface PostSummary {
  id: number;
  site: string;
  category: string;
  slug: string;
  title: string;
  description: string;
  status: string;
  tags: string[];
  readingMinutes: number;
  publishedAt: string | null;
  updatedAt: string;
}

export interface ListPostsParams {
  site?: string;
  status?: PostStatus | "all";
  category?: string;
  q?: string;
  limit?: number;
  offset?: number;
}

export interface PostInput {
  site: string;
  category: string;
  slug: string;
  title: string;
  description: string;
  bodyMd: string;
  bodyHtml: string;
  tocJson: string;
  readingMinutes: number;
  tags: string[];
  status: PostStatus;
  coverKey: string | null;
  publishedAt: string | null;
}

const summaryColumns = {
  id: posts.id,
  site: posts.site,
  category: posts.category,
  slug: posts.slug,
  title: posts.title,
  description: posts.description,
  status: posts.status,
  tagsJson: posts.tagsJson,
  readingMinutes: posts.readingMinutes,
  publishedAt: posts.publishedAt,
  updatedAt: posts.updatedAt,
};

type SummaryRow = {
  id: number;
  site: string;
  category: string;
  slug: string;
  title: string;
  description: string;
  status: string;
  tagsJson: string;
  readingMinutes: number;
  publishedAt: string | null;
  updatedAt: string;
};

export function parseTags(raw: string | null): string[] {
  if (!raw) return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((t): t is string => typeof t === "string") : [];
  } catch {
    return [];
  }
}

function toSummary(row: SummaryRow): PostSummary {
  return {
    id: row.id,
    site: row.site,
    category: row.category,
    slug: row.slug,
    title: row.title,
    description: row.description,
    status: row.status,
    tags: parseTags(row.tagsJson),
    readingMinutes: row.readingMinutes,
    publishedAt: row.publishedAt,
    updatedAt: row.updatedAt,
  };
}

export async function listPosts(db: Db, params: ListPostsParams = {}) {
  const conditions = [];
  if (params.site) conditions.push(eq(posts.site, params.site));
  if (params.status && params.status !== "all") conditions.push(eq(posts.status, params.status));
  if (params.category) conditions.push(eq(posts.category, params.category));
  if (params.q) conditions.push(like(posts.title, `%${params.q}%`));

  const rows = await db
    .select(summaryColumns)
    .from(posts)
    .where(conditions.length > 0 ? and(...conditions) : undefined)
    .orderBy(desc(posts.updatedAt))
    .limit(params.limit ?? 100)
    .offset(params.offset ?? 0);

  return rows.map(toSummary);
}

export async function getPost(db: Db, id: number) {
  const rows = await db.select().from(posts).where(eq(posts.id, id)).limit(1);
  return rows[0] ?? null;
}

export async function slugTaken(db: Db, site: string, slug: string, excludeId?: number): Promise<boolean> {
  const rows = await db
    .select({ id: posts.id })
    .from(posts)
    .where(and(eq(posts.site, site), eq(posts.slug, slug)));
  return rows.some((row) => row.id !== excludeId);
}

export async function getPostBySlug(db: Db, site: string, category: string, slug: string) {
  const rows = await db
    .select()
    .from(posts)
    .where(and(eq(posts.site, site), eq(posts.category, category), eq(posts.slug, slug)))
    .limit(1);
  return rows[0] ?? null;
}

/** 后台只按 site + slug 判断是否覆盖；分类可以在导入时改名 */
export async function getPostBySiteSlug(db: Db, site: string, slug: string) {
  const rows = await db
    .select()
    .from(posts)
    .where(and(eq(posts.site, site), eq(posts.slug, slug)))
    .limit(1);
  return rows[0] ?? null;
}

export async function createPost(db: Db, input: PostInput) {
  const ts = nowIso();
  const rows = await db
    .insert(posts)
    .values({
      site: input.site,
      category: input.category,
      slug: input.slug,
      title: input.title,
      description: input.description,
      bodyMd: input.bodyMd,
      bodyHtml: input.bodyHtml,
      tocJson: input.tocJson,
      readingMinutes: input.readingMinutes,
      tagsJson: JSON.stringify(input.tags),
      status: input.status,
      coverKey: input.coverKey,
      publishedAt: input.publishedAt ?? (input.status === "published" ? ts : null),
      createdAt: ts,
      updatedAt: ts,
    })
    .returning({ id: posts.id });

  const created = rows[0];
  if (!created) throw new Error("文章写入后没有返回 id");
  return created.id;
}

export async function updatePost(db: Db, id: number, input: PostInput) {
  const ts = nowIso();
  await db
    .update(posts)
    .set({
      category: input.category,
      slug: input.slug,
      title: input.title,
      description: input.description,
      bodyMd: input.bodyMd,
      bodyHtml: input.bodyHtml,
      tocJson: input.tocJson,
      readingMinutes: input.readingMinutes,
      tagsJson: JSON.stringify(input.tags),
      status: input.status,
      coverKey: input.coverKey,
      publishedAt: input.publishedAt ?? (input.status === "published" ? ts : null),
      updatedAt: ts,
    })
    .where(eq(posts.id, id));
}

export async function deletePost(db: Db, id: number) {
  await db.delete(posts).where(eq(posts.id, id));
}

/** 只改标题 / 分类，不动正文、状态和发布时间；正文仍以本地导入源为准 */
export async function updatePostMeta(
  db: Db,
  id: number,
  input: { title?: string; category?: string },
): Promise<void> {
  if (input.title === undefined && input.category === undefined) return;
  await db
    .update(posts)
    .set({
      ...(input.title !== undefined ? { title: input.title } : {}),
      ...(input.category !== undefined ? { category: input.category } : {}),
      updatedAt: nowIso(),
    })
    .where(eq(posts.id, id));
}

export async function publishPost(db: Db, id: number, status: PostStatus) {
  const ts = nowIso();
  await db
    .update(posts)
    .set({
      status,
      publishedAt: status === "published" ? ts : null,
      updatedAt: ts,
    })
    .where(eq(posts.id, id));
}

export async function countPostsBySite(db: Db, site: string) {
  const rows = await db.select({ n: count() }).from(posts).where(eq(posts.site, site));
  return rows[0]?.n ?? 0;
}
