import { createMedia, deleteMedia, listMedia, writeAudit } from "@meark/db";
import type { ApiContext, Env } from "../lib/env";
import { error, json } from "../lib/respond";

const MAX_BYTES = 10 * 1024 * 1024;

/** SVG 不放进媒体库：同源直出会有脚本执行风险 */
const ALLOWED_MIME = new Set([
  "image/png",
  "image/jpeg",
  "image/webp",
  "image/avif",
  "image/gif",
  "application/pdf",
]);

export function mediaUrl(env: Env, key: string): string {
  const base = env.PUBLIC_MEDIA_BASE?.replace(/\/$/, "") ?? "";
  return base ? `${base}/${key}` : `/media/${key}`;
}

const R2_UNSET = "媒体存储未配置：需要 R2 绑定或 KV 绑定（MEDIA_KV）";

export async function listRoute(ctx: ApiContext): Promise<Response> {
  const rows = await listMedia(ctx.db, 200);
  return json({
    media: rows.map((row) => ({ ...row, url: mediaUrl(ctx.env, row.key) })),
  });
}

/** workers-types 里 FormData.get 只声明了 string，运行时其实会返回 File，这里做结构断言 */
interface UploadedFile {
  name: string;
  type: string;
  size: number;
  stream(): ReadableStream;
  arrayBuffer(): Promise<ArrayBuffer>;
}

const KV_PREFIX = "media:";

function storageReady(env: Env): boolean {
  return Boolean(env.MEDIA || env.MEDIA_KV);
}

/** R2 优先；未开通时落到 KV，接口行为一致 */
async function putObject(env: Env, key: string, file: UploadedFile, uploadedBy: string): Promise<void> {
  if (env.MEDIA) {
    await env.MEDIA.put(key, file.stream(), {
      httpMetadata: { contentType: file.type },
      customMetadata: { filename: file.name, uploadedBy },
    });
    return;
  }
  if (env.MEDIA_KV) {
    await env.MEDIA_KV.put(`${KV_PREFIX}${key}`, await file.arrayBuffer(), {
      metadata: { contentType: file.type, filename: file.name, uploadedBy },
    });
    return;
  }
  throw new Error(R2_UNSET);
}

async function getObject(env: Env, key: string): Promise<{ body: ReadableStream | ArrayBuffer; contentType: string } | null> {
  if (env.MEDIA) {
    const object = await env.MEDIA.get(key);
    if (!object) return null;
    return { body: object.body, contentType: object.httpMetadata?.contentType ?? "application/octet-stream" };
  }
  if (env.MEDIA_KV) {
    const record = await env.MEDIA_KV.getWithMetadata<{ contentType?: string }>(`${KV_PREFIX}${key}`, {
      type: "arrayBuffer",
    });
    if (!record.value) return null;
    return { body: record.value, contentType: record.metadata?.contentType ?? "application/octet-stream" };
  }
  return null;
}

async function deleteObject(env: Env, key: string): Promise<void> {
  await env.MEDIA?.delete(key);
  await env.MEDIA_KV?.delete(`${KV_PREFIX}${key}`);
}

export async function uploadRoute(ctx: ApiContext, request: Request): Promise<Response> {
  if (!storageReady(ctx.env)) return error(R2_UNSET, 503);

  const form = await request.formData().catch(() => null);
  const file = form?.get("file") as UploadedFile | string | null | undefined;

  if (!file || typeof file === "string") return error("缺少文件字段 file", 400);
  if (file.size === 0) return error("文件为空", 400);
  if (file.size > MAX_BYTES) return error("单个文件不能超过 10MB", 413);
  if (!ALLOWED_MIME.has(file.type)) return error(`不支持的类型：${file.type || "未知"}`, 415);

  const key = buildKey(file.name);
  await putObject(ctx.env, key, file, ctx.identity.email);

  await createMedia(ctx.db, {
    key,
    filename: file.name,
    mime: file.type,
    size: file.size,
    uploadedBy: ctx.identity.email,
  });

  await writeAudit(ctx.db, {
    actor: ctx.identity.email,
    action: "media.upload",
    target: key,
    detail: { size: file.size, mime: file.type },
  });

  return json({ key, url: mediaUrl(ctx.env, key) }, 201);
}

export async function removeRoute(ctx: ApiContext, id: number): Promise<Response> {
  const row = await deleteMedia(ctx.db, id);
  if (!row) return error("媒体不存在", 404);

  await deleteObject(ctx.env, row.key);
  await writeAudit(ctx.db, {
    actor: ctx.identity.email,
    action: "media.delete",
    target: row.key,
  });

  return json({ ok: true });
}

export async function serveRoute(env: Env, key: string): Promise<Response> {
  if (!storageReady(env)) return new Response(R2_UNSET, { status: 503 });

  const object = await getObject(env, key);
  if (!object) return new Response("Not found", { status: 404 });

  const headers = new Headers();
  headers.set("content-type", object.contentType);
  headers.set("cache-control", "public, max-age=31536000, immutable");
  headers.set("x-content-type-options", "nosniff");

  return new Response(object.body, { headers });
}

function buildKey(filename: string): string {
  const now = new Date();
  const year = now.getUTCFullYear();
  const month = String(now.getUTCMonth() + 1).padStart(2, "0");
  const ext = filename.includes(".") ? filename.split(".").pop()?.toLowerCase() ?? "bin" : "bin";
  const safeExt = ext.replace(/[^a-z0-9]/g, "") || "bin";
  const name = filename
    .replace(/\.\w+$/, "")
    .replace(/[^a-zA-Z0-9_-]/g, "-")
    .slice(0, 40);
  const id = crypto.randomUUID().slice(0, 8);
  return `${year}/${month}/${id}-${name || "file"}.${safeExt}`;
}
