import { createDb, getStats, listAudit, nowIso } from "@meark/db";
import { authenticate, isTrustedMutation, parseCookies, SESSION_COOKIE } from "./lib/auth";
import type { ApiContext, Env } from "./lib/env";
import { error, json } from "./lib/respond";
import { SITES } from "./lib/sites";
import * as auth from "./routes/auth";
import * as blocks from "./routes/blocks";
import * as media from "./routes/media";
import * as posts from "./routes/posts";
import * as profile from "./routes/profile";
import * as settings from "./routes/settings";

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);

    if (url.pathname.startsWith("/media/")) {
      return media.serveRoute(env, decodeURIComponent(url.pathname.slice("/media/".length)));
    }

    if (url.pathname === "/auth/github") {
      return auth.startRoute(env, url);
    }

    if (url.pathname === "/auth/github/callback") {
      return auth.callbackRoute(env, request, url);
    }

    if (url.pathname === "/auth/logout") {
      return auth.logoutRoute();
    }

    // 首屏：把「有没有会话 cookie」直接写进 HTML，前端据此立刻画出登录卡或加载态，
    // 不必等 /api/me 往返后才敢决定显示什么（省掉一次 RTT 与白屏）
    if ((url.pathname === "/" || url.pathname === "/index.html") && request.method === "GET") {
      const asset = await env.ASSETS.fetch(new URL("/index.html", url));
      const html = await asset.text();
      const signedIn = parseCookies(request)[SESSION_COOKIE] ? "1" : "0";
      return new Response(html.replace("<body", `<body data-auth="${signedIn}"`), {
        status: asset.status,
        headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" },
      });
    }

    if (!url.pathname.startsWith("/api/")) {
      return env.ASSETS.fetch(request);
    }

    if (url.pathname === "/api/health") {
      return json({ ok: true, now: nowIso() });
    }

    try {
      return await routeApi(request, env, url);
    } catch (cause) {
      console.error("api.error", cause instanceof Error ? cause.message : cause);
      return error("服务端处理失败", 500);
    }
  },
} satisfies ExportedHandler<Env>;

async function routeApi(request: Request, env: Env, url: URL): Promise<Response> {
  const identity = await authenticate(request, env);
  if (!identity) {
    return json(
      {
        error: "未通过身份校验",
        hint: "浏览器访问 /auth/github 用 GitHub 账号登录；本地开发需 ALLOW_DEV_AUTH=1 并带 x-meark-dev-email",
      },
      401,
    );
  }

  if (!isTrustedMutation(request)) {
    return error("缺少 x-meark-request 请求标记", 403);
  }

  const ctx: ApiContext = { env, db: createDb(env.DB), identity, url };
  const method = request.method.toUpperCase();
  const segments = url.pathname.split("/").filter(Boolean); // ["api", "posts", "12"]

  if (segments.length === 2 && segments[1] === "me" && method === "GET") {
    return json({ email: ctx.identity.email, source: ctx.identity.source });
  }

  if (segments.length === 2 && segments[1] === "sites" && method === "GET") {
    return json({ sites: SITES });
  }

  if (segments.length === 2 && segments[1] === "stats" && method === "GET") {
    return json({ stats: await getStats(ctx.db) });
  }

  if (segments.length === 2 && segments[1] === "audit" && method === "GET") {
    const rawLimit = Number(url.searchParams.get("limit") ?? 20);
    const rawOffset = Number(url.searchParams.get("offset") ?? 0);
    const limit = Number.isFinite(rawLimit) ? Math.min(100, Math.max(1, Math.trunc(rawLimit))) : 20;
    const offset = Number.isFinite(rawOffset) ? Math.min(100000, Math.max(0, Math.trunc(rawOffset))) : 0;
    const action = url.searchParams.get("action")?.trim() || undefined;
    const q = url.searchParams.get("q")?.trim() || undefined;
    const from = url.searchParams.get("from")?.trim() || undefined;
    const to = url.searchParams.get("to")?.trim() || undefined;

    const result = await listAudit(ctx.db, { limit, offset, action, q, from, to });
    return json({ ...result, limit, offset });
  }

  if (segments[1] === "posts") {
    if (segments.length === 2) {
      if (method === "GET") return posts.listRoute(ctx);
      if (method === "POST") return posts.createRoute(ctx, request);
      return error("方法不允许", 405);
    }
    if (segments.length === 3) {
      const id = Number(segments[2]);
      if (!Number.isInteger(id)) return error("文章 id 不合法", 400);
      if (method === "GET") return posts.detailRoute(ctx, id);
      if (method === "PUT") return posts.updateRoute(ctx, request, id);
      if (method === "DELETE") return posts.removeRoute(ctx, id);
      return error("方法不允许", 405);
    }
  }

  if (segments.length === 2 && segments[1] === "preview" && method === "POST") {
    return posts.previewRoute(request);
  }

  if (segments[1] === "media") {
    if (segments.length === 2) {
      if (method === "GET") return media.listRoute(ctx);
      if (method === "POST") return media.uploadRoute(ctx, request);
      return error("方法不允许", 405);
    }
    if (segments.length === 3 && method === "DELETE") {
      const id = Number(segments[2]);
      if (!Number.isInteger(id)) return error("媒体 id 不合法", 400);
      return media.removeRoute(ctx, id);
    }
  }

  if (segments.length === 2 && segments[1] === "profile") {
    if (method === "GET") return profile.readRoute(ctx);
    if (method === "PUT") return profile.writeRoute(ctx, request);
    return error("方法不允许", 405);
  }

  if (segments.length === 2 && segments[1] === "settings") {
    if (method === "GET") return settings.readRoute(ctx);
    if (method === "PUT") return settings.writeRoute(ctx, request);
    return error("方法不允许", 405);
  }

  if (segments[1] === "blocks") {
    if (segments.length === 2 && method === "GET") return blocks.listRoute(ctx);
    if (segments.length === 2 && method === "POST") return blocks.importRoute(ctx, request);
    if (segments.length === 3 && method === "PATCH") {
      const id = Number(segments[2]);
      if (!Number.isInteger(id)) return error("积木 id 不合法", 400);
      return blocks.patchRoute(ctx, request, id);
    }
  }

  return error("接口不存在", 404);
}
