# MeArk Design v0.5 范围与验收（Components v0.2）

> 状态：v0.5.0 已发布（2026-12-07）；v0.5.1 修复已上线；v0.5.2 UI 门禁与 Tooltip 修复已上线 · Worker `2282123a-2fd3-4fc8-915e-82688f77203f`
>
> 本文定义 v0.5 做什么、不做什么、按什么标准验收。v0.5 只做 Components v0.2：Switch / Slider / Dropdown / Pagination，不新增依赖、不改后端、不拆分站点。实现细节与复刻步骤见 [design-v0.5-implementation](design-v0.5-implementation.md)。

## 1. 这一版解决什么

v0.3 的 8 个组件覆盖了按钮、文本输入、选择器、勾选、对话框、标签页、轻提示和工具提示，但常用的“立即切换”“数值调节”“动作菜单”“结果分页”仍然缺位。用户只能拿 Button 和 Select 拼，状态语义和键盘行为都不稳定。

v0.5 只补这四种基础交互：

1. **Switch**：表达一个立即生效的二元设置，用原生 checkbox + `role="switch"` 承载状态。
2. **Slider**：在 min / max / step 区间内调数值，使用原生 range 并同步文本值。
3. **Dropdown**：从一个按钮展开动作菜单，不是 Select 的替代品。
4. **Pagination**：在多页结果之间移动，明确当前页、首尾禁用与省略号。

## 2. 交付范围

### 2.1 Switch

- 结构：`label` 包裹隐藏的原生 `input[type=checkbox][role=switch]`、轨道、滑块、文案。
- 状态：关闭、开启、键盘聚焦、禁用。开启时轨道使用 `--mk-accent`，滑块使用 `--mk-bg`；关闭时轨道为 `--mk-surface-2`、滑块为 `--mk-text-3`。
- 交互：点击整行标签或按 Space 切换；状态由 `aria-checked` 暴露；禁用时不可点击。
- 文案：标签写设置名（如“实时预览”），不写“打开/关闭”；开关状态由读屏和视觉共同表达，不依赖颜色单一信号。
- API：`label`、`description`、`checked`、`defaultChecked`、`disabled`、`onCheckedChange`。

### 2.2 Slider

- 结构：`label` + `output` 当前值 + 原生 `input[type=range]` + 两端刻度。
- 状态：默认、键盘聚焦、禁用；禁用时保留可见当前值和刻度。
- 交互：方向键按 `step` 调整，Home / End 到 min / max，支持触屏拖动；`aria-valuetext` 带单位，当前值同时以文本显示。
- 视觉：轨道 8px，滑块 16px，强调色描边；WebKit 与 Firefox 分别定义轨道和滑块，不引入自绘拖动逻辑。
- API：`label`、`value`、`min`、`max`、`step`、`unit`、`disabled`、`onChange`。

### 2.3 Dropdown

- 定位：**动作菜单**，不是表单选择器；当前值不留在触发器上，选择结果通过 `onSelect` 执行命令。
- 结构：触发器 `aria-haspopup="menu"`、`aria-expanded`、`aria-controls`；菜单 `role="menu"`、`aria-labelledby`；菜单项 `role="menuitem"`、`tabIndex=-1`。
- 交互：点击、Enter / Space、ArrowDown 打开并聚焦第一项；ArrowUp 打开并聚焦最后一项；ArrowDown / ArrowUp 循环；Home / End 到首尾；Esc 关闭并把焦点还给触发器；点击外部关闭；Tab 关闭。
- 视觉：`--mk-surface` 菜单、`--mk-line-strong` 边框、`--mk-shadow-2`、`--mk-radius-sm`；危险项使用 `--mk-danger`，固定在末尾。
- API：`trigger`、`items`。

### 2.4 Pagination

- 结构：`nav[aria-label="分页"]` + 上一页 + 页码 / 省略号 + 下一页；当前页 `aria-current="page"`。
- 页数：演示固定 8 页；当前页 ≤3、≥6、中间三种窗口策略，始终保留第 1 页、最后一页和当前页邻近项。
- 状态：第一页禁用上一页，最后一页禁用下一页；省略号 `aria-hidden`，不进入 Tab 顺序；页码与上下页都有可访问名称。
- 视觉：按钮 32px 高，当前页 `--mk-accent-soft` 背景 + `--mk-accent` 文字；`flex-wrap` 保证 320 / 390 不横向溢出。
- API：`page`、`total`、`onPageChange`。

### 2.5 内容与数据

- `apps/design/content/components.json` 从 8 个组件扩到 **12 个**，仍是唯一内容源。
- 分类保持 Actions / Forms / Overlays / Navigation / Feedback 五类；新增组件按分类插入，不放末尾凑数。
- 汇总变为 **12 个组件、5 个分类、38 个状态、30 个唯一依赖 token**。
- 每个组件必须有 `slug`、`name`、`title`、`category`、`summary`、`description`、`status`、`since`、`tags`、`usage`、`avoid`、`tokens`、`states`、`a11y`、`keyboard`、`api` 16 个字段；`since` 统一为 `0.5.0`。
- 新增组件必须同时具备 `COMPONENT_DEMOS[slug]` 和 `COMPONENT_CODE[slug]`，否则详情页会按 404 处理；同时补 `COMPONENT_ICONS`，缺省才回退 `component`。

### 2.6 版本与入口

- `apps/design/package.json` 升到 `0.5.0`。
- 顶部版本号、移动抽屉版本号、DocsShell 侧栏 meta、Motion 页头版本、首页 footer 同步 `v0.5.0`。
- 首页第一张更新卡改为 Components v0.2，指向 `/components`；资产行 Components 显示 `12 components`。
- 搜索页面 meta 使用 `COMPONENT_COUNTS.total`，不写死 8；关键词覆盖四个新组件的 slug / name / title。

## 3. 不做

- 不新增依赖、不引入动画库、不引入第三方无头组件库。
- 不改 Worker、D1、路由服务端行为；design 仍是构建期静态 SPA。
- 不把 Dropdown 做成 select-like 值选择器；需要选值继续用 Select。
- 不把 Switch 用于需要点“保存”才生效的表单；这种场景用 Checkbox。
- 不把 Pagination 用于步骤导航；不做无限滚动、虚拟列表或服务端数据请求。
- 不实现真实删除、复制到剪贴板或导出；Demo 只提供可观察的动作结果文案，避免伪造副作用。
- 不新造图标；四个组件复用现有图标库。

## 4. 验收

| ID | 范围 | 操作 | 期望 |
| --- | --- | --- | --- |
| C-01 | 总览 | 打开 `/components` | 12 张组件卡、5 个分类、统计为 12 / 5 / 38 / 30 |
| C-02 | 入口 | 点击 Switch 卡 | 进入 `/components/switch`，左侧 Switch 高亮 |
| C-03 | Switch | 点击“实时预览”整行 | 开关切换，`aria-checked` 同步，底部状态文案更新 |
| C-04 | Switch | 聚焦开关按 Space | 状态切换；轨道外有可见焦点环 |
| C-05 | Switch | 点击禁用项 | 状态不变，控件不可操作 |
| C-06 | Slider | 聚焦“内容间距”按 ArrowRight | 值从 16 变 20，output 与 `aria-valuetext` 同步为 20px |
| C-07 | Slider | 查看禁用滑块 | 保留 12px 文本值与 0 / 24 刻度，不可拖动 |
| C-08 | Dropdown | 点击“更多操作” | 菜单展开，`aria-expanded=true`，焦点进入第一项 |
| C-09 | Dropdown | ArrowDown / End / Home | 焦点在三个菜单项间移动，不越界 |
| C-10 | Dropdown | 按 Esc | 菜单关闭，焦点回到触发器 |
| C-11 | Dropdown | 点击菜单项 | 执行动作文案，菜单关闭，焦点回触发器 |
| C-12 | Dropdown | 点击菜单外 | 菜单关闭 |
| C-13 | Pagination | 初始页码 | 当前页为 3，显示 1 2 3 4 … 8 |
| C-14 | Pagination | 点下一页 / 第 8 页 | 当前页依次为 4 / 8；末页禁用下一页 |
| C-15 | Pagination | 回到第 1 页 | 当前页为 1；首页禁用上一页 |
| C-16 | 内容 | `yarn design:content:check` | 12 个组件、38 个状态、30 个唯一 token 通过 schema |
| C-17 | 代码 | 四个详情页切换 React / CSS | 都能渲染完整代码并可复制，不出现 404 |
| C-18 | 搜索 | 输入 `switch` / `dropdown` | 第一项为对应组件，meta 显示分类与摘要 |
| C-19 | 版本 | 查看桌面 / 移动 / footer | 全部显示 v0.5.0；首页第一张卡是 Components v0.2 |
| C-20 | 响应式 | 1920 / 1440 / 1024 / 768 / 390 / 320 | 四个详情页、总览与 Dropdown 菜单横向溢出 0 |
| C-21 | 无障碍 | Tab 走完四个 demo | 焦点顺序合理、可见；无 console / page error |
| C-22 | 质量 | `typecheck`、`build:design`、`design:rules`、`design:check` | 全部通过，红 0 |

## 5. 实现状态

已部署 `design.meark.cn`。发布前本地结果与发布后验证如下：

- `typecheck` 通过；`build:design` 70 modules，CSS 94.54 kB，JS 478.79 kB。
- `design:content:check` 通过：78 个颜色 token、42 个图标、12 个组件。
- `design:rules` 43 项红 0 黄 0；`design:check` 30 项红 0。
- Playwright 已验证 C-03–C-15、C-18、C-20；四个新组件与总览在 1920 / 1440 / 1024 / 768 / 390 / 320 横向溢出 0，console / page error 0。
- 线上 smoke 7 项通过；`design:check:seo` 34 项红 0；视觉基线 16 张全部 0.00%；四个详情页线上交互复验通过，console / page error 0。
- v0.5.2 当前 Worker `2282123a-2fd3-4fc8-915e-82688f77203f`；上一可回滚 `b8f80fff-a762-4a28-9cdf-10a02cdbacaa`（v0.5.1）。
- v0.5.1 只修 Switch 白点与 Dropdown 定位，构建 CSS 94.67 kB / JS 478.96 kB；v0.5.2 增加 UI 几何 / 动效合同与 42 张组件基线，并修复窄屏 Tooltip 裁切。

## 6. 完成定义

v0.5.0 完成必须同时满足：

1. 四个组件都能从 `/components` 进入，实时预览、代码、API、无障碍与键盘说明齐全。
2. Switch、Slider、Dropdown、Pagination 的主路径与恢复路径都通过真实 DOM 交互验证，不用静态占位代替。
3. 1440 与 390 完成截图验收，320–1920 无横向溢出；Dropdown 菜单不被预览框裁切。
4. `typecheck`、`build:design`、`design:rules`、`design:check` 通过。
5. 实现与复刻手册、README、AI_CONTEXT、CHANGELOG 与文档索引同步。
6. 部署后跑 smoke、SEO、视觉基线；按版本规则创建并推送 `meark-design-v0.5.0` tag。以上均已满足。
