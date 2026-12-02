import { listBlocks, parseTags, updateBlockStatus, upsertBlock, writeAudit } from "@meark/db";
import { z } from "zod";
import type { ApiContext } from "../lib/env";
import { error, json, readJson } from "../lib/respond";
import { SITE_KEYS } from "../lib/sites";

const patchSchema = z.object({
  status: z.enum(["draft", "published", "archived"]),
});

const blockSchema = z.object({
  site: z.enum(SITE_KEYS as [string, ...string[]]).default("blocks"),
  slug: z.string().min(1).max(60).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
  name: z.string().min(1).max(60),
  summary: z.string().max(200).default(""),
  tags: z.array(z.string().max(20)).max(8).default([]),
  metaJson: z.string().max(20_000).default("{}"),
  promptMd: z.string().max(100_000).default(""),
  demoKey: z.string().max(200).default(""),
  status: z.enum(["draft", "published", "archived"]).default("published"),
  sortOrder: z.number().int().min(0).max(9999).default(0),
});

const importSchema = z.object({
  blocks: z.array(blockSchema).min(1).max(200),
});

export async function listRoute(ctx: ApiContext): Promise<Response> {
  const site = ctx.url.searchParams.get("site") ?? "blocks";
  const rows = await listBlocks(ctx.db, site);

  return json({
    blocks: rows.map((row) => ({
      id: row.id,
      slug: row.slug,
      name: row.name,
      summary: row.summary,
      tags: parseTags(row.tagsJson),
      status: row.status,
      demoKey: row.demoKey,
      updatedAt: row.updatedAt,
    })),
  });
}

export async function patchRoute(ctx: ApiContext, request: Request, id: number): Promise<Response> {
  const body = await readJson<unknown>(request);
  const parsed = patchSchema.safeParse(body);
  if (!parsed.success) return error("状态不合法", 400);

  await updateBlockStatus(ctx.db, id, parsed.data.status);
  await writeAudit(ctx.db, {
    actor: ctx.identity.email,
    action: "block.status",
    target: String(id),
    detail: parsed.data,
  });

  return json({ ok: true });
}

export async function importRoute(ctx: ApiContext, request: Request): Promise<Response> {
  const body = await readJson<unknown>(request);
  const parsed = importSchema.safeParse(body);
  if (!parsed.success) return error("积木数据不合法", 400, { issues: parsed.error.issues });

  for (const block of parsed.data.blocks) {
    await upsertBlock(ctx.db, block);
  }

  await writeAudit(ctx.db, {
    actor: ctx.identity.email,
    action: "block.import",
    target: "blocks",
    detail: { count: parsed.data.blocks.length },
  });

  return json({ ok: true, imported: parsed.data.blocks.length });
}
