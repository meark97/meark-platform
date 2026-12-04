import { parseToc, type TocItem } from "@meark/content/toc";
import type { PostSummary as DbPostSummary, ProfileEntryRow, PostRow } from "@meark/db";

export { parseToc };
export type { TocItem } from "@meark/content/toc";

export interface PostSummary {
  id: number;
  site: string;
  category: string;
  slug: string;
  title: string;
  description: string;
  status: "published";
  tags: string[];
  readingMinutes: number;
  publishedAt: string | null;
  updatedAt: string;
}

export interface PostDetail extends PostSummary {
  bodyHtml: string;
  toc: TocItem[];
}

export interface ProfileEntryPayload {
  section: string;
  key: string;
  label: string;
  value: unknown;
  sortOrder: number;
}

function parseTags(raw: string | null): string[] {
  if (!raw) return [];
  try {
    const value: unknown = JSON.parse(raw);
    return Array.isArray(value) ? value.filter((tag): tag is string => typeof tag === "string") : [];
  } catch {
    return [];
  }
}

export function toPostSummary(post: DbPostSummary): PostSummary {
  return {
    id: post.id,
    site: post.site,
    category: post.category,
    slug: post.slug,
    title: post.title,
    description: post.description,
    status: "published",
    tags: post.tags,
    readingMinutes: post.readingMinutes,
    publishedAt: post.publishedAt,
    updatedAt: post.updatedAt,
  };
}

export function toPostDetail(post: PostRow): PostDetail {
  return {
    id: post.id,
    site: post.site,
    category: post.category,
    slug: post.slug,
    title: post.title,
    description: post.description,
    status: "published",
    tags: parseTags(post.tagsJson),
    readingMinutes: post.readingMinutes,
    publishedAt: post.publishedAt,
    updatedAt: post.updatedAt,
    bodyHtml: post.bodyHtml,
    toc: parseToc(post.tocJson),
  };
}

function parseProfileValue(raw: string): unknown {
  try {
    return JSON.parse(raw) as unknown;
  } catch {
    return null;
  }
}

export function toProfileEntries(rows: ProfileEntryRow[]): ProfileEntryPayload[] {
  return rows
    .filter((row) => row.visible === 1)
    .map((row) => ({
      section: row.section,
      key: row.key,
      label: row.label,
      value: parseProfileValue(row.valueJson),
      sortOrder: row.sortOrder,
    }));
}
