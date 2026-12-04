import { unzipSync } from "fflate";
import { knownPostCategoryKey } from "@meark/db/taxonomy";
import { pinyin } from "pinyin-pro";
import YAML from "yaml";
import type { PostStatus } from "./api";

export interface LocalAsset {
  /** zip 内的完整路径，用于 Markdown 相对路径匹配 */
  path: string;
  filename: string;
  mime: string;
  data: Uint8Array;
}

export interface ParsedDocument {
  filename: string;
  title: string;
  slug: string;
  category: string;
  description: string;
  tags: string[];
  bodyMd: string;
  status: PostStatus;
  publishedAt: string | null;
  /** zip 内 Markdown 所在目录，单文件为空字符串 */
  baseDir: string;
  warnings: string[];
  assets: LocalAsset[];
}

const MARKDOWN_EXTENSIONS = [".md", ".markdown", ".txt"];
const IMAGE_MIME: Record<string, string> = {
  png: "image/png",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  webp: "image/webp",
  avif: "image/avif",
  gif: "image/gif",
};

/** 只接受文本 Markdown / zip；docx、pdf 请在本地先转成 Markdown */
export async function parseUpload(file: File): Promise<ParsedDocument> {
  const filename = file.name;
  const lower = filename.toLowerCase();

  if (lower.endsWith(".zip")) {
    return parseZip(filename, new Uint8Array(await file.arrayBuffer()));
  }

  if (!MARKDOWN_EXTENSIONS.some((ext) => lower.endsWith(ext))) {
    throw new Error("只支持 .md、.markdown、.txt 或包含 Markdown 的 .zip");
  }

  return parseMarkdownDocument(filename, await file.text());
}

export function parseMarkdownDocument(filename: string, rawInput: string): ParsedDocument {
  const raw = rawInput.replace(/\r\n/g, "\n").replace(/^\uFEFF/, "");
  const { data, body } = splitFrontMatter(raw);
  const warnings: string[] = [];

  if (typeof data.cover === "string" || typeof data.image === "string") {
    warnings.push("封面字段当前不会被知识库文章页渲染，已忽略。");
  }

  const rawBody = body.trim();
  if (!rawBody) throw new Error("文档正文为空");

  const heading = leadingHeading(rawBody);
  const frontMatterTitle = stringValue(data.title);
  const title = frontMatterTitle ?? heading?.text ?? filename.replace(/\.[^.]+$/, "");
  const bodyMd =
    heading && (!frontMatterTitle || normalizeHeading(heading.text) === normalizeHeading(frontMatterTitle))
      ? heading.rest
      : rawBody;
  if (heading && frontMatterTitle && normalizeHeading(heading.text) === normalizeHeading(frontMatterTitle)) {
    warnings.push("已移除正文开头与标题重复的一级标题。");
  }
  if (!bodyMd) throw new Error("文档正文为空");

  const stem = filename.replace(/\.[^.]+$/, "");
  const explicitSlug = stringValue(data.slug);
  const stemSlug = slugify(stem);
  const fileSlug = WEAK_STEMS.has(stemSlug) || stemSlug.length < 3 ? "" : stemSlug;
  const slug =
    slugify(explicitSlug ?? "") ||
    fileSlug ||
    slugify(title) ||
    fallbackSlug(`${filename}:${title}`);
  if (explicitSlug && explicitSlug !== slug) {
    warnings.push(`frontmatter slug 已规范化为 ${slug}。`);
  } else if (!explicitSlug && slug !== slugify(stem)) {
    warnings.push(`已根据标题自动生成 slug：${slug}，导入前可以修改。`);
  }

  const rawCategory = stringValue(data.category) ?? "general";
  const knownCategory = knownPostCategoryKey(rawCategory);
  const category = knownCategory ?? (slugify(rawCategory) || "general");
  if (knownCategory && rawCategory !== knownCategory) {
    warnings.push(`分类「${rawCategory}」已映射为固定分类 ${knownCategory}。`);
  } else if (!knownCategory) {
    warnings.push(
      `分类「${rawCategory}」不在固定分类内，已规范化为 ${category}；知识库首页会把它列为新分类。`,
    );
  }

  const status = parseStatus(data);
  const publishedAt = parsePublishedAt(data, warnings);
  const tags = parseTags(data.tags);

  if (status === "published" && !publishedAt) {
    warnings.push("未找到有效发布日期，发布时会使用当前时间。");
  }

  return {
    filename,
    title,
    slug,
    category,
    description: stringValue(data.description) ?? stringValue(data.summary) ?? "",
    tags,
    bodyMd,
    status,
    publishedAt,
    baseDir: "",
    warnings,
    assets: [],
  };
}

function parseZip(filename: string, bytes: Uint8Array): ParsedDocument {
  let archive: Record<string, Uint8Array>;
  try {
    archive = unzipSync(bytes);
  } catch {
    throw new Error("zip 解压失败，请确认文件没有损坏");
  }

  const entries = Object.entries(archive)
    .filter(([path]) => !path.endsWith("/") && !path.startsWith("__MACOSX/"))
    .sort(([a], [b]) => a.localeCompare(b));

  const markdownEntries = entries.filter(([path]) =>
    MARKDOWN_EXTENSIONS.some((ext) => path.toLowerCase().endsWith(ext)),
  );
  if (markdownEntries.length === 0) throw new Error("zip 中没有找到 Markdown 文件");

  const preferred =
    markdownEntries.find(([path]) => path.toLowerCase() === "index.md") ?? markdownEntries[0];
  if (!preferred) throw new Error("zip 中没有可读取的 Markdown 文件");
  const [markdownPath, markdownBytes] = preferred;
  const markdown = new TextDecoder("utf-8").decode(markdownBytes);
  const document = parseMarkdownDocument(markdownPath.split("/").pop() ?? filename, markdown);
  document.baseDir = dirname(markdownPath);
  document.filename = filename;

  if (markdownEntries.length > 1) {
    document.warnings.push(
      `zip 中有 ${markdownEntries.length} 个 Markdown，本次只导入 ${markdownPath}。`,
    );
  }

  const assets: LocalAsset[] = [];
  for (const [path, data] of entries) {
    const ext = path.split(".").pop()?.toLowerCase() ?? "";
    const mime = IMAGE_MIME[ext];
    if (!mime) continue;
    assets.push({
      path,
      filename: path.split("/").pop() ?? path,
      mime,
      data,
    });
  }

  document.assets = assets;
  if (document.assets.length > 0) {
    document.warnings.push(`发现 ${document.assets.length} 张图片，导入时会先上传并替换路径。`);
  }

  return document;
}

/** 把 Markdown / HTML 里的本地图片路径换成已上传的媒体 URL */
export function rewriteLocalImages(
  markdown: string,
  baseDir: string,
  urlByPath: ReadonlyMap<string, string>,
): { bodyMd: string; warnings: string[] } {
  const warnings: string[] = [];
  const lookup = (source: string): string | null => {
    const cleaned = source.trim().replace(/^<|>$/g, "").split(/[?#]/, 1)[0] ?? "";
    if (!cleaned || /^(?:[a-z]+:|\/|#)/i.test(cleaned)) return null;

    const resolved = normalizePath([baseDir, cleaned].filter(Boolean).join("/"));
    const direct = urlByPath.get(resolved);
    if (direct) return direct;

    const basename = resolved.split("/").pop() ?? "";
    return urlByPath.get(`__basename__:${basename}`) ?? null;
  };

  const replace = (source: string): string => {
    const url = lookup(source);
    if (!url) {
      if (!/^(?:[a-z]+:|\/|#)/i.test(source.trim())) {
        warnings.push(`未找到图片：${source}`);
      }
      return source;
    }
    return url;
  };

  const withMarkdown = markdown.replace(
    /(!\[[^\]]*\]\()([^)\s]+)([^)]*\))/g,
    (_match: string, prefix: string, source: string, suffix: string) =>
      `${prefix}${replace(source)}${suffix}`,
  );

  const bodyMd = withMarkdown.replace(
    /(<img\b[^>]*\bsrc=["'])([^"']+)(["'])/gi,
    (_match: string, prefix: string, source: string, suffix: string) =>
      `${prefix}${replace(source)}${suffix}`,
  );

  return { bodyMd, warnings: [...new Set(warnings)] };
}

export function assetUrlMapKey(path: string): string {
  return normalizePath(path);
}

export function basenameUrlMapKey(filename: string): string {
  return `__basename__:${filename}`;
}

function splitFrontMatter(raw: string): { data: Record<string, unknown>; body: string } {
  if (!raw.startsWith("---")) return { data: {}, body: raw };

  const end = raw.indexOf("\n---", 3);
  if (end === -1) return { data: {}, body: raw };

  const yamlText = raw.slice(3, end).trim();
  const body = raw.slice(end + 4).replace(/^\n/, "");
  let parsed: unknown;
  try {
    parsed = YAML.parse(yamlText);
  } catch {
    throw new Error("frontmatter YAML 解析失败");
  }

  if (parsed === null || parsed === undefined) return { data: {}, body };
  if (typeof parsed !== "object" || Array.isArray(parsed)) {
    throw new Error("frontmatter 必须是键值对象");
  }

  return { data: parsed as Record<string, unknown>, body };
}

function stringValue(value: unknown): string | undefined {
  return typeof value === "string" && value.trim() ? value.trim() : undefined;
}

function leadingHeading(markdown: string): { text: string; rest: string } | null {
  const lines = markdown.split("\n");
  const index = lines.findIndex((line) => line.trim());
  if (index === -1) return null;
  const match = lines[index]?.match(/^#\s+(.+?)\s*#*\s*$/);
  if (!match) return null;
  const text = match[1]?.trim();
  if (!text) return null;
  const rest = [...lines.slice(0, index), ...lines.slice(index + 1)].join("\n").trim();
  return { text, rest };
}

function normalizeHeading(value: string): string {
  return value.replace(/\s+/g, " ").trim().toLowerCase();
}

/** zip 包与临时文件常见的占位名，直接拿来当 slug 没有信息量 */
const WEAK_STEMS = new Set([
  "index",
  "readme",
  "post",
  "draft",
  "untitled",
  "new",
  "tmp",
  "temp",
  "test",
  "xin-jian-wen-dang",
  "wei-ming-ming",
  "wei-ming-ming-wen-dang",
]);

/** 文件名 / 标题 / 分类名统一转 ASCII 拼音 key；无法转换时返回空串 */
export function slugify(value: string): string {
  const translated = pinyin(value, {
    toneType: "none",
    type: "array",
    nonZh: "consecutive",
  }).join("-");
  return translated
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 80)
    .replace(/-$/, "");
}

/** 无法拼音化的文件名（纯 emoji 等）用稳定短哈希兜底，保证仍能进入编辑表单 */
function fallbackSlug(value: string): string {
  let hash = 2166136261;
  for (const char of value) {
    hash ^= char.codePointAt(0) ?? 0;
    hash = Math.imul(hash, 16777619);
  }
  return `post-${(hash >>> 0).toString(36)}`;
}

function parseStatus(data: Record<string, unknown>): PostStatus {
  if (data.draft === true) return "draft";
  if (data.published === true) return "published";
  const status = stringValue(data.status);
  return status === "published" || status === "archived" ? status : "draft";
}

function parsePublishedAt(data: Record<string, unknown>, warnings: string[]): string | null {
  const raw =
    stringValue(data.publishedAt) ?? stringValue(data.pubDate) ?? stringValue(data.date) ?? null;
  if (!raw) return null;

  const date = new Date(/^\d{4}-\d{2}-\d{2}$/.test(raw) ? `${raw}T00:00:00+08:00` : raw);
  if (Number.isNaN(date.getTime())) {
    warnings.push(`发布日期无法解析：${raw}，发布时会使用当前时间。`);
    return null;
  }
  return date.toISOString();
}

function parseTags(value: unknown): string[] {
  const list = Array.isArray(value)
    ? value
    : typeof value === "string"
      ? value.split(",")
      : [];
  return [
    ...new Set(
      list
        .filter((item): item is string => typeof item === "string")
        .map((item) => item.trim())
        .filter(Boolean)
        .slice(0, 12),
    ),
  ];
}

function dirname(path: string): string {
  const index = path.lastIndexOf("/");
  return index === -1 ? "" : path.slice(0, index);
}

function normalizePath(path: string): string {
  const parts: string[] = [];
  for (const segment of path.replace(/\\/g, "/").split("/")) {
    if (!segment || segment === ".") continue;
    if (segment === "..") {
      parts.pop();
      continue;
    }
    parts.push(segment);
  }
  return parts.join("/");
}
