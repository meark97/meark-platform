# 架构

> 状态：现状 · 最后核对 2026-12-06
> 本文回答“系统由什么组成、请求怎么走、为什么这样选”。表结构见 [data-model](data-model.md)，接口见 [api](api.md)，鉴权见 [auth](auth.md)，部署见 [deployment](deployment.md)。

## 1. 目标与约束

| 目标 | 约束 |
|---|---|
| 站群六端统一视觉与内容源 | 必须能跑在 Cloudflare 免费额度内 |
| 主站 / 知识库内容型、后台 / 设计语言站交互型 | 不为统一而把内容站塞进 SPA |
| 单管理员维护 | 不自建密码体系、不做多租户 |
| 换机器能复刻 | 令牌、迁移、部署命令、验收卡点全部入仓 |

**非目标**：公开注册、评论、站内搜索服务、多语言、多租户 SaaS、R2 大文件分发（当前）。

## 2. 拓扑

```
                         Cloudflare DNS / CDN
                                  │
    ┌──────────────┬──────────────┬──────────────┬──────────────┬──────────────┐
    │              │              │              │              │              │
 meark-web      meark-wiki    meark-design   meark-admin     meark-api      meark-lab
 Astro SSR      Astro SSR     React SPA      React SPA       Worker         Astro SSR
 meark.cn       wiki.          design.        admin.          api.           lab.
 www.           meark.cn       meark.cn       meark.cn        meark.cn       meark.cn
    │              │              │        + /api /auth /media   │ GET /v1       │ 占位
    └──────────────┴───────┬──────┴──────────────┴──────────────┴──────────────┘
                           │
              ┌────────────▼──────────┐     ┌────────────────────┐
              │ D1  meark             │     │ KV  meark-media    │
              │ 七张表，site 区分归属  │     │ media:<key> 对象    │
              └───────────────────────┘     └────────────────────┘

旧域名旁路：
blocks.meark.cn → meark-blocks（Redirect Worker）→ 301 design.meark.cn
```

- **七个 Worker**：六个站点 Worker + 一个旧域名跳转 Worker；各自一个自定义域、独立部署、独立回滚；共享同一个 D1（design / blocks / lab 不绑定）。
- **公开站只读**：`web` / `wiki` 只查 `site` 对应的数据；`design` 是静态 SPA，不读 D1；`api` 只暴露 `GET/HEAD/OPTIONS`。
- **写入口唯一**：后台是所有增删改的唯一入口。公开 API 不转发写请求，也不被公开站用于内部渲染；`web` / `wiki` 继续直查 D1。
- **写入口**：文章 / 资料 / 设置 / 媒体写 `meark-admin` 的 `/api/*`；设计资产表只保留历史导入。公开站没有写接口。
- **媒体**：R2 绑定存在时代码优先用 R2；当前未开通，落 KV，接口行为一致。

## 3. 技术栈

| 位置 | 选型（当前版本） | 理由 |
|---|---|---|
| 后台 | React 19.3 + Vite 8.3 + Tailwind 4.3 + React Router 7.18 | 交互密度高；SPA 不需要 RSC；与 lucide / 自绘组件配合直接 |
| 主站 / 知识库 | Astro 7.4.14 + `@astrojs/cloudflare` 14.4.10，`output: "server"`；Vite 8.4 / Rust compiler | 内容页按需 SSR，包体小；Markdown 已在写入时渲染，运行时零解析 |
| 设计语言站 | React 19.3 + Vite 8.3 + Tailwind 4.3 | Colors / Icons 工作台是典型客户端状态；与后台共用令牌 |
| 公开 API | Cloudflare Worker + TypeScript + D1 | 只读出口，不绑 Astro；方法闸门、CORS、统一 JSON 信封都在 Worker 内 |
| 实验场 | Astro 7.4.14 + `@astrojs/cloudflare`，`output: "server"` | 占位页不需要 D1；后续实验再按需接 API 或独立绑定 |
| 数据层 | Drizzle 0.45 + D1（SQLite） | 类型安全、迁移是纯 SQL、边缘读延迟低 |
| 校验 | zod 4.6 | 路由入参、表单 payload、导入数据统一校验 |
| 鉴权 | jose 6.2（HS256 会话）+ GitHub OAuth | 不自建密码；Access 免费版要绑卡，已弃用 |
| 渲染 | unified（remark → rehype）+ `rehype-sanitize` | 写入时渲染；白名单控 XSS |
| 样式 | CSS 变量 + Tailwind 4 `@theme` + 原生配方 | Astro / React 都能吃同一份令牌；组件配方与框架无关 |
| 字体 | 自托管 Inter / JetBrains Mono 拉丁子集 | 数字与西文宽度稳定；CJK 仍走系统字体 |

**为什么不用 Next.js**：内容站用 Astro 更轻；后台是单页管理面板，Vite SPA 足够；Next + OpenNext 在 Workers 上的构建与调试成本高于收益。

**为什么 monorepo**：统一主题的前提是共用令牌；多仓库各改各的必然发散。D1 schema、Markdown 渲染、类型定义也只维护一份。旧仓库仍在同一目录，重构以本仓库为准。

## 4. 请求链路

### 4.1 主站 / 知识库（SSR）

```
浏览器 → Cloudflare → meark-web / meark-wiki Worker
        → ASSETS 静态资源（CSS / 图片 / 字体）
        → dist/server/entry.mjs（Astro SSR，由 @astrojs/cloudflare entrypoint 加载）
        → D1 查询（profile_entries / posts）
        → HTML（cache-control: public, max-age=0, s-maxage=300）
```

- 页面在服务端拼好 HTML，客户端 JS 只做搜索过滤、阅读进度 / TOC、代码复制与开屏。
- 文章详情：`posts` 按 `(site, slug)` 查；非 `published` 直接 `rewrite("/404")`。
- 旧文章链接 `/knowledge/<category>/<slug>/` 与 `/knowledge/<slug>/` 都 301 到 `/posts/<slug>/`。

### 4.2 设计语言站（SPA + 静态资产）

```
浏览器 → design.meark.cn → meark-design Worker
        → ASSETS（index.html、JS/CSS；旧 /effects/* 与 /images/preview/* 301 到 /components）
        → /api/blocks 410；/api/health 200

浏览器 → blocks.meark.cn → meark-blocks 跳转 Worker
        → 页面 / 静态资源 301 到 design.meark.cn
        → /api/* 410
```

- 设计站是纯静态 SPA，不绑定 D1；Colors / Icons 内容在构建时从 `content/*.json` 生成。
- 旧 20 个 `/effects/*` demo 与预览图已在 v0.6.3 删除；Worker 将旧路径 301 到 `/components`，v1 路由不再引用。
- `meark-blocks` 不再服务旧站，只保留旧链接跳转与 API 下线语义。

### 4.3 后台（SPA + API + 媒体）

```
GET /                → Worker 取 index.html，注入 data-auth="1|0"，no-store
GET /auth/github     → 302 到 GitHub，带 state cookie
GET /auth/github/callback → 换 token → 校验白名单 → 签会话 → 302 /
GET /api/*           → 会话校验 → x-meark-request 校验 → 路由 → D1 → JSON
GET /media/<key>     → KV/R2 取对象 → immutable 缓存
```

- `run_worker_first = ["/", "/index.html", "/api/*", "/media/*", "/auth/*"]`，其余交给静态资产与 SPA 回退。
- 首屏把“有没有会话 cookie”写进 HTML，前端首帧直接画登录卡或加载态，少一次 `/api/me` 往返。
- 所有 API 响应 `cache-control: no-store`。

### 4.4 写入链路

```
本地 Markdown / zip → POST /api/posts/import
        → zod 校验 → 按 (site='wiki', slug) 查旧文
        → renderMarkdown(bodyMd)
        → D1 upsert（保留 id / 原 publishedAt，重算 body_html / toc_json / reading_minutes）
        → writeAudit(post.import)
        → JSON

设计站内容 / 图标 / token
        → apps/design/content/*.json
        → design-content 脚本生成 manifest 与目录文档
        → Vite 构建 → meark-design 静态资产
```

Markdown 只在保存时渲染一次；公开站读 `body_html`，不会再解析 Markdown。设计站不经过 D1。

### 4.5 公开 API（Worker）

```
浏览器 / 外部工具 → meark-api Worker
        → CORS 白名单 → 方法闸门（GET / HEAD / OPTIONS，其他 405）
        → /v1/health → D1 select 1
        → /v1/posts /v1/posts/:slug /v1/categories /v1/profile/web
        → D1 只读查询（site='wiki' 且 published；profile visible=1）
        → JSON 信封 { ok, data }（s-maxage=300）
```

- 这是**对外只读出口**，不是站内渲染的中间层；公开站不 `fetch` 它。
- CORS 由 `ALLOWED_ORIGINS` 控制，默认只允许 meark 各子域与本地端口。
- `bodyHtml` 是保存时的成品，不返回 `bodyMd`；未发布文章统一 404。
- 完整契约见 [public-api](public-api.md)。

### 4.6 实验场（Astro 占位）

```
浏览器 → meark-lab Worker → ASSETS（CSS / 字体 / favicon）
        → dist/server/entry.mjs（Astro SSR）→ 占位 HTML
```

- 当前不绑 D1，也不调用 `api.meark.cn`；只有一页占位，避免在实验尚未定型时先造数据层。
- 后续实验需要数据时，优先走 `api.meark.cn` 只读；需要写入时仍然只能回到 admin，不在 lab 里新建写接口。
- `robots` 为 `noindex, nofollow`，占位期不被搜索引擎收录。

## 5. 缓存

| 资源 | 头 | 失效方式 |
|---|---|---|
| 公开页 HTML | `public, max-age=0, s-maxage=300` | 5 分钟 TTL，无主动 purge |
| 设计站 HTML / 资产 | `public, max-age=0, must-revalidate` 或资产哈希长缓存 | 重新部署 |
| design `/api/blocks` | `no-store`，410 | 不缓存 |
| 旧域名 301 | `public, max-age=3600` | 1 小时 TTL |
| API `/v1/*`（除 health） | `public, max-age=300, s-maxage=300` | 同上 |
| API `/v1/health`、错误 | `no-store` | 不缓存 |
| 后台 `/api/*` | `no-store` | 不缓存 |
| 后台 `/media/*` | `public, max-age=31536000, immutable` | key 含 UUID，换文件即换 key |
| `/_astro/*` | `public, max-age=31536000, immutable` | 内容哈希 |
| `/images/*` | `public, max-age=604800` | 7 天 |

**没有实现**“KV 版本号主动失效”。早期文档里写过这套方案，但代码没有落地；当前行为就是 TTL。取消发布、改 slug 后最多 5 分钟线上才一致。需要立即生效时，临时把对应路由改成 `no-store` 或手动清 Cloudflare 缓存。

## 6. 关键决策

| # | 决策 | 代价 | 何时重审 |
|---|---|---|---|
| 1 | monorepo + 共享 D1 | 六端耦合在一个仓库；D1 是单区域库 | 站点数或团队规模明显变大 |
| 2 | 内容站 Astro、工具站 Vite SPA | 两套构建与部署心智 | 出现大量共享交互组件 |
| 3 | 写入时渲染 Markdown | 改渲染器要重刷历史文章 | 需要支持 MDX / 富文本块 |
| 4 | R2 不可用时落 KV | 10 MB 上限、单值 25 MB 上限 | 开通 R2 后切换绑定 |
| 5 | GitHub OAuth 替代 Access | 依赖 GitHub 可用性；无 2FA 之外的强度 | 需要多管理员 / 审计合规 |
| 6 | TTL 缓存，不做 purge | 最长 5 分钟不一致 | 内容时效性要求提高 |
| 7 | 设计合同 + CI 卡点 | 改视觉要先改合同 / 令牌 | 站点数量增加、需要更强主题隔离 |
| 8 | 本地开发身份开关 | 误开会有风险 | 已有线上 `"0"` 固定，风险受控 |
| 9 | 公开 API 只读、不参与站内渲染 | 外部消费者多一层网络；公开站仍各自查 D1 | 需要统一缓存 / 统一鉴权时再评估 |

## 7. 目录

```
apps/
  admin/
    src/             React 页面、组件、API 客户端
    worker/          Worker 入口、鉴权、路由、媒体
    scripts/         seed-local
    wrangler.toml    D1 / KV / 自定义域 / 变量
  web/               Astro 主站（index / 404 / Base / profile 读取）
  wiki/              Astro 知识库（首页 / 列表 / 分类 / 文章 / RSS / 404）
  design/            React 设计语言站（SPA + content + worker + wrangler.redirect.toml）
  api/               Worker 公开只读 API（src/index.ts + routes + lib + test）
  lab/               Astro 实验场占位（index / Base / lab.css）
packages/
  design/            tokens.css / base.css / recipes.css / tailwind.css / fonts
  db/                schema.ts / migrations / client.ts / posts.ts / categories.ts / profile.ts / settings.ts / media.ts / blocks.ts / stats.ts / audit.ts
  content/           render.ts（Markdown → HTML + TOC + 阅读时长）
docs/                技术与设计文档
scripts/             design-check / visual-snapshot / git hooks
```

## 8. 演进阶段

| 阶段 | 内容 | 状态 |
|---|---|---|
| P0 | monorepo、tokens、D1 迁移、wrangler 配置 | 完成 |
| P1 | admin Worker + 后台 + 导入脚本 | 完成 |
| P2 | 知识库切 Astro + D1 + RSS | 完成 |
| P3 | 主站切 Astro + profile_entries 驱动 | 完成 |
| P4 | 旧积木库重写 React + D1 `/api/blocks` | 历史（2026-11-22；v0.2 已下线） |
| P5 | 裸域 `meark.cn` 站群门户 | 未开始 |
| P6 | `info` / `media` 子域收编、R2、灰度与回滚演练 | 部分（域名收编与 R2 未做） |
| P7 | 公开 API + 实验场占位 | 完成（2026-12-04，已部署） |
| P8 | MeArk Design v0.2：`design.meark.cn`、旧域名 301、公开 API 下线、D1 site 迁移 | 完成（2026-12-06） |
| P9 | MeArk Design v0.3：8 个基础组件、全站文档导航、右对齐导航、主题下拉、AntD 式首页、总览与详情共用的三栏文档壳 | 完成（2026-12-06） |
| P10 | MeArk Design v0.4：Motion v0.1、三档动效 token、三类场景、reduced-motion 与代码区 | 完成（2026-12-07） |
| P11 | MeArk Design v0.5：Components v0.2，新增 Switch / Slider / Dropdown / Pagination，扩到 12 个组件 | 完成（2026-12-07） |
| P12 | MeArk Design v0.5.1：修复 Switch 白点偏移与 Dropdown 菜单定位 | 完成（2026-12-07） |
| P13 | MeArk Design v0.5.2：UI 几何 / 动效门禁与窄屏 Tooltip 修复 | 完成（2026-12-07） |
| P14 | MeArk Design v0.6：Components v0.3，新增 Badge / Avatar / Alert / Progress，扩到 16 个组件 | 完成（2026-12-07） |
| P15 | MeArk Design v0.6.1：非首页路由懒加载，入口 JS 504.40 → 296.73 kB，无 500 kB chunk 警告 | 完成（2026-12-07） |
| P16 | MeArk Design v0.6.2：删除 12 个不可达旧版文件、清理未使用导出与依赖、补 12 条属性测试 | 完成（2026-12-11） |
| P17 | MeArk Design v0.6.3：退役 20 个旧特效 demo、41 张旧预览图与 legacy 色彩令牌，旧路径 301 | 完成（2026-12-11） |

## 9. 已知偏差

1. **旧版积木视觉已退役**：`blocks` 只做 301；旧 20 个 demo、旧预览图与 legacy 色彩令牌已在 v0.6.3 删除，旧路径 301 到 `/components`。设计站 v1 的视觉与合同以 `apps/design` 为准。
2. **角色 token 层未落地**：`ui-spec.md` 规定业务只用 `--mk-color-*` / `--mk-type-*`，实际代码直接使用 `--mk-text-2`、`--mk-space-6` 等原子 token；该层仍是目标态。
3. **缓存失效**：文档与注释里残留“版本号失效”的说法，代码只有 TTL。
4. **媒体域名**：`/media/*` 由 admin Worker 直出，没有独立 `media.meark.cn`。
5. **限流**：没有速率限制；公开 API 匿名可读，被滥用时只能在 Cloudflare WAF / Rate Limiting 侧补。
6. **设计站覆盖**：`design-check` 与 `design-rules-check` 已覆盖 `design`；`lab` 与 API 状态页仍没有 `site.contract.json` 和视觉基线。

这些偏差在对应站点 / 设计文档里也会重复标注，避免只看一篇时误判。
