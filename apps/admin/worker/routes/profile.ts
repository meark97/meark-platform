import { listProfile, replaceProfile, writeAudit } from "@meark/db";
import { SITE_KEY, SITE_KEYS, isSiteKey } from "@meark/sites";
import { z } from "zod";
import type { ApiContext } from "../lib/env";
import { error, json, readJson } from "../lib/respond";

const sectionPattern = /^[a-z0-9-]{1,24}$/;
const keyPattern = /^[a-z0-9-]{1,40}$/;

const entrySchema = z.object({
  section: z.string().regex(sectionPattern, "分区只能用小写字母、数字和连字符"),
  key: z.string().regex(keyPattern, "条目键只能用小写字母、数字和连字符"),
  label: z.string().max(120, "标题过长"),
  value: z.unknown(),
  sortOrder: z.number().int().min(0).max(999),
  visible: z.boolean(),
});

const putSchema = z.object({
  site: z.enum(SITE_KEYS as [string, ...string[]]),
  entries: z.array(entrySchema).max(200, "条目过多"),
});

export async function readRoute(ctx: ApiContext): Promise<Response> {
  const site = ctx.url.searchParams.get("site") ?? SITE_KEY.WEB;
  if (!isSiteKey(site)) return error("站点不存在", 404);

  const rows = await listProfile(ctx.db, site);
  return json({
    site,
    entries: rows.map((row) => ({
      section: row.section,
      key: row.key,
      label: row.label,
      value: JSON.parse(row.valueJson) as unknown,
      sortOrder: row.sortOrder,
      visible: row.visible === 1,
    })),
  });
}

export async function writeRoute(ctx: ApiContext, request: Request): Promise<Response> {
  const body = await readJson<unknown>(request);
  const parsed = putSchema.safeParse(body);
  if (!parsed.success) return error("资料内容不合法", 400, { issues: parsed.error.issues });

  const { site, entries } = parsed.data;
  await replaceProfile(ctx.db, site, entries);

  await writeAudit(ctx.db, {
    actor: ctx.identity.email,
    action: "profile.replace",
    target: site,
    detail: { entries: entries.length, sections: [...new Set(entries.map((entry) => entry.section))] },
  });

  return json({ ok: true, updated: entries.length });
}
