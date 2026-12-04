import { createDb, listPublishedBlocks } from "@meark/db";
import { createLogger, requestIdOf, tagResponse } from "@meark/observability";
import { SITE_KEY } from "@meark/sites";

interface Env {
  DB: D1Database;
  ASSETS: Fetcher;
}

const CORS_HEADERS: Record<string, string> = {
  "access-control-allow-origin": "https://blocks.meark.cn",
  "access-control-allow-methods": "GET, OPTIONS",
};

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    const requestId = requestIdOf(request);
    const log = createLogger({
      worker: "meark-blocks",
      path: url.pathname,
      site: SITE_KEY.BLOCKS,
      actor: "anonymous",
      requestId,
    });
    const started = Date.now();

    let response: Response;
    try {
      response = await route(request, env, url);
    } catch (cause) {
      log.error("unhandled", { cause });
      response = json({ error: "服务端处理失败" }, 500);
    }

    log.info("request", { status: response.status, ms: Date.now() - started });
    return tagResponse(response, requestId);
  },
} satisfies ExportedHandler<Env>;

async function route(request: Request, env: Env, url: URL): Promise<Response> {
  if (url.pathname === "/api/blocks") {
    return listBlocks(request, env);
  }

  if (url.pathname === "/api/health") {
    return json({ ok: true });
  }

  return env.ASSETS.fetch(request);
}

async function listBlocks(request: Request, env: Env): Promise<Response> {
  if (request.method.toUpperCase() === "OPTIONS") {
    return new Response(null, { status: 204, headers: CORS_HEADERS });
  }

  if (request.method.toUpperCase() !== "GET") {
    return json({ error: "只支持 GET" }, 405);
  }

  const blocks = await listPublishedBlocks(createDb(env.DB), SITE_KEY.BLOCKS);

  return new Response(JSON.stringify({ blocks }), {
    headers: {
      "content-type": "application/json; charset=utf-8",
      // 首页数据是静态内容，边缘缓存 5 分钟，后台改完不用等太久
      "cache-control": "public, max-age=300, s-maxage=300",
      ...CORS_HEADERS,
    },
  });
}

function json(payload: unknown, status = 200): Response {
  return new Response(JSON.stringify(payload), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", ...CORS_HEADERS },
  });
}
