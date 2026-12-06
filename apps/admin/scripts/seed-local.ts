/**
 * 本地一次性导入：把现有 wiki 文章与 blocks 积木元数据灌进 D1。
 * 用法：先起 worker（yarn dev:admin-api），再 yarn seed:local。
 * 幂等：文章按 slug 判断新增/更新，积木按 (site, slug) upsert。
 */
import { readFile, readdir } from "node:fs/promises";
import path from "node:path";
import YAML from "yaml";
import { SITE_KEY, type SiteKey } from "@meark/sites";
import { readBlockSources } from "./blocks-source";

const API_BASE = process.env.API_BASE ?? "http://127.0.0.1:8787";
const DEV_EMAIL = process.env.DEV_EMAIL ?? "dev@meark.cn";
const WIKI_DIR =
  process.env.WIKI_DIR ?? path.resolve(process.cwd(), "../../../meark-wiki/src/content/knowledge");

interface FrontMatter {
  title?: string;
  description?: string;
  pubDate?: string;
  updatedDate?: string;
  tags?: string[];
}

interface WikiArticle {
  category: string;
  slug: string;
  title: string;
  description: string;
  bodyMd: string;
  tags: string[];
  publishedAt: string | null;
}

void main();

async function main(): Promise<void> {
  await checkApi();

  const articles = await readWikiArticles();
  const importedPosts = await upsertArticles(articles);
  console.log(`wiki：${importedPosts.created} 篇新增，${importedPosts.updated} 篇更新`);

  const blocks = await readBlockSources({ blocksDir: process.env.BLOCKS_DIR });
  await pushBlocks(blocks);
  console.log(`blocks：${blocks.length} 个积木已写入`);

  await seedSettings();
  console.log("settings：三站默认配置已写入");
}

async function checkApi(): Promise<void> {
  const response = await fetch(`${API_BASE}/api/health`);
  if (!response.ok) throw new Error(`worker 未就绪：${API_BASE}`);
}

async function call<T>(pathname: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers);
  headers.set("x-meark-request", "admin");
  headers.set("x-meark-dev-email", DEV_EMAIL);
  if (init.body && !(init.body instanceof FormData)) headers.set("content-type", "application/json");

  const response = await fetch(`${API_BASE}${pathname}`, { ...init, headers });
  const data: unknown = await response.json().catch(() => null);

  if (!response.ok) {
    const message =
      typeof data === "object" && data !== null && "error" in data ? String(data.error) : response.statusText;
    throw new Error(`${pathname} → ${response.status} ${message}`);
  }

  return data as T;
}

async function readWikiArticles(): Promise<WikiArticle[]> {
  const categories = await readdir(WIKI_DIR, { withFileTypes: true });
  const articles: WikiArticle[] = [];

  for (const entry of categories) {
    if (!entry.isDirectory()) continue;
    const files = await readdir(path.join(WIKI_DIR, entry.name));

    for (const file of files) {
      if (!file.endsWith(".md")) continue;
      const raw = await readFile(path.join(WIKI_DIR, entry.name, file), "utf8");
      const { data, body } = splitFrontMatter(raw);
      const parsed = data as FrontMatter;

      articles.push({
        category: entry.name,
        slug: file.replace(/\.md$/, ""),
        title: parsed.title ?? file,
        description: parsed.description ?? "",
        bodyMd: body,
        tags: parsed.tags ?? [],
        publishedAt: parsed.pubDate ? new Date(`${parsed.pubDate}T00:00:00+08:00`).toISOString() : null,
      });
    }
  }

  return articles;
}

function splitFrontMatter(rawInput: string): { data: unknown; body: string } {
  const raw = rawInput.replace(/\r\n/g, "\n").replace(/^\uFEFF/, "");
  if (!raw.startsWith("---")) return { data: {}, body: raw };

  const end = raw.indexOf("\n---", 3);
  if (end === -1) return { data: {}, body: raw };

  const yamlText = raw.slice(3, end);
  const body = raw.slice(end + 4).replace(/^\n/, "");

  return { data: YAML.parse(yamlText) as unknown, body };
}

async function upsertArticles(articles: WikiArticle[]): Promise<{ created: number; updated: number }> {
  let created = 0;
  let updated = 0;

  for (const article of articles) {
    const payload = {
      category: article.category,
      slug: article.slug,
      title: article.title,
      description: article.description,
      bodyMd: article.bodyMd,
      tags: article.tags,
      status: "published",
      coverKey: null,
      publishedAt: article.publishedAt,
    };

    const result = await call<{ id: number; mode: "created" | "updated" }>("/api/posts/import", {
      method: "POST",
      body: JSON.stringify(payload),
    });
    if (result.mode === "created") created += 1;
    else updated += 1;
  }

  return { created, updated };
}

async function pushBlocks(blocks: Array<{ site: SiteKey; slug: string; name: string; summary: string; tags: string[]; metaJson: string; promptMd: string; demoKey: string; status: "published" | "archived"; sortOrder: number }>): Promise<void> {
  if (blocks.length === 0) return;
  await call("/api/blocks", { method: "POST", body: JSON.stringify({ blocks }) });
}

async function seedSettings(): Promise<void> {
  const payloads: Array<{ site: string; values: Record<string, unknown> }> = [
    {
      site: SITE_KEY.WIKI,
      values: {
        site_name: "meark-wiki",
        tagline: "沉淀学过与搜过的知识",
        description: "前端技术与工具使用的个人知识库，记录可复用的方法。",
        contact_email: "hi@meark.cn",
        footer_note: "© 2026 meark",
      },
    },
    {
      site: SITE_KEY.WEB,
      values: {
        site_name: "MeArkInfo",
        tagline: "前端开发 · 唐山",
        description: "Meark 的个人站：技能、经历、作品与站点矩阵入口。",
        contact_email: "hi@meark.cn",
        footer_note: "© 2026 meark",
      },
    },
    {
      site: SITE_KEY.DESIGN,
      values: {
        site_name: "meark-design",
        tagline: "把设计语言，收进一个站",
        description: "MeArk Design 的个人设计语言库：Colors、Icons、Tokens、Components 与 Motion。",
        contact_email: "hi@meark.cn",
        footer_note: "© 2026 meark",
      },
    },
  ];

  for (const payload of payloads) {
    await call("/api/settings", { method: "PUT", body: JSON.stringify(payload) });
  }
}
