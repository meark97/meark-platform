# MeArk Design v0.3 范围与验收（Components v0.1）

> 状态：v0.3.0 已发布 `design.meark.cn`；v0.3.1 全站文档导航、右对齐导航、主题下拉、AntD 式首页与组件文档壳已实现，待发布 · 最后核对 2026-12-06
>
> 本文定义 v0.3 做什么、不做什么、按什么标准验收。v0.3.1 改全站文档导航、导航外观、主题控制与首页，不新增组件。实现细节与复刻步骤见 [design-v0.3-implementation](design-v0.3-implementation.md)。

## 1. 这一版解决什么

v0.2 解决了“线上身份”：设计站迁到 `design.meark.cn`，旧域名 301，公开 `/api/blocks` 下线。v0.3 不再改身份，解决“组件页只有占位”的问题。

v0.3 的目标不是把组件数量堆到 30 个，而是先跑通一条可重复的组件生产管线：

1. 组件元数据有固定 schema 和校验。
2. 每个组件都有真实 React 预览，不是截图。
3. 每个组件都有状态、API、代码、token 与无障碍说明。
4. 新增一个组件只需要改数据、预览和代码三处，不需要改页面骨架。
5. 页面在亮/暗主题、1440 / 390 宽度、键盘操作下都能用。

## 2. 交付范围

### 2.1 八个组件

| # | Slug | 名称 | 分类 | 关键状态 |
| --- | --- | --- | --- | --- |
| 01 | `button` | Button · 按钮 | Actions | default / hover / focus / disabled |
| 02 | `input` | Input · 输入框 | Forms | default / focus / invalid / disabled |
| 03 | `select` | Select · 选择器 | Forms | default / focus / disabled |
| 04 | `checkbox-radio` | Checkbox / Radio · 勾选与单选 | Forms | unchecked / checked / disabled |
| 05 | `dialog` | Dialog · 对话框 | Overlays | closed / open |
| 06 | `tabs` | Tabs · 标签页 | Navigation | first / second / focus |
| 07 | `toast` | Toast · 轻提示 | Feedback | info / success / danger |
| 08 | `tooltip` | Tooltip · 工具提示 | Overlays | hover / focus / bottom |

Checkbox 与 Radio 合并为一个条目，保持 8 个组件的范围。两者共享视觉规则，但在文档里分别说明多选与互斥语义。

### 2.2 全站文档导航（v0.3.1）

这一版把参考 Ant Design 文档站的信息架构落到设计站，而不是只改组件页：

- **顶部一级导航**：总览 / 设计 / 组件 / Motion。`设计` 覆盖 Colors、Icons、Tokens 与 Colors 工作台，`组件` 覆盖组件总览与 8 个详情。Motion 当前仍是占位页，保留一级入口；Ant Design 把动效拆到独立的 Ant Motion 站点，MeArk 后续可同样拆出，当前不假装已有完整规范。
- **顶部搜索**：搜索、一级导航与右侧动作组成右对齐簇；搜索在导航左侧，显示 `/` 快捷键。点击、按 `/`（不在输入框内）或 `Cmd/Ctrl + K` 打开原生 `<dialog>` 搜索面板。
- **设计侧栏**：Colors / Icons / Tokens 共用 `DocsShell` 的两栏布局。侧栏头部显示“设计 v0.3.1”；`全局样式` 折叠组下是 Colors、Icons、Tokens；`工具` 折叠组下是 Colors 工作台。当前页使用 `aria-current="page"` 与浅强调色 pill。
- **组件侧栏**：`/components` 与 `/components/:slug` 共用三栏布局。侧栏头部显示“组件”和组件总数；`总览` 入口在分组之上；5 个分类是可折叠父组，组内是 8 个组件，组件项显示英文名与中文名。
- **详情右栏**：只在组件详情出现，承载本页锚点、依赖 token、键盘与相关组件。
- **不套壳的页面**：`/`、`/colors/editor`、`/motion` 保持单页布局；工作台与首页不被文档侧栏挤压。
- **移动端**：左侧栏收进原生 `<dialog>` 抽屉，由“当前页 / 当前组件 · 中文名”触发条打开；搜索保留为头部图标入口。点击导航、Esc、点击遮罩都会关闭抽屉，Esc 后焦点回到触发按钮。
- **宽度规则**：页头与文档页不设页宽上限；`>75rem` 组件详情为三栏，`62–75rem` 右栏移到内容下方，`<62rem` 左树收进抽屉；设计页在 `>62rem` 为“侧栏 + 内容”两栏，`<62rem` 同样使用抽屉。首页例外：内容内层 `min(100%, 90rem)`（14px 根字号下 1260px）居中，复刻 Ant Design 首页栅格。

搜索面板的索引来自两份数据，不手写重复清单：

- 页面：首页、Colors、Colors 工作台、Icons、Tokens、Components、Motion。
- 组件：`COMPONENT_LIBRARY` 的 8 个组件，标题、分类、摘要、tags 与 slug 都参与匹配。
- 结果先按标题精确匹配、标题前缀、标题包含、meta、keywords 排序，再保持原顺序；输入 `dialog` 时 Dialog 组件排在第一位。

### 2.3 导航右对齐、主题下拉与首页（v0.3.1）

- **导航**：品牌单独居左；搜索、总览 / 设计 / 组件 / Motion、版本 / GitHub / 主题控制组成右侧簇。桌面 1440px 实测导航 `[1014, 213]`、右侧动作 `[1244, 148]`，水平溢出 0；搜索从品牌右侧移到导航左侧。`<=62rem` 主导航隐藏，主题与汉堡仍靠右。
- **主题控制**：单按钮 + Ant Design 式下拉菜单，不再使用三段式亮 / 暗 / 系统按钮。菜单项为跟随系统、浅色主题、暗黑主题，选中项有 accent 圆点；分隔线后是主题编辑器。支持触发键 / 上下键 / Home / End / Esc / Tab、外部点击与路由变化关闭；header 与移动抽屉两个实例共享状态。
- **首页**：Ant Design 式居中 Hero（`MeArk Design` + 单句说明 + 两个 CTA）、三张更新卡（全站文档导航 / Colors 工作台 / 42 个线性图标）、`LIBRARIES` 资产行、主题区块（7 个 token 色块 + 两个 CTA）与简洁 footer。内容使用真实资产数据，不搬 AntD 的赞助商、公告或统计。
- **主题色块**：直接显示当前主题的 `--mk-*` 值；暗色下是暗色 token，亮色下是亮色 token，不读取固定预设。
- **移动端**：主题菜单在抽屉内向下打开、左对齐；390px 下 `x=20, y=396, w=175, h=167`，不出视口。

### 2.4 组件文档壳（v0.3.1）

组件区是 `DocsShell` 的一个 section，仍然是三栏：

- 左侧栏：`组件` 标题与总数；`总览` 入口；按 Actions / Forms / Overlays / Navigation / Feedback 分组的 8 个组件。
- 中间列：`/components` 渲染总览（搜索、分类筛选、状态筛选、空结果、8 张组件卡）；`/components/:slug` 渲染详情内容。
- 右侧栏：只在详情视图出现，承载本页锚点、依赖 token、键盘与相关组件。
- 非法 slug 仍直接渲染 404，不进入文档壳。

### 2.5 组件详情内容模板

详情页在壳的中间列固定以下顺序，新增组件不改变骨架：

1. 面包屑与标题。
2. 摘要、状态、版本、分类、路径。
3. 实时预览；支持 Full / 390 两档宽度。
4. 关键状态 chips。
5. “怎么用”：适用与避免两组。
6. API 表：属性、类型、默认值、说明。
7. 代码：React / CSS 两个 tab，均可复制。
8. 无障碍：检查项与键盘路径。
9. 右侧栏由壳提供：本页锚点、依赖 token、键盘、相关组件。
10. 上一个 / 下一个组件。

### 2.6 数据与校验

- 内容源：`apps/design/content/components.json`。
- 生成物：`apps/design/src/v1/generated/manifest.json`、`apps/design/docs/generated-catalog.md`。
- 校验脚本：`scripts/design-content.mjs --check`。
- 校验内容：slug、分类、状态、semver、tags、usage、avoid、tokens、states、a11y、keyboard、api 行、token 是否存在、slug 是否重复。

## 3. 明确不做

- 不做 Motion 规范和演示；Motion 仍保留占位页，建议后续拆成独立站点或独立子域，不在这一版造完整动效规范。
- 不做 30+ 组件，不追求数量。
- 不发 npm 包，不提供安装命令；代码以 React + CSS 片段交付。
- 不做后台 CMS 编辑组件；组件内容仍走仓库 JSON + TSX。
- 不做组件版本历史、变更日志 UI、废弃策略。
- 不清理旧 `src/App.tsx`、`public/effects`、`bl-` 旧前缀；这些是 v0.2 已知保留项。
- 不改 D1、不改 Worker API、不改旧域名 301。

## 4. 验收清单

| ID | 项目 | 验收方式 | 通过标准 |
| --- | --- | --- | --- |
| C-01 | 组件数据 | `yarn design:content:check` | 8 个组件全部通过 schema |
| C-02 | 生成物 | `git diff --exit-code` 后重跑 | manifest 与 catalog 可重复生成 |
| C-03 | 总览页 | 打开 `/components` | 壳内显示 8 个组件、5 个分类、25 个状态 |
| C-04 | 搜索 | 输入 `dialog` | 只剩 Dialog 一张卡 |
| C-05 | 分类筛选 | 点击 Forms | 显示 Input / Select / Checkbox / Radio 三条 |
| C-06 | 状态筛选 | 选择 Stable | 仍显示 8 个组件，不出现假状态 |
| C-07 | 空结果 | 搜索不存在的词 | 显示空结果，不报错 |
| C-08 | 详情页 | 逐个打开 8 个 slug | 标题、预览、API、代码都存在 |
| C-09 | 无效 slug | `/components/not-a-component` | 显示 404 页面 |
| C-10 | 实时预览 | 操作 Dialog / Tabs / Toast / Tooltip | 真实交互，不是静态图 |
| C-11 | Dialog 焦点 | 打开后按 Esc | 关闭并把焦点还给触发按钮 |
| C-12 | Tabs 键盘 | 选中 API 后按右方向键 | 焦点与选中态移动到下一个标签 |
| C-13 | Tooltip | 聚焦触发按钮后按 Esc | 提示关闭 |
| C-14 | 复制代码 | 点击“复制 React / CSS” | 剪贴板内容与当前 tab 一致 |
| C-15 | 宽度切换 | 点击 390 | 预览画布宽度切到 390 |
| C-16 | 亮色主题 | 切到亮色后看 8 个详情页 | 无错色、无不可读文本 |
| C-17 | 移动端 | 390 宽度看总览与详情 | 无横向滚动，预览与表格可读，抽屉可打开 |
| C-18 | 键盘 | Tab 走目录、筛选、详情操作 | 焦点可见，顺序合理 |
| C-19 | 字号/间距 | `yarn design:rules` | 红 0、黄 0 |
| C-20 | 设计边界 | `yarn design:check` | 30 项红 0 |
| C-21 | 构建 | `yarn build:design` | typecheck + Vite build 通过 |
| C-22 | 控制台 | 浏览器打开目录与详情 | 无 console error |
| C-23 | 视觉 | 部署后 `yarn visual:update` + `yarn visual:check` | 16 张基线在阈值内（本地阶段不覆盖线上 v0.3.0 基线） |
| C-24 | 文案 | 全站搜索旧版本号 | 设计站对外版本统一为 v0.3.1 |
| C-25 | 组件侧栏 | 桌面打开 `/components` 与任一详情 | 侧栏含“总览”和 5 个分类下的 8 个组件 |
| C-26 | 当前项 | 在 `/components/:slug` 看侧栏 | 对应组件带 `aria-current="page"` 与强调 pill |
| C-27 | 移动抽屉 | 390 打开详情，点触发条 | 抽屉显示总览与 8 个组件；点击组件后导航并关闭 |
| C-28 | 抽屉焦点 | 抽屉内按 Esc | 抽屉关闭，焦点回到触发按钮 |
| C-29 | 一级导航 | 桌面看 `/colors`、`/icons`、`/tokens` | 顶部只有总览 / 设计 / 组件 / Motion，`设计` 保持 active |
| C-30 | 设计侧栏 | 桌面打开 `/colors`、`/icons`、`/tokens` | 侧栏含“设计”、`全局样式` 组（Colors / Icons / Tokens）与 `工具` 组（Colors 工作台）；当前页高亮 |
| C-31 | 侧栏折叠 | 点击 `全局样式` 父组 | `aria-expanded` 切到 false，列表真正隐藏；再次点击恢复 |
| C-32 | 搜索打开 | 按 `/` 或 `Cmd/Ctrl + K` | 搜索 dialog 打开，输入框获得焦点；输入框内按 `/` 不重复打开 |
| C-33 | 搜索排序 | 输入 `dialog` | Dialog 组件排在 Components 页之前；Enter 打开 `/components/dialog` |
| C-34 | 搜索结果 | 点击 Colors 结果 | dialog 关闭并导航到 `/colors` |
| C-35 | 移动文档导航 | 390 打开 `/colors`、`/components/button` | 头部搜索为图标；触发条显示当前页或当前组件；抽屉可开关，Esc 焦点返回 |
| C-36 | 全宽与断点 | 1440 / 1200 / 992 / 390 | 无横向溢出；组件详情按三栏 → 右栏下移 → 抽屉切换 |
| C-37 | 导航右对齐 | 1440 / 1920 / 1200 | 品牌居左；搜索、导航、右侧动作组成右侧簇；导航 x 坐标大于搜索；无溢出 |
| C-38 | 主题下拉 | 桌面点击主题按钮 | 菜单含 3 个 `menuitemradio` + 主题编辑器；当前项聚焦、选中项圆点；上下键循环、Esc 回焦；选择后刷新仍保留 |
| C-39 | 首页结构 | 1440 / 390 | 居中 Hero、3 张更新卡、资产行、主题区块、footer；卡片整卡可点；无横向溢出 |
| C-40 | 移动主题菜单 | 390 打开抽屉主题 | 菜单向下、左对齐，`x>=0` 且 `right<=视口`；选择浅色后 header 图标同步为 sun |

## 5. 完成定义

同时满足以下条件才算 v0.3.1 完成：

- `/components` 是文档壳内的总览，不再是独立目录页。
- Colors / Icons / Tokens 与 Components 共用同一套 `DocsShell` 文档导航；顶部一级导航收为总览 / 设计 / 组件 / Motion。
- 顶部搜索可用，支持 `/`、`Cmd/Ctrl + K`、键盘上下与 Enter。
- 8 个组件都有真实内容、真实预览、可复制代码，并能在左侧树中直接切换。
- 每个组件都能用键盘完成主要操作，焦点可见。
- Dialog 与 Tabs 有基本焦点管理。
- 亮/暗主题、1440 / 390 宽度正常。
- 导航右对齐、主题下拉菜单、Ant Design 式首页完成，1440 / 390 无横向溢出。
- `design:content:check`、`design:check`、`design:rules`、`build:design` 全绿；`visual:check` 在部署后刷新基线并通过。
- 文档记录了数据 schema、全站文档导航、三栏组件壳、详情模板、搜索索引、代码片段策略与新增组件步骤。
- Git 提交与 `meark-design-v0.3.1` tag 完成（发布阶段）。
