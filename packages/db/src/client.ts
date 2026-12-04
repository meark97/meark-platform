import { sql } from "drizzle-orm";
import { drizzle, type DrizzleD1Database } from "drizzle-orm/d1";
import type { D1Database } from "@cloudflare/workers-types";
import * as schema from "./schema";

export type Db = DrizzleD1Database<typeof schema>;

export function createDb(d1: D1Database): Db {
  return drizzle(d1, { schema });
}

/** 健康检查用的最小往返，避免各 Worker 自己写 `select 1` */
export async function pingDb(db: Db): Promise<void> {
  await db.run(sql`select 1`);
}

export { schema };
