# 部署与运维

> 状态：现状 · 最后核对 2026-12-06
> 配置事实源：六个 `apps/*/wrangler.toml` 与 `apps/design/wrangler.redirect.toml`。本文不重复密钥值，只说明放在哪、怎么轮换。

## 1. 资源清单

| 资源 | 名称 | 标识 | 绑定 |
|---|---|---|---|
| D1 | `meark` | `18f260e2-095b-4bf1-b883-8d1266507360` | web / wiki / admin / api 四端 `DB`；design / blocks / lab 不绑 |
| KV | `meark-media` | `3af71a26f60b4fecbb1c3fe362394f90` | admin `MEDIA_KV` |
| Worker | `meark-admin` | — | `admin.meark.cn` |
| Worker | `meark-web` | — | `meark.cn`、`www.meark.cn` |
| Worker | `meark-wiki` | — | `wiki.meark.cn` |
| Worker | `meark-design` | — | `design.meark.cn` |
| Worker | `meark-blocks` | — | `blocks.meark.cn`，仅 301 / API 410 |
| Worker | `meark-api` | — | `api.meark.cn` |
| Worker | `meark-lab` | — | `lab.meark.cn` |
| R2 | `meark-media`（未开通） | — | 开通后加 `MEDIA` 绑定 |

web / wiki / admin / api 四个 `wrangler.toml` 都指向同一个 D1；design 只服务静态资源，blocks 只做跳转，lab 没有 D1 绑定。**改库 ID 必须四处一起改**，否则某一端会读到空库。

`meark-web` / `meark-wiki` / `meark-lab` 的 `main` 固定为 `@astrojs/cloudflare/entrypoints/server`；adapter 14 接管 `dist/client` 与 `dist/server`，不要再改回旧的 `dist/_worker.js/index.js`。`meark-api` 的 `main` 是 `src/index.ts`。

## 2. 变量与密钥

### admin

| 名称 | 类型 | 当前值 / 说明 |
|---|---|---|
| `ALLOW_DEV_AUTH` | var | 线上 `"0"`；本地 `.dev.vars` 才为 `"1"` |
| `ADMIN_EMAILS` | var | Access 路径的白名单邮箱，逗号分隔；未启用 Access 时仅保留 |
| `ACCESS_TEAM_DOMAIN` / `ACCESS_AUD` | var | Access 未启用，留空 |
| `PUBLIC_MEDIA_BASE` | var | 留空 → `/media/<key>`；挂独立媒体域后填 `https://media.meark.cn` |
| `GITHUB_CLIENT_ID` | var | OAuth App 的 Client ID（公开） |
| `GITHUB_ALLOWED_LOGIN` | var | 允许登录的 GitHub 用户名 |
| `GITHUB_CLIENT_SECRET` | **secret** | `wrangler secret put` |
| `SESSION_SECRET` | **secret** | 32 字节随机 hex，`openssl rand -hex 32` |

### api

| 名称 | 类型 | 说明 |
|---|---|---|
| `ALLOWED_ORIGINS` | var | 逗号分隔的 CORS 白名单；为空时用代码默认值（meark 各子域 + 本地） |

API 没有 secret、没有 Cookie，也不接受写请求。`/v1/health` 会检查 D1；健康检查失败返回 503。

### web / wiki / design / blocks / lab

web / wiki 只有 D1 绑定与 `ASSETS`，没有业务变量。design 只有 `ASSETS`，公开 `/api/blocks` 固定返回 410。blocks 是纯跳转 Worker，没有 `ASSETS`、没有 D1，页面 301 到 `design.meark.cn`，`/api/*` 返回 410。lab 只有 `ASSETS`，不绑 D1。

## 3. 首次部署（换账号 / 换机器）

```bash
# 0. 登录（全仓使用 Wrangler 4.170.0，不要用旧版）
cd apps/admin
npx wrangler login

# 1. 建库（已有 ID 可跳过；新建后把 web / wiki / admin / api 四个 toml 的 database_id 全部替换）
npx wrangler d1 create meark
npx wrangler kv namespace create meark-media
cd ../..

# 2. 应用迁移
yarn db:migrate:remote

# 3. 写 secret（admin）
cd apps/admin
npx wrangler secret put GITHUB_CLIENT_SECRET
npx wrangler secret put SESSION_SECRET
cd ../..

# 4. 依次部署（顺序不敏感，但建议先 admin）
yarn deploy:admin
yarn deploy:web
yarn deploy:wiki
yarn deploy:design
yarn deploy:api
yarn deploy:lab
```

首次部署后：

1. 在 GitHub OAuth App 填回调：`https://admin.meark.cn/auth/github/callback`。
2. 确认六个自定义域状态为 Active；域必须已托管在同一个 Cloudflare 账号。
3. 打开 `https://admin.meark.cn/api/health` 与 `https://api.meark.cn/v1/health`，应分别返回 200 与 `db: "ok"`。
4. 登录一次，确认会话 cookie 为 `Secure; HttpOnly; SameSite=Lax`。
5. 线上内容：迁移只建表，不灌数据；`0002_post_categories.sql` 会写入三个内置分类（前端工程 / AI 工具 / 通用方法），其余分类在后台导入页新建。文章在后台 `/posts/import` 导入；设计语言站内容由 `apps/design/content/*.json` 构建生成，不再执行旧积木同步。本地种子脚本只打 `127.0.0.1:8787`，不会写线上。

## 4. 日常发布

```bash
yarn typecheck:all
yarn design:check
yarn build:admin && yarn build:web && yarn build:wiki && yarn build:design && yarn build:api && yarn build:lab

yarn deploy:admin     # 后台 / 写 API / 媒体
yarn deploy:web       # 主站
yarn deploy:wiki      # 知识库
yarn deploy:design    # 设计语言站前端（meark-design）
yarn deploy:design:redirect  # 仅在旧域名跳转逻辑变更时执行（meark-blocks）
yarn deploy:api       # 公开只读 API
yarn deploy:lab       # 实验场占位

# 设计站内容变化：重新生成 content/manifest 后随 build 发布
yarn design:content
```

- 只改一个端就只部署那一个；各端独立版本、独立回滚。设计站内容与前端一起构建发布；旧 `blocks` 只保留 301，不再有目录数据发布流程。
- 表结构变更：**先** `yarn db:migrate:remote`，**再**部署新代码；新代码要兼容旧数据一个版本。
- 部署后跑 `yarn design:check:seo`；SEO 是提示项，不阻断，但要看一眼。
- 首屏或令牌有改动：先部署并确认新界面，再 `yarn visual:update` 重建线上基线、`yarn visual:check` 复测，基线单独提交。`visual:check` 固定对比线上，不能用于未部署的本地界面。

## 5. 域名与 DNS

| 域名 | Worker | 备注 |
|---|---|---|
| `meark.cn` | `meark-web` | 裸域直接是主站，不是门户（P5 未做） |
| `www.meark.cn` | `meark-web` | 与裸域同站，不做跳转 |
| `wiki.meark.cn` | `meark-wiki` | |
| `design.meark.cn` | `meark-design` | 设计语言站；静态 SPA |
| `blocks.meark.cn` | `meark-blocks` | 旧域名；页面 301 到 design，`/api/*` 410 |
| `api.meark.cn` | `meark-api` | 公开只读 API；不带 Cookie / 写接口 |
| `lab.meark.cn` | `meark-lab` | 实验场占位；`noindex, nofollow` |
| `admin.meark.cn` | `meark-admin` | 内容控制台：文章导入 / 资料 / 设置 / 媒体 |
| `media.meark.cn` | 未绑定 | 规划中；当前 `/media/*` 由 admin 直出 |

`custom_domain = true` 由 Wrangler 自动创建 DNS 记录与证书；删除 Worker 不会自动删域名，需在控制台清理。

## 6. 缓存与生效时间

| 内容 | 缓存 | 改完多久生效 |
|---|---|---|
| 公开页 HTML | `s-maxage=300` | ≤5 分钟 |
| design `/api/blocks` | `no-store`，410 | 立即 |
| blocks 页面 301 | `public, max-age=3600` | ≤1 小时；需要立即失效时清缓存 |
| API 内容接口 | `max-age=300, s-maxage=300` | ≤5 分钟 |
| API health / 错误 | `no-store` | 立即 |
| 媒体 | 1 年 immutable | 立即（key 变） |
| `/_astro/*` | 1 年 immutable | 立即（文件名哈希变） |
| 后台 API | `no-store` | 立即 |

没有主动 purge。紧急内容下线：先把 D1 状态改为 `archived` / `draft`，再在 Cloudflare 控制台 Purge Everything，或临时给对应路由加 `no-store` 后部署。

## 7. 回滚

### Worker

```bash
# 发布前记录线上 version id；回滚参数是 version id，不是 deployment id
npx wrangler versions list --name meark-admin
npx wrangler rollback <version-id> --name meark-admin

# deployment 列表只用于核对发布时间、作者与对应 version id
npx wrangler deployments list --name meark-admin
```

`meark-web` / `meark-wiki` / `meark-design` / `meark-blocks` / `meark-api` / `meark-lab` 同理。回滚只换代码，不动 D1。

### 数据库

- 迁移前先导出：`npx wrangler d1 export meark --remote --output backup-$(date +%F).sql`。
- 小范围错误：用 D1 Time Travel 恢复到时间点（控制台或 `wrangler d1 time-travel`），恢复前确认没有并发写入。
- 破坏性迁移必须单独提交，并在 PR 里写恢复步骤。

### 域名

Worker 回滚不影响域名；如果新域名解析错了，在 Cloudflare DNS 删记录并重新绑定旧 Worker。

## 8. 媒体存储切换（KV → R2）

1. 控制台开通 R2（需绑支付方式），建 bucket `meark-media`。
2. 取消 `apps/admin/wrangler.toml` 里 `[[r2_buckets]]` 的注释，`binding = "MEDIA"`。
3. `yarn deploy:admin`。代码优先用 R2，R2 没有时回落 KV；旧对象仍可读。
4. 需要迁移旧对象时，写一次性脚本 `KV get → R2 put`，校验 key 与 Content-Type。
5. 全量迁移后可以移除 KV 绑定；`PUBLIC_MEDIA_BASE` 可指向独立媒体域。

## 9. 成本与额度（免费计划，量级参考）

| 项 | 免费额度 | 当前用量判断 |
|---|---|---|
| Workers 请求 | 10 万 / 天 | 个人站远低于 |
| Worker CPU | 10 ms / 请求 | SSR + D1 查询在范围内 |
| D1 存储 | 5 GB | 文章 + 元数据，MB 级 |
| D1 读 | 500 万行 / 天 | 远低于 |
| KV 读 | 10 万 / 天 | 媒体按需，低于 |
| KV 写 | 1,000 / 天 | 上传频率低 |
| KV 单值 | 25 MB | 应用层限 10 MB |

免费额度会调整，以 Cloudflare 当前定价页为准；超过时优先看 Worker 请求与 KV 读。

## 10. 部署后检查清单

- [ ] `https://admin.meark.cn/api/health` 返回 200
- [ ] 登录 → 新建草稿 → 预览 → 发布 → 公开页 5 分钟内可见
- [ ] 上传一张 <10 MB 的 WebP，`/media/<key>` 可访问且带 `nosniff`
- [ ] `https://meark.cn`、`https://wiki.meark.cn`、`https://design.meark.cn`、`https://lab.meark.cn` 首屏 200
- [ ] `https://blocks.meark.cn/` 301 到 `https://design.meark.cn/`；旧 `/api/blocks` 410
- [ ] `https://design.meark.cn/api/blocks` 410，`/api/health` 200
- [ ] `https://api.meark.cn/v1/health` 200 且 `db: "ok"`；`POST /v1/posts` 返回 405；`Origin: https://lab.meark.cn` 预检带 `Access-Control-Allow-Origin`
- [ ] `yarn design:check:seo` 无红项
- [ ] 审计日志出现刚才的写操作
- [ ] `ALLOW_DEV_AUTH` 仍为 `"0"`
- [ ] 回滚版本号已记录在发布说明里
