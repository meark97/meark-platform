import { createDb } from "@meark/db";
import { createLogger, requestIdOf, tagResponse, type Logger } from "@meark/observability";
import type { Env } from "./lib/env";
import { resolveCors } from "./lib/cors";
import { API_LANDING_HTML } from "./lib/landing";
import { CACHE_NONE, fail, htmlResponse, ok } from "./lib/response";
import type { RouteContext } from "./lib/context";
import { categoriesRoute } from "./routes/categories";
import { healthRoute } from "./routes/health";
import { postDetailRoute, postsListRoute } from "./routes/posts";
import { profileRoute } from "./routes/profile";

const API_VERSION = "v1";
const READ_METHODS = new Set(["GET", "HEAD"]);
const FAVICON = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" width="32" height="32">
  <rect width="32" height="32" rx="7" fill="#0b0b0e"/>
  <path d="M8 10h3v9.5h7V10h3v12H8z" fill="#78a6ff"/>
  <path d="M10 24h12" stroke="#78a6ff" stroke-width="2" stroke-linecap="round"/>
</svg>`;

const ENDPOINTS = [
  { method: "GET", path: "/v1/health", description: "服务与 D1 连通性" },
  { method: "GET", path: "/v1/posts", description: "已发布笔记列表" },
  { method: "GET", path: "/v1/posts/:slug", description: "单篇已发布笔记" },
  { method: "GET", path: "/v1/categories", description: "知识库分类" },
  { method: "GET", path: "/v1/profile/web", description: "主站公开资料" },
];

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    const requestId = requestIdOf(request);
    const log = createLogger({
      worker: "meark-api",
      path: url.pathname,
      site: "api",
      actor: "anonymous",
      requestId,
    });
    const started = Date.now();

    let response: Response;
    try {
      response = await handle(request, env, url);
    } catch (cause) {
      log.error("unhandled", { cause });
      const cors = resolveCors(request.headers.get("origin"), env.ALLOWED_ORIGINS);
      response = fail(request, 500, "internal_error", "服务端处理失败", cors, {
        "cache-control": CACHE_NONE,
      });
    }

    log.info("request", { status: response.status, ms: Date.now() - started });
    return tagResponse(response, requestId);
  },
} satisfies ExportedHandler<Env>;

async function handle(request: Request, env: Env, url: URL): Promise<Response> {
  const method = request.method.toUpperCase();
  const origin = request.headers.get("origin");
  const cors = resolveCors(origin, env.ALLOWED_ORIGINS);

  if (method === "OPTIONS") {
    return new Response(null, {
      status: 204,
      headers: { ...cors, allow: "GET, HEAD, OPTIONS" },
    });
  }

  if (!READ_METHODS.has(method)) {
    return fail(request, 405, "method_not_allowed", "该服务只读，只接受 GET / HEAD", cors, {
      allow: "GET, HEAD, OPTIONS",
      "cache-control": CACHE_NONE,
    });
  }

  if (url.pathname === "/favicon.svg") {
    return new Response(method === "HEAD" ? null : FAVICON, {
      headers: {
        "content-type": "image/svg+xml; charset=utf-8",
        "cache-control": "public, max-age=31536000, immutable",
        ...cors,
      },
    });
  }

  if (url.pathname === "/") {
    if (acceptsHtml(request)) {
      return htmlResponse(request, API_LANDING_HTML, 200, cors);
    }
    return ok(request, serviceInfo(), 200, cors, { "cache-control": CACHE_NONE });
  }

  const segments = url.pathname.split("/").filter(Boolean);
  if (segments[0] !== "v1") return notFound(request, cors);

  if (segments.length === 1) {
    return ok(request, serviceInfo(), 200, cors, { "cache-control": CACHE_NONE });
  }

  if (segments.length === 2 && segments[1] === "health") {
    return healthRoute(request, env, cors);
  }

  const ctx: RouteContext = { db: createDb(env.DB), request, url, cors };

  if (segments.length === 2 && segments[1] === "posts") {
    return postsListRoute(ctx);
  }

  if (segments.length === 3 && segments[1] === "posts") {
    return postDetailRoute(ctx, segments[2] ?? "");
  }

  if (segments.length === 2 && segments[1] === "categories") {
    return categoriesRoute(ctx);
  }

  if (segments.length === 3 && segments[1] === "profile") {
    return profileRoute(ctx, segments[2] ?? "");
  }

  return notFound(request, cors);
}

function acceptsHtml(request: Request): boolean {
  return (request.headers.get("accept") ?? "").includes("text/html");
}

function serviceInfo() {
  return {
    service: "meark-api",
    version: API_VERSION,
    readOnly: true,
    endpoints: ENDPOINTS,
  };
}

function notFound(request: Request, cors: Record<string, string>): Response {
  return fail(request, 404, "not_found", "接口不存在", cors, { "cache-control": CACHE_NONE });
}
