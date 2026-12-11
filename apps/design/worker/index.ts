interface Env {
  ASSETS: Fetcher;
}

const GONE = { error: "公开接口已下线，请访问 https://design.meark.cn" };

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);

    if (url.pathname === "/api/blocks" || url.pathname.startsWith("/api/blocks/")) {
      return json(GONE, 410);
    }

    if (url.pathname === "/api/health") {
      return json({ ok: true });
    }

    if (url.pathname.startsWith("/api/")) {
      return json({ error: "接口不存在" }, 404);
    }

    if (url.pathname === "/effects" || url.pathname.startsWith("/effects/") ||
        url.pathname === "/images/preview" || url.pathname.startsWith("/images/preview/")) {
      return new Response(null, {
        status: 301,
        headers: { location: "/components", "cache-control": "public, max-age=86400" },
      });
    }

    return env.ASSETS.fetch(request);
  },
} satisfies ExportedHandler<Env>;

function json(payload: unknown, status = 200): Response {
  return new Response(JSON.stringify(payload), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "no-store",
    },
  });
}
