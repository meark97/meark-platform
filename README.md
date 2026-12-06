# meark-platform

`meark.cn` 站群的单一仓库：**六个应用、一套设计令牌、一个 D1 数据库、一个后台**。

主站、知识库、设计语言库、后台、公开 API 与实验场都在这里维护。内容在后台写入时渲染成 HTML，公开站只读成品；后台是唯一写入口，公开 API 只读。各站共用 `packages/design` 的 CSS 变量与组件配方，视觉边界由 `site.contract.json` 与 CI 卡点约束。

## 站点矩阵

| 站点 | 域名 | 形态 | 职责 |
|---|---|---|---|
| 主站 | <https://meark.cn>、<https://www.meark.cn> | Astro 7 SSR | 个人主页：首屏、作品联系表、关于、联系 |
| 知识库 | <https://wiki.meark.cn> | Astro 7 SSR | 长文笔记：首页、列表、分类、文章、RSS、404 |
| 设计语言库 | <https://blocks.meark.cn> | React 19 SPA + Worker API | MeArk Design：Colors / Icons / Tokens / 组件与动效（规划中）；本地目录已改为 `apps/design` |
| 后台 | <https://admin.meark.cn> | React 19 SPA + Worker API | 文章、积木上下架、媒体、资料、设置、审计；**唯一写入口** |
| 公开 API | <https://api.meark.cn> | Cloudflare Worker | 站群只读接口：文章、分类、主站公开资料；任何写方法 405 |
| 实验场 | <https://lab.meark.cn> | Astro 7 SSR | 实验性项目占位页；暂不绑定 D1，不参与站群渲染 |

当前阶段：**P0–P4 已完成并上线**；2026-12-04 新增的 `api` / `lab` 两个站点已完成首次部署。六个域名均有线上服务；`wiki` 线上仍是重构前构建，最新代码待发布。裸域站群门户（P5）尚未开始，`meark.cn` 现在直接是主站。

## 这套仓库解决什么

- **一个内容源**：文章与积木存 D1，各消费端各取所需；不再在多个仓库里复制内容。
- **一次渲染**：Markdown 在保存时转成 HTML + 目录，公开站请求路径不解析 Markdown；XSS 由 `rehype-sanitize` 兜底。
- **一套视觉**：颜色、字号、间距、圆角、动效只在 `packages/design/src/tokens.css` 定义；每站只能选档，不能自造值。
- **一个后台**：GitHub 账号白名单登录，单管理员场景；**增删改只走 admin**，其他站点与 API 只查。

## 架构

```
                          Cloudflare DNS / CDN
                                   │
   ┌──────────────┬──────────────┬──────────────┬──────────────┬──────────────┐
   │              │              │              │              │              │
meark-web      meark-wiki    meark-blocks   meark-admin     meark-api      meark-lab
Astro SSR      Astro SSR     React SPA      React SPA       Worker         Astro SSR
meark.cn       wiki.         blocks.        admin.          api.           lab.
www.           meark.cn      meark.cn       meark.cn        meark.cn       meark.cn
   │              │              │        + /api /auth /media   │ 只读 GET      │ 占位
   └──────────────┴───────┬──────┴──────────────┴──────────────┴──────────────┘
                           │
                 ┌─────────▼─────────┐      ┌──────────────────┐
                 │  D1  meark        │      │ KV  meark-media  │
                 │  posts / blocks   │      │  媒体对象（10MB） │
                 │  profile_entries  │      │  R2 代码路径保留  │
                 │  settings / media │      └──────────────────┘
                 │  audit_log        │
                 └───────────────────┘
```

- 六个独立 Worker，各自绑自定义域，独立部署与回滚；共享同一个 D1（lab 暂不绑定）。
- **写边界**：`meark-admin` 是唯一增删改入口；`web` / `wiki` 直查 D1 渲染，`meark-api` 只暴露 `GET/HEAD/OPTIONS`，`lab` 只做占位。
- `site` 字段区分数据归属：`web` / `wiki` / `blocks`。公开站只读，admin 端读写。
- 媒体存 KV（前缀 `media:`），D1 只存元数据；R2 未开通，代码优先用 R2、没有则落 KV。
- 公开页与 blocks API 用 `cache-control: s-maxage=300` 做 5 分钟边缘缓存；**没有主动 purge**，后台改完最多 5 分钟生效。

更细的取舍见 [docs/architecture.md](docs/architecture.md)。

## 本地启动

前置：Node ≥ 22.23.4（Astro 7 要求；仓库 `.nvmrc` 为 26.13.1，可先 `nvm use`）、Yarn 1.22.22（`packageManager` 已锁定）。

```bash
yarn install

# 1. 应用本地 D1 迁移（首次或迁移变更后）
yarn db:migrate:local

# 2. 起后台 Worker + 静态资产（8787）
yarn dev:admin-api

# 3. 另开终端：起后台前端（5174，/api 与 /media/ 已代理到 8787）
yarn dev:admin
```

打开 <http://localhost:5174>。本地用 `apps/admin/.dev.vars` 里的 `ALLOW_DEV_AUTH=1` 与开发邮箱模拟登录：首屏会落在登录卡，填任意开发邮箱即可进入。

导入现有内容（wiki 文章、blocks 积木、三站默认设置）：

```bash
yarn db:seed:local
```

导入脚本读取同级目录的 `../meark-wiki/src/content/knowledge` 与 `../meark-blocks/effects`，幂等 upsert；源文件不反向写回。

### 其余站点

| 端 | 命令 | 端口 | 说明 |
|---|---|---|---|
| 主站 | `yarn dev:web` | 4321 | Astro dev + Workers 模拟，读本地 D1 |
| 知识库 | `yarn dev:wiki` | 4321 | 与主站默认端口相同；同时启动时给其中一个加 `--port` |
| 设计语言库前端 | `yarn dev:design` | 5180 | `/api` 代理到 8790 |
| 设计语言库 API | `yarn dev:design:api` | 8790 | 只读 `GET /api/blocks`（线上标识暂留） |
| 公开 API | `yarn dev:api` | 8791 | 公开只读 `/v1/*`；默认复用 `apps/admin/.wrangler/state`，需先跑过迁移 / 种子 |
| 实验场 | `yarn dev:lab` | 4324 | Astro dev + Workers 模拟，暂不绑 D1 |

## 命令

| 命令 | 作用 |
|---|---|
| `yarn dev:admin` / `dev:admin-api` | 后台前端 5174 / admin Worker 8787 |
| `yarn dev:api` | 公开 API Worker 8791 |
| `yarn dev:lab` | 实验场 Astro 4324 |
| `yarn dev:web` / `dev:wiki` / `dev:design` / `dev:design:api` | 其余站点本地开发 |
| `yarn build:admin` / `build:web` / `build:wiki` / `build:design` / `build:api` / `build:lab` | 类型检查 + 构建到各自 `dist/` |
| `yarn typecheck` | 只检查后台（前端 + Worker 两套 tsconfig） |
| `yarn typecheck:all` | 六端全量类型检查 |
| `yarn db:migrate:local` | 应用 D1 迁移（本地） |
| `yarn db:migrate:remote` | 应用 D1 迁移（线上，需先 `wrangler login`） |
| `yarn db:seed:local` | 幂等导入 wiki / 旧版积木 / settings（需先起 `dev:admin-api`） |
| `yarn deploy:admin` / `deploy:web` / `deploy:wiki` / `deploy:design` / `deploy:api` / `deploy:lab` | 构建并 `wrangler deploy` |
| `yarn design:check` | 设计边界卡点 V-01–V-10（30 项） |
| `yarn design:check:seo` | 追加线上 SEO 检查（V-06） |
| `yarn design:rules` | 7 条设计规则卡点（字号 / 4px 网格 / 渐变 / emoji / 图标 / 假数字 / 品牌色） |
| `yarn design:rules:update` | 修复后收紧设计规则基线 |
| `yarn design:rebaseline` | 重设字面量基线（仅确认改动符合预期时） |
| `yarn visual:update` / `visual:check` | 重写 / 比对 16 张视觉基线 |
| `yarn hooks:install` | 安装 pre-commit（提交前跑 `design:check` 与 `design:rules`） |

## 仓库结构

```
apps/
  admin/      React 19 + Vite 8 + Tailwind 4；Worker 提供 /api、/auth、/media，唯一写入口
  web/        Astro 7 + Cloudflare adapter；主站，读 profile_entries
  wiki/       Astro 7 + Cloudflare adapter；文章、分类、RSS、404
  design/     React 19 + Vite 8；MeArk Design（本地目录；线上 Worker/域名暂留 blocks）
  api/        Cloudflare Worker；公开只读 GET /v1/*，共享 D1
  lab/        Astro 7 + Cloudflare adapter；实验场占位，不绑 D1
packages/
  design/     tokens / base / recipes / tailwind 映射 / 自托管字体
  db/         Drizzle schema、SQL 迁移、查询、种子
  content/    Markdown → HTML + 目录 + 阅读时长
docs/         架构、数据、API、鉴权、部署、设计系统与各端说明
scripts/      design-check、design-rules-check、visual-snapshot、git hooks
.github/      design-check CI
```

## 质量闸门

1. `yarn typecheck:all` 与六端 `build` 通过。
2. `yarn design:check` 全绿：contract 字段、值域、字面量 ratchet、组件尺寸、对比度、双主题、SEO 字段、例外额度、组件前缀、性能记账、demo 双主题。
3. `yarn design:rules` 无新增红项：内容站每站字号 ≤4（`apps/design` 设计语言站例外，字号不设上限但必须 token 化）、4px 间距、无装饰渐变、无 emoji、Lucide 图标（design 自有图标库例外）、无假数字、单一品牌色；存量债见 `docs/design-rules-baseline.json`。
4. 视觉改动跑 `yarn visual:check`；基线变化必须是预期的。
5. 提交前钩子（`yarn hooks:install`）会再跑一次 `design:check` 与 `design:rules`。
6. CI：`.github/workflows/ci.yml` 在 PR 与 push 时跑 `design:check` 与 `design:rules`；线上 SEO 只提示不阻断。

## 文档

| 文档 | 内容 |
|---|---|
| [AI_CONTEXT.md](AI_CONTEXT.md) | 给外部 AI 的最小上下文包：动机、边界、数据、API、鉴权、视觉、规则 |
| [docs/README.md](docs/README.md) | 文档索引、读者路径、状态图例 |
| [docs/architecture.md](docs/architecture.md) | 拓扑、选型、请求链路、关键决策、演进阶段 |
| [docs/public-api.md](docs/public-api.md) | 公开只读 API 的端点、CORS、缓存与扩展步骤 |
| [docs/lab.md](docs/lab.md) | 实验场占位页的结构、视觉规格与正式化清单 |
| [docs/data-model.md](docs/data-model.md) | 七张表、JSON 结构、迁移与种子 |
| [docs/api.md](docs/api.md) | 后台 API 与旧版积木公开 API 全量契约 |
| [docs/auth.md](docs/auth.md) | GitHub OAuth、会话、Access 遗留路径、开发身份 |
| [docs/deployment.md](docs/deployment.md) | 资源、变量、DNS、部署、回滚、缓存 |
| [docs/development.md](docs/development.md) | 本地环境、命令、调试、质量闸门 |
| [docs/admin.md](docs/admin.md) | 后台信息架构、逐页功能、交互与视觉 |
| [docs/web.md](docs/web.md) / [docs/wiki.md](docs/wiki.md) | 两个 Astro 站点的页面结构与复刻口径 |
| [docs/blocks.md](docs/blocks.md) | 旧版积木库历史记录；v1 见 [docs/design-v1-acceptance.md](docs/design-v1-acceptance.md) |
| [AGENTS.md](AGENTS.md) | 7 条前端设计硬约束与执行入口 |
| [docs/design-rules.md](docs/design-rules.md) | 设计规则口径、检查范围、基线与迁移顺序 |
| [docs/design-system.md](docs/design-system.md) | 令牌、组件配方、六站材质、复刻清单 |
| [docs/ui-spec.md](docs/ui-spec.md) | UI 执行规范（目标态；角色 token 尚未落地） |
| [docs/theme-boundary.md](docs/theme-boundary.md) | 共享层 / 特色层边界与合规判定 |
| [docs/audit-2026-11-22.md](docs/audit-2026-11-22.md) | 历史验收记录（含 2026-11-30 追加） |

## 现状与限制

- **已上线**：六个自定义域均由本仓库 Worker 提供；远程 D1 已应用 `0001`–`0003` 全部迁移；3 篇文章、20 个积木、三站默认设置已导入。
- **待发布**：`wiki.meark.cn` 线上仍是 2026-11-22 构建（旧 `/knowledge/<category>/<slug>` 路由、无 `x-meark-request-id`）；本地 `main` 的 wiki 重构尚未部署，其余五端与本地构建一致。
- **媒体**：KV 单值上限 25 MB，应用层限制 10 MB；大图/视频需要压缩，日后可切 R2（代码已兼容）。
- **媒体域名**：目前由 admin Worker 的 `/media/*` 直出；独立 `media.meark.cn` 尚未挂。
- **缓存**：5 分钟 TTL，无主动失效；文章 slug/状态变更后最多 5 分钟线上才一致。
- **速率限制**：没有；单管理员够用。公开 API 匿名可读，被滥用时只能在 Cloudflare WAF / Rate Limiting 侧补。
- **界面偏差**：旧版积木库 hero 实际 `clamp(2.5rem, 6.2vw, 5.5rem)`（最大 88px），与合同 `heroScale: "compact"`（上限 60px）不一致，见 [docs/blocks.md](docs/blocks.md) 的“已知偏差”。
- **未开始**：P5 裸域门户、`info` / `media` 子域收编、R2、Cloudflare Access（免费版要绑卡，已用 GitHub OAuth 替代）。

## 约定

- 依赖只用 Yarn 1.22.22；新依赖进对应 `package.json`，不在根目录散装。
- 提交信息用中文；一个提交只做一件事。
- TypeScript 严格模式，禁用 `any`；`noUncheckedIndexedAccess` 已开。
- 设计改动先读 `docs/theme-boundary.md`，改值走 ADR，改用法写进 `site.contract.json`。
- 改 API / 表结构 / 部署方式时，同步改对应文档与 `docs/README.md` 的“最后核对”。

## 许可

私有项目，`package.json` 均为 `"private": true`；未声明开源许可，默认保留所有权利。若要公开复用，先补 `LICENSE` 并单独确认字体与演示素材的授权（字体见 `packages/design/src/fonts/LICENSE-*.txt`）。
