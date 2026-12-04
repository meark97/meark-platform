/**
 * 积木源文件读取：本地 effects/<slug>/meta.json + prompt.md 是唯一内容源。
 * 后台不再维护积木状态；是否公开由 meta.status / meta.hidden 决定。
 */
import { readFile, readdir, stat } from "node:fs/promises";
import path from "node:path";
import { SITE_KEY, type SiteKey } from "@meark/sites";

export type BlockSourceStatus = "published" | "archived";

export interface RawBlockMeta {
  id: string;
  name: string;
  category?: string;
  subcategory?: string;
  scenes?: string[];
  preview?: string;
  status?: string;
  hidden?: boolean;
}

export interface BlockSource {
  site: SiteKey;
  slug: string;
  name: string;
  summary: string;
  tags: string[];
  metaJson: string;
  promptMd: string;
  demoKey: string;
  status: BlockSourceStatus;
  sortOrder: number;
}

export interface ReadBlockSourcesOptions {
  blocksDir?: string;
}

export function defaultBlocksDir(): string {
  return path.resolve(process.cwd(), "../../../meark-blocks/effects");
}

/** 按目录名排序，sort_order 只由本地目录顺序决定，重复同步不会漂移 */
export async function readBlockSources(
  options: ReadBlockSourcesOptions = {},
): Promise<BlockSource[]> {
  const blocksDir = options.blocksDir ?? defaultBlocksDir();
  const dirs = (await readdir(blocksDir, { withFileTypes: true }))
    .filter((entry) => entry.isDirectory())
    .sort((a, b) => a.name.localeCompare(b.name));

  const blocks: BlockSource[] = [];
  let order = 0;

  for (const dir of dirs) {
    const metaPath = path.join(blocksDir, dir.name, "meta.json");
    const metaExists = await stat(metaPath).catch(() => null);
    if (!metaExists) continue;

    const meta = JSON.parse(await readFile(metaPath, "utf8")) as RawBlockMeta;
    const prompt = await readFile(path.join(blocksDir, dir.name, "prompt.md"), "utf8").catch(() => "");

    blocks.push({
      site: SITE_KEY.BLOCKS,
      slug: dir.name,
      name: meta.name,
      summary: extractSummary(prompt),
      tags: dedupeTags([meta.category, meta.subcategory, ...(meta.scenes ?? [])]),
      metaJson: JSON.stringify(meta),
      promptMd: prompt,
      demoKey: `${dir.name}/${meta.preview ?? "demo.html"}`,
      status: meta.hidden || meta.status === "archived" || meta.status === "draft" ? "archived" : "published",
      sortOrder: (order += 10),
    });
  }

  return blocks;
}

function dedupeTags(tags: Array<string | undefined>): string[] {
  const seen = new Set<string>();
  const result: string[] = [];
  for (const tag of tags) {
    if (!tag || seen.has(tag)) continue;
    seen.add(tag);
    result.push(tag);
  }
  return result;
}

function extractSummary(prompt: string): string {
  const goal = prompt.split("## 目标")[1];
  const source = goal ?? prompt;
  const paragraph = source
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => line && !line.startsWith("#") && !line.startsWith("-"))[0];

  return (paragraph ?? "").slice(0, 140);
}
