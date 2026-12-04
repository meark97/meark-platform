import { createDb, pingDb } from "@meark/db";
import type { Env } from "../lib/env";
import type { HeaderMap } from "../lib/response";
import { CACHE_NONE, fail, ok } from "../lib/response";

export async function healthRoute(request: Request, env: Env, cors: HeaderMap): Promise<Response> {
  try {
    await pingDb(createDb(env.DB));
    return ok(
      request,
      { service: "meark-api", version: "v1", db: "ok", now: new Date().toISOString() },
      200,
      cors,
      { "cache-control": CACHE_NONE },
    );
  } catch {
    return fail(
      request,
      503,
      "database_unavailable",
      "数据库暂时不可用",
      cors,
      { "cache-control": CACHE_NONE },
    );
  }
}
