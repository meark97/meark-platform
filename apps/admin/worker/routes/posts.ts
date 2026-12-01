import { renderMarkdown } from "@meark/content";
import {
  createPost,
  slugTaken,
  deletePost,
  getPost,
  listPosts,
  nowIso,
  updatePost,
  writeAudit,
  type PostStatus,
} from "@meark/db";
import { z } from "zod";
import type { ApiContext } from "../lib/env";
import { error, json, readJson } from "../lib/respond";
import { SITE_KEYS } from "../lib/sites";

const slugPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const categoryPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

const postInputSchema = z.object({
  site: z.enum(SITE_KEYS as [string, ...string[]]),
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
  site: z.enum(SITE_KEYS as [string, ...string[]]).optional(),
  status: z.enum(["all", "draft", "published", "archived"]).optional(),
  category: z.string().max(40).optional(),
  q: z.string().max(80).optional(),
});

export async function listRoute(ctx: ApiContext): Promise<Response> {
  const parsed = listQuerySchema.safeParse({
    site: ctx.url.searchParams.get("site") ?? undefined,
    status: ctx.url.searchParams.get("status") ?? undefined,
    category: ctx.url.searchParams.get("category") ?? undefined,
    q: ctx.url.searchParams.get("q") ?? undefined,
  });

  if (!parsed.success) {
    return error("筛选参数不合法", 400, { issues: parsed.error.issues });
  }

  const posts = await listPosts(ctx.db, {
    ...parsed.data,
    status: parsed.data.status as PostStatus | "all" | undefined,
    limit: 200,
  });

  return json({ posts });
}

export async function detailRoute(ctx: ApiContext, id: number): Promise<Response> {
  const post = await getPost(ctx.db, id);
  if (!post) return error("文章不存在", 404);

  return json({
    post: {
      ...post,
      tags: safeTags(post.tagsJson),
      toc: safeJson(post.tocJson, []),
    },
  });
}

export async function createRoute(ctx: ApiContext, request: Request): Promise<Response> {
  const body = await readJson<unknown>(request);
  const parsed = postInputSchema.safeParse(body);
  if (!parsed.success) {
    return error("文章字段不合法", 400, { issues: parsed.error.issues });
  }

  const input = parsed.data;
  if (await slugTaken(ctx.db, input.site, input.slug)) {
    return error("同一站点下 slug 已存在", 409);
  }

  const rendered = await renderMarkdown(input.bodyMd);

  try {
    const id = await createPost(ctx.db, {
      ...input,
      bodyHtml: rendered.html,
      tocJson: JSON.stringify(rendered.toc),
      readingMinutes: rendered.readingMinutes,
      publishedAt: input.publishedAt ?? (input.status === "published" ? nowIso() : null),
    });

    await writeAudit(ctx.db, {
      actor: ctx.identity.email,
      action: "post.create",
      target: `${input.site}/${input.slug}`,
      detail: { id, status: input.status },
    });

    return json({ id }, 201);
  } catch (cause) {
    if (isUniqueViolation(cause)) {
      return error("同一站点下 slug 已存在", 409);
    }
    throw cause;
  }
}

export async function updateRoute(ctx: ApiContext, request: Request, id: number): Promise<Response> {
  const existing = await getPost(ctx.db, id);
  if (!existing) return error("文章不存在", 404);

  const body = await readJson<unknown>(request);
  const parsed = postInputSchema.safeParse(body);
  if (!parsed.success) {
    return error("文章字段不合法", 400, { issues: parsed.error.issues });
  }

  const input = parsed.data;
  if (await slugTaken(ctx.db, input.site, input.slug, id)) {
    return error("同一站点下 slug 已存在", 409);
  }

  const rendered = await renderMarkdown(input.bodyMd);

  try {
    await updatePost(ctx.db, id, {
      ...input,
      bodyHtml: rendered.html,
      tocJson: JSON.stringify(rendered.toc),
      readingMinutes: rendered.readingMinutes,
      publishedAt: input.publishedAt ?? (input.status === "published" ? nowIso() : null),
    });
  } catch (cause) {
    if (isUniqueViolation(cause)) {
      return error("同一站点下 slug 已存在", 409);
    }
    throw cause;
  }

  await writeAudit(ctx.db, {
    actor: ctx.identity.email,
    action: "post.update",
    target: `${input.site}/${input.slug}`,
    detail: { id, status: input.status },
  });

  return json({ ok: true });
}

export async function removeRoute(ctx: ApiContext, id: number): Promise<Response> {
  const existing = await getPost(ctx.db, id);
  if (!existing) return error("文章不存在", 404);

  await deletePost(ctx.db, id);
  await writeAudit(ctx.db, {
    actor: ctx.identity.email,
    action: "post.delete",
    target: `${existing.site}/${existing.slug}`,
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
