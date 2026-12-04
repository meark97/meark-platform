export type HeaderMap = Record<string, string>;

const BASE_HEADERS: HeaderMap = {
  "x-content-type-options": "nosniff",
  "referrer-policy": "no-referrer",
};

function responseHeaders(cors: HeaderMap, extra: HeaderMap): HeaderMap {
  return { ...BASE_HEADERS, ...cors, ...extra };
}

export function jsonResponse(
  request: Request,
  payload: unknown,
  status = 200,
  cors: HeaderMap = {},
  extra: HeaderMap = {},
): Response {
  const headers = responseHeaders(cors, {
    "content-type": "application/json; charset=utf-8",
    ...extra,
  });
  const body = request.method.toUpperCase() === "HEAD" ? null : JSON.stringify(payload);
  return new Response(body, { status, headers });
}

export function ok(request: Request, data: unknown, status = 200, cors: HeaderMap = {}, extra: HeaderMap = {}): Response {
  return jsonResponse(request, { ok: true, data }, status, cors, extra);
}

export function fail(
  request: Request,
  status: number,
  code: string,
  message: string,
  cors: HeaderMap = {},
  extra: HeaderMap = {},
): Response {
  return jsonResponse(
    request,
    { ok: false, error: { code, message } },
    status,
    cors,
    { "cache-control": CACHE_NONE, ...extra },
  );
}

export function htmlResponse(
  request: Request,
  body: string,
  status = 200,
  cors: HeaderMap = {},
): Response {
  return new Response(request.method.toUpperCase() === "HEAD" ? null : body, {
    status,
    headers: responseHeaders(cors, {
      "content-type": "text/html; charset=utf-8",
      "cache-control": "no-store",
    }),
  });
}

export const CACHE_PUBLIC = "public, max-age=300, s-maxage=300";
export const CACHE_NONE = "no-store";
