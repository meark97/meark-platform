import { count } from "drizzle-orm";
import type { Db } from "./client";
import { blocks, media, posts } from "./schema";

export interface AdminStats {
  posts: { total: number; published: number; draft: number };
  blocks: number;
  media: number;
}

export async function getStats(db: Db): Promise<AdminStats> {
  const statusRows = await db
    .select({ status: posts.status, n: count() })
    .from(posts)
    .groupBy(posts.status);

  let published = 0;
  let draft = 0;
  let total = 0;
  for (const row of statusRows) {
    total += row.n;
    if (row.status === "published") published = row.n;
    if (row.status === "draft") draft = row.n;
  }

  const blockRows = await db.select({ n: count() }).from(blocks);
  const mediaRows = await db.select({ n: count() }).from(media);

  return {
    posts: { total, published, draft },
    blocks: blockRows[0]?.n ?? 0,
    media: mediaRows[0]?.n ?? 0,
  };
}
