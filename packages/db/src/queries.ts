import { and, count, desc, eq, gte, like, lte, or, sql } from "drizzle-orm";
import type { Db } from "./client";
import { auditLog, blocks, media, posts, profileEntries, settings } from "./schema";

export type PostStatus = "draft" | "published" | "archived";
export type SiteKey = "web" | "wiki" | "blocks";

export const nowIso = (): string => new Date().toISOString();

/* ------------------------------------------------------------------ posts */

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

export function parseTags(raw: string | null): string[] {
  if (!raw) return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((t): t is string => typeof t === "string") : [];
  } catch {
    return [];
  }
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

/* ----------------------------------------------------------------- blocks */

export async function listBlocks(db: Db, site = "blocks") {
  return db.select().from(blocks).where(eq(blocks.site, site)).orderBy(blocks.sortOrder);
}

export async function updateBlockStatus(db: Db, id: number, status: string) {
  await db.update(blocks).set({ status, updatedAt: nowIso() }).where(eq(blocks.id, id));
}

export interface BlockInput {
  site: string;
  slug: string;
  name: string;
  summary: string;
  tags: string[];
  metaJson: string;
  promptMd: string;
  demoKey: string;
  status: string;
  sortOrder: number;
}

/** 按 (site, slug) 幂等写入，导入脚本可反复执行 */
export async function upsertBlock(db: Db, input: BlockInput): Promise<void> {
  const ts = nowIso();
  await db
    .insert(blocks)
    .values({
      site: input.site,
      slug: input.slug,
      name: input.name,
      summary: input.summary,
      tagsJson: JSON.stringify(input.tags),
      metaJson: input.metaJson,
      promptMd: input.promptMd,
      demoKey: input.demoKey,
      status: input.status,
      sortOrder: input.sortOrder,
      createdAt: ts,
      updatedAt: ts,
    })
    .onConflictDoUpdate({
      target: [blocks.site, blocks.slug],
      set: {
        name: input.name,
        summary: input.summary,
        tagsJson: JSON.stringify(input.tags),
        metaJson: input.metaJson,
        promptMd: input.promptMd,
        demoKey: input.demoKey,
        status: input.status,
        sortOrder: input.sortOrder,
        updatedAt: ts,
      },
    });
}

/* ---------------------------------------------------------------- profile */

export async function listProfile(db: Db, site: string) {
  return db
    .select()
    .from(profileEntries)
    .where(eq(profileEntries.site, site))
    .orderBy(profileEntries.section, profileEntries.sortOrder);
}

export interface ProfileEntryInput {
  section: string;
  key: string;
  label: string;
  /** 直接存对象，写入时序列化；主站读取时反序列化 */
  value: unknown;
  sortOrder: number;
  visible: boolean;
}

/**
 * 整站覆盖式写入：传进来的集合就是最终状态，集合外的条目会被删除。
 * 后台一次性保存整个资料页，避免逐条 diff 的逻辑分散在前后端。
 */
export async function replaceProfile(db: Db, site: string, entries: ProfileEntryInput[]): Promise<number> {
  const existing = await db.select().from(profileEntries).where(eq(profileEntries.site, site));
  const keep = new Set(entries.map((entry) => `${entry.section}:${entry.key}`));

  for (const row of existing) {
    if (keep.has(`${row.section}:${row.key}`)) continue;
    await db.delete(profileEntries).where(eq(profileEntries.id, row.id));
  }

  const updatedAt = nowIso();
  for (const entry of entries) {
    const values = {
      label: entry.label,
      valueJson: JSON.stringify(entry.value),
      sortOrder: entry.sortOrder,
      visible: entry.visible ? 1 : 0,
      updatedAt,
    };
    await db
      .insert(profileEntries)
      .values({ site, section: entry.section, key: entry.key, ...values })
      .onConflictDoUpdate({
        target: [profileEntries.site, profileEntries.section, profileEntries.key],
        set: values,
      });
  }

  return entries.length;
}

/* --------------------------------------------------------------- settings */

export async function listSettings(db: Db, site: string) {
  const rows = await db.select().from(settings).where(eq(settings.site, site));
  const map: Record<string, unknown> = {};
  for (const row of rows) {
    try {
      map[row.key] = JSON.parse(row.valueJson);
    } catch {
      map[row.key] = row.valueJson;
    }
  }
  return map;
}

export async function setSetting(db: Db, site: string, key: string, value: unknown) {
  const valueJson = JSON.stringify(value);
  await db
    .insert(settings)
    .values({ site, key, valueJson, updatedAt: nowIso() })
    .onConflictDoUpdate({
      target: [settings.site, settings.key],
      set: { valueJson, updatedAt: nowIso() },
    });
}

/* ------------------------------------------------------------------- media */

export async function listMedia(db: Db, limit = 200) {
  return db.select().from(media).orderBy(desc(media.createdAt)).limit(limit);
}

export async function createMedia(db: Db, input: { key: string; filename: string; mime: string; size: number; uploadedBy: string }) {
  await db.insert(media).values({ ...input, createdAt: nowIso(), alt: "" });
}

export async function deleteMedia(db: Db, id: number) {
  const rows = await db.select().from(media).where(eq(media.id, id)).limit(1);
  const row = rows[0];
  if (row) await db.delete(media).where(eq(media.id, id));
  return row ?? null;
}

/* ------------------------------------------------------------- statistics */

export interface AdminStats {
  posts: { total: number; published: number; draft: number };
  blocks: number;
  media: number;
}

export async function getStats(db: Db): Promise<AdminStats> {
  const statusRows = await db
    .select({ status: posts.status, n: count() })
    .from(posts)
    .groupBy(posts.status);

  let published = 0;
  let draft = 0;
  let total = 0;
  for (const row of statusRows) {
    total += row.n;
    if (row.status === "published") published = row.n;
    if (row.status === "draft") draft = row.n;
  }

  const blockRows = await db.select({ n: count() }).from(blocks);
  const mediaRows = await db.select({ n: count() }).from(media);

  return {
    posts: { total, published, draft },
    blocks: blockRows[0]?.n ?? 0,
    media: mediaRows[0]?.n ?? 0,
  };
}

/* ------------------------------------------------------------------- audit */

export async function writeAudit(
  db: Db,
  input: { actor: string; action: string; target: string; detail?: unknown },
) {
  await db.insert(auditLog).values({
    actor: input.actor,
    action: input.action,
    target: input.target,
    detailJson: JSON.stringify(input.detail ?? {}),
    createdAt: nowIso(),
  });
}

export async function recentAudit(db: Db, limit = 20) {
  return db.select().from(auditLog).orderBy(desc(auditLog.createdAt)).limit(limit);
}

export interface ListAuditParams {
  limit?: number;
  offset?: number;
  action?: string;
  q?: string;
  from?: string;
  to?: string;
}

export async function listAudit(db: Db, params: ListAuditParams = {}) {
  const conditions = [];
  if (params.action) conditions.push(eq(auditLog.action, params.action));
  if (params.q) {
    const keyword = `%${params.q}%`;
    conditions.push(or(like(auditLog.target, keyword), like(auditLog.actor, keyword)));
  }
  if (params.from) conditions.push(gte(auditLog.createdAt, params.from));
  if (params.to) conditions.push(lte(auditLog.createdAt, params.to));

  const where = conditions.length > 0 ? and(...conditions) : undefined;
  const entries = await db
    .select()
    .from(auditLog)
    .where(where)
    .orderBy(desc(auditLog.createdAt))
    .limit(params.limit ?? 20)
    .offset(params.offset ?? 0);
  const totalRows = await db.select({ n: count() }).from(auditLog).where(where);

  return { entries, total: totalRows[0]?.n ?? 0 };
}

/* ------------------------------------------------------------------- misc */

export async function countPostsBySite(db: Db, site: string) {
  const rows = await db.select({ n: count() }).from(posts).where(eq(posts.site, site));
  return rows[0]?.n ?? 0;
}

export const sqlNow = sql`strftime('%Y-%m-%dT%H:%M:%fZ','now')`;
