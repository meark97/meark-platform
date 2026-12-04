/**
 * 统一日志出口：一行 JSON，字段固定为 {level, event, ts, worker, path, site, actor, requestId}。
 * Workers Logs / wrangler tail 直接按 requestId 过滤，不用再猜是哪一端、哪条路径。
 */

export interface LogFields {
  worker: string;
  path: string;
  site?: string;
  actor?: string;
  requestId: string;
}

export type LogExtra = Record<string, unknown>;

export interface Logger {
  requestId: string;
  actor: string;
  info(event: string, extra?: LogExtra): void;
  error(event: string, extra?: LogExtra): void;
}

/** 这些键即使被误传进 extra 也不落盘 */
const REDACTED = new Set(["authorization", "cookie", "set-cookie", "x-meark-dev-email"]);

type Level = "info" | "error";

function normalizeExtra(extra: LogExtra | undefined): LogExtra {
  if (!extra) return {};

  const out: LogExtra = {};
  for (const [key, value] of Object.entries(extra)) {
    if (REDACTED.has(key.toLowerCase())) {
      out[key] = "[redacted]";
      continue;
    }
    if (value instanceof Error) {
      out[key] = { name: value.name, message: value.message, stack: value.stack ?? null };
      continue;
    }
    out[key] = value;
  }
  return out;
}

function emit(level: Level, event: string, base: LogFields, extra?: LogExtra): void {
  const record = {
    level,
    event,
    ts: new Date().toISOString(),
    worker: base.worker,
    path: base.path,
    site: base.site ?? "-",
    actor: base.actor ?? "anonymous",
    requestId: base.requestId,
    ...normalizeExtra(extra),
  };
  const line = JSON.stringify(record);
  if (level === "error") console.error(line);
  else console.log(line);
}

/** 优先复用 Cloudflare 的 cf-ray，本地开发回落到随机 id，保证一次请求内可串起来 */
export function requestIdOf(request: Request): string {
  return request.headers.get("cf-ray") ?? crypto.randomUUID();
}

export function createLogger(fields: LogFields): Logger {
  const base: LogFields = { ...fields, actor: fields.actor ?? "anonymous" };

  return {
    requestId: base.requestId,
    get actor(): string {
      return base.actor ?? "anonymous";
    },
    set actor(value: string) {
      base.actor = value.trim() || "anonymous";
    },
    info(event: string, extra?: LogExtra): void {
      emit("info", event, base, extra);
    },
    error(event: string, extra?: LogExtra): void {
      emit("error", event, base, extra);
    },
  };
}

/** 给响应打上 requestId，线上出问题时可凭页面/接口响应头回查日志 */
export function tagResponse(response: Response, requestId: string): Response {
  const out = new Response(response.body, response);
  out.headers.set("x-meark-request-id", requestId);
  return out;
}
