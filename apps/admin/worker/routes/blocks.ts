import { upsertBlock, writeAudit } from "@meark/db";
import { SITE_KEY } from "@meark/sites";
import { z } from "zod";
import type { ApiContext } from "../lib/env";
import { error, json, readJson } from "../lib/respond";

const blockSchema = z.object({
  site: z.literal(SITE_KEY.BLOCKS).default(SITE_KEY.BLOCKS),
  slug: z.string().min(1).max(60).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
  name: z.string().min(1).max(60),
  summary: z.string().max(200).default(""),
  tags: z.array(z.string().max(20)).max(8).default([]),
  metaJson: z.string().max(20_000).default("{}"),
  promptMd: z.string().max(100_000).default(""),
  demoKey: z.string().max(200).default(""),
  status: z.enum(["published", "archived"]).default("published"),
  sortOrder: z.number().int().min(0).max(9999).default(0),
});

const importSchema = z.object({
  blocks: z.array(blockSchema).min(1).max(200),
});

/**
 * 只保留本地 seed / 同步用的写入接口。
 * 后台不再提供积木列表与状态切换；公开与否由源文件 meta 决定。
 */
export async function importRoute(ctx: ApiContext, request: Request): Promise<Response> {
  const body = await readJson<unknown>(request);
  const parsed = importSchema.safeParse(body);
  if (!parsed.success) {
    return error("积木数据不合法", 400, { issues: parsed.error.issues });
  }

  for (const block of parsed.data.blocks) {
    await upsertBlock(ctx.db, block);
  }

  await writeAudit(ctx.db, {
    actor: ctx.identity.email,
    action: "block.import",
    target: SITE_KEY.BLOCKS,
    detail: { count: parsed.data.blocks.length },
  });

  return json({ ok: true, imported: parsed.data.blocks.length });
}
