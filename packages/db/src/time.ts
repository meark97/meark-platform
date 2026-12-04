import { sql } from "drizzle-orm";

export const nowIso = (): string => new Date().toISOString();

export const sqlNow = sql`strftime('%Y-%m-%dT%H:%M:%fZ','now')`;
