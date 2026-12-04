import { and, count, desc, eq, gte, like, lte, or } from "drizzle-orm";
import type { Db } from "./client";
import { auditLog } from "./schema";
import { nowIso } from "./time";

export interface ListAuditParams {
  limit?: number;
  offset?: number;
  action?: string;
  q?: string;
  from?: string;
  to?: string;
}

export async function writeAudit(
  db: Db,
  input: { actor: string; action: string; target: string; detail?: unknown },
) {
  await db.insert(auditLog).values({
    actor: input.actor,
    action: input.action,
    target: input.target,
    detailJson: JSON.stringify(input.detail ?? {}),
    createdAt: nowIso(),
  });
}

export async function recentAudit(db: Db, limit = 20) {
  return db.select().from(auditLog).orderBy(desc(auditLog.createdAt)).limit(limit);
}

export async function listAudit(db: Db, params: ListAuditParams = {}) {
  const conditions = [];
  if (params.action) conditions.push(eq(auditLog.action, params.action));
  if (params.q) {
    const keyword = `%${params.q}%`;
    conditions.push(or(like(auditLog.target, keyword), like(auditLog.actor, keyword)));
  }
  if (params.from) conditions.push(gte(auditLog.createdAt, params.from));
  if (params.to) conditions.push(lte(auditLog.createdAt, params.to));

  const where = conditions.length > 0 ? and(...conditions) : undefined;
  const entries = await db
    .select()
    .from(auditLog)
    .where(where)
    .orderBy(desc(auditLog.createdAt))
    .limit(params.limit ?? 20)
    .offset(params.offset ?? 0);
  const totalRows = await db.select({ n: count() }).from(auditLog).where(where);

  return { entries, total: totalRows[0]?.n ?? 0 };
}
