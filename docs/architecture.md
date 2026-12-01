# 架构

> 状态：现状 · 最后核对 2026-11-30
> 本文回答“系统由什么组成、请求怎么走、为什么这样选”。表结构见 [data-model](data-model.md)，接口见 [api](api.md)，鉴权见 [auth](auth.md)，部署见 [deployment](deployment.md)。

## 1. 目标与约束

| 目标 | 约束 |
|---|---|
| 四个站点统一视觉与内容源 | 必须能跑在 Cloudflare 免费额度内 |
| 主站 / 知识库内容型、后台 / 积木库交互型 | 不为统一而把内容站塞进 SPA |
| 单管理员维护 | 不自建密码体系、不做多租户 |
| 换机器能复刻 | 令牌、迁移、部署命令、验收卡点全部入仓 |

**非目标**：公开注册、评论、站内搜索服务、多语言、多租户 SaaS、R2 大文件分发（当前）。

## 2. 拓扑

```
                         Cloudflare DNS / CDN
                                  │
    ┌──────────────┬──────────────┼──────────────┬─────────────────┐
    │              │              │              │                 │
 meark-web      meark-wiki    meark-blocks   meark-admin      未绑定
 Astro SSR      Astro SSR     React SPA      React SPA
 meark.cn       wiki.          blocks.        admin.
 www.           meark.cn       meark.cn       meark.cn
    │              │              │         + /api /auth /media
    └──────────────┴──────┬───────┴──────────────┘
                          │
              ┌───────────▼───────────┐     ┌────────────────────┐
              │ D1  meark             │     │ KV  meark-media    │
              │ 六张表，site 区分归属  │     │ media:<key> 对象    │
              └───────────────────────┘     └────────────────────┘
```

- **四个独立 Worker**：各自一个自定义域、独立部署、独立回滚；共享同一个 D1。
- **公开站只读**：`web` / `wiki` 只查 `site` 对应的数据；`blocks` 的 SPA 只能读 `/api/blocks`。
- **唯一写入口**：`meark-admin` 的 `/api/*`。公开站没有写接口。
- **媒体**：R2 绑定存在时代码优先用 R2；当前未开通，落 KV，接口行为一致。

## 3. 技术栈

| 位置 | 选型（当前版本） | 理由 |
|---|---|---|
| 后台 | React 19.3 + Vite 8.3 + Tailwind 4.3 + React Router 7.18 | 交互密度高；SPA 不需要 RSC；与 lucide / 自绘组件配合直接 |
| 主站 / 知识库 | Astro 5.14 + `@astrojs/cloudflare` 12.6，`output: "server"` | 内容页按需 SSR，包体小；Markdown 已在写入时渲染，运行时零解析 |
| 积木库 | React 19.3 + Vite 8.3 + Tailwind 4.3 | 筛选、抽屉、组合面板是典型客户端状态；与后台共用令牌 |
| 数据层 | Drizzle 0.45 + D1（SQLite） | 类型安全、迁移是纯 SQL、边缘读延迟低 |
| 校验 | zod 4.6 | 路由入参、表单 payload、导入数据统一校验 |
| 鉴权 | jose 6.2（HS256 会话）+ GitHub OAuth | 不自建密码；Access 免费版要绑卡，已弃用 |
| 渲染 | unified（remark → rehype）+ `rehype-sanitize` | 写入时渲染；白名单控 XSS |
| 样式 | CSS 变量 + Tailwind 4 `@theme` + 原生配方 | Astro / React 都能吃同一份令牌；组件配方与框架无关 |
| 字体 | 自托管 Inter / JetBrains Mono 拉丁子集 | 数字与西文宽度稳定；CJK 仍走系统字体 |

**为什么不用 Next.js**：三个内容站用 Astro 更轻；后台是单页管理面板，Vite SPA 足够；Next + OpenNext 在 Workers 上的构建与调试成本高于收益。

**为什么 monorepo**：统一主题的前提是共用令牌；三仓库各改各的必然发散。D1 schema、Markdown 渲染、类型定义也只维护一份。旧的三个仓库仍在同一目录，重构以本仓库为准。

## 4. 请求链路

### 4.1 主站 / 知识库（SSR）

```
浏览器 → Cloudflare → meark-web / meark-wiki Worker
        → ASSETS 静态资源（CSS / 图片 / 字体）
        → dist/_worker.js（Astro SSR）
        → D1 查询（profile_entries / posts）
        → HTML（cache-control: public, max-age=0, s-maxage=300）
```

- 页面在服务端拼好 HTML，客户端 JS 只做滚动 reveal 与作品筛选。
- 文章详情：`posts` 按 `(site, category, slug)` 查，未发布直接 `rewrite("/404")`。
- 旧链接 `/knowledge/<slug>/` 会按 slug 反查并 301 到 `/knowledge/<category>/<slug>/`。

### 4.2 积木库（SPA + 只读 API）

```
浏览器 → meark-blocks Worker
        → ASSETS（index.html、JS/CSS、/effects/<slug>/demo.html）
        → GET /api/blocks → D1（site='blocks' 且 published）
```

- SPA 首屏拿不到数据时显示骨架，失败显示空态 + 重载。
- `/effects/*` 是原生单文件 demo，iframe 加载，不参与站点构建。
- 公开 API 带 `access-control-allow-origin: https://blocks.meark.cn`，只读。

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
后台表单 → POST/PUT/PATCH /api/*
        → zod 校验 → slug 冲突预检
        → renderMarkdown(bodyMd)（仅文章）
        → D1 写入（body_html / toc_json / reading_minutes）
        → writeAudit(...)
        → JSON
```

Markdown 只在保存时渲染一次；公开站读 `body_html`，不会再解析 Markdown。

## 5. 缓存

| 资源 | 头 | 失效方式 |
|---|---|---|
| 公开页 HTML | `public, max-age=0, s-maxage=300` | 5 分钟 TTL，无主动 purge |
| blocks `/api/blocks` | `public, max-age=300, s-maxage=300` | 同上 |
| 后台 `/api/*` | `no-store` | 不缓存 |
| 后台 `/media/*` | `public, max-age=31536000, immutable` | key 含 UUID，换文件即换 key |
| `/_astro/*` | `public, max-age=31536000, immutable` | 内容哈希 |
| `/images/*` | `public, max-age=604800` | 7 天 |

**没有实现**“KV 版本号主动失效”。早期文档里写过这套方案，但代码没有落地；当前行为就是 TTL。取消发布、改 slug 后最多 5 分钟线上才一致。需要立即生效时，临时把对应路由改成 `no-store` 或手动清 Cloudflare 缓存。

## 6. 关键决策

| # | 决策 | 代价 | 何时重审 |
|---|---|---|---|
| 1 | monorepo + 共享 D1 | 四端耦合在一个仓库；D1 是单区域库 | 站点数或团队规模明显变大 |
| 2 | 内容站 Astro、工具站 Vite SPA | 两套构建与部署心智 | 出现大量共享交互组件 |
| 3 | 写入时渲染 Markdown | 改渲染器要重刷历史文章 | 需要支持 MDX / 富文本块 |
| 4 | R2 不可用时落 KV | 10 MB 上限、单值 25 MB 上限 | 开通 R2 后切换绑定 |
| 5 | GitHub OAuth 替代 Access | 依赖 GitHub 可用性；无 2FA 之外的强度 | 需要多管理员 / 审计合规 |
| 6 | TTL 缓存，不做 purge | 最长 5 分钟不一致 | 内容时效性要求提高 |
| 7 | 设计合同 + CI 卡点 | 改视觉要先改合同 / 令牌 | 站点数量增加、需要更强主题隔离 |
| 8 | 本地开发身份开关 | 误开会有风险 | 已有线上 `"0"` 固定，风险受控 |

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
  blocks/            React 积木库（SPA + worker + public/effects）
packages/
  design/            tokens.css / base.css / recipes.css / tailwind.css / fonts
  db/                schema.ts / migrations / queries.ts / client.ts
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
| P4 | 积木库重写 React + D1 `/api/blocks` | 完成（2026-11-22） |
| P5 | 裸域 `meark.cn` 站群门户 | 未开始 |
| P6 | `info` / `media` 子域收编、R2、灰度与回滚演练 | 部分（域名收编与 R2 未做） |

## 9. 已知偏差

1. **积木库 hero 字号**：CSS 为 `clamp(2.5rem, 6.2vw, 5.5rem)`（最大 88px），合同是 `heroScale: "compact"`（上限 60px）。当前视觉按 88px 上线，属于合同与实现的漂移，待设计侧裁决是收字号还是登记例外。
2. **角色 token 层未落地**：`ui-spec.md` 规定业务只用 `--mk-color-*` / `--mk-type-*`，实际代码直接使用 `--mk-text-2`、`--mk-space-6` 等原子 token；该层仍是目标态。
3. **缓存失效**：文档与注释里残留“版本号失效”的说法，代码只有 TTL。
4. **媒体域名**：`/media/*` 由 admin Worker 直出，没有独立 `media.meark.cn`。
5. **限流**：没有速率限制；公开写接口前必须补。

这些偏差在对应站点 / 设计文档里也会重复标注，避免只看一篇时误判。
