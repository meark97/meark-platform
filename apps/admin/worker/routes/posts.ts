import { renderMarkdown } from "@meark/content";
import { SITE_KEY } from "@meark/sites";
import {
  createPost,
  deletePost,
  getCategoryByKey,
  getPost,
  getPostBySiteSlug,
  listPosts,
  nowIso,
  publishPost,
  updatePost,
  updatePostMeta,
  writeAudit,
  type PostStatus,
} from "@meark/db";
import { z } from "zod";
import type { ApiContext } from "../lib/env";
import { error, json, readJson } from "../lib/respond";

const slugPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const categoryPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

/** 后台只服务知识库；site 保留在表结构里作为隔离字段，不再暴露给界面 */
const postInputSchema = z.object({
  site: z.literal(SITE_KEY.WIKI).default(SITE_KEY.WIKI),
  category: z.string().min(1).max(40).regex(categoryPattern, "分类只能用 a-z0-9-"),
  slug: z.string().min(1).max(80).regex(slugPattern, "slug 只能用 a-z0-9-"),
  title: z.string().trim().min(1).max(120),
  description: z.string().trim().max(300).default(""),
  bodyMd: z.string().min(1).max(300_000),
  tags: z.array(z.string().trim().min(1).max(24)).max(12).default([]),
  status: z.enum(["draft", "published", "archived"]).default("draft"),
  coverKey: z.string().trim().max(200).nullable().default(null),
  publishedAt: z.string().trim().max(40).nullable().default(null),
});

const previewSchema = z.object({
  markdown: z.string().max(300_000),
});

const listQuerySchema = z.object({
  status: z.enum(["all", "draft", "published", "archived"]).optional(),
  category: z.string().max(40).optional(),
  q: z.string().max(80).optional(),
});

/** 文章信息：状态、标题、分类；正文不在后台修改 */
const postPatchSchema = z
  .object({
    status: z.enum(["draft", "published", "archived"]).optional(),
    title: z.string().trim().min(1).max(120).optional(),
    category: z.string().trim().min(1).max(40).regex(categoryPattern, "分类只能用 a-z0-9-").optional(),
  })
  .refine((value) => value.status !== undefined || value.title !== undefined || value.category !== undefined, {
    message: "至少提供 status、title 或 category",
  });

export async function listRoute(ctx: ApiContext): Promise<Response> {
  const parsed = listQuerySchema.safeParse({
    status: ctx.url.searchParams.get("status") ?? undefined,
    category: ctx.url.searchParams.get("category") ?? undefined,
    q: ctx.url.searchParams.get("q") ?? undefined,
  });

  if (!parsed.success) {
    return error("筛选参数不合法", 400, { issues: parsed.error.issues });
  }

  const posts = await listPosts(ctx.db, {
    ...parsed.data,
    site: SITE_KEY.WIKI,
    status: parsed.data.status as PostStatus | "all" | undefined,
    limit: 200,
  });

  return json({ posts });
}

export async function detailRoute(ctx: ApiContext, id: number): Promise<Response> {
  const post = await getPost(ctx.db, id);
  if (!post || post.site !== SITE_KEY.WIKI) return error("文章不存在", 404);

  return json({
    post: {
      ...post,
      tags: safeTags(post.tagsJson),
      toc: safeJson(post.tocJson, []),
    },
  });
}

/**
 * 导入是后台唯一的文章写入口：
 * - 按 site + slug 判断新增或覆盖，分类可以改；
 * - 覆盖已发布文章时默认保留原发布时间，避免每次导入都变成“刚发布”；
 * - 正文仍然在服务端渲染后落库。
 */
export async function importRoute(ctx: ApiContext, request: Request): Promise<Response> {
  const body = await readJson<unknown>(request);
  const parsed = postInputSchema.safeParse(body);
  if (!parsed.success) {
    return error("文章字段不合法", 400, { issues: parsed.error.issues });
  }

  const input = parsed.data;
  const existing = await getPostBySiteSlug(ctx.db, SITE_KEY.WIKI, input.slug);

  const rendered = await renderMarkdown(input.bodyMd);
  const publishedAt =
    input.publishedAt ??
    existing?.publishedAt ??
    (input.status === "published" ? nowIso() : null);

  try {
    if (existing) {
      await updatePost(ctx.db, existing.id, {
        ...input,
        bodyHtml: rendered.html,
        tocJson: JSON.stringify(rendered.toc),
        readingMinutes: rendered.readingMinutes,
        publishedAt,
      });
    } else {
      await createPost(ctx.db, {
        ...input,
        bodyHtml: rendered.html,
        tocJson: JSON.stringify(rendered.toc),
        readingMinutes: rendered.readingMinutes,
        publishedAt,
      });
    }
  } catch (cause) {
    if (isUniqueViolation(cause)) {
      return error("同一站点下 slug 已存在", 409);
    }
    throw cause;
  }

  const id = existing?.id ?? (await getPostBySiteSlug(ctx.db, SITE_KEY.WIKI, input.slug))?.id;
  if (!id) return error("文章写入后没有返回 id", 500);

  await writeAudit(ctx.db, {
    actor: ctx.identity.email,
    action: "post.import",
    target: `wiki/${input.slug}`,
    detail: { id, mode: existing ? "updated" : "created", status: input.status },
  });

  return json({ id, mode: existing ? "updated" : "created" }, existing ? 200 : 201);
}

export async function updateRoute(ctx: ApiContext, request: Request, id: number): Promise<Response> {
  const existing = await getPost(ctx.db, id);
  if (!existing || existing.site !== SITE_KEY.WIKI) return error("文章不存在", 404);

  const body = await readJson<unknown>(request);
  const parsed = postPatchSchema.safeParse(body);
  if (!parsed.success) return error("文章字段不合法", 400, { issues: parsed.error.issues });

  const { status, title, category } = parsed.data;

  if (category !== undefined && category !== existing.category) {
    const known = await getCategoryByKey(ctx.db, category);
    if (!known) return error(`分类 ${category} 不存在，先在分类管理里新建`, 400);
  }

  if (title !== undefined || category !== undefined) {
    await updatePostMeta(ctx.db, id, { title, category });
  }
  if (status !== undefined) {
    await publishPost(ctx.db, id, status);
  }

  await writeAudit(ctx.db, {
    actor: ctx.identity.email,
    action: title !== undefined || category !== undefined ? "post.update" : "post.status",
    target: `wiki/${existing.slug}`,
    detail: {
      id,
      ...(status !== undefined ? { status } : {}),
      ...(title !== undefined ? { title } : {}),
      ...(category !== undefined ? { category } : {}),
      from: { title: existing.title, category: existing.category },
    },
  });

  return json({ ok: true });
}

export async function removeRoute(ctx: ApiContext, id: number): Promise<Response> {
  const existing = await getPost(ctx.db, id);
  if (!existing || existing.site !== SITE_KEY.WIKI) return error("文章不存在", 404);

  await deletePost(ctx.db, id);
  await writeAudit(ctx.db, {
    actor: ctx.identity.email,
    action: "post.delete",
    target: `wiki/${existing.slug}`,
    detail: { id },
  });

  return json({ ok: true });
}

export async function previewRoute(request: Request): Promise<Response> {
  const body = await readJson<unknown>(request);
  const parsed = previewSchema.safeParse(body);
  if (!parsed.success) return error("预览内容不合法", 400);

  const rendered = await renderMarkdown(parsed.data.markdown);
  return json(rendered);
}

function safeTags(raw: string): string[] {
  const value = safeJson(raw, []);
  return Array.isArray(value) ? value.filter((tag): tag is string => typeof tag === "string") : [];
}

function safeJson(raw: string, fallback: unknown): unknown {
  try {
    return JSON.parse(raw) as unknown;
  } catch {
    return fallback;
  }
}

/** drizzle 会把 D1 的原始错误包在 cause 里，需要顺着链往下看 */
function isUniqueViolation(cause: unknown): boolean {
  let current: unknown = cause;
  for (let depth = 0; depth < 5 && current instanceof Error; depth += 1) {
    if (/unique constraint/i.test(current.message)) return true;
    current = (current as Error & { cause?: unknown }).cause;
  }
  return false;
}
