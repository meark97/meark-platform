import { STATE_COOKIE, clearedSessionCookie, issueSession, sessionCookie } from "../lib/auth";
import type { Env } from "../lib/env";
import { error } from "../lib/respond";

const SESSION_MAX_AGE = 7 * 24 * 60 * 60;

function callbackUrl(url: URL): string {
  return `${url.origin}/auth/github/callback`;
}

/** 第一步：跳去 GitHub 授权页，带上一次性 state 防 CSRF */
export function startRoute(env: Env, url: URL): Response {
  if (!env.GITHUB_CLIENT_ID || env.GITHUB_CLIENT_ID.startsWith("replace-")) {
    return error("GitHub 登录未配置：缺少 GITHUB_CLIENT_ID", 503);
  }

  const state = crypto.randomUUID();
  const authorize = new URL("https://github.com/login/oauth/authorize");
  authorize.searchParams.set("client_id", env.GITHUB_CLIENT_ID);
  authorize.searchParams.set("redirect_uri", callbackUrl(url));
  authorize.searchParams.set("scope", "read:user");
  authorize.searchParams.set("state", state);

  return new Response(null, {
    status: 302,
    headers: {
      location: authorize.toString(),
      "set-cookie": `${STATE_COOKIE}=${state}; Path=/auth; HttpOnly; Secure; SameSite=Lax; Max-Age=600`,
    },
  });
}

interface GithubProfile {
  login?: string;
  name?: string;
  email?: string | null;
}

/** 第二步：用 code 换 token，取用户信息，校验用户名后签发会话 cookie */
export async function callbackRoute(env: Env, request: Request, url: URL): Promise<Response> {
  const params = url.searchParams;
  const code = params.get("code");
  const state = params.get("state");
  const cookieState = (request.headers.get("cookie") ?? "")
    .split(";")
    .map((item) => item.trim())
    .find((item) => item.startsWith(`${STATE_COOKIE}=`))
    ?.slice(STATE_COOKIE.length + 1);

  if (!env.GITHUB_CLIENT_ID || !env.GITHUB_CLIENT_SECRET) {
    return error("GitHub 登录未配置", 503);
  }
  if (!code) return error("缺少授权码", 400);
  if (!state || !cookieState || state !== cookieState) {
    return error("state 校验失败，请重新登录", 400);
  }

  const tokenResponse = await fetch("https://github.com/login/oauth/access_token", {
    method: "POST",
    headers: { accept: "application/json", "content-type": "application/json" },
    body: JSON.stringify({
      client_id: env.GITHUB_CLIENT_ID,
      client_secret: env.GITHUB_CLIENT_SECRET,
      code,
      redirect_uri: callbackUrl(url),
    }),
  });

  if (!tokenResponse.ok) return error("GitHub 换取令牌失败", 502);
  const tokenBody = (await tokenResponse.json()) as { access_token?: string; error?: string };
  if (!tokenBody.access_token) return error(`GitHub 授权失败：${tokenBody.error ?? "未知原因"}`, 401);

  const profileResponse = await fetch("https://api.github.com/user", {
    headers: {
      authorization: `Bearer ${tokenBody.access_token}`,
      accept: "application/vnd.github+json",
      "user-agent": "meark-admin",
    },
  });
  if (!profileResponse.ok) return error("读取 GitHub 用户信息失败", 502);

  const profile = (await profileResponse.json()) as GithubProfile;
  const login = (profile.login ?? "").trim();
  const allowed = (env.GITHUB_ALLOWED_LOGIN ?? "")
    .split(",")
    .map((item) => item.trim().toLowerCase())
    .filter(Boolean);

  if (!login || (allowed.length > 0 && !allowed.includes(login.toLowerCase()))) {
    return error(`账号 ${login || "未知"} 不在白名单内`, 403);
  }

  const session = await issueSession(env, login);

  const headers = new Headers({ location: "/" });
  headers.append("set-cookie", sessionCookie(session, SESSION_MAX_AGE));
  headers.append("set-cookie", `${STATE_COOKIE}=; Path=/auth; HttpOnly; Secure; SameSite=Lax; Max-Age=0`);

  return new Response(null, { status: 302, headers });
}

/** 退出：清掉会话 cookie 并回到登录页 */
export function logoutRoute(): Response {
  return new Response(null, {
    status: 302,
    headers: { location: "/", "set-cookie": clearedSessionCookie() },
  });
}
