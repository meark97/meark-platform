export interface Env {
  DB: D1Database;
  /** R2 未在控制台开通前可能不存在，路由层需要做空值兜底 */
  MEDIA?: R2Bucket;
  /** R2 未开通时的媒体落地：同一套接口，优先用 R2 */
  MEDIA_KV?: KVNamespace;
  ASSETS: Fetcher;
  /** 逗号分隔的管理员邮箱白名单 */
  ADMIN_EMAILS: string;
  /** Cloudflare Access 团队域，例如 https://meark.cloudflareaccess.com */
  ACCESS_TEAM_DOMAIN: string;
  /** Access 应用 Audience(AUD) 标签 */
  ACCESS_AUD: string;
  /** 仅本地开发设为 "1" */
  ALLOW_DEV_AUTH: string;
  /** 媒体对外访问前缀，例如 https://media.meark.cn */
  PUBLIC_MEDIA_BASE: string;
  /** GitHub OAuth App 的 Client ID，留空则不启用 GitHub 登录 */
  GITHUB_CLIENT_ID: string;
  /** GitHub OAuth App 的 Client Secret，走 wrangler secret 存放 */
  GITHUB_CLIENT_SECRET?: string;
  /** 允许登录的 GitHub 用户名，逗号分隔 */
  GITHUB_ALLOWED_LOGIN: string;
  /** 会话 cookie 的签名密钥 */
  SESSION_SECRET?: string;
}

export interface AdminIdentity {
  email: string;
  source: "access" | "dev" | "github";
}

export interface ApiContext {
  env: Env;
  db: import("@meark/db").Db;
  identity: AdminIdentity;
  url: URL;
  /** 请求级日志；鉴权后 actor 会被改写成登录身份 */
  log: import("@meark/observability").Logger;
}
