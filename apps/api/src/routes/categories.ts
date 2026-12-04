import { listCategories } from "@meark/db";
import type { RouteContext } from "../lib/context";
import { CACHE_PUBLIC, ok } from "../lib/response";

export async function categoriesRoute(ctx: RouteContext): Promise<Response> {
  const categories = await listCategories(ctx.db);
  return ok(
    ctx.request,
    { categories },
    200,
    ctx.cors,
    { "cache-control": CACHE_PUBLIC },
  );
}
