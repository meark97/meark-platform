import { getPostBySiteSlug, listPosts } from "@meark/db";
import { SITE_KEY } from "@meark/sites";
import type { RouteContext } from "../lib/context";
import { parseIntegerParam, parseSlug } from "../lib/params";
import { CACHE_PUBLIC, fail, ok } from "../lib/response";
import { toPostDetail, toPostSummary } from "../lib/serializers";

export async function postsListRoute(ctx: RouteContext): Promise<Response> {
  const limit = parseIntegerParam(ctx.url.searchParams.get("limit"), 20, 1, 50);
  const offset = parseIntegerParam(ctx.url.searchParams.get("offset"), 0, 0, 5000);

  if (limit === null || offset === null) {
    return fail(ctx.request, 400, "invalid_pagination", "limit 需为 1–50，offset 需为 0–5000");
  }

  const rawCategory = ctx.url.searchParams.get("category")?.trim() ?? "";
  const category = rawCategory ? parseSlug(rawCategory, 40) : null;
  if (rawCategory && !category) {
    return fail(ctx.request, 400, "invalid_category", "category 只能用 a-z0-9-，最长 40 字符");
  }

  const q = ctx.url.searchParams.get("q")?.trim() ?? "";
  if (q.length > 80) {
    return fail(ctx.request, 400, "invalid_query", "q 最长 80 字符");
  }

  const posts = await listPosts(ctx.db, {
    site: SITE_KEY.WIKI,
    status: "published",
    ...(category ? { category } : {}),
    ...(q ? { q } : {}),
    limit,
    offset,
  });

  return ok(
    ctx.request,
    { posts: posts.map(toPostSummary), meta: { count: posts.length, limit, offset } },
    200,
    ctx.cors,
    { "cache-control": CACHE_PUBLIC },
  );
}

export async function postDetailRoute(ctx: RouteContext, rawSlug: string): Promise<Response> {
  let slug: string;
  try {
    slug = decodeURIComponent(rawSlug);
  } catch {
    return fail(ctx.request, 400, "invalid_slug", "slug 编码不合法");
  }

  if (!parseSlug(slug, 80)) {
    return fail(ctx.request, 400, "invalid_slug", "slug 只能用 a-z0-9-，最长 80 字符");
  }

  const post = await getPostBySiteSlug(ctx.db, SITE_KEY.WIKI, slug);
  if (!post || post.status !== "published") {
    return fail(ctx.request, 404, "not_found", "文章不存在或尚未发布");
  }

  return ok(
    ctx.request,
    { post: toPostDetail(post) },
    200,
    ctx.cors,
    { "cache-control": CACHE_PUBLIC },
  );
}
