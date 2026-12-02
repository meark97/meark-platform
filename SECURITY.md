# 安全策略

## 报告漏洞

- 邮箱：**hi@meark.cn**（主题加 `[security]`）。
- 仓库若已托管在 GitHub，优先用 **Security → Report a vulnerability** 发私密 advisory。
- **不要**在公开 Issue、PR、讨论区贴漏洞细节、账号、Cookie、密钥或可复现的利用代码。

个人项目，响应尽力而为：一般 72 小时内确认，修复时间取决于影响面。报告时请给：受影响域名 / 接口、复现步骤、影响判断、你的联系方式。

## 支持范围

只维护 `main` 分支与当前线上部署。旧提交、旧 Worker 版本、第三方 CDN / Cloudflare 平台自身的问题不在范围内。

## 资产与信任边界

| 资产 | 位置 | 说明 |
|---|---|---|
| 管理后台 | `admin.meark.cn` | 唯一写入口；会话 + 白名单 |
| D1 `meark` | Cloudflare | 文章、积木、资料、设置、媒体元数据、审计 |
| KV `meark-media` | Cloudflare | 媒体对象；R2 未开通 |
| GitHub OAuth App | GitHub | Client ID 公开，Secret 只存 Worker secret |
| 会话密钥 | Worker secret | `SESSION_SECRET`，HS256 |

## 已实现的控制

1. **身份**：GitHub OAuth（`read:user`），`GITHUB_ALLOWED_LOGIN` 白名单；当前只有 `meark97`。未在白名单的账号在回调阶段直接 403。
2. **会话**：HS256 JWT，`mk_session`，7 天；`HttpOnly; Secure; SameSite=Lax; Path=/`。密钥缺失时拒绝签发与校验。
3. **OAuth state**：一次性 `mk_oauth_state`，`Path=/auth`，10 分钟，回调比对后才换 token。
4. **CSRF 第二道闸**：所有非 GET/HEAD 的 `/api/*` 必须带 `x-meark-request: admin`；跨站表单无法设置自定义头。同源部署，不开放 CORS。
5. **本地身份隔离**：`ALLOW_DEV_AUTH=1` 才接受 `x-meark-dev-email`；线上 `wrangler.toml` 固定 `"0"`，`.dev.vars` 被 gitignore。
6. **内容安全**：Markdown 经 `rehype-sanitize` 白名单；`clobberPrefix` 置空但标题 id 只由 `github-slugger` 生成（中英文 / 数字 / 连字符）。媒体库拒收 SVG，`/media/*` 带 `x-content-type-options: nosniff`。
7. **上传限制**：单文件 ≤ 10 MB；只收 `png / jpeg / webp / avif / gif / pdf`；key 由服务端生成，不采用原文件名做路径。
8. **审计**：文章增删改、资料整页覆盖、设置保存、媒体上传删除、积木状态与导入都写 `audit_log`（actor / action / target / detail / 时间）。
9. **错误面**：接口错误返回中文短句，不回传堆栈；Worker 只 `console.error` 一条摘要。

## 已知限制（按风险排序）

| # | 限制 | 影响 | 处理 |
|---|---|---|---|
| 1 | 没有速率限制 / 并发保护 | 登录回调、上传、写接口可被刷；单管理员场景暂可接受 | 公开写接口前必须补 KV / Durable Object 计数 |
| 2 | 媒体由 admin Worker 直出 | 大文件占用 Worker 带宽；没有独立媒体域 | 挂 `media.meark.cn` 并配缓存，或切 R2 |
| 3 | KV 单值 25 MB | 超过 10 MB 应用层已拒；更大文件需压缩或 R2 | 需要时开通 R2，改绑定即可 |
| 4 | 会话 7 天且无服务端吊销列表 | 泄露的 cookie 在过期前有效 | 轮换 `SESSION_SECRET` 可让全部会话立刻失效 |
| 5 | 无 2FA | 安全强度等于 GitHub 账号 | GitHub 账号开 2FA；白名单只放一个账号 |
| 6 | 审计日志不归档 | 长期增长；没有保留策略 | 定期导出 / 清理，或加定时任务 |
| 7 | 公开页 5 分钟缓存 | 取消发布后最多 5 分钟仍可访问 | 紧急时改 D1 状态并等待 TTL，或临时加 `no-store` |

## 密钥与轮换

| 密钥 | 存放 | 轮换 |
|---|---|---|
| `GITHUB_CLIENT_SECRET` | `wrangler secret put GITHUB_CLIENT_SECRET` | GitHub OAuth App 重新生成 → `wrangler secret put` → 重新部署 |
| `SESSION_SECRET` | `wrangler secret put SESSION_SECRET` | `openssl rand -hex 32` 生成新值 → 写入 → 重新部署（所有会话立即失效） |
| `GITHUB_CLIENT_ID` | `wrangler.toml` `[vars]` | 可公开；换 App 时同步改 |
| `GITHUB_ALLOWED_LOGIN` | `wrangler.toml` `[vars]` | 改白名单后重新部署 |

仓库里不应出现任何 secret。若误提交：立刻轮换、清历史、检查 Cloudflare 部署记录。

## 部署侧检查清单

- [ ] `ALLOW_DEV_AUTH` 线上为 `"0"`
- [ ] `SESSION_SECRET` 已设置且不是本地值
- [ ] `GITHUB_ALLOWED_LOGIN` 只有预期账号
- [ ] OAuth App 的回调地址是 `https://admin.meark.cn/auth/github/callback`
- [ ] `ADMIN_EMAILS` 与 Access 配置一致（若启用 Access）
- [ ] `/media/*` 返回 `nosniff`，`/api/*` 返回 `no-store`
- [ ] 公开站没有暴露 `admin` 的写接口
- [ ] 审计日志能看到最近一次写操作

## 不在范围内

- Cloudflare 平台、GitHub OAuth 服务本身的漏洞。
- 第三方字体（Inter / JetBrains Mono，OFL-1.1）与演示 demo 中第三方代码的授权问题；授权见 `packages/design/src/fonts/LICENSE-*.txt`，demo 来源见各 `effects/<slug>/`。
- 社会工程、物理访问、用户设备被控。
