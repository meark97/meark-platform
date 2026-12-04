const DEFAULT_ALLOWED_ORIGINS = [
  "https://meark.cn",
  "https://www.meark.cn",
  "https://wiki.meark.cn",
  "https://blocks.meark.cn",
  "https://block.meark.cn",
  "https://lab.meark.cn",
];

const LOCAL_ORIGIN_PATTERN = /^http:\/\/(?:localhost|127\.0\.0\.1)(?::\d+)?$/;

export function parseAllowedOrigins(raw: string | undefined): Set<string> {
  const configured = raw
    ?.split(",")
    .map((origin) => origin.trim())
    .filter(Boolean);

  return new Set(configured && configured.length > 0 ? configured : DEFAULT_ALLOWED_ORIGINS);
}

export function isAllowedOrigin(origin: string, raw: string | undefined): boolean {
  return parseAllowedOrigins(raw).has(origin) || LOCAL_ORIGIN_PATTERN.test(origin);
}

/** 只对白名单 Origin 回 CORS；没有 Origin 的服务端请求不需要 CORS 头。 */
export function resolveCors(origin: string | null, raw: string | undefined): Record<string, string> {
  if (!origin || !isAllowedOrigin(origin, raw)) return {};

  return {
    "access-control-allow-origin": origin,
    "access-control-allow-methods": "GET, HEAD, OPTIONS",
    "access-control-allow-headers": "accept, content-type",
    "access-control-max-age": "86400",
    vary: "origin",
  };
}
