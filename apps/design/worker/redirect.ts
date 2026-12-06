const TARGET_ORIGIN = "https://design.meark.cn";
type Env = Record<string, never>;

export default {
  fetch(request: Request): Response {
    const url = new URL(request.url);

    if (url.pathname === "/api/blocks" || url.pathname.startsWith("/api/")) {
      return json({ error: "公开接口已下线" }, 410);
    }

    if (request.method !== "GET" && request.method !== "HEAD") {
      return new Response("Method Not Allowed", {
        status: 405,
        headers: { allow: "GET, HEAD" },
      });
    }

    return new Response(null, {
      status: 301,
      headers: {
        location: `${TARGET_ORIGIN}${url.pathname}${url.search}`,
        "cache-control": "public, max-age=3600",
        "x-robots-tag": "noindex",
      },
    });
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
