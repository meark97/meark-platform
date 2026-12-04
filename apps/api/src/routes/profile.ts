import { listProfile } from "@meark/db";
import { SITE_KEY } from "@meark/sites";
import type { RouteContext } from "../lib/context";
import { CACHE_PUBLIC, fail, ok } from "../lib/response";
import { toProfileEntries } from "../lib/serializers";

const PUBLIC_PROFILE_SITES = new Set<string>([SITE_KEY.WEB]);

export async function profileRoute(ctx: RouteContext, site: string): Promise<Response> {
  if (!PUBLIC_PROFILE_SITES.has(site)) {
    return fail(ctx.request, 404, "not_found", "没有公开资料");
  }

  const rows = await listProfile(ctx.db, site);
  return ok(
    ctx.request,
    { site, entries: toProfileEntries(rows) },
    200,
    ctx.cors,
    { "cache-control": CACHE_PUBLIC },
  );
}
