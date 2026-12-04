import { SignJWT, createRemoteJWKSet, jwtVerify, type JWTPayload } from "jose";
import type { AdminIdentity, Env } from "./env";

const jwksCache = new Map<string, ReturnType<typeof createRemoteJWKSet>>();

export const SESSION_COOKIE = "mk_session";
export const STATE_COOKIE = "mk_oauth_state";

function jwksFor(teamDomain: string) {
  const cached = jwksCache.get(teamDomain);
  if (cached) return cached;
  const jwks = createRemoteJWKSet(new URL(`${teamDomain.replace(/\/$/, "")}/cdn-cgi/access/certs`));
  jwksCache.set(teamDomain, jwks);
  return jwks;
}

export function parseCsv(raw: string | undefined): string[] {
  return (raw ?? "")
    .split(",")
    .map((item) => item.trim().toLowerCase())
    .filter(Boolean);
}

/**
 * 空名单一律拒绝。以前写成「名单非空才校验」，漏配变量等于放行任意邮箱，
 * 属于静默失败；这里改成默认拒绝，配置缺失时表现为登录失败而不是越权。
 */
export function isAllowedEmail(email: string, adminEmails: string): boolean {
  const value = email.trim().toLowerCase();
  if (!value) return false;
  return parseCsv(adminEmails).includes(value);
}

export function isAllowedGithubLogin(login: string, allowedLogins: string): boolean {
  const value = login.trim().toLowerCase();
  if (!value) return false;
  return parseCsv(allowedLogins).includes(value);
}

async function verifyAccessToken(token: string, env: Env): Promise<JWTPayload | null> {
  if (!env.ACCESS_TEAM_DOMAIN || !env.ACCESS_AUD) return null;
  try {
    const { payload } = await jwtVerify(token, jwksFor(env.ACCESS_TEAM_DOMAIN), {
      issuer: env.ACCESS_TEAM_DOMAIN,
      audience: env.ACCESS_AUD,
    });
    return payload;
  } catch {
    return null;
  }
}

export function parseCookies(request: Request): Record<string, string> {
  const raw = request.headers.get("cookie");
  if (!raw) return {};
  const out: Record<string, string> = {};
  for (const part of raw.split(";")) {
    const index = part.indexOf("=");
    if (index < 0) continue;
    const name = part.slice(0, index).trim();
    const value = part.slice(index + 1).trim();
    if (name) out[name] = decodeURIComponent(value);
  }
  return out;
}

function sessionKey(secret: string): Uint8Array {
  return new TextEncoder().encode(secret);
}

export async function issueSession(env: Env, login: string): Promise<string> {
  const secret = env.SESSION_SECRET;
  if (!secret) throw new Error("SESSION_SECRET 未配置");
  return new SignJWT({ t: "session", login })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(sessionKey(secret));
}

async function readSession(request: Request, env: Env): Promise<AdminIdentity | null> {
  const secret = env.SESSION_SECRET;
  if (!secret) return null;
  const token = parseCookies(request)[SESSION_COOKIE];
  if (!token) return null;

  try {
    const { payload } = await jwtVerify(token, sessionKey(secret));
    if (payload.t !== "session") return null;
    const login = typeof payload.login === "string" ? payload.login.trim() : "";
    if (!login) return null;
    if (!isAllowedGithubLogin(login, env.GITHUB_ALLOWED_LOGIN)) return null;
    return { email: login, source: "github" };
  } catch {
    return null;
  }
}

export function sessionCookie(value: string, maxAge: number): string {
  return `${SESSION_COOKIE}=${encodeURIComponent(value)}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${maxAge}`;
}

export function clearedSessionCookie(): string {
  return `${SESSION_COOKIE}=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0`;
}

/**
 * 身份校验顺序：本地开发头 → GitHub 会话 cookie → Cloudflare Access JWT。
 * 三者任一通过即视为管理员，且都落在同一份白名单上。
 */
export async function authenticate(request: Request, env: Env): Promise<AdminIdentity | null> {
  if (env.ALLOW_DEV_AUTH === "1") {
    const devEmail = (request.headers.get("x-meark-dev-email") ?? "").trim().toLowerCase();
    // 开发头同样要过 ADMIN_EMAILS：ALLOW_DEV_AUTH 只决定「这条通道是否存在」，不决定「谁能进」
    if (devEmail && isAllowedEmail(devEmail, env.ADMIN_EMAILS)) {
      return { email: devEmail, source: "dev" };
    }
  }

  const session = await readSession(request, env);
  if (session) return session;

  const token = request.headers.get("cf-access-jwt-assertion");
  if (!token) return null;

  const payload = await verifyAccessToken(token, env);
  if (!payload) return null;

  const email = typeof payload.email === "string" ? payload.email.trim().toLowerCase() : "";
  if (!email) return null;

  if (!isAllowedEmail(email, env.ADMIN_EMAILS)) return null;

  return { email, source: "access" };
}

/** 自定义请求头会让浏览器发预检，跨站表单无法伪造，作为身份之外的第二道闸 */
export function isTrustedMutation(request: Request): boolean {
  if (request.method === "GET" || request.method === "HEAD") return true;
  return request.headers.get("x-meark-request") === "admin";
}
