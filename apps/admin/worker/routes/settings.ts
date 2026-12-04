import { listSettings, setSetting, writeAudit } from "@meark/db";
import { z } from "zod";
import type { ApiContext } from "../lib/env";
import { error, json, readJson } from "../lib/respond";
import { SITE_KEY, SITE_KEYS } from "@meark/sites";

const keyPattern = /^[a-z0-9_]{1,40}$/;

const putSchema = z.object({
  site: z.enum(SITE_KEYS as [string, ...string[]]),
  values: z.record(z.string().regex(keyPattern, "设置键只能用小写字母、数字和下划线"), z.unknown()),
});

export async function readRoute(ctx: ApiContext): Promise<Response> {
  const site = ctx.url.searchParams.get("site") ?? SITE_KEY.WIKI;
  if (!SITE_KEYS.includes(site as (typeof SITE_KEYS)[number])) return error("站点不存在", 404);

  return json({ site, values: await listSettings(ctx.db, site) });
}

export async function writeRoute(ctx: ApiContext, request: Request): Promise<Response> {
  const body = await readJson<unknown>(request);
  const parsed = putSchema.safeParse(body);
  if (!parsed.success) return error("设置内容不合法", 400, { issues: parsed.error.issues });

  const { site, values } = parsed.data;
  const entries = Object.entries(values);
  if (entries.length === 0) return error("没有可保存的设置项", 400);

  for (const [key, value] of entries) {
    await setSetting(ctx.db, site, key, value);
  }

  await writeAudit(ctx.db, {
    actor: ctx.identity.email,
    action: "settings.update",
    target: site,
    detail: { keys: entries.map(([key]) => key) },
  });

  return json({ ok: true, updated: entries.length });
}
