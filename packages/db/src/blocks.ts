import { and, eq } from "drizzle-orm";
import type { SiteKey } from "@meark/sites";
import type { Db } from "./client";
import { blocks } from "./schema";
import { parseTags } from "./posts";
import { nowIso } from "./time";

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

/** 对外（blocks.meark.cn）只暴露展示需要的字段 */
export interface PublicBlock {
  slug: string;
  name: string;
  summary: string;
  tags: string[];
  meta: Record<string, unknown>;
  demoKey: string;
  prompt: string;
  updatedAt: string;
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

function parseMeta(raw: string): Record<string, unknown> {
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return {};
    return parsed as Record<string, unknown>;
  } catch {
    return {};
  }
}

/**
 * blocks.meark.cn 的唯一读路径：只取 published，按 sortOrder 稳定排序。
 * 之前 Worker 里手写 SQL + 自己定义行类型，字段一改就静默错位。
 */
export async function listPublishedBlocks(db: Db, site: SiteKey): Promise<PublicBlock[]> {
  const rows = await db
    .select({
      slug: blocks.slug,
      name: blocks.name,
      summary: blocks.summary,
      tagsJson: blocks.tagsJson,
      metaJson: blocks.metaJson,
      promptMd: blocks.promptMd,
      demoKey: blocks.demoKey,
      updatedAt: blocks.updatedAt,
    })
    .from(blocks)
    .where(and(eq(blocks.site, site), eq(blocks.status, "published")))
    .orderBy(blocks.sortOrder, blocks.id);

  return rows.map((row) => ({
    slug: row.slug,
    name: row.name,
    summary: row.summary,
    tags: parseTags(row.tagsJson),
    meta: parseMeta(row.metaJson),
    demoKey: row.demoKey,
    prompt: row.promptMd,
    updatedAt: row.updatedAt,
  }));
}
