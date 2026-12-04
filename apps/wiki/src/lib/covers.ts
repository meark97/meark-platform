const SITE_ORIGIN = "https://wiki.meark.cn";

/** 待确认：必须与 admin 的 PUBLIC_MEDIA_BASE 指向同一处；未配置时 admin 用相对 /media/ */
const MEDIA_BASE = "https://admin.meark.cn/media/";

/** 老文章没有 coverKey，按 slug 兜底 */
const NOTE_COVERS: Record<string, string> = {
  "css-grid-sucha": "/images/notes/css-grid.jpg",
  "ai-tiwen-fa": "/images/notes/ai-search.jpg",
  "kapian-bijifa": "/images/notes/card-notes.jpg",
};

export interface CoverSource {
  slug: string;
  coverKey?: string | null;
}

/** 优先 coverKey（后台上传的媒体），没有才回退到内置封面 */
export function noteCover(post: CoverSource): string {
  const key = post.coverKey?.trim();
  if (key) return `${MEDIA_BASE}${key}`;
  return `${SITE_ORIGIN}${NOTE_COVERS[post.slug] ?? "/images/book.jpg"}`;
}
