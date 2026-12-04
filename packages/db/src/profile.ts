import { eq } from "drizzle-orm";
import type { Db } from "./client";
import { profileEntries } from "./schema";
import { nowIso } from "./time";

export interface ProfileEntryInput {
  section: string;
  key: string;
  label: string;
  /** 直接存对象，写入时序列化；主站读取时反序列化 */
  value: unknown;
  sortOrder: number;
  visible: boolean;
}

export async function listProfile(db: Db, site: string) {
  return db
    .select()
    .from(profileEntries)
    .where(eq(profileEntries.site, site))
    .orderBy(profileEntries.section, profileEntries.sortOrder);
}

/**
 * 整站覆盖式写入：传进来的集合就是最终状态，集合外的条目会被删除。
 * 后台一次性保存整个资料页，避免逐条 diff 的逻辑分散在前后端。
 */
export async function replaceProfile(db: Db, site: string, entries: ProfileEntryInput[]): Promise<number> {
  const existing = await db.select().from(profileEntries).where(eq(profileEntries.site, site));
  const keep = new Set(entries.map((entry) => `${entry.section}:${entry.key}`));

  for (const row of existing) {
    if (keep.has(`${row.section}:${row.key}`)) continue;
    await db.delete(profileEntries).where(eq(profileEntries.id, row.id));
  }

  const updatedAt = nowIso();
  for (const entry of entries) {
    const values = {
      label: entry.label,
      valueJson: JSON.stringify(entry.value),
      sortOrder: entry.sortOrder,
      visible: entry.visible ? 1 : 0,
      updatedAt,
    };
    await db
      .insert(profileEntries)
      .values({ site, section: entry.section, key: entry.key, ...values })
      .onConflictDoUpdate({
        target: [profileEntries.site, profileEntries.section, profileEntries.key],
        set: values,
      });
  }

  return entries.length;
}
