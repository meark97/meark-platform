# 变更记录

格式参考 [Keep a Changelog](https://keepachangelog.com/zh-CN/1.1.0/)。产品作用域使用 semver tag（如 `meark-design-v0.2.0`）；未打 tag 的站点继续用发布日期作为版本标识。

## 2026-12-11 — MeArk Design v0.6.3（旧特效资产退役）

删除 v1 从不引用的旧版特效 demo、旧预览图与 legacy 色彩令牌，把旧 `/effects/*` 与 `/images/preview/*` 统一 301 到 `/components`。当前页面、组件、路由协议与视觉不变；这轮减少的是静态资产、旧 URL 与维护面。

### Changed

- 删除 `apps/design/public/effects/` 的 20 个 demo 与 `shared/base.css`，共 21 个文件、8,268 行。
- 删除 20 张 design 旧预览图与 21 张 web 旧积木截图；当前 `work-blocks-current.jpg` 保留。
- 删除 `--mk-accent-2*` 与 `--mk-glow*` 共 15 条 legacy token 声明；品牌色只保留 `--mk-accent`。
- V-10 从“画布双主题”改为“旧资产退役守卫”：检查源目录、源码引用、Worker 与 `run_worker_first`。
- design Worker 对 `/effects`、`/effects/*`、`/images/preview`、`/images/preview/*` 返回 301 `/components`；首次部署发现 SPA 回退会吞掉路径，已用 `run_worker_first` 修复并纳入守卫。
- web 旧积木截图随 `meark-web` 重新部署下线，`work-blocks-current.jpg` 仍可访问。

### Verified

- `yarn typecheck:all`、`yarn test:all`、`yarn guard:all`、`npx knip`、`yarn build:admin|web|wiki|design|api|lab` 全部通过。
- `yarn design:qa`：43 项规则红 0、30 项检查红 0、615 项 UI 合同通过、54 张组件视觉基线一致。
- 线上 `design.meark.cn`：615 项 UI 合同通过，`design:check:seo` 34 项红 0，`yarn smoke` 7 项 PASS。
- 旧 `/effects/*` 与 `/images/preview/*` 线上 301；web 旧截图线上 404。
- design 静态资产从 86 个降到 21 个；入口 JS 296.71 kB（gzip 93.98 kB），CSS 99.79 kB（gzip 14.89 kB）。

### Known limits

- `blocks` 表与后台 `/api/blocks` 兼容入口仍保留，本次只退役静态资产。
- 历史文档中的旧 demo 路径仍是历史记录，不代表线上可访问。
- 没有把“快 100 倍 / 删一半”作为验收承诺；详见 `docs/design-v0.6.3-legacy-assets.md`。

### Release

- 清理提交：`ae659d6`
- 路由修复：`04bcb13`
- design Worker：`08041b02-3363-4a93-a8ec-8b80b3d0dc84`
- web Worker：`f2f9effb-4df4-4198-9d95-3dcf677673fd`
- Tag：`meark-design-v0.6.3`，annotated

## 2026-12-11 — MeArk Design v0.6.2（安全删码 / 属性测试）

清理已证明不可达的旧版代码与未使用导出，不改变 v1 页面结构、路由协议和 API 契约；同时补上纯函数属性测试，并把分页参数的隐式边界不变量收紧。入口 bundle 296.70 kB（gzip 90.47 kB），减少的是仓库维护面，不是首屏传输量。

### Changed

- 删除 design 旧版 `App.tsx`、`components/*`、`lib/*`、`styles.css`、`types.ts`，以及 wiki `TagFilter.astro`、`packages/db/src/queries.ts` 兼容层；共 12 个文件、3,145 行。
- 清理 admin / api / design / web / wiki 的未使用导出、死 CSS 和 4 个未使用依赖；design 移除已无 CSS 入口的 Tailwind 插件，Tailwind 依赖归到 `packages/design`。
- 修复 `SelectDemo` 的站点字面量守卫失败：option 值改为 `wiki-site` / `web-home`，显示文本不变。
- `parseIntegerParam` 的 `fallback` 现在必须在 `[min,max]` 内，否则返回 `null`；现有调用方传值不变。
- 新增 `tests/properties/core.test.mjs` 与 `yarn test:properties`，12 条 fast-check 属性覆盖 TOC、颜色、预设、主题、Wiki 导航、slug/整数参数和 SQL 转义。

### Verified

- `yarn typecheck:all`、`yarn test:all`、`yarn guard:all`、`yarn build:*` 全部通过。
- `yarn design:qa`：43 项规则红 0、30 项检查红 0、615 项 UI 合同通过、54 张组件视觉基线一致。
- `npx knip --no-progress --reporter compact`：exit 0；`git diff --check`：exit 0。
- 线上 `design.meark.cn`：`/api/health` 返回 `{"ok":true}`；615 项 UI 合同全部通过，0 失败。
- 工作树 tracked diff：59 文件，+112 / −3,566，净 −3,454。

### Known limits

- `apps/design/public/effects/` 的 8,268 行旧 demo 仍保留；`/effects/*` 直链和 V-10 检查未退役。
- 没有把“快 100 倍 / 删一半”作为验收承诺；详见 `docs/design-v0.6.2-safe-deletion.md`。

### Release

- 代码提交：`84cb2a1`
- Worker：`c56789ac-f842-409e-81a9-e707a198bcb3`
- Tag：`meark-design-v0.6.2`，annotated

## 2026-12-07 — MeArk Design v0.6.1（路由级拆包）

把非首页页面从入口 bundle 中拆出去：首页只保留入口与统计信息，组件详情、Colors 工作台、Icons、Tokens、Components、Motion 与 404 按路由加载。入口 JS 从 504.40 kB 降到 296.73 kB，Vite 500 kB 警告消失；路由协议、页面结构、组件 API 与视觉 token 不变。

### Added

- `apps/design/src/v1/V1App.tsx`：`React.lazy` + 一层 `Suspense`，首页 eager，其余页面按路由加载；404 也改为懒加载。
- `apps/design/src/v1/components.css`：`.bl-route-loading` 静态加载态，`role="status"`、`aria-live="polite"`、60vh 最小高度，只用现有 token。
- `scripts/design-ui-check.mjs`：新增 5 项 × 3 档视口的路由拆包检查（首页不预载详情、客户端路由、加载残留、详情渲染、详情 chunk 按路由加载），UI 合同从 600 项扩到 615 项。
- `docs/design-v0.6.1-code-splitting.md`：拆包边界、实现、产物表、复刻步骤、验收与限制。

### Changed

- `apps/design/src/v1/V1App.tsx`：`ColorsCatalogPage`、`ColorsEditorPage`、`ComponentDetailPage`、`ComponentsPage`、`IconsPage`、`MotionPage`、`TokensPage`、`NotFoundPage` 改为动态 `import()`；`HomePage` 保持 eager。
- `apps/design/vite.config.ts` 未新增 `manualChunks`，也未设置 `chunkSizeWarningLimit`；拆包完全由路由动态入口驱动。
- 站点版本同步 `0.6.1`：`apps/design/package.json`、桌面 header、移动抽屉、DocsShell、Motion 页头、首页 footer；首页第一张卡改为「路由按需加载 / PERF / v0.6.1」。

### Verified

- `yarn build:design`：75 modules；入口 JS 296.73 kB（gzip 93.98 kB）；CSS 100.60 kB（gzip 15.03 kB）；无 500 kB chunk 警告；首页仅请求入口 JS。
- `yarn design:rules`：43 项红 0；`yarn design:check`：30 项红 0。
- `yarn design:ui:check`：615 项通过，0 失败；三档视口 console / pageerror 均为 0。
- `yarn design:visual:components:check`：54 张组件基线一致；`yarn visual:check`：16 张全页基线一致。
- `yarn design:check:seo`：34 项红 0；`yarn smoke`：7 项 PASS。
- 延迟 `ColorsCatalogPage` chunk 900 ms：加载态可见，chunk 返回后从 DOM 移除，页面正常渲染；1440 / 390 / 320 无页面横向溢出。
- 线上 `design.meark.cn`：615 项 UI 合同通过；54 张组件基线一致；`design:check:seo` 34 项红 0；`yarn smoke` 7 项 PASS；首页仅请求入口 JS，直接打开全部懒加载路由无 pageerror。

### Known limits

- 没有路由 prefetch；慢网会看到短暂加载条。
- 动态 chunk 加载失败没有 error boundary / 重试按钮；网络中断或部署切换时可能白屏。
- 全部 chunk 原始大小合计约 510.20 kB，比 v0.6.0 单 chunk 多约 5.80 kB；优化目标是首屏，不是总字节数。
- 组件元数据 `data/components` 仍在入口，用于渲染前判断详情 slug 是否合法；Demo 与代码片段在详情 chunk。

### Release

- 功能提交：`0510777`
- Worker：`23049afd-df99-4d90-8124-f2be53228a91`
- 上一可回滚：`86e24fa4-7720-4cd0-a4ee-41e38039857e`（v0.6.0）
- Tag：`meark-design-v0.6.1`，annotated

## 2026-12-07 — MeArk Design v0.6.0（Components v0.3）

把组件库从 12 个扩到 16 个，新增 Badge、Avatar、Alert、Progress，补上数据展示与反馈层的常用原语。版本升到 `0.6.0`，首页更新卡改为 Components v0.3；同时修复窄屏组件 API 表的断字与横向裁切。

### Added

- `apps/design/content/components.json`：新增 `badge`、`avatar`、`alert`、`progress`，`since: "0.6.0"`；组件统计变为 16 个组件、6 个分类、53 个状态、40 个唯一依赖 token。
- `apps/design/src/v1/components/showcase/`：四个组件的实时预览；Badge 的 dot-only 使用 `role="img"` 与 `aria-label`，Avatar 图片失败回退首字母，Alert 关闭后焦点回到恢复按钮，Progress 用原生 `<progress>` 并在完成时用 `role="status"` 文本播报。
- `apps/design/src/v1/components.css`：Badge / Avatar / Alert / Progress 样式；Alert 使用 2px 语义色左边框且无静止阴影，Progress 不对宽度做过渡。
- `apps/design/src/v1/data/component-code.ts`：四组 React + CSS 可复制代码。
- `apps/design/public/avatar-demo.svg`：头像示例图片，避免 demo 源码出现色值字面量。
- `scripts/design-ui-check.mjs`：新增 Badge、Alert、Progress 的交互与无障碍断言；`yarn design:ui:check` 从 444 项扩到 600 项。
- `docs/ui-baseline/components/`：从 42 张扩到 54 张，覆盖 16 个组件 × 3 档视口，Dropdown / Tooltip 各加打开态。
- `docs/design-v0.6-components.md`：范围、组件合同、文件地图、验收与复刻步骤。

### Changed

- `scripts/design-content.mjs`：允许分类加入 `Data Display`。
- 图标 `alert` 改名为 `warning-triangle`，解决与组件 slug 的全局名称冲突；图标总数仍为 42。
- 组件详情页 API 表在 30rem 以下改为按行堆叠，表头视觉隐藏但保留读屏语义；属性 / 类型 / 默认三列禁止单词中间断行。
- 站点版本同步 `0.6.0`：`apps/design/package.json`、桌面 header、移动抽屉、DocsShell、Motion 页头、首页 footer；首页第一张卡改为 Components v0.3。

### Verified

- `yarn typecheck` 通过；`yarn design:content:check`：78 个颜色 token、42 个图标、16 个组件。
- `yarn build:design`：74 modules；CSS 100.27 kB（gzip 14.96 kB）；JS 504.40 kB（gzip 140.55 kB）；仍有 500 kB chunk 警告。
- `yarn design:qa`：43 项规则 + 30 项设计检查 + 600 项 UI 合同 + 54 张组件基线全部通过。
- 线上 `design.meark.cn`：600 项 UI 合同通过；54 张组件基线一致；1440 / 390 / 320 无 console / pageerror 与页面横向溢出。
- `yarn smoke`：7 项 PASS；`yarn design:check:seo`：34 项红 0；`yarn visual:check`：16 张通过（design 4 张按 v0.6 首页更新重写）。

### Known limits

- JS 单 chunk 504.40 kB，超过 Vite 500 kB 警告线，本版未做代码分割。
- Progress 主要覆盖 WebKit 外观，其余浏览器回退原生进度条。
- Alert 不提供堆叠、自动超时或全局通知队列；Avatar 不提供上传与裁剪。

### Release

- 功能提交：`471e5d2`；窄屏修正：`b7234ae`。
- Worker：`86e24fa4-7720-4cd0-a4ee-41e38039857e`；上一可回滚 `2282123a-2fd3-4fc8-915e-82688f77203f`（v0.5.2）。
- Tag：`meark-design-v0.6.0`，annotated。

## 2026-12-07 — MeArk Design v0.5.2（UI 门禁 / Tooltip 修复）

补上能自动检查 UI 事实的验收层：组件几何、动效合同、全组件页面审计与组件级视觉基线；同时修复门禁在 390 / 320 宽度抓到的 Tooltip 裁切。站点版本升到 `0.5.2`，滚动更新卡仍保留 Components v0.5.0。

### Added

- `scripts/design-ui-check.mjs`：三档视口检查 Switch 白点几何、Dropdown 菜单对齐与边界、Tooltip 气泡边界、12 个组件页画布/控件溢出，以及动效 token、时长、属性、最终状态和 reduced-motion。
- `scripts/design-component-visual.mjs` 与 `docs/ui-baseline/components/`：42 张组件级基线（12 个组件默认态 × 3 档视口，Dropdown / Tooltip 各加打开态），只截预览画布并做字节级比较。
- `package.json`：新增 `design:ui:check`、`design:visual:components:check`、`design:visual:components:update`、`design:qa`。

### Fixed

- Tooltip 在 `<=30rem` 下不再以触发器为中心溢出视口：demo 行成为气泡的包含块，气泡在整行内居中并允许换行；390 / 320 两个气泡均完整落在视口内。

### Validation

- `yarn design:ui:check`：444 项通过，0 失败；三档视口 console / pageerror 均为 0。
- `yarn design:visual:components:check`：42 张基线全部一致。
- `yarn design:rules`：43 项红 0；`build:design`：70 modules，CSS 94.94 kB（gzip 14.23 kB），JS 478.96 kB（gzip 133.93 kB）。
- 动效合同全部通过：Switch 120ms transform、Motion token、顺序 400ms + 60ms stagger、反馈 0.97、对话框 200ms opacity/transform、reduced-motion 最终状态。

### Release

- 部署 Worker `meark-design`，版本 `2282123a-2fd3-4fc8-915e-82688f77203f`；上一可回滚 `b8f80fff-a762-4a28-9cdf-10a02cdbacaa`。
- 本地 `design:qa`：444 项 UI 合同通过；42 张组件基线一致。
- 线上 `design:ui:check` 444 项通过；组件视觉 42 张一致；`smoke` 7 项 PASS；`design:check:seo` 34 项红 0；全页 `visual:check` 16 张通过（design 1440 27px，低于阈值）。
- 创建并推送 annotated tag `meark-design-v0.5.2`。

## 2026-12-07 — MeArk Design v0.5.1（Switch / Dropdown 修复）

修复 v0.5.0 上线后发现的两个视觉问题：Switch 开启态白点边距不对称、Dropdown 菜单未附着在触发器下方。只改组件样式与版本号，不新增组件、不改 Worker / D1、不改交互合同。

已部署 `design.meark.cn`，Worker 版本 `b8f80fff-a762-4a28-9cdf-10a02cdbacaa`；上一可回滚版本为 v0.5.0 的 `f1d01154-efa9-4e31-8f8e-85e8096d8788`。

### Fixed

- Switch 轨道改用 `border: 0` + `box-shadow: inset 0 0 0 1px`，避免 1px 边框压缩 padding box；白点改为 `top: 50%` + `translateY(-50%)`，水平位移用 `--ui-switch-travel: calc(2.5rem - 1rem - var(--mk-space-2))`。修复前开启态为 left 19 / right 2 / top 5 / bottom 2；修复后三档视口均为 left 17 / right 4 / top 3.5 / bottom 3.5。
- Dropdown 根节点增加 `width: fit-content`，不再被 `.ui-demo-stack` 的 grid 拉伸；菜单从右对齐改为 `inset-inline-start: 0`，菜单左边缘与触发器左边缘对齐。
- Dropdown 最小宽度从 `13rem` 提到 `16rem`，避免动作说明换行导致菜单高度增至 244px、越过画布底部。
- `component-code.ts` 同步上述可复制 CSS，避免页面示例与实际代码不一致。

### Validation

- 1440 / 390 / 320：Switch 开启态 right 4px、关闭态 left 4px、上下 3.5px；Dropdown 菜单 x 与触发器 x 差 0，1440 底部余量 9.8px，390 / 320 余量 51.8px。
- Switch true → false → true；Dropdown 首项聚焦、ArrowDown / End / Esc / Tab / 外点关闭、复制链接动作文案全部通过；横向溢出 0；console / page error 0。
- `typecheck`、`design:rules`、`design:check`、`build:design` 通过；构建 70 modules，CSS 94.67 kB，JS 478.96 kB。

### Release

- 部署 Worker `meark-design`，版本 `b8f80fff-a762-4a28-9cdf-10a02cdbacaa`；上一可回滚 `f1d01154-efa9-4e31-8f8e-85e8096d8788`。
- `yarn smoke` 7 项通过；`yarn design:check:seo` 34 项红 0；`yarn visual:check` 16 张通过（design 1440 仅 38px 差异，低于阈值，不重写基线）。
- 线上复验三档视口几何与交互；console / page error 0。
- 创建并推送 annotated tag `meark-design-v0.5.1`。

## 2026-12-07 — MeArk Design v0.5.0（Components v0.2）

把 Components 从 8 个扩到 12 个，新增 Switch、Slider、Dropdown、Pagination。四个组件都有真实 React 预览、可复制代码、API、无障碍与键盘说明；只补组件层，不新增依赖、不改 Worker / D1、不拆独立站点。

已部署 `design.meark.cn`，Worker 版本 `f1d01154-efa9-4e31-8f8e-85e8096d8788`；上一可回滚版本为 v0.4.0 的 `bd85ee38-f4b1-4edf-98f1-c8bb4f719127`。

### Added

- `apps/design/content/components.json`：新增 `switch`、`slider`、`dropdown`、`pagination` 四个条目，`since: "0.5.0"`；按 Forms / Overlays / Navigation 分类插入，不用末尾凑数。
- `showcase/SwitchDemo.tsx`：原生 checkbox + `role="switch"`、受控状态、整行点击、键盘 Space、禁用态与状态文案。
- `showcase/SliderDemo.tsx`：原生 range + `<output>`、min/max/step、`aria-valuetext`、禁用态；主滑块 16 → 20 的键盘步进已验证。
- `showcase/DropdownDemo.tsx`：动作菜单，`aria-haspopup="menu"` / `role="menu"` / `role="menuitem"`，方向键、Home / End、Esc 回焦、点击外部关闭、动作结果文案。
- `showcase/PaginationDemo.tsx`：8 页窗口算法、省略号、`aria-current="page"`、首尾禁用、上一页 / 下一页可访问名称。
- `.ui-switch*`、`.ui-slider*`、`.ui-dropdown*`、`.ui-pagination*` 原语；全部使用 `--mk-*` / `--bl-text-*` 与 4px 网格。
- `component-code.ts` 四组 React + CSS 可复制代码。
- `docs/design-v0.5-scope.md`（C-01–C-22）与 `docs/design-v0.5-implementation.md`（文件地图、状态机、复刻步骤、本地验收）。

### Changed

- 组件统计从 8 个 / 25 个状态 / 25 个唯一 token 变为 12 个 / 38 个状态 / 30 个唯一 token；分类仍为 5 类。
- `ComponentsPage.tsx` 增加四个图标映射：Switch → `dot`、Slider → `sliders`、Dropdown → `menu`、Pagination → `chevron-right`。
- `SearchDialog.tsx` 的 Components 页面 meta 改为 `COMPONENT_COUNTS.total`，不再写死 8；关键词覆盖四个新组件。
- 版本与入口同步 v0.5.0：`package.json`、桌面 header、移动抽屉、`DocsShell`、Motion 页头、首页 footer。
- 首页第一张更新卡改为 Components v0.2，指向 `/components`。
- Dropdown 预览画布从 `overflow: auto` 改为 `overflow: visible` + 顶部对齐；`<=30rem` 增加 `min-height: 22rem`，避免菜单被裁切或压住状态 chips。

### Validation

- `typecheck` 通过；`design:content:check` 通过：78 个颜色 token、42 个图标、12 个组件。
- `design:rules` 43 项红 0；`design:check` 30 项红 0（design V-03 字面量 3 处仍在基线内）。
- `build:design` 70 modules；CSS 94.54 kB；JS 478.79 kB。
- Playwright：Switch true → false → true；Slider 16 → 20（output / aria 均 20px）；Dropdown 3 项、首项聚焦、ArrowDown / End、Esc 回焦、动作文案、外点关闭；Pagination 3 → 4 → 8（下一页禁用）→ 7 → 1（上一页禁用）；搜索 switch 第一项正确。
- 四个详情页与总览在 1920 / 1440 / 1024 / 768 / 390 / 320 横向溢出 0；console / page error 0；Dropdown 菜单在 1440 / 390 / 320 完整落在画布内。

### Release

- 部署 Worker `meark-design`，版本 `f1d01154-efa9-4e31-8f8e-85e8096d8788`；上一可回滚 `bd85ee38-f4b1-4edf-98f1-c8bb4f719127`。
- `yarn smoke` 7 项通过；`yarn design:check:seo` 34 项红 0；`yarn visual:check` 16 张 0.00%；只刷新 design 首页 4 张基线。
- 线上四个详情页交互复验通过；总览 12 卡；1920–320 无横向溢出。
- 创建并推送 annotated tag `meark-design-v0.5.0`。

### Docs

- 新增 `docs/design-v0.5-scope.md` 与 `docs/design-v0.5-implementation.md`。
- 同步 `README.md`、`AI_CONTEXT.md`、`docs/README.md`；v0.4.0 发布记录保留为历史。

## 2026-12-07 — MeArk Design v0.4.0（Motion v0.1）

把 `/motion` 从占位页换成完整动效文档页：沿用三档时长与一条缓动曲线，补上反馈、进入 / 退出、顺序出现三个真实场景，并把系统 `prefers-reduced-motion` 与页面内开关接到同一个最终状态。不新增组件、不改后端、不拆独立站点。

已部署 `design.meark.cn`，Worker 版本 `bd85ee38-f4b1-4edf-98f1-c8bb4f719127`；上一可回滚版本为 v0.3.1 的 `54f298ac-d88a-4fa8-b837-ddef65decd48`。

### Added

- `apps/design/src/v1/data/motion.ts`：`MOTION_DURATIONS`（120 / 200 / 400ms）、`MOTION_EASE`（`cubic-bezier(0.22, 1, 0.36, 1)`）、`MOTION_PATTERNS`（feedback / overlay / sequence）、`MOTION_RULES`、`MOTION_CODE` 与计数；数组使用 `as const satisfies readonly ...`，在 `noUncheckedIndexedAccess` 下保持索引确定。
- `apps/design/src/v1/pages/MotionPage.tsx`：页头 token 摘要、节奏实验、反馈按钮、原生 `<dialog>` 进出、四行顺序出现、落地规则、代码 tabs 与复制 Toast；`useSystemReducedMotion` 读取并监听系统偏好，`manualReduced` 与系统偏好取 OR。
- `apps/design/src/v1/motion.css`：约 650 行页面样式；节奏轨道、场景卡、dialog `@starting-style` / `transition-behavior: allow-discrete` / `::backdrop` / `overlay`、60ms 顺序间隔与 reduced-motion 最终态；断点 75 / 62 / 44rem。
- 对话框焦点陷阱：Tab 在关闭 / 取消 / 确认三个按钮间循环，Shift+Tab 反向；Esc、遮罩、关闭按钮统一走 `closeDialog`，焦点回到“打开面板”。

### Changed

- `apps/design/src/v1/V1App.tsx`：`/motion` 从 `PlaceholderPage` 切到 `MotionPage`。
- `apps/design/src/v1/pages/PlaceholderPage.tsx`：删除 Motion 占位，只保留 `NotFoundPage`。
- `apps/design/src/main.tsx`：在 `components.css` 后导入 `motion.css`。
- 版本与入口同步 v0.4.0：`package.json`、桌面 header、移动抽屉、`DocsShell` 侧栏 meta、首页更新卡 / 资产行 / footer、搜索 Motion 描述。
- 首页第一张更新卡改为 Motion v0.1，资产行改为 `Motion 3 patterns`；Components 仍为 8 个。

### Validation

- `typecheck`、`build:design` 通过；66 modules，CSS 88.98 kB，JS 450.07 kB。
- `design:rules` 43 项红 0 黄 0；`design:check` 30 项红 0（design V-03 字面量 3 处仍在基线内）。
- 生产 preview 9 条路由 200；首页第一张卡进入 `/motion`、导航 active；搜索 motion 第一项 meta 正确并跳转。
- Playwright：400ms 档 `animation-duration: 0.4s`；顺序延迟 0.08 / 0.14 / 0.2 / 0.26s；dialog 打开后 `opacity=1`、`transform=none`、焦点关闭按钮；Tab 在 dialog 内循环；Esc / 遮罩关闭后焦点回触发按钮；系统 reduce 与页面开关均直接显示最终态；1440 / 1024 / 768 / 390 / 320 横向溢出 0；console / page error 0。
- 线上：9 条前端路由 200；smoke 7 项通过；`design:check:seo` 34 项红 0；视觉基线 16 张 0.00%。

### Docs

- 新增 `docs/design-v0.4-scope.md`（M-01–M-14）与 `docs/design-v0.4-implementation.md`（文件地图、状态机、dialog / 顺序动画 / reduced-motion、复刻与验收）。
- 同步 `README.md`、`AI_CONTEXT.md`、`docs/README.md`；v0.3.1 的发布记录保持为历史，不改写。
- 已创建并推送 annotated tag `meark-design-v0.4.0`。

## 2026-12-06 — MeArk Design v0.3.1（全站文档导航 + AntD 式导航 / 主题 / 首页）

参考 Ant Design 文档站，把设计站从“六个平铺页面 + 组件区局部侧栏”收成“顶部一级栏目 + 搜索 + 左侧文档导航”；同日第二轮把顶部导航改为右对齐、主题控制改为下拉菜单、首页改为 AntD 式结构；不新增组件，不改后端。

已部署 `design.meark.cn`，Worker 版本 `54f298ac-d88a-4fa8-b837-ddef65decd48`；上一可回滚版本为 v0.3.0 的 `fc4973b6-b6b3-4763-b530-0fc64291a7da`。

### Added

- `src/v1/components/DocsShell.tsx`：全站文档壳，`design` 与 `components` 两个 section；桌面侧栏、分组折叠、移动触发条、原生 `<dialog>` 抽屉、组件详情右栏装配。
- `src/v1/components/SearchDialog.tsx`：顶部搜索面板；索引 7 个页面与 8 个组件，支持点击、`/`、`Cmd/Ctrl + K`、上下键、Enter、Esc 与 hover 同步选中。
- `.bl-docs-*` 样式：两栏设计页、三栏组件详情、sticky 侧栏、折叠父组、浅强调色 active pill、移动抽屉。
- `.bl-header__search` 与 `.bl-search-dialog__*`：搜索触发按钮、`<kbd>/</kbd>`、原生 dialog 搜索面板与结果分组。
- `src/v1/components/ThemeToggle.tsx`：单按钮 + AntD 式主题下拉菜单；3 个 `menuitemradio`、选中圆点、主题编辑器、键盘 / 外部点击 / 路由关闭。
- `src/v1/pages/HomePage.tsx`：AntD 式居中 Hero、三张更新卡、`LIBRARIES` 资产行、主题区块与 footer；全部使用真实资产数据。
- `ComponentAside.tsx` 保持详情右栏；`ComponentsShell.tsx` 被 `DocsShell` 取代并删除。

### Changed

- 顶部一级导航从 6 项（总览 / Colors / Icons / Components / Motion / Tokens）收为 4 项（总览 / 设计 / 组件 / Motion）；`设计` 覆盖 Colors / Icons / Tokens / Colors 工作台，`组件` 覆盖组件总览与详情。
- 导航改为右对齐：品牌单独居左，搜索、一级导航、版本 / GitHub / 主题控制组成右侧簇；`.bl-header__search` 用 `margin-inline-start: auto` 吃掉中间空白，`.bl-nav` 不再自己靠右。1440 实测导航 `[1014, 213]`、动作 `[1244, 148]`，1920 导航 `[1494, 213]`、动作 `[1724, 148]`。
- 主题控制从三段式亮 / 暗 / 系统按钮改为单按钮下拉菜单：跟随系统 / 浅色主题 / 暗黑主题 + 主题编辑器；打开聚焦当前项，上下键循环，Home / End，Escape 回焦，Tab 关闭，点击外部关闭；header 与移动抽屉两份实例通过 `meark-design-theme-change` 与 `storage` 同步。
- 首页从“左对齐大标题 + token 侧条 + 四个库列表 + 三原则”改为 AntD 式：居中 Hero、3 张更新卡、LIBRARIES 资产行、主题区块、简洁 footer。内容对应真实版本与路由，不伪造 AntD 的赞助商、公告或统计。
- 首页主题色块直接读取当前主题的 `--mk-*`，不再读固定预设；暗色显示暗色 token，亮色显示亮色 token。
- Colors / Icons / Tokens 不再直接铺页面，全部进入 `DocsShell` 两栏布局；侧栏头部“设计 v0.3.1”，`全局样式` 组含 Colors / Icons / Tokens，`工具` 组含 Colors 工作台，组可折叠，当前页 `aria-current="page"`。
- 组件侧栏继续“总览 + 5 分类 + 8 组件”，分类改为可折叠的父组；当前项从旧版左侧 2px 线改为 `--mk-accent-soft` 背景 + `--mk-accent` 文字的 pill。
- 组件详情仍为三栏；`>75rem` 为 15rem / 1fr / 15rem，`62–75rem` 右栏下移，`<62rem` 左树收进抽屉。设计页在 `>75rem` 为 15rem / 1fr，`62–75rem` 侧栏 12.5rem。
- `/`、`/colors/editor`、`/motion` 不套 `DocsShell`，避免工作台与首页被文档侧栏挤压；搜索仍全局可用。
- 左侧栏最小/最大高度对齐视口，右边框延伸到视口底部；抽屉 `id` 与侧栏列表 `id` 通过 `idPrefix` 区分，避免重复 id。
- 页头与文档页仍不设页宽上限；`header` 与 `.bl-main` 满宽，只保留 `--mk-page-pad` 左右边距。首页例外：`.bl-home__inner` 用 `min(100%, 90rem)` 居中，14px 根字号下 1260px，复刻 AntD 首页栅格。
- 顶部版本号、移动导航版本号统一为 v0.3.1。

### Fixed

- 侧栏折叠列表的 `hidden` 被 `display: grid` 覆盖，补 `.bl-docs-nav__list[hidden] { display: none; }`，折叠后列表真正隐藏。
- 搜索框 `type="search"` 在 Chromium 下出现浏览器自带清除 X，补 `::-webkit-search-cancel-button { appearance: none }`，只保留自定义关闭按钮。
- 搜索结果按标题精确 / 前缀 / 包含 / meta / keywords 排序，输入 `dialog` 时 Dialog 组件排在 Components 页之前，不再被关键词命中抢到第一。
- 搜索与文档抽屉的 `id` / `aria-controls` 在桌面与抽屉两份 DOM 中重复，改为 `docs-sidebar-*` 与 `docs-drawer-nav-*` 前缀。
- 移动抽屉主题菜单原先继承右侧对齐，390px 下 `x=-123` 向左溢出；改为向下、左对齐后 `x=20, y=396, w=175, h=167`。
- 首页 Hero 副标题在 1440 断在“直 / 接拿走”，移动端断在“代 / 码”；改为两句 span，`<=44rem` 两句各占一行，字号 `--bl-text-lg`。
- 首页主题色块在亮色主题下仍显示暗色预设；改为 CSS 变量后亮色显示亮色 token。

### Validation

- `typecheck`、`build:design`（63 modules，CSS 77.26 kB，JS 437.79 kB）、`design:content:check`、`design:check`（30 项红 0）、`design:rules`（43 项红 0 黄 0）通过。
- Playwright：一级导航 active、设计侧栏 4 个链接与两组折叠、组件侧栏 8 个组件与 5 个分类、`aria-current`、搜索 `/` 与 `Cmd+K`、输入框聚焦、Button / Dialog 排序、Enter 跳转、点击结果、Esc 关闭、移动抽屉点击导航/Esc 焦点返回/遮罩关闭、1440 / 1024 / 390 无横向溢出、console / page error 0 均通过。
- 第二轮 Playwright：1440 / 1920 导航右对齐；主题菜单 4 项，当前项自动聚焦，ArrowDown 到浅色、Enter 切换、Escape 回焦、外部点击关闭、刷新保留；390 抽屉主题菜单 `x=20, y=396, w=175, h=167`，选择浅色后 header 图标同步；首页 1440 三卡同高、副标题单行，390 三卡单列、色块 4 列且末行居中；320–1920 横向溢出 0。
- 本地生产 preview：9 条路由 200；console / page error 0。
- 线上发布后 `yarn smoke` 7 项通过；`yarn design:check:seo` 34 项红 0；生产 Playwright 首页 200、3 张更新卡、4 项主题菜单、导航 `[1014,213]`、console / page error 0；`yarn visual:update` + `yarn visual:check` 16 张基线 0.00%。

### Docs

- 更新 `docs/design-v0.3-scope.md`（C-29–C-40 全站导航、搜索、右对齐、主题下拉与首页验收）、`docs/design-v0.3-implementation.md`（DocsShell、SearchDialog、ThemeToggle、首页、折叠组、断点、文件与验证）、`docs/design-v1-implementation.md`、`README.md`、`AI_CONTEXT.md`、`docs/README.md`、`docs/architecture.md`。
- 设计站对外版本为 v0.3.1；`design.meark.cn` 已部署，生产 smoke、SEO 检查与 16 张视觉基线均已通过。已创建 `meark-design-v0.3.1` tag。

## 2026-12-06 — MeArk Design v0.3.0（Components v0.1）

已部署 `design.meark.cn`，Worker 版本 `fc4973b6-b6b3-4763-b530-0fc64291a7da`。

### Added

- `apps/design/content/components.json`：8 个基础组件（Button、Input、Select、Checkbox / Radio、Dialog、Tabs、Toast、Tooltip）的完整内容源，含分类、状态、用法、反例、token、无障碍、键盘与 API。
- `/components` 目录页：关键词搜索、分类筛选、状态筛选、空结果与实时计数；`/components/:slug` 详情页模板：实时预览、Full / 390 切换、状态 chips、使用建议、API 表、React / CSS 代码、复制、无障碍、依赖 token、相关组件与上下篇。
- `src/v1/components.css`：8 个 `.ui-*` 组件原语与 `.bl-component-*` 文档页布局；`src/v1/components/showcase/*`：8 个真实交互预览。
- `src/v1/data/component-code.ts`：每个组件的 React 与 CSS 可复制代码；`src/v1/data/components.ts`：组件库、分类、计数与上下篇查询。
- `scripts/design-content.mjs`：组件 schema 校验、token 存在性校验、manifest `component` 条目与 catalog Components 表。

### Changed

- 设计站版本改为 `0.3.0`；首页 kicker 改为 `V0.3`，Components 从占位改为 8 个可用组件；移动端版本改为 `MeArk Design v0.3 · 2026`。
- Components 导航在目录与详情页保持 active；`PlaceholderPage` 只保留 Motion。
- 组件目录的搜索、分类与状态筛选在移动端改为单列；详情页预览、API 表、代码块在窄屏可横向滚动。

### Fixed

- 原生 `<dialog>` 被全局 `* { margin: 0 }` 打掉居中；`.ui-dialog` 与代码示例补 `margin: auto`，移动端对话框恢复居中。
- Dialog 预览按钮不再被 grid 拉满；Tabs 预览宽度限制为 `min(100%, 40rem)`；目录卡片底部箭头不再换行。
- 代码 tab 从缺少完整 tab 语义的 `role="tablist"` 改为 `role="group"` + `aria-pressed`；Tabs 预览保留完整 `tab` / `tabpanel` 语义与方向键漫游。
- Tooltip 增加 120ms 显示延迟并与代码示例一致；移除 Toast 区域多余的 `aria-live`，避免与 `role=status` / `role=alert` 重复播报。
- 清理新增的 `28px` / `36px` / `44px` 文案、`390px` 与 `1px` 隐藏输入尺寸、非 4px 间距，恢复 `design:check` 与 `design:rules` 全绿。

### Docs

- 新增 `docs/design-v0.3-scope.md` 与 `docs/design-v0.3-implementation.md`：范围、24 条验收、数据 schema、页面模板、八个组件行为、新增组件步骤、验证与发布回滚。
- 同步 `README.md`、`AI_CONTEXT.md`、`docs/README.md`、`docs/design-v1-acceptance.md`、`docs/design-v1-implementation.md` 与自动生成的 `apps/design/docs/generated-catalog.md`。

## 2026-12-06 — MeArk Design v0.2.0

### Added

- 设计语言站上线 `https://design.meark.cn`，新 Worker `meark-design`，不绑定 D1；`/api/health` 保留探活。
- 新增 `apps/design/wrangler.redirect.toml` 与 `worker/redirect.ts`：旧域名 `blocks.meark.cn` 页面与静态资源 301 到新域名同 path + query，`/api/*` 返回 410，非 GET/HEAD 405。
- `packages/db/migrations/0004_design_site_identity.sql`：重建 `blocks` 表，`site` 默认值与旧行改为 `design`；`settings` 的 `blocks` 行同步迁移。

### Changed

- `packages/sites` 的站点注册从 `blocks` 改为 `design`，`SITE_KEY.DESIGN` 取代 `SITE_KEY.BLOCKS`；admin 的设计资产路由、设置、概览、种子与测试同步。
- `apps/api` CORS 白名单与 `ALLOWED_ORIGINS` 用 `https://design.meark.cn` 替换 `https://blocks.meark.cn`。
- 设计站 canonical、OG、`site.contract.json`、冒烟脚本、视觉快照与守卫白名单同步到 design；OG 图重做为 `DESIGN.MEARK.CN` 品牌版。
- 移动导航版本、导出文案与占位页文案改为 `MeArk Design v0.2`，不再出现旧站名。

### Removed

- 公开 `GET https://blocks.meark.cn/api/blocks` 与 `GET https://design.meark.cn/api/blocks` 下线，统一 410；设计站不再是 D1 公开读出口。

### Docs

- 新增 `docs/design-v0.2-scope.md`、`docs/design-v0.2-implementation.md`，记录范围、验收、执行结果与回滚。
- 同步 `docs/deployment.md`、`docs/data-model.md`、`docs/api.md`、`docs/public-api.md`、`docs/architecture.md`、`docs/theme-boundary.md`、`docs/design-v1-implementation.md` 与 `docs/README.md`。

## [Unreleased]

### Changed

- Astro 站群从 5.18.2 升级到 7.4.14：`apps/web` / `apps/wiki` 同步升级 `@astrojs/cloudflare` 到 14.4.10、`@astrojs/rss` 到 4.0.20、`@astrojs/check` 到 0.9.12，`wrangler` 统一声明 `^4.168.0`，实际安装 4.170.0；根 `package.json` 增加 Node `>=22.23.4` engine。
- D1 访问迁移到 `import { env } from "cloudflare:workers"` 后读 `env.DB`，移除 `Astro.locals.runtime` / `platformProxy`；`wrangler.toml` 的 `main` 改为 `@astrojs/cloudflare/entrypoints/server`。
- Astro 配置显式保留 `compressHTML: true` 与 `imageService: "compile"`，避免升级后 HTML 空格压缩和图片服务默认值变化影响既有版式与绑定。
- 主站作品数据中的技术栈文案从 Astro 5 更新为 Astro 7（`profile_entries` 种子同步）。
- wiki 按参考 demo 做减法：首页去掉 eyebrow、序号目录、About 与页脚，只留居中 Hero、480/56 圆角搜索、最新笔记列表（最多 6 条）；文章页改用 `variant="doc"`，不再渲染全局 header/footer，三栏 280 / 680 / 240，左栏只留返回首页 + 分类文章索引，正文只留面包屑、40px 标题、单行日期/阅读时长与正文，去掉 lead、更新时间、pager、底部返回和移动 TOC；移动端用一行「← 首页 + 文章索引」折叠入口替代侧栏。
- wiki 文章 canonical 路由改为 `/posts/[slug]/`；旧 `/knowledge/[category]/[slug]/` 与单段 `/knowledge/<slug>/` 统一 301，RSS 链接同步新地址。
- 首页开屏时间轴对齐需求：书写结束停 500ms，2.6s 起飞 800ms，最后 200ms 交叉淡化，4.5s 清理；`sessionStorage["hasSeenSplash:v2"]` 负责会话内跳过；只在首次进入首页加载。
- `site.contract.json` 同步为 `themeMode:"dark"`、`entryMotion:"rise-400ms"`、三栏、无媒体主图；`SITE_NAME` 改为 `Meark Wiki`。
- 阅读页对照 demo 调整为全幅阅读室：左栏 `surface` + 发丝线，正文 680px 居中，标题上限 48px；首页 Hero 与搜索居中，文章断点 72rem；开屏保持仅首次进入首页加载，不提供主动重播。
- `docs/wiki.md` 按新路由、Token、三栏、开屏、响应式与验证结果重写。

### Added

- 新增 `apps/api`（`meark-api`，`api.meark.cn`）：公开只读 API，共享 D1，提供 `/v1/health`、`/v1/posts`、`/v1/posts/:slug`、`/v1/categories`、`/v1/profile/web`；任何写方法统一 405，CORS 白名单只允许 meark 子域与本地端口。
- 新增 `apps/lab`（`meark-lab`，`lab.meark.cn`）：Astro 7 + Cloudflare adapter 的实验场占位页；暂不绑 D1、不调用公开 API，`noindex, nofollow`。
- 根脚本新增 `dev:api`（公开 API 8791）、`dev:lab`（4324）、`build:api`、`build:lab`、`deploy:api`、`deploy:lab`；原 admin Worker 的 `dev:api` 更名为 `dev:admin-api`。
- 公开 API 只读契约、CORS、缓存与新增端点步骤写入 `docs/public-api.md`；`README`、`AI_CONTEXT`、`docs/architecture`、`docs/deployment`、`docs/development`、`docs/data-model`、`docs/README` 同步六端结构。
- 后台文章只服务 wiki：去掉站点筛选与正文编辑器，导入本地 Markdown / zip 成为唯一写入口；列表只保留预览、发布 / 下架、删除。
- 积木库改为本地源：删除后台 `/blocks` 页面与三态接口，以 `effects/<slug>/meta.json + prompt.md` 为唯一内容源，新增 `blocks:sync --local|--remote` 同步 D1。
- 文章覆盖导入按 `(site='wiki', slug)` upsert，保留文章 id 与原 `publishedAt`；分类可改。
- 正文开头与 frontmatter 标题重复的一级标题会在导入时移除；zip 内图片先上传媒体再把相对路径改写为 `/media/...`。
- wiki 新增 `NoteList.astro`（首页最新列表：整行链接、左标题 / 右日期 · 分类、最多 6 条）；`PostIndex.astro`（归档序号列表 / 空态）与 `CategoryNav.astro`（分类导航 / 当前分类高亮）继续只服务 `/knowledge`。
- wiki 重写 `PostRail.astro`：文章页左栏按分类分组的全量文章索引，去掉 ALL NOTES、数量与日期，当前文章只留 `--mk-surface-2` 底色与 `aria-current="page"`；桌面侧栏内部滚动，移动端复用进「文章索引」折叠面板，文章之间一键直达。
- 文章页新增正文尾部相邻文章 `← 更早一篇 / 更新一篇 →`，并恢复原生 `@view-transition` 200ms 纯淡入淡出跨页转场；`reduced-motion` 下不播放。
- wiki 首页新增首访开屏：手写 SVG 逐笔绘制 → FLIP 飞向导航栏 → 交叉淡化；刷新 / 站内跳转 / 减少动效直接跳过，组件脚本失败有 900ms 兜底。
- 导航栏品牌改为与开屏共用的手写 `BrandMark` SVG（84×24、2.5px 描边）+ 强调色 `WIKI`。
- 知识库分类可在后台新建与删除：`post_categories` 表（迁移 `0002`）+ `GET/POST /api/categories` + `DELETE /api/categories/:key`；导入页分类行提供中文名新建与删除，删除前校验分类下无文章。
- 分类支持新建、改名（显示名与 key，改 key 同步迁移文章）、删除，文章列表页新增「分类管理」弹窗；
- 文章预览页新增「编辑信息」，可改已有文章的标题与分类（正文仍只走本地导入）；内置三类（前端工程 / AI 工具 / 通用方法）由 `0002` 迁移写入分类表；wiki 与后台列表、预览、命令面板的分类显示名统一从 D1 读取。

### Fixed

- wiki 页头导航补当前项状态：`笔记` / `归档` 按路由写 `aria-current="page"`，白字 + 1px 强调色下划线；归档页去掉 76px 大标题、eyebrow 与说明段，统一为 40px 标题并收紧页顶留白。
- 修正 wiki 原生跨页转场整页上下晃动：移除 `root` 快照的 `translateY(-6px)` / `translateY(12px)`，改为 200ms 纯透明度交叉淡化。
- 开屏标记改为只在真正播放的首页写入，避免先打开文章页后回首页看不到开屏；开屏 key 升为 `hasSeenSplash:v2`，旧会话标记不会继续压制新版动画。
- 中文文件名 / 中文标题导入不再因 slug 校验失败；slug 自动转拼音，`index` / `draft` / `untitled` 等占位文件名回退到标题。
- 分类改为固定三选一下拉（前端工程 / AI 工具 / 通用方法），定义收敛到 `packages/db/src/taxonomy.ts`；中文分类名映射到固定 key，未知分类拼音化并提示。

### Removed

- `GET /api/blocks`、`PATCH /api/blocks/:id`、后台积木页面 / 导航 / 命令面板积木搜索。
- `POST /api/posts`、`PUT /api/posts/:id` 与 `PostEditor`；文章写入统一走 `POST /api/posts/import`。

### Docs

- 同步 `docs/admin.md`、`api.md`、`architecture.md`、`blocks.md`、`data-model.md`、`deployment.md` 的文章 / 积木事实与验证记录。

## 2026-12-01

### Added

- 文档体系重构：`README`、`CONTRIBUTING`、`SECURITY`、`CHANGELOG` 与 `docs/` 索引；新增数据模型、API、鉴权、部署、开发、后台、主站、知识库八篇文档。
- 新增 `AI_CONTEXT.md`：给外部 AI 的最小上下文包，含技术动机、边界、数据与 API 摘要、鉴权、视觉口径和工作规则。
- 根脚本 `typecheck:all` 与 `db:migrate:remote`，补齐四端类型检查与线上迁移入口。
- 公开三站阶段 4 交互：web 首屏 reveal、作品浮层、筛选空态、复制邮箱 Toast；wiki 标签筛选、阅读进度、TOC 高亮、代码复制；blocks 过滤过渡、图片骨架、空态图标、复制 Toast、组合输出淡入。
- blocks 页头补“跳到主内容”；三站统一 skip link、`:active`、reduced-motion，web / wiki 增加 `@view-transition` 页面过渡。

### Fixed

- 后台身份卡把 GitHub 会话显示成“Cloudflare Access”，现在区分 `github / access / dev`。
- 后台概览媒体统计脚注从“存于 R2 的对象”改为“KV / R2 里的对象”，与当前 KV 落地一致。
- 后台封面字段标签、媒体删除确认与积木库说明文案不再写死 R2 / 空格键，与实际行为一致。
- web 首页 `hero` 收窄为非空类型，`wb-run` 过滤改用 `HTMLElement`，`yarn typecheck:all` 恢复全绿。

### Docs

- 修正 README 的媒体上限（10 MB，不是 25 MB）、命令表、部署现状与已知限制。
- 修正架构文档的鉴权、缓存失效、`run_worker_first` 与迁移命令。
- 修正积木库文档：静态预览图、桌面 3 列网格、42rem 抽屉、56rem 组合面板、页头 3 项。
- 补阶段 4 记录：`docs/web.md` §10、`docs/wiki.md` §11、`docs/blocks.md` §12、`docs/audit-2026-11-22.md` §14.11；截图 14 张。

### Deployed

- admin `99ef093c`、web `ddaeae80`、wiki `0b9c430f`、blocks `55e65626`；四站首屏 200，admin `/api/health` 200，blocks API 20 条。
- 回滚基线：admin `840f29c2`、web `0bd59793`、wiki `95496b1b`、blocks `5ec61d79`。

## 2026-11-30

### Added

- 后台控制台整体重做：14.5rem 侧栏 + 面包屑顶栏；自绘 `Select`、`Switch`、`confirmAction`、`ToastHost`；表单页改为“分区导航 + 扁平表单”，去掉卡片套卡片。
- 视觉基线扩到 16 张（四站 × 1440/375 × 暗/亮），`visual:check` 阈值 0.02%。
- 线上性能实测写回四份 `site.contract.json` 的 `perfBudget.measured`。

### Changed

- 站群视觉统一：主站改为联系表结构；wiki 改为“纸”材质；blocks 改为玻璃台面；四站页脚与导航收口。
- 后台表格、按钮、状态点、危险确认、空态、加载态按控制台语言重写，不再套营销页配方。

### Fixed

- 后台 dev proxy 的 `"/media"` 前缀误伤 SPA 路由 `/media`，改为 `"/media/"`。
- 移动端设置页两栏未塌缩、表格操作列被切掉、toast 出现不可点的关闭图标等 18 项。

### Deployed

- web `0bd59793`、wiki `95496b1b`、blocks `5ec61d79`、admin `840f29c2`；四站首屏 200。

## 2026-11-27

### Added

- B 档视觉：一站点一材质（web 光晕 / wiki 纸 / blocks 玻璃 / admin 终端）、主站滚动叙事、`--mk-accent-2` 第二强调色。
- 自托管 Inter / JetBrains Mono 拉丁子集；web / wiki 静态资源加 `immutable` 缓存头。

### Changed

- 20 个积木 demo 全部跟随双主题；撤销 `bl-preview-frame` 例外，新增 V-10 校验。

## 2026-11-23

### Added

- blocks 的 20 个 demo 改为 `light-dark()` / `var()` 双主题；V-10 检查画布与 `--mk-accent-2` 逐主题一致。

## 2026-11-22

### Added

- monorepo 初始化：`apps/{admin,web,wiki,blocks}`、`packages/{design,db,content}`。
- D1 六表 + Drizzle schema + SQL 迁移；GitHub OAuth 会话与 KV 媒体兜底。
- 后台 MVP：文章 CRUD、分屏预览、媒体上传删除、资料整页编辑、站点设置、积木上下架、审计日志。
- 主站、知识库、积木库迁入本仓库并上线四个自定义域。
- 设计系统卡点：四份 `site.contract.json`、V-01–V-10、字面量基线、pre-commit、CI。
- 亮色主题跟随系统；视觉回归基线 8 张起步。

### Changed

- 后台鉴权从 Cloudflare Access 改为 GitHub OAuth（Access 免费版要求绑卡），Access 校验代码保留但未启用。
- 媒体存储从 R2 降级到 KV（R2 未开通），接口行为保持一致。

### Fixed

- `--mk-text-3` 提亮到满足 AA；页脚统一三段式；blocks 卡片圆角与半透明底回档。
