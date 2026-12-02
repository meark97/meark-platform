interface Env {
  DB: D1Database;
  ASSETS: Fetcher;
}

interface BlockRow {
  slug: string;
  name: string;
  summary: string;
  tags_json: string;
  meta_json: string;
  prompt_md: string;
  demo_key: string;
  sort_order: number;
  updated_at: string;
}

/** 对外口径：只暴露展示需要的字段，meta 里的内部描述不透传 */
interface BlockPayload {
  slug: string;
  name: string;
  summary: string;
  demoKey: string;
  tags: string[];
  meta: Record<string, unknown>;
  prompt: string;
  updatedAt: string;
}

const CORS_HEADERS: Record<string, string> = {
  "access-control-allow-origin": "https://blocks.meark.cn",
  "access-control-allow-methods": "GET, OPTIONS",
};

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);

    if (url.pathname === "/api/blocks") {
      return listBlocks(request, env);
    }

    if (url.pathname === "/api/health") {
      return json({ ok: true });
    }

    return env.ASSETS.fetch(request);
  },
} satisfies ExportedHandler<Env>;

async function listBlocks(request: Request, env: Env): Promise<Response> {
  if (request.method.toUpperCase() === "OPTIONS") {
    return new Response(null, { status: 204, headers: CORS_HEADERS });
  }

  if (request.method.toUpperCase() !== "GET") {
    return json({ error: "只支持 GET" }, 405);
  }

  const rows = await env.DB.prepare(
    `select slug, name, summary, tags_json, meta_json, prompt_md, demo_key, sort_order, updated_at
       from blocks
      where site = 'blocks' and status = 'published'
      order by sort_order asc, slug asc`,
  ).all<BlockRow>();

  const blocks: BlockPayload[] = (rows.results ?? []).map((row) => ({
    slug: row.slug,
    name: row.name,
    summary: row.summary,
    demoKey: row.demo_key,
    tags: parseList(row.tags_json),
    meta: parseObject(row.meta_json),
    prompt: row.prompt_md,
    updatedAt: row.updated_at,
  }));

  return new Response(JSON.stringify({ blocks }), {
    headers: {
      "content-type": "application/json; charset=utf-8",
      // 首页数据是静态内容，边缘缓存 5 分钟，后台改完不用等太久
      "cache-control": "public, max-age=300, s-maxage=300",
      ...CORS_HEADERS,
    },
  });
}

function parseObject(raw: string): Record<string, unknown> {
  try {
    const value: unknown = JSON.parse(raw);
    return value !== null && typeof value === "object" && !Array.isArray(value)
      ? (value as Record<string, unknown>)
      : {};
  } catch {
    return {};
  }
}

function parseList(raw: string): string[] {
  try {
    const value: unknown = JSON.parse(raw);
    return Array.isArray(value) ? value.filter((item): item is string => typeof item === "string") : [];
  } catch {
    return [];
  }
}

function json(payload: unknown, status = 200): Response {
  return new Response(JSON.stringify(payload), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", ...CORS_HEADERS },
  });
}
