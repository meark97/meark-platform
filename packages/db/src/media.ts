import { desc, eq } from "drizzle-orm";
import type { Db } from "./client";
import { media } from "./schema";
import { nowIso } from "./time";

export async function listMedia(db: Db, limit = 200) {
  return db.select().from(media).orderBy(desc(media.createdAt)).limit(limit);
}

export async function createMedia(
  db: Db,
  input: { key: string; filename: string; mime: string; size: number; uploadedBy: string },
) {
  await db.insert(media).values({ ...input, createdAt: nowIso(), alt: "" });
}

export async function deleteMedia(db: Db, id: number) {
  const rows = await db.select().from(media).where(eq(media.id, id)).limit(1);
  const row = rows[0];
  if (row) await db.delete(media).where(eq(media.id, id));
  return row ?? null;
}
