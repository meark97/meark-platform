# AI_CONTEXT · 给外部 AI 的项目上下文包

> 用途：让另一个 AI 在 10 分钟内建立正确心智模型，知道这个项目是什么、为什么存在、边界在哪、下一步该读什么。
> 规则：**代码 > 本文件 > 其他文档**。本文件是索引与约束，不是完整实现；发现冲突先列出来，不要自行补全。
> 最后核对：2026-12-11。

## 1. 一句话

`meark-platform` 是 `meark.cn` 站群的单一仓库：六个应用、一套设计令牌、一个 D1 数据库、一个后台；文章在后台写入时渲染成 HTML，设计站是构建期静态 SPA，公开 API 只读。

## 2. 为什么做

### 2.1 技术动机（可从代码与文档验证）

1. **收掉重复**：主站、知识库、旧版积木库原来分散在三个仓库，样式、内容、部署各维护一份，必然发散。现在收进一个 monorepo，共享 D1、设计令牌、Markdown 渲染与类型定义。
2. **一套视觉，但不做成死模板**：颜色、字号、间距、圆角、动效只在 `packages/design/src/tokens.css` 定义；每站只能选档，不能自造值。共享层与站点特色层由 `site.contract.json` 和 CI 卡点约束。
3. **运行时轻**：Markdown 在保存时渲染成 `body_html` 与 `toc_json`，公开站请求路径不解析 Markdown；XSS 由 `rehype-sanitize` 兜底。设计站内容在构建期生成，不在请求时查 D1。
4. **单管理员够用**：GitHub 账号白名单登录，不自建密码体系，不做多租户、角色、注册、找回密码。
5. **跑在 Cloudflare 免费额度内**：六个站点 Worker + 一个旧域名跳转 Worker、共享一个 D1（design / blocks / lab 不绑）；R2 未开通，媒体先落 KV；文章/API 缓存用 5 分钟 TTL，不做主动 purge。

### 2.2 个人动机（维护者自述）

我做这个项目，是为了**独立交付一个完整产品**：它既是我找工作的作品，也是我自己每天在用的工具。

边界很清楚：**不接评论、不做多租户、不追热点**。这三条不是暂时没做，是主动不做。

## 3. 项目不是什么

- 不是组件库：旧版积木库交付“规格文本 + 可运行 demo”，没有 npm 包、没有安装命令。
- 不是多租户 SaaS：只有一个管理员，没有组织、角色、计费。
- 不是内容平台：不开放注册、评论、投稿、站内搜索服务。
- 不是热点媒体：知识库写长期有效的方法，不追新闻周期。
- 不是大文件分发：媒体应用层限 10 MB；R2 未开通。
- 不是“完全独立的站”：共享 D1 与设计系统，但部署、回滚、域名各自独立。
- **不是“所有站都能写”**：`admin` 是唯一增删改入口；`web` / `wiki` 只读自己的 D1 数据，`design` 只读构建期 JSON，`api` 只暴露 GET / HEAD / OPTIONS，`lab` 只是占位。

## 4. 六个应用

| 应用 | 域名 | 形态 | 职责 |
|---|---|---|---|
| `apps/web` | `meark.cn`、`www.meark.cn` | Astro 7 SSR | 个人主页：首屏、作品联系表、宣言、关于、联系 |
| `apps/wiki` | `wiki.meark.cn` | Astro 7 SSR | 数字花园：首页、文章 `/posts/[slug]/`、归档 `/knowledge`、RSS、404 |
| `apps/design` | `design.meark.cn` | React 19 SPA（静态） | MeArk Design 设计语言库：Colors / Icons / Tokens / Components（16 个基础组件 + 右对齐全站导航 + 顶部搜索 + 主题下拉 + 三栏组件壳，v0.6.3）；非首页路由按需加载；AntD 式首页；Motion v0.1（动效 token + 反馈 / 进出场 / 顺序出现）；旧 `blocks.meark.cn` 301 |
| `apps/admin` | `admin.meark.cn` | React 19 SPA + Worker API | 文章、媒体、资料、设置、审计；**唯一写入口** |
| `apps/api` | `api.meark.cn` | Cloudflare Worker | 公开只读 API：文章、分类、主站公开资料 |
| `apps/lab` | `lab.meark.cn` | Astro 7 SSR | 实验场占位；不绑 D1，不参与站群渲染 |

六个站点 Worker：`meark-web`、`meark-wiki`、`meark-design`、`meark-admin`、`meark-api`、`meark-lab`；另有旧域名跳转 Worker `meark-blocks`。共享 D1 `meark`；KV `meark-media` 只给 admin 用；design / blocks / lab 不绑 D1。

## 5. 请求与数据流

```
浏览器 → Cloudflare → 对应 Worker
  web / wiki：ASSETS → Astro SSR → D1 → HTML（s-maxage=300）
  design：ASSETS → React SPA；/api/blocks 410；/api/health 200
  blocks：Redirect Worker → 页面/资源 301 design；/api/* 410
  admin：index.html 注入 data-auth → SPA
         /api/* → 会话 → x-meark-request → zod → D1 → JSON（no-store）
         /media/* → KV（R2 优先，未开通）→ immutable
  api：CORS → GET/HEAD/OPTIONS → D1 只读 → JSON（s-maxage=300）
  lab：ASSETS → Astro SSR → 占位 HTML（不查 D1）
```

写入链路：**只有后台**表单 → `/api/*` → zod 校验 → 文章调 `renderMarkdown(bodyMd)` → D1 写 `body_html / toc_json / reading_minutes` → `writeAudit` → JSON。设计站内容走 `apps/design/content/*.json` → 构建期生成。公开 API 没有写路由；任何写方法统一 405。

## 6. 数据模型（七表）

| 表 | 作用 | 关键字段 |
|---|---|---|
| `post_categories` | 知识库分类 | `key`、`label`、`sort_order`；内置三类由迁移写入 |
| `posts` | 文章 | `site`、`category`、`slug`、`title`、`body_md`、`body_html`、`toc_json`、`status`、`published_at`、`cover_key`、`tags_json`；唯一键 `(site, slug)` |
| `blocks` | 历史设计资产 | `site`（默认 `design`）、`slug`、`name`、`summary`、`tags_json`、`meta_json`、`prompt_md`、`demo_key`、`status`、`sort_order`；唯一键 `(site, slug)`；不再驱动线上设计站 |
| `profile_entries` | 主站资料 | `section`、`key`、`label`、`value_json`、`sort_order`、`visible`；唯一键 `(site, section, key)` |
| `settings` | 站点设置 | `site`、`key`、`value_json`；唯一键 `(site, key)` |
| `media` | 媒体元数据 | `key`、`filename`、`mime`、`size`、`alt`、`uploaded_by`；对象本身在 KV/R2 |
| `audit_log` | 审计 | `actor`、`action`、`target`、`detail_json`、`created_at` |

- 所有时间存 ISO 8601 UTC 字符串，展示层再格式化。
- `site` 取值：`web` / `wiki` / `design`；公开站只读自己 `site` 的数据；`api` 也只读，但只暴露 wiki published 与 web visible。`audit_log` 历史里的 `blocks` 不改写。
- 迁移是纯 SQL，位于 `packages/db/migrations`；Drizzle schema 在 `packages/db/src/schema.ts`，两者必须同步。

## 7. API 摘要

公开：

- `GET /api/health`（admin）→ `{ ok: true }`
- `GET /api/health`（design）→ `{ ok: true }`；`GET /api/blocks`（新旧域名）→ 410
- `GET /v1/health`（api Worker）→ `{ ok: true, data: { service, version, db, now } }`
- `GET /v1/posts`、`GET /v1/posts/:slug`、`GET /v1/categories`、`GET /v1/profile/web`（api Worker）→ 统一 `{ ok, data }`，只读，CORS 白名单。完整契约见 `docs/public-api.md`

后台（都需要会话；写操作另需 `x-meark-request: admin`）：

| 方法 | 路径 | 作用 |
|---|---|---|
| GET | `/api/me` | 当前身份 `{ email, source }`；`email` 实际是 GitHub login |
| GET | `/api/sites` | 站点与计数 |
| GET | `/api/stats` | 概览统计 |
| GET | `/api/audit?limit=` | 审计日志 |
| GET | `/api/posts` | 列表 |
| POST | `/api/posts/import` | 导入 / 覆盖文章 |
| GET / PATCH / DELETE | `/api/posts/:id` | 详情 / 改状态与元信息 / 删除 |
| GET / POST | `/api/categories` | 分类列表 / 新建 |
| PATCH / DELETE | `/api/categories/:key` | 改名 / 删除 |
| POST | `/api/preview` | Markdown 预览 |
| GET / POST | `/api/media` | 列表 / 上传 |
| DELETE | `/api/media/:id` | 删除媒体 |
| GET / PUT | `/api/profile` | 读 / 整页覆盖资料 |
| GET / PUT | `/api/settings` | 读 / 写站点设置 |
| POST | `/api/blocks` | 历史设计资产导入；无 GET / PATCH |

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

核心令牌（暗色）：底 `#08080a`、surface `#0f0f12`、主文字 `#f2f2f4`、次文字 `#a6a6b0`、弱文字 `#8a8a95`、强调 `#78a6ff`。亮色：底 `#fbfbfc`、文字 `#111114`、强调 `#1f5be2`。`#e8b86d` 只服务旧版 blocks demo 画布，不是站点品牌色；设计语言站只保留一个品牌强调色。

设计硬约束见根 `AGENTS.md`；内容站每站最多 4 种字号（`apps/design` 设计语言站例外，字号不设上限但必须 token 化）、一个品牌色、状态色只用于语义位置、无装饰渐变；图标除 design 自有库外统一 Lucide。执行口径与存量债务见 `docs/design-rules.md`。

四站材质（现有设计合同覆盖的四站）：

- **web**：纯色块 + 大字号 + 截图联系表；12 列、左右 24px、gutter 24px、页宽上限 1440px；无圆角、无玻璃、无装饰渐变；宣言 132 / 页脚 180 为图形字档。
- **wiki**：深色阅读空间；`#0a0a0c` 底、`#f0f0f2` 字、发丝线、大留白；首页居中 Hero + 圆角搜索 + 最新笔记列表（最多 6 条），无目录表 / About / 页脚；文章页无全局 header/footer，三栏 280 / 680 / 240（左文章索引 / 中正文 / 右 TOC），移动端用「← 首页 + 文章索引」折叠；文章间一键直达 + 原生 200ms 纯淡入淡出跨页转场。
- **design**：近黑工作台 + 单一强调色；AntD 式首页（居中 Hero、3 张更新卡、资产行、主题色块、footer）；顶部四项导航（总览 / 设计 / 组件 / Motion）右对齐，搜索在导航左侧；主题控制是单按钮下拉（系统 / 浅色 / 暗黑 / 编辑器），移动端原生 `<dialog>` 全屏菜单。Colors / Icons / Tokens 与 Components 共用 `DocsShell` 左侧分组导航（设计为两栏，组件详情为三栏，移动端抽屉），搜索支持 `/` 与 `Cmd/Ctrl + K`。Components 为 16 个基础组件（v0.6.0 已上线；新增 Badge / Avatar / Alert / Progress，保留 v0.5.x 的几何 / 动效门禁与窄屏修复（Worker `86e24fa4-7720-4cd0-a4ee-41e38039857e`））。v0.6.1 把除首页外的页面改为路由懒加载；v0.6.2 删除 12 个不可达旧版文件与未使用导出；v0.6.3 退役旧 20 个特效 demo 与 41 张旧预览图，旧 `/effects/*` 301 到 `/components`（Worker `08041b02-3363-4a93-a8ec-8b80b3d0dc84`）。Motion v0.1 为可交互文档页；旧 `blocks.meark.cn` 301。
- **admin**：控制台；232px 侧栏、52px 顶栏、表格密集、无营销 hero。
- **lab**：沿用同一份暗色 tokens 的临时占位；无图、无渐变、无卡片墙、无 JS；字号大但信息少，等实验项目落地后再补合同与视觉基线。

完整令牌、组件配方、断点与验收见 `docs/design-system.md`、`docs/theme-boundary.md` 与各站文档。

## 10. 本地与部署

```bash
yarn install
yarn db:migrate:local
yarn dev:admin-api  # admin Worker 8787
yarn dev:admin      # 后台前端 5174
yarn db:seed:local  # 可选
```

- 端口：admin 5174 / admin-api 8787；公开 api 8791；lab 4324；web 4321；wiki 4321（冲突时 `-- --port 4323`）；design 5180 / api 8790。
- 质量闸门：`yarn typecheck:all`、`yarn build:{admin,web,wiki,design,api,lab}`、`yarn design:check`（30 项）、`yarn design:rules`（43 项，六端 + 共享组件）、`yarn design:ui:check`（组件几何 / 16 页审计 / 动效合同）、`yarn design:visual:components:check`（54 张组件级基线）、`yarn design:check:seo`、`yarn visual:check`（4 站 × 2 断点 × 2 主题 = 16 张，含 design）。
- Wrangler：全仓统一 4.170.0（各 workspace 声明 `^4.168.0`，Yarn 解析为 4.170.0）。不要用旧路径或旧版判断版本。
- 部署变量与顺序见 `docs/deployment.md`；本文不复述密钥与个人邮箱。

## 11. 已知偏差（不要当成 bug 擅自改）

1. `ui-spec.md` 的角色 token 层（`--mk-color-*` / `--mk-type-*`）尚未落地，代码仍用原子 token；照抄会得到未定义变量。
2. 文章与公开 API 是 5 分钟 TTL，没有主动 purge；取消发布后最多 5 分钟仍可能命中旧缓存。设计站重部署后由静态层生效；旧域名 301 可能被浏览器缓存 1 小时。
3. 媒体由 admin Worker 直出，`media.meark.cn` 未绑定；R2 未开通。
4. wiki 文章 canonical 为 `/posts/<slug>/`，旧 `/knowledge/<category>/<slug>/` 只做 301；首页搜索是客户端过滤。
5. wiki 开屏只在首页会话首访播放，`hasSeenSplash:v2` 跳过；不提供主动重播入口。
6. wiki 跨页转场使用原生 `@view-transition`，不支持该 API 的浏览器为普通跳转；没有 ClientRouter。
7. `blocks` 表名与后台 `/api/blocks` 路径是兼容命名，不是线上站点名；旧 20 个 demo 与预览图已在 v0.6.3 删除，旧 `/effects/*` 301 到 `/components`。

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
| 改公开站 | `docs/web.md` / `docs/wiki.md` / `docs/design-v0.4-scope.md` / `docs/design-v1-acceptance.md`；旧版积木见 `docs/blocks.md` |
| 改视觉 | `AGENTS.md` → `docs/design-rules.md` → `docs/design-system.md` → `docs/ui-spec.md` → `docs/theme-boundary.md` |
| 部署排障 | `docs/deployment.md` → `docs/development.md` |
