# v0.6.3 旧特效资产退役

日期：2026-12-11
状态：已提交并部署；`design.meark.cn` 线上 615 项 UI 合同通过，旧路径 301 到 `/components`；web 旧积木截图同步下线。

## 1. 为什么删

v0.6.2 已删除旧版 React 源码，但 `apps/design/public/effects/` 仍是 20 个可直开的旧 demo，另有 41 张旧积木预览图散落在 design 与 web 的 `public` 目录。v1 路由从不引用它们，继续随静态资产发布只会留下旧 URL、死文件和仓库体积。

这轮的目标不是“删到一半”，而是把已确认无当前引用的旧资产退干净，并给旧 URL 一个明确出口。

## 2. 删除清单

| 类别 | 文件数 | 体积 | 说明 |
|---|---:|---:|---|
| `apps/design/public/effects/` | 21 | 约 300K | 20 个 `demo.html` + `shared/base.css`；共 8,268 行 |
| `apps/design/public/images/preview/block-01..20.jpg` | 20 | 约 496K | 旧 blocks 预览图，无 v1 引用 |
| `apps/web/public/images/sheet/block-01..20.jpg` + `work-blocks.jpg` | 21 | 约 572K | web 旧积木截图，当前作品卡使用 `work-blocks-current.jpg` |
| **资产合计** | **62** | **约 1.34 MiB** | |

另删除 15 条 legacy token 声明（`--mk-accent-2*` 3 条 × 3 个主题块，`--mk-glow*` 2 条 × 3 个主题块），`packages/design/src/tokens.css` 少 50 行。它们只服务旧画布，已无站点引用。

## 3. 旧 URL 怎么处理

`apps/design/worker/index.ts` 对以下路径返回 301：

- `/effects`
- `/effects/*`
- `/images/preview`
- `/images/preview/*`

目标统一为 `/components`，`cache-control: public, max-age=86400`。旧域名 `blocks.meark.cn` 仍先 301 到 design 同 path，再由 design Worker 转到 `/components`，因此旧书签不会落到 SPA 的 200 空壳。

第一次部署后发现：Cloudflare 静态资产的 SPA 回退会先于 Worker 处理 `/effects/*`，实际返回 200 HTML。修复方式是在 `apps/design/wrangler.toml` 的 `run_worker_first` 加入上述两条路径，并把“wrangler 配置必须包含这两条路由”写进 V-10 守卫，避免只改 Worker 代码却漏改路由。

web 的旧截图删除后重新部署 `meark-web`；线上 `block-01.jpg` / `work-blocks.jpg` 已返回 404，`work-blocks-current.jpg` 仍为 200。

## 4. V-10 的新含义

旧 V-10 校验 20 个 demo 的双主题画布；资产删除后，V-10 改为**退役守卫**：

1. `apps/design/public/effects` 与 `apps/design/public/images/preview` 不得重新出现；
2. `apps/design/src` 不得再出现 `/effects/` 引用；
3. Worker 必须处理两条旧路径；
4. `wrangler.toml` 的 `run_worker_first` 必须包含两条旧路径。

检查总数仍是 30 项，语义从“画布双主题”变成“旧资产不得回流”。

## 5. 验证

- `yarn typecheck:all`：exit 0。
- `yarn test:all`：exit 0；12 条属性测试全过。
- `yarn guard:all`：exit 0；`npx knip`：exit 0。
- `yarn build:admin` / `build:web` / `build:wiki` / `build:design` / `build:api` / `build:lab`：全部 exit 0。
- `yarn design:qa`：43 项规则红 0；30 项检查红 0（V-10 为新守卫）；615 项 UI 合同通过；54 张组件视觉基线一致。
- `DESIGN_URL=https://design.meark.cn yarn design:ui:check`：615 项通过，0 失败。
- `DESIGN_URL=https://design.meark.cn yarn design:check:seo`：34 项红 0。
- `yarn smoke`：7 项 PASS。
- 线上旧 `effects` / `images/preview` 路径：301 到 `/components`；`/api/health` 返回 `{"ok":true}`。
- 构建资产：Cloudflare 读取的 design 静态文件从 86 个降到 21 个；入口 JS 296.71 kB（gzip 93.98 kB），CSS 99.79 kB（gzip 14.89 kB）。

## 6. 发布

- 清理提交：`ae659d6 refactor(design): 退役旧特效资产与 legacy 令牌`
- 路由修复：`04bcb13 fix(design): 让旧资产路径先走 Worker 再重定向`
- design Worker：`08041b02-3363-4a93-a8ec-8b80b3d0dc84`
- web Worker：`f2f9effb-4df4-4198-9d95-3dcf677673fd`
- Tag：`meark-design-v0.6.3`（annotated）

## 7. 保留项

- `blocks` 表与历史导入接口仍保留；它们是数据兼容层，不是静态资产。
- `docs/blocks.md`、旧审计与 v0.6.2 报告中的旧路径只作为历史记录，不再代表线上。
- 没有把“快 100 倍 / 删一半”写成已完成；这轮交付的是 62 个旧资产文件与 8,457 行 tracked 删除，当前页面和组件行为不变。
