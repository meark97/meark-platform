# 鉴权与会话

> 状态：现状 · 最后核对 2026-11-30
> 实现：`apps/admin/worker/lib/auth.ts`、`apps/admin/worker/index.ts`。部署变量见 [deployment](deployment.md)。

## 1. 身份来源（按优先级）

后台每次请求按顺序识别身份，命中即停：

1. **本地开发身份**：`ALLOW_DEV_AUTH === "1"` 且带 `x-meark-dev-email`。线上固定 `"0"`。
2. **会话 cookie**：`mk_session`（HS256 JWT）。
3. **Cloudflare Access**：请求头 `CF-Access-Jwt-Assertion` 存在时校验；未配置 Access 变量则跳过。

三种来源最终都归一成：

```ts
{ email: string, source: "dev" | "github" | "access" }
```

## 2. GitHub OAuth（主路径）

### 2.1 前置

- GitHub OAuth App 的 **Authorization callback URL**：`https://admin.meark.cn/auth/github/callback`。
- Worker 变量：`GITHUB_CLIENT_ID`、`GITHUB_ALLOWED_LOGIN`；secret：`GITHUB_CLIENT_SECRET`、`SESSION_SECRET`。
- 不带 `GITHUB_CLIENT_ID` 时，`/auth/github` 直接 503，并提示改用开发身份。

### 2.2 流程

```
GET /auth/github
  → 生成 state（crypto.randomUUID()）
  → Set-Cookie: mk_oauth_state=<uuid>; Path=/auth; HttpOnly; Secure; SameSite=Lax; Max-Age=600
  → 302 https://github.com/login/oauth/authorize?client_id=…&redirect_uri=…&scope=read:user&state=…

GET /auth/github/callback?code=…&state=…
  → 比对 cookie 与 query 的 state，不一致 400
  → POST https://github.com/login/oauth/access_token（Accept: application/json）
  → GET https://api.github.com/user（Bearer token）取 login
  → login 不在 GITHUB_ALLOWED_LOGIN 白名单 → 403
  → 签 mk_session：{ t: "session", login, iat, exp: +7d }
  → Set-Cookie: mk_session=…; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=604800
  → 清 mk_oauth_state（Max-Age=0）
  → 302 /
```

- scope 只要 `read:user`，不读仓库、不读邮箱。
- 身份标识就是 GitHub `login`，不请求 `/user/emails`，也不拼 `@users.noreply.github.com`；后台显示与审计 actor 都是这个 login。
- 只允许白名单内的登录名；`GITHUB_ALLOWED_LOGIN` 支持逗号分隔多个，但当前只放一个账号。

### 2.3 会话

| 项 | 值 |
|---|---|
| Cookie | `mk_session` |
| 算法 | HS256，`jose` SignJWT / jwtVerify |
| 载荷 | `{ t: "session", login, iat, exp }` |
| 有效期 | 7 天（`setExpirationTime("7d")` + `Max-Age=604800`） |
| 属性 | `HttpOnly; Secure; SameSite=Lax; Path=/` |
| 校验 | 每个 `/api/*` 请求验签、检查 `exp`、再查一次白名单；失败视为未登录 |
| 吊销 | 无服务端列表；轮换 `SESSION_SECRET` 让全部会话立即失效 |

`GET /auth/logout` 用 `Max-Age=0` 清 cookie 后 302 `/`。

## 3. Cloudflare Access（遗留路径）

代码保留，当前未启用（免费版要求绑卡，2026-11-22 起改用 GitHub OAuth）。

- 触发：请求头有 `CF-Access-Jwt-Assertion`。
- 校验：`jose` 的 `createRemoteJWKSet` 拉 `https://<ACCESS_TEAM_DOMAIN>/cdn-cgi/access/certs`，校验 `aud === ACCESS_AUD`、`iss` 为该团队域。
- 通过后取 `payload.email`，必须出现在 `ADMIN_EMAILS`（逗号分隔）里，否则 403。
- 变量：`ACCESS_TEAM_DOMAIN`、`ACCESS_AUD`、`ADMIN_EMAILS`；缺任意一个就跳过该路径。
- 若启用，需在 Cloudflare Zero Trust 给 `admin.meark.cn` 配 Access 应用，否则头不会出现。

## 4. 写操作的第二道闸

所有非 `GET/HEAD` 的 `/api/*` 必须带：

```
x-meark-request: admin
```

否则 403。作用：

- 跨站表单无法设置自定义请求头，挡住绝大多数 CSRF。
- 配合 `SameSite=Lax` 与会话 cookie，形成双条件。
- 不替代鉴权：没有会话仍然 401。

**同源部署**，不返回 CORS 头；不要给后台 API 加 `Access-Control-Allow-Origin: *`。

## 5. 本地开发

`apps/admin/.dev.vars`：

```
ALLOW_DEV_AUTH=1
DEV_EMAIL=dev@meark.cn
SESSION_SECRET=dev-only-secret-change-me
```

- `ALLOW_DEV_AUTH=1` 时，请求带 `x-meark-dev-email` 且该邮箱在 `ADMIN_EMAILS` 白名单内才登录，`source: "dev"`。
- 白名单为空时一律拒绝（不会因为漏配 `ADMIN_EMAILS` 而放行任何人）。本地默认白名单是 `dev@meark.cn`，所以开发身份必须填这个邮箱。
- 前端在没有会话时显示登录卡，填写邮箱提交；邮箱存 `localStorage`，之后由 `api.ts` 自动附加到请求头。
- 线上 `wrangler.toml` 写死 `ALLOW_DEV_AUTH = "0"`，不要用 `wrangler secret` 覆盖成 1。
- `.dev.vars` 已在 `.gitignore`；不要提交真实 secret。

## 6. 前端行为

- 首屏 HTML 由 Worker 注入 `data-auth="1|0"`（只看 cookie 是否存在，不验签），用于第一帧直接画登录卡或骨架。
- 随后 `GET /api/me` 做真实验签；失败则回到登录卡（开发模式下可自动用开发身份重试）。
- 登录卡主按钮“使用 GitHub 登录”，跳 `/auth/github`；不提供密码、注册、找回。开发构建额外显示“本地开发身份”邮箱输入与“以开发身份进入”按钮。
- 退出走 `/auth/logout`，整页跳转，避免 SPA 残留状态。
- 身份卡显示登录名与来源：`GitHub 登录` / `Cloudflare Access` / `本地开发身份`。

## 7. 威胁模型

| 威胁 | 现有控制 | 残余风险 |
|---|---|---|
| 未授权访问后台 | GitHub 白名单 + 会话验签 | GitHub 账号被盗；建议开 2FA |
| CSRF | `SameSite=Lax` + 自定义头 + 同源 | 无 |
| 会话伪造 | HS256 + 强 secret | secret 泄露即可伪造；轮换 |
| OAuth 登录 CSRF | 一次性 state + 10 分钟过期 | 无 |
| XSS（文章） | 写入时 `rehype-sanitize` + 白名单 | 渲染器漏洞需跟进依赖 |
| XSS（媒体） | 拒收 SVG + `nosniff` | 图片本身解析漏洞依赖浏览器 |
| 暴力破解 | 无密码可破；OAuth 由 GitHub 限流 | 登录回调可被刷，见下 |
| 上传滥用 | 10 MB + MIME 白名单 + 登录 | 无速率限制；单管理员 |
| 越权写 | 所有写接口统一鉴权 + 审计 | 无角色细分（只有管理员） |

## 8. 密钥轮换

```bash
# 1. 生成新会话密钥
openssl rand -hex 32

# 2. 写入 Worker secret（会触发新版本）
cd apps/admin && npx wrangler secret put SESSION_SECRET

# 3. 重新部署（如 secret 未自动生效）
yarn deploy:admin
```

- 轮换后所有旧 cookie 立即失效，需要重新登录。
- `GITHUB_CLIENT_SECRET` 在 GitHub OAuth App 重新生成后，同样用 `wrangler secret put` 写入并部署。
- 轮换前先确认没有自动化任务依赖旧会话。

## 9. 已知缺口

1. **无速率限制**：`/auth/github/callback`、`/api/media`、写接口都可被高频调用；上线公开写接口前必须补。
2. **无角色**：只有“管理员 / 非管理员”，没有编辑、只读等分级。
3. **无会话列表 / 主动踢出**：只能轮换 secret 全量失效。
4. **Access 路径未演练**：代码保留但没有线上配置，改动时需单独验证 JWKS 拉取与 audience。
5. **首屏 `data-auth` 只看 cookie 存在与否**：只是渲染提示，真正的权限判断在 API；不要把它当安全边界。
