import { SITE_KEY } from "@meark/sites";
import type { BlockSource } from "./blocks-source";

/** 本地 D1 同步用；生产不再走 SQL 直写（见 A-05） */
export function buildSql(blocks: BlockSource[], now = new Date().toISOString()): string {
  if (blocks.length === 0) return "";

  const statements: string[] = [];

  for (const block of blocks) {
    statements.push(`INSERT INTO blocks (
  site, slug, name, summary, tags_json, meta_json, prompt_md, demo_key, status, sort_order, created_at, updated_at
) VALUES (
  ${sqlString(block.site)},
  ${sqlString(block.slug)},
  ${sqlString(block.name)},
  ${sqlString(block.summary)},
  ${sqlString(JSON.stringify(block.tags))},
  ${sqlString(block.metaJson)},
  ${sqlString(block.promptMd)},
  ${sqlString(block.demoKey)},
  ${sqlString(block.status)},
  ${block.sortOrder},
  ${sqlString(now)},
  ${sqlString(now)}
)
ON CONFLICT(site, slug) DO UPDATE SET
  name = excluded.name,
  summary = excluded.summary,
  tags_json = excluded.tags_json,
  meta_json = excluded.meta_json,
  prompt_md = excluded.prompt_md,
  demo_key = excluded.demo_key,
  status = excluded.status,
  sort_order = excluded.sort_order,
  updated_at = excluded.updated_at;`);
  }

  const slugs = blocks.map((block) => sqlString(block.slug)).join(", ");
  statements.push(
    `UPDATE blocks
SET status = 'archived', updated_at = ${sqlString(now)}
WHERE site = ${sqlString(SITE_KEY.DESIGN)} AND slug NOT IN (${slugs});`,
  );

  return `${statements.join("\n\n")}\n`;
}

export function sqlString(value: string): string {
  return `'${value.replace(/'/g, "''")}'`;
}
