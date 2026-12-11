# v0.6.2 安全删码与不变量记录

日期：2026-12-11
状态：代码提交 `84cb2a1`，Worker `c56789ac-f842-409e-81a9-e707a198bcb3` 已部署，线上 615 项 UI 合同通过；随 `meark-design-v0.6.2` 发布提交归档。后续 v0.6.3 已执行第二批删码（`public/effects` 与旧预览图），见 [design-v0.6.3-legacy-assets](design-v0.6.3-legacy-assets.md)。

这一轮只做“删掉已被证明不可达的代码，不改变可观察行为”。`快 100 倍`、`删掉一半代码库`和`什么都不弄坏`不能同时按字面成立；本文把可执行的部分、被拒绝的部分和证据分开记录。

## 1. 删了什么

### 1.1 整文件删除（12 个，3,145 行）

| 文件 | 行数 | 不可达证据 |
|---|---:|---|
| `apps/design/src/App.tsx` | 473 | `main.tsx` 只挂载 `v1/V1App`；knip 报未使用 |
| `apps/design/src/components/BlockCard.tsx` | 81 | 只被旧 `App.tsx` 引用；knip 报未使用 |
| `apps/design/src/components/BlockDrawer.tsx` | 211 | 同上 |
| `apps/design/src/components/ComposerPanel.tsx` | 249 | 同上 |
| `apps/design/src/lib/adapters.ts` | 9 | 只被旧组件引用；knip 报未使用 |
| `apps/design/src/lib/composer.ts` | 69 | 同上 |
| `apps/design/src/lib/constants.ts` | 69 | 同上 |
| `apps/design/src/lib/previews.ts` | 27 | 同上 |
| `apps/design/src/styles.css` | 1,822 | 旧入口样式；当前入口只导入 `v1/styles.css` / `v1/components.css` / `v1/motion.css` |
| `apps/design/src/types.ts` | 43 | 只被旧 `App.tsx` / 旧 lib 引用；v1 使用 `v1/types.ts` |
| `apps/wiki/src/components/TagFilter.astro` | 79 | 全仓无 import，`wk-tagbar` / `data-wk-tag` 无其他引用 |
| `packages/db/src/queries.ts` | 13 | 兼容 re-export，不在 package exports，全仓无 import |

### 1.2 未使用导出与死 CSS（约 417 行）

- 删除 `apps/admin` 中未使用的 `FormRow`、`Panel`、`Sparkline` 导出外壳、`isEnabled`、`ApiError` 导出、`toLocalInput` / `fromLocalInput`、`noContent` / `clientIp`、`mediaUrl` 导出、兼容站点重导出的多余符号。
- 删除 design v1 中未使用的 `baseDraft`、`subgroupTokens`、`withLightness`、`colorDistance`、`tokenLightValue`、`iconFileName`、`duplicatePreset`、`resetPreset`、`buildPresetExportJson`；其余只在本模块使用的符号去掉 `export`，不删实现。
- 删除 admin 中已无引用的 `.ad-row` / `.ad-panel` CSS 块；`.ad-spark` / `.ad-bars` 仍被 `KpiCard` 内部使用，保留。
- 删除 4 个未使用依赖：`apps/admin:drizzle-orm`、`apps/design:lucide-react`、`apps/lab:@meark/sites`、`packages/content:rehype-slug`；同时移除 design 中已无 CSS 入口的 Tailwind Vite 插件与依赖。Tailwind 依赖移到真正使用 `tailwind.css` 的 `packages/design`。

### 1.3 未删除的候选

- `apps/design/public/effects/`：21 个文件、8,268 行、约 300K。v1 路由不引用，但 `/effects/<slug>/demo.html` 仍是可直接访问的旧 URL，`scripts/design-check.mjs` 的 V-10 仍在检查这 20 个 demo。删除它会退役旧 URL 并减少一项质量检查，不属于“不改变可观察行为”。
- `apps/wiki/src/lib/covers.ts`：knip 未报未使用文件（可能仍被间接引用），本轮不删。
- 其余 knip 未使用导出/类型已在 v0.6.2 清空；`knip.json` 只保留一条 CSS 依赖误报豁免：`apps/design` 通过 `@import "@meark/design/tokens.css"` 使用该包，knip 不跟踪 CSS 子路径。

## 2. 数字

| 指标 | 改前 | 改后 |
|---|---:|---:|
| 选定的 tracked 源码行（ts/tsx/js/mjs，apps/packages/scripts） | 21,634 | 20,244 |
| 选定的全仓文本行（ts/tsx/js/mjs/css/astro/json/md/sql） | 59,076 | 55,635 |
| 工作树 tracked diff（不含 3 个新增未跟踪文件） | — | 59 文件，+112 / −3,566，净 −3,454 |
| design 入口 JS | 296.73 kB（gzip 93.98） | 296.70 kB（gzip 90.47，实测） |
| admin 入口 JS | 408.02 kB（gzip 129.41） | 408.02 kB（gzip 129.41，不变） |

整文件删除的 3,145 行里，1,244 行是 TS/JS，1,822 行是 CSS，79 行是 Astro。入口 bundle 基本不变（原始 296.70 kB，−30 B），说明这些代码早已被 tree-shaking 排除；这轮减少的是仓库体积、认知负担和维护面，不是首屏传输量。

## 3. 验证

全部在当前工作树执行：

- `yarn typecheck:all`：exit 0。
- `yarn test:all`：exit 0；新增 `yarn test:properties` 12 条属性测试也包含在内。
- `yarn guard:all`：exit 0。基线原本因 `SelectDemo.tsx` 的 `"wiki"` / `"web"` 站点字面量失败；把 option 值改为 `wiki-site` / `web-home`，显示文本不变，守卫恢复全绿。
- `yarn build:admin` / `build:web` / `build:wiki` / `build:design` / `build:api` / `build:lab`：全部 exit 0。
- `yarn design:qa`：43 项设计规则红 0；30 项设计检查红 0；615 项 UI 合同通过；54 张组件视觉基线一致。
- 线上 `https://design.meark.cn`：`/api/health` 返回 `{"ok":true}`；615 项 UI 合同全部通过，0 失败；Worker 版本 `c56789ac-f842-409e-81a9-e707a198bcb3`。
- `npx knip --no-progress --reporter compact`：exit 0（仅 `knip.json` 中显式登记的 CSS 依赖误报）。
- `git diff --check`：exit 0。

## 4. 为什么“快 100 倍”不能按字面交付

线上基线（2026-12-11，Playwright，3 次无缓存采样）：

| 视口 | LCP 中位 | FCP 中位 | DCL 中位 | JS 传输 | long task |
|---|---:|---:|---:|---:|---:|
| 1440 | 2,912 ms | 2,912 ms | 3,873 ms | 96,156 B | 0 |
| 390 | 1,976 ms | 1,976 ms | 2,742 ms | 96,105 B | 0 |

100x 若指 LCP，1440 需要从 2,912 ms 降到约 29 ms。静态 SPA + CDN 的首屏包含 DNS、TLS、HTML、CSS、字体和 JS 请求；当前没有 long task，29 ms 已经接近单次网络往返的量级，删代码无法消除网络与渲染流水线。若指入口 JS，296.73 kB 要降到 2.97 kB，等于删掉现有 16 个组件文档页和大部分路由，直接违反“什么都别弄坏”。

可交付的替代目标是：把 LCP 压到预算内并稳定（当前 design 实测 943–1,458 ms，已在 2,500 ms 预算内），以及继续降低入口 JS 的传输与解析成本。不会把“100x”写成已完成。

## 5. 为什么“删一半”不能按字面交付

按 59,076 行口径，一半是 29,538 行。当前可证明不可达的整文件只有 3,145 行；加上未使用导出和死 CSS 约 417 行，仍不到 6%。要达到一半，必须删除 `public/effects`（8,268 行）以及仍在路由中的 v1 页面/组件，后者会直接改变功能。`public/effects` 单独删除也只到约 19%，且会退役 `/effects/*` 直链和 V-10。

因此本轮选择“安全删码”而不是“数字达成一半”。如果产品接受退役旧 `/effects/*`，下一批可再删 8,268 行并同步移除 V-10；仍不能承诺一半且零行为变化。

## 6. 属性测试与不变量

新增 `tests/properties/core.test.mjs`，用 fast-check 跑 12 条属性，`yarn test:properties` 可单独执行：

| 属性 | 覆盖的 bug 类别 |
|---|---|
| `parseToc` 对任意字符串不抛错，输出项 id/text 为字符串、level 为有限数 | D1 历史 TOC 脏数据、缺 level |
| 结构合法的 TOC 项按顺序、按原值保留 | TOC 解析丢失/错位 |
| `parseColor` 对任意字符串不抛错，通道在 0–255、alpha 在 0–1 | 颜色输入非法导致渲染崩溃 |
| 不透明 sRGB 经 OKLCH 往返通道完全一致 | 颜色编辑/亮色推导偏色 |
| 不透明对比度有限、在 1–21、且交换前景背景不变 | 对比度计算方向错误 |
| 默认预设导出后能被导入校验器原样读回 | 预设导出/导入字段丢失 |
| `parseImportedPreset` 对任意文本不抛错 | 导入恶意/损坏 JSON |
| `buildLightValues` 覆盖全部内置 token 且值可解析 | 亮色主题漏 token |
| Wiki 主导航最多一个 active，且 active 与路径匹配 | 路由段误匹配、多个 active |
| `parseSlug` 只返回规范 slug 且不超长 | slug 注入/边界 |
| `parseIntegerParam` 只返回范围内的整数 | 分页参数越界 |
| `sqlString` 只包裹并转义单引号 | SQL 字符串拼接注入 |

### 6.1 找到的反例并修复

属性测试第一次运行就抓到一个隐式不变量反例：

```
parseIntegerParam(null, 0, 10, 20) === 0
```

`fallback` 之前不做范围校验，调用方传错默认值时会把越界值带进下游。已修复为：只有 `fallback` 是 `[min,max]` 内的整数才返回，否则返回 `null`；`apps/api/test/params.test.mjs` 增加两条回归断言。现有调用方传的 `20 / 0` 都在各自范围内，行为不变。

### 6.2 未形式化的部分

浏览器布局、CSS 裁切、动效、React 副作用和 Cloudflare 运行时不适合用纯函数属性证明。这些继续由可执行合同覆盖：615 项 UI 合同、54 张组件视觉基线、43 项设计规则、30 项设计检查、16 张全页视觉基线。它们不是数学证明，但能在固定浏览器/视口下给出反例并阻断回归。

## 7. 发布

- 代码提交：`84cb2a1 refactor: 删除不可达代码并补属性测试`
- Worker：`meark-design` / `c56789ac-f842-409e-81a9-e707a198bcb3`
- 自定义域：`design.meark.cn`
- Tag：`meark-design-v0.6.2`（annotated）

## 8. 下一步

1. 确认是否接受退役 `/effects/*`；接受则做第二批删码（8,268 行 + V-10 迁移）。
2. 把历史 bug 清单继续映射到属性/浏览器合同；当前只覆盖纯函数与路由参数，Tooltip、Switch、Dropdown 仍靠 UI 合同。
3. 在明确新功能范围后进入项目开发；不要用“100x”作为验收承诺。
