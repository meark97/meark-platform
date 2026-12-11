# 本地开发

> 状态：现状 · 最后核对 2026-12-06
> 命令默认在仓库根目录执行；Wrangler 相关命令进对应 workspace；全仓实际使用 4.170.0。

## 1. 环境

| 项 | 要求 | 检查 |
|---|---|---|
| Node | ≥ 22.23.4（Astro 7 要求；`.nvmrc` 26.13.1） | `node -v` / `nvm use` |
| Yarn | 1.22.22 | `yarn -v` |
| Wrangler | 4.170.0（全仓统一） | `(cd apps/wiki && npx wrangler -v)` / `(cd apps/admin && npx wrangler -v)` |
| Chromium | 视觉回归用 | `npx playwright install chromium` |
| Cloudflare 账号 | 仅部署需要 | `(cd apps/admin && npx wrangler whoami)` |

不要用 npm / pnpm 混装；`yarn.lock` 是唯一锁文件。

## 2. 第一次启动

```bash
yarn install
yarn db:migrate:local
yarn dev:admin-api  # 终端 A：admin Worker 8787
yarn dev:admin      # 终端 B：Vite 5174
yarn db:seed:local  # 可选：导入 wiki 文章、blocks 积木、三站设置

# 可选：公开 API / 实验场
yarn dev:api        # 8791，复用 apps/admin/.wrangler/state
yarn dev:lab        # 4324，占位页
```

- 打开 <http://localhost:5174>。
- 本地 `apps/admin/.dev.vars` 提供 `ALLOW_DEV_AUTH=1`；登录卡填入任意邮箱即可进入。
- 前端 `/api` 与 `/media/` 代理到 `http://127.0.0.1:8787`（`vite.config.ts`）。
- 本地 D1 存在 `.wrangler/state`；清库：删 `apps/admin/.wrangler/state` 后重跑迁移与种子。

## 3. 端口

| 服务 | 端口 | 命令 |
|---|---|---|
| 后台前端 | 5174 | `yarn dev:admin` |
| 后台 Worker | 8787 | `yarn dev:admin-api` |
| 主站 | 4321 | `yarn dev:web` |
| 知识库 | 4321 | `yarn dev:wiki`（与主站冲突时加 `-- --port 4323`） |
| 设计语言库前端 | 5180 | `yarn dev:design` |
| 设计语言库 API | 8790 | `yarn dev:design:api` |
| 公开 API | 8791 | `yarn dev:api` |
| 实验场 | 4324 | `yarn dev:lab` |

主站与知识库都是 Astro，默认端口相同；同时开两个时：

```bash
yarn dev:wiki -- --port 4323
```

## 4. 命令

| 命令 | 作用 | 备注 |
|---|---|---|
| `yarn dev:admin` | 后台 Vite | HMR |
| `yarn dev:admin-api` | admin Worker | 读写本地 D1；**唯一写入口** |
| `yarn dev:api` | 公开 API Worker | 只读 `GET/HEAD/OPTIONS`；复用 admin 本地 D1 state |
| `yarn dev:lab` | 实验场 Astro | 占位页，不绑 D1 |
| `yarn dev:web` / `dev:wiki` | Astro dev + Workers 模拟 | 读本地 D1 |
| `yarn dev:design` / `dev:design:api` | 设计语言库前后端 | 5180 / 8790 |
| `yarn build:*` | 六端构建到 `dist/` | admin 先 typecheck |
| `yarn typecheck` | 只检查后台 | 前端 + Worker 两套配置 |
| `yarn typecheck:all` | 六端全量 | 提交前建议 |
| `yarn db:migrate:local` | 本地迁移 | 幂等 |
| `yarn db:migrate:remote` | 线上迁移 | 需登录 |
| `yarn db:seed:local` | 本地种子 | 要求 `dev:admin-api` 的 8787 在跑 |
| `yarn design:check` | 设计边界 30 项 | 阻断 |
| `yarn design:check:seo` | 追加线上 SEO | 提示 |
| `yarn design:rules` | 7 条设计规则（六端 + 共享组件） | 阻断新增违规 |
| `yarn design:rules:update` | 修复后收紧规则基线 | 确认后使用 |
| `yarn design:rebaseline` | 重写字面量基线 | 确认后使用 |
| `yarn visual:update` | 重写 16 张全页基线 | 需 Chromium |
| `yarn visual:check` | 比对全页基线 | 阈值 0.02% |
| `yarn design:ui:check` | 组件几何、路由拆包、页面审计、动效合同 | 默认本地 5181 |
| `yarn design:visual:components:check` | 54 张组件级基线 | 字节级比较 |
| `yarn design:visual:components:update` | 重写组件基线 | 必须先人工确认 |
| `yarn design:qa` | design:rules + check + UI + 组件视觉 | 发布前 |
| `yarn hooks:install` | 安装 pre-commit | 跑 `design:check` 与 `design:rules` |

## 5. 本地数据

### 迁移

`packages/db/migrations/*.sql` 由 `wrangler d1 migrations apply meark --local` 顺序执行；已应用的记录在 D1 的 `d1_migrations` 表里，不要手改。

### 种子

`apps/admin/scripts/seed-local.ts`：

- 通过 `http://127.0.0.1:8787` 调后台 API，需要 Worker 在跑，并用 `x-meark-dev-email` 模拟管理员。
- 文章读取 `../meark-wiki/src/content/knowledge/**` 的 frontmatter + Markdown；按 `slug` 判断新增 / 更新。
- 历史积木读取 `../meark-blocks/effects/*/meta.json` 与 `prompt.md`；按 `(site='design', slug)` upsert。v0.2 起只作历史数据导入，不再驱动线上设计站。
- 设置写入三站默认键；只写 `site_name`、`tagline`、`description`、`contact_email`、`footer_note`。
- 幂等：重复跑不会产生重复行；不会删除源目录里已移除的条目（需要手动删）。

### 媒体

- 本地 KV 也在 `.wrangler/state`，重启不丢；清库会一起清。
- `/media/<key>` 由 Worker 直出；前端代理只代理 `/media/`（带斜杠），避免误伤 SPA 路由 `/media`。

### 公开 API 与实验场

- `apps/api` 的 `dev` 脚本固定 `--persist-to ../admin/.wrangler/state`，复用后台已迁移 / 已种子的本地 D1；先跑 `yarn db:migrate:local`，否则 `/v1/posts` 会报表不存在。
- 如果要给 API 单独一份数据，改 `apps/api` 的 `dev` 参数或在命令行手动加 `--persist-to`；不要在两个 state 目录之间来回切而以为数据会自动同步。
- `apps/lab` 不绑 D1，`yarn dev:lab` 只起 Astro；占位页没有数据依赖。
- 公开 API 的本地 smoke：`curl http://127.0.0.1:8791/v1/health`、`/v1/posts?limit=2`、`/v1/posts/<slug>`、`/v1/categories`、`/v1/profile/web`；`POST /v1/posts` 应 405。

## 6. 质量闸门做什么

### `design:check`（V-01–V-10，30 项）

| 检查 | 内容 |
|---|---|
| V-01 | 四份 `site.contract.json` 存在、字段齐全、枚举值合法 |
| V-02 | 值域：强调色数量、字体、圆角、密度、页头项数、SEO 字段 |
| V-03 | 字面量 ratchet：新增 hex / px / 字体家族 / 时长会红，已有基线只能减 |
| V-04 | 组件尺寸：按钮高度 28/36/44、输入框、卡片、表格行 |
| V-05 | 对比度：正文 / 次级 / 弱化 / 强调在亮暗两套都 ≥ 4.5:1；五个底色校验 |
| V-06 | SEO：title / description 长度、canonical、OG（线上模式才查） |
| V-07 | 例外额度 ≤3、≤90 天、必须写理由与复查日 |
| V-08 | 组件前缀：`mk-` 共享、`wb-` / `wk-` / `bl-` / `ad-` 各站专属，禁止串用 |
| V-09 | 性能记账：`perfBudget` 的 target / measured 分离，measured 必须有样本与日期 |
| V-10 | 旧资产退役：`public/effects` / `public/images/preview` 不存在，源码不引用，Worker 把 `/effects/*` 与 `/images/preview/*` 301 到 `/components` |

`--update-baseline` 会重写字面量基线；只在确认“新增值符合令牌”时用，不要用它掩盖违规。

> 覆盖范围仍是 `web / wiki / design / admin` 四份合同；`lab` 与 API 状态页尚未纳入 V-01–V-10，也没有视觉基线。

### `design:rules`（7 条规则）

| 规则 | 检查 |
|---|---|
| R-01 | 每站 `apps/<site>/src` 的 `font-size` 去重 ≤4；design 设计语言站例外，字号不设上限但必须 token 化；共享组件单独统计 |
| R-02 | `margin` / `padding` / `gap` 的 px/rem 值必须是 4 的倍数 |
| R-03 | 站点 CSS 不允许装饰性渐变；骨架屏 shimmer 例外 |
| R-04 | 源码不允许 emoji 图标 |
| R-05 | 图标只用 Lucide（`lucide-react` / `@lucide/astro`）；design 设计语言站使用自有 SVG 图标库例外 |
| R-06 | JSX/模板里不允许 `|| 数字` / `?? 数字` 的假数据兜底 |
| R-07 | 站点 UI 不允许引用已退役的 `--mk-accent-2` / `--mk-glow*` |

存量债务在 `docs/design-rules-baseline.json`，新增违规阻断；修复后 `yarn design:rules:update` 收紧。design 只扫描 `apps/design/src/v1`；R-01 按“字号不设上限但必须 token 化”、R-05 按“自有 SVG 图标库”执行，v0.6.2 已删除旧版源码与对应基线项。

### `visual:check`

- 用 Chromium 截 4 站 × 1440/375 × 暗/亮 = 16 张，和 `docs/visual-baseline/` 比对。
- 差异超过 0.02% 判红，输出 `.visual-diff/*.png` 热力图。
- 动态内容（时间、随机）应在截图前固定；首屏有意的改动在部署后用 `visual:update` 重建线上基线并复测，基线与代码分开提交。未部署的本地界面不要用 `visual:check` 验收。

### `design:ui:check` 与组件视觉基线

- `design:ui:check` 用 Playwright 在 1440 / 390 / 320 下检查首页未预载详情 chunk、客户端路由切换、Switch 白点几何、Dropdown 菜单对齐、Tooltip 边界、16 个组件页的溢出与点击区域，以及动效 token / 时长 / 属性 / 最终状态 / `prefers-reduced-motion`。
- 默认目标是 `http://127.0.0.1:5181`；发布后验证线上显式传 `DESIGN_URL=https://design.meark.cn`。
- `design:visual:components:check` 只截组件预览画布，共 54 张，做字节级比较。基线在 `docs/ui-baseline/components/`；更新后必须人工检查，不能自动接受当前版本。
- 两者都不替代审美评审：几何、边界、动效合同和像素回归可自动阻断，气质、层级、动效是否自然仍需人眼。
- `src/v1/V1App.tsx` 的首页保持 eager，其余页面用 `React.lazy` + 一层 `Suspense` 按路由加载；入口不应再出现组件详情、Colors 工作台等路由代码。

### `test:properties`

- `yarn test:properties` 用 fast-check 跑纯函数属性测试：TOC 脏数据、颜色解析/OKLCH 往返/对比度、预设导入导出、主题亮色推导、Wiki 导航激活态、slug/整数参数、SQL 单引号转义。
- 默认随机 300–500 轮；失败时 fast-check 会给出最小反例和可复现种子。新增纯函数不变量时先加属性测试，再接 UI。
- 属性测试不替代浏览器合同：布局、裁切、动效和主题仍需 `design:ui:check` / 组件视觉基线。

### pre-commit

`yarn hooks:install` 写入 `.git/hooks/pre-commit`，提交前跑 `design:check` 与 `design:rules`；失败会阻止提交。紧急绕过用 `git commit --no-verify`，但 CI 仍会查。

### CI

`.github/workflows/ci.yml`：push / PR 时 `yarn install --frozen-lockfile` → `typecheck:all` → `design:check` → `design:rules` → `check-cycles` → `test:all`。CI 不跑视觉回归（需要浏览器、预览服务和固定渲染环境）；`design:qa` 是发布前本地门禁。

## 7. 常见问题

**登录卡一直不消失**
本地确认 `dev:admin-api` 在跑、`.dev.vars` 有 `ALLOW_DEV_AUTH=1`；浏览器 Application 里删 `mk_session` 后重试。线上检查 `SESSION_SECRET` 是否设置。

**`/api` 404 或代理到 HTML**
Vite 代理只匹配 `/api`；确认访问的是 5174 而不是 8787 的静态服务。Worker 端 `run_worker_first` 必须包含 `/api/*`。

**`/media` 页面打不开**
代理规则是 `"/media/"`（带斜杠），SPA 路由 `/media` 不应被代理。若改了代理，注意这条。

**D1 表不存在 / 空数据**
本地跑 `yarn db:migrate:local`；线上跑 `yarn db:migrate:remote`。web / wiki / design / admin / api 五个 `wrangler.toml` 的 `database_id` 必须一致；lab 没有 D1 绑定。

**种子报 401 / 403**
种子走 8787，必须带 `x-meark-dev-email`；确认 `ALLOW_DEV_AUTH=1`。写请求还要 `x-meark-request: admin`（脚本已带）。

**端口占用**
`lsof -i :5174` 找到进程；Astro 用 `-- --port 4323` 换端口。不要同时开两个 Astro 默认端口。

**构建时 `nodejs_compat` 报错**
确认 `compatibility_date = "2026-11-01"` 与 `compatibility_flags = ["nodejs_compat"]` 没被改动；Node 版本 ≥22。

**视觉检查大量红**
先看 `docs/.visual-diff/` 热力图；字体没加载、暗色模式没切换、线上内容变化都会造成整片差异。确认原因后再决定改代码还是更新基线。

## 8. 加页面 / 加端

### Astro 站加页面

1. 在 `apps/<site>/src/pages/` 建 `.astro`，复用 `Base.astro`。
2. 数据从 `import { env } from "cloudflare:workers"` 的 `env.DB` 走 `packages/db` 查询；不要在页面里写 SQL，也不要恢复已移除的 `Astro.locals.runtime`。
3. 设置 `cache-control`（公开页 300 秒）；`Astro.response.status` 默认 200，404 用 `rewrite("/404")`。
4. 新组件前缀用站点前缀（`wb-` / `wk-`）；尺寸与颜色只用令牌。
5. 更新对应站点文档与 `site.contract.json` 的 `pages` / `headerNavItems`。

### React 端加页面

1. 路由加在 `App.tsx` / `main.tsx`；页面放 `src/pages/`。
2. 数据走 `src/lib/api.ts`，不要组件内直接 fetch。
3. 列表页复用 `Table` / `Empty` / `Skeleton`；表单复用 `Field` / `Input` / `Select`。
4. 写操作加确认（`confirmAction`）与 toast；失败文案给下一步。
5. 更新 [admin.md](admin.md) 或 [blocks.md](blocks.md) 的路由表。

## 9. 文档维护

- 改命令、端口、表、接口、视觉规则时，同步改对应文档与 [docs/README](README.md) 的“最后核对”。
- 新增文档先在索引登记状态（现状 / 规范 / 历史），再写正文。
- 不把计划写成现状；未上线内容进“未开始 / 已知限制”。
