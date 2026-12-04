import { eq } from "drizzle-orm";
import type { Db } from "./client";
import { settings } from "./schema";
import { nowIso } from "./time";

export async function listSettings(db: Db, site: string) {
  const rows = await db.select().from(settings).where(eq(settings.site, site));
  const map: Record<string, unknown> = {};
  for (const row of rows) {
    try {
      map[row.key] = JSON.parse(row.valueJson);
    } catch {
      map[row.key] = row.valueJson;
    }
  }
  return map;
}

export async function setSetting(db: Db, site: string, key: string, value: unknown) {
  const valueJson = JSON.stringify(value);
  await db
    .insert(settings)
    .values({ site, key, valueJson, updatedAt: nowIso() })
    .onConflictDoUpdate({
      target: [settings.site, settings.key],
      set: { valueJson, updatedAt: nowIso() },
    });
}
