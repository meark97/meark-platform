# AI_CONTEXT · 给外部 AI 的项目上下文包

> 用途：让另一个 AI 在 10 分钟内建立正确心智模型，知道这个项目是什么、为什么存在、边界在哪、下一步该读什么。
> 规则：**代码 > 本文件 > 其他文档**。本文件是索引与约束，不是完整实现；发现冲突先列出来，不要自行补全。
> 最后核对：2026-12-01。

## 1. 一句话

`meark-platform` 是 `meark.cn` 站群的单一仓库：四个应用、一套设计令牌、一个 D1 数据库、一个后台；内容在后台写入时渲染成 HTML，公开站只读成品。

## 2. 为什么做

### 2.1 技术动机（可从代码与文档验证）

1. **收掉重复**：主站、知识库、积木库原来分散在三个仓库，样式、内容、部署各维护一份，必然发散。现在收进一个 monorepo，共享 D1、设计令牌、Markdown 渲染与类型定义。
2. **一套视觉，但不做成死模板**：颜色、字号、间距、圆角、动效只在 `packages/design/src/tokens.css` 定义；每站只能选档，不能自造值。共享层与站点特色层由 `site.contract.json` 和 CI 卡点约束。
3. **运行时轻**：Markdown 在保存时渲染成 `body_html` 与 `toc_json`，公开站请求路径不解析 Markdown；XSS 由 `rehype-sanitize` 兜底。
4. **单管理员够用**：GitHub 账号白名单登录，不自建密码体系，不做多租户、角色、注册、找回密码。
5. **跑在 Cloudflare 免费额度内**：四个独立 Worker、共享一个 D1；R2 未开通，媒体先落 KV；缓存用 5 分钟 TTL，不做主动 purge。

### 2.2 个人动机（维护者自述）

我做这个项目，是为了**独立交付一个完整产品**：它既是我找工作的作品，也是我自己每天在用的工具。

边界很清楚：**不接评论、不做多租户、不追热点**。这三条不是暂时没做，是主动不做。

## 3. 项目不是什么

- 不是组件库：积木库交付“规格文本 + 可运行 demo”，没有 npm 包、没有安装命令。
- 不是多租户 SaaS：只有一个管理员，没有组织、角色、计费。
- 不是内容平台：不开放注册、评论、投稿、站内搜索服务。
- 不是热点媒体：知识库写长期有效的方法，不追新闻周期。
- 不是大文件分发：媒体应用层限 10 MB；R2 未开通。
- 不是“四个完全独立的站”：共享 D1 与设计系统，但部署、回滚、域名各自独立。

## 4. 四个应用

| 应用 | 域名 | 形态 | 职责 |
|---|---|---|---|
| `apps/web` | `meark.cn`、`www.meark.cn` | Astro 5 SSR | 个人主页：首屏、作品联系表、宣言、关于、联系 |
| `apps/wiki` | `wiki.meark.cn` | Astro 5 SSR | 长文笔记：首页、列表、分类、文章、RSS、404 |
| `apps/blocks` | `blocks.meark.cn` | React 19 SPA + 只读 Worker API | 20 个前端积木：演示、参数、规格、组合 |
| `apps/admin` | `admin.meark.cn` | React 19 SPA + Worker API | 文章、积木上下架、媒体、资料、设置、审计 |

四个独立 Worker：`meark-web`、`meark-wiki`、`meark-blocks`、`meark-admin`。共享 D1 `meark`；KV `meark-media` 只给 admin 用。

## 5. 请求与数据流

```
浏览器 → Cloudflare → 对应 Worker
  web / wiki：ASSETS → Astro SSR → D1 → HTML（s-maxage=300）
  blocks：ASSETS → SPA → GET /api/blocks → D1（只读）
  admin：index.html 注入 data-auth → SPA
         /api/* → 会话 → x-meark-request → zod → D1 → JSON（no-store）
         /media/* → KV（R2 优先，未开通）→ immutable
```

写入链路：后台表单 → `/api/*` → zod 校验 → 文章调 `renderMarkdown(bodyMd)` → D1 写 `body_html / toc_json / reading_minutes` → `writeAudit` → JSON。

## 6. 数据模型（六表）

| 表 | 作用 | 关键字段 |
|---|---|---|
| `posts` | 文章 | `site`、`category`、`slug`、`title`、`body_md`、`body_html`、`toc_json`、`status`、`published_at`、`cover_key`、`tags_json`；唯一键 `(site, slug)` |
| `blocks` | 积木 | `slug`、`name`、`summary`、`tags_json`、`meta_json`、`prompt_md`、`demo_key`、`status`、`sort_order`；唯一键 `(site, slug)` |
| `profile_entries` | 主站资料 | `section`、`key`、`label`、`value_json`、`sort_order`、`visible`；唯一键 `(site, section, key)` |
| `settings` | 站点设置 | `site`、`key`、`value_json`；唯一键 `(site, key)` |
| `media` | 媒体元数据 | `key`、`filename`、`mime`、`size`、`alt`、`uploaded_by`；对象本身在 KV/R2 |
| `audit_log` | 审计 | `actor`、`action`、`target`、`detail_json`、`created_at` |

- 所有时间存 ISO 8601 UTC 字符串，展示层再格式化。
- `site` 取值：`web` / `wiki` / `blocks`；公开站只读自己 `site` 的数据。
- 迁移是纯 SQL，位于 `packages/db/migrations`；Drizzle schema 在 `packages/db/src/schema.ts`，两者必须同步。

## 7. API 摘要

公开：

- `GET /api/health` → `{ ok: true }`
- `GET /api/blocks`（blocks Worker）→ `{ blocks: [...] }`，只读，CORS 只允许 `https://blocks.meark.cn`

后台（都需要会话；写操作另需 `x-meark-request: admin`）：

| 方法 | 路径 | 作用 |
|---|---|---|
| GET | `/api/me` | 当前身份 `{ email, source }`；`email` 实际是 GitHub login |
| GET | `/api/sites` | 站点与计数 |
| GET | `/api/stats` | 概览统计 |
| GET | `/api/audit?limit=` | 审计日志 |
| GET / POST | `/api/posts` | 列表 / 新建 |
| GET / PUT / DELETE | `/api/posts/:id` | 详情 / 更新 / 删除 |
| POST | `/api/preview` | Markdown 预览 |
| GET / POST | `/api/media` | 列表 / 上传 |
| DELETE | `/api/media/:id` | 删除媒体 |
| GET / PUT | `/api/profile` | 读 / 整页覆盖资料 |
| GET / PUT | `/api/settings` | 读 / 写站点设置 |
| GET / POST | `/api/blocks` | 列表 / 导入 |
| PATCH | `/api/blocks/:id` | 上下架 |

完整入参、返回与错误码见 `docs/api.md`。

## 8. 鉴权

按优先级：

1. `ALLOW_DEV_AUTH === "1"` 且带 `x-meark-dev-email` → 开发身份。
2. `mk_session` cookie → HS256 JWT，载荷 `{ t: "session", login }`，7 天，`HttpOnly; Secure; SameSite=Lax; Path=/`。
3. `CF-Access-Jwt-Assertion` → Cloudflare Access（代码保留，当前未启用）。

- GitHub OAuth：`/auth/github` → state cookie（`Path=/auth`，10 分钟）→ GitHub 授权（`read:user`）→ 回调比对 state → 取 `login` → 白名单 → 签会话。
- 身份里的 `email` 就是 GitHub `login`，不请求邮箱，不拼 `@users.noreply.github.com`。
- 写操作必须带 `x-meark-request: admin`，否则 403；同源部署，不返回 CORS 头。
- 退出 `GET /auth/logout` 清 cookie 后 302 `/`。

## 9. 视觉口径

核心令牌（暗色）：底 `#08080a`、surface `#0f0f12`、主文字 `#f2f2f4`、次文字 `#a6a6b0`、弱文字 `#8a8a95`、强调 `#78a6ff`、第二强调 `#e8b86d`。亮色：底 `#fbfbfc`、文字 `#111114`、强调 `#1f5be2`、第二强调 `#8a5a12`。

四站材质：

- **web**：纯色块 + 大字号 + 截图联系表；12 列、左右 24px、gutter 24px、页宽上限 1440px；无圆角、无玻璃、无装饰渐变；宣言 132 / 页脚 180 为图形字档。
- **wiki**：纸材质；米白底、黑字、大标题压版面；文章三栏 192 / 1fr / 192。
- **blocks**：玻璃台面；黑 hero、强调色演示台、无边框截图墙；桌面 3 列。
- **admin**：控制台；232px 侧栏、52px 顶栏、表格密集、无营销 hero。

完整令牌、组件配方、断点与验收见 `docs/design-system.md`、`docs/theme-boundary.md` 与各站文档。

## 10. 本地与部署

```bash
yarn install
yarn db:migrate:local
yarn dev:api        # admin Worker 8787
yarn dev:admin      # 后台前端 5174
yarn db:seed:local  # 可选
```

- 端口：admin 5174 / api 8787；web 4321；wiki 4321（冲突时 `-- --port 4323`）；blocks 5180 / api 8790。
- 质量闸门：`yarn typecheck:all`、`yarn build:{admin,web,wiki,blocks}`、`yarn design:check`（30 项）、`yarn design:check:seo`、`yarn visual:check`。
- Wrangler 用 `apps/admin` 下的 4.166.0；根目录存在旧版 4.59.2，不要用根 `npx wrangler` 判断版本。
- 部署变量与顺序见 `docs/deployment.md`；本文不复述密钥与个人邮箱。

## 11. 已知偏差（不要当成 bug 擅自改）

1. blocks hero 实际 40–88px，合同 `heroScale: "compact"` 上限 60px。
2. blocks 桌面实际 3 列，合同 `gridColumns: 4`。
3. `ui-spec.md` 的角色 token 层（`--mk-color-*` / `--mk-type-*`）尚未落地，代码仍用原子 token；照抄会得到未定义变量。
4. 公开页与 blocks API 是 5 分钟 TTL，没有主动 purge；取消发布后最多 5 分钟仍可能命中旧缓存。
5. 媒体由 admin Worker 直出，`media.meark.cn` 未绑定；R2 未开通。
6. wiki 文章题图固定用 `typewriter.jpg`，不读 `cover_key`。

## 12. 给 AI 的工作规则

1. **先读再改**：先读本文件 → `docs/README.md` → 与任务相关的 1–2 篇文档 → 再读代码。不要一次吞 13 篇。
2. **代码是事实源**：文档头部标“现状 / 规范 / 历史”；“规范”不保证已实现，“历史”只是快照。
3. **不臆造**：缺字段、缺接口、缺页面结构时先问，不要用“常见做法”补全。
4. **不改契约**：视觉改动先判断是“值”还是“用法”；值改 `tokens.css`，用法改 `site.contract.json`，不要直接写死。
5. **不引依赖**：能不加就不加；必须加时说明体积、许可证与替代方案。
6. **TypeScript 严格**：不用 `any`；业务逻辑与 UI 分离；不写无意义注释。
7. **发现即修**：通过工具或审查发现的问题必须修，不接受只列清单。
8. **提交中文**：如果要求提交，提交信息用中文，一个提交只做一件事。
9. **不泄露**：不要输出 `.dev.vars`、secret、个人邮箱、Cookie 或部署令牌。

## 13. 文档地图

| 要做什么 | 读什么 |
|---|---|
| 理解全局 | `README.md` → `docs/architecture.md` |
| 改后端 / 数据 | `docs/data-model.md` → `docs/api.md` → `docs/auth.md` |
| 改后台 | `docs/admin.md` → `docs/design-system.md` |
| 改公开站 | `docs/web.md` / `docs/wiki.md` / `docs/blocks.md` |
| 改视觉 | `docs/design-system.md` → `docs/ui-spec.md` → `docs/theme-boundary.md` |
| 部署排障 | `docs/deployment.md` → `docs/development.md` |
