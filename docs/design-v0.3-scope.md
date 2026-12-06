# MeArk Design v0.3 范围与验收（Components v0.1）

> 状态：v0.3.0 已发布 `design.meark.cn`；v0.3.1 组件文档壳已实现，待发布 · 最后核对 2026-12-06
>
> 本文定义 v0.3 做什么、不做什么、按什么标准验收。v0.3.1 只改组件区的信息架构，不新增组件。实现细节与复刻步骤见 [design-v0.3-implementation](design-v0.3-implementation.md)。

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

### 2.2 组件文档壳（v0.3.1）

`/components` 与 `/components/:slug` 不再分成“目录页 + 独立详情页”，而是同一个文档壳的两个视图：

- 左侧栏：固定“组件目录”标题与组件总数；“总览”入口；按 Actions / Forms / Overlays / Navigation / Feedback 分组的 8 个组件。当前项使用 `aria-current="page"` 与左侧强调线。
- 中间列：`/components` 渲染总览（搜索、分类筛选、状态筛选、空结果、8 张组件卡）；`/components/:slug` 渲染详情内容。
- 右侧栏：只在详情视图出现，承载本页锚点、依赖 token、键盘与相关组件。
- 移动端：左侧栏收进原生 `<dialog>` 抽屉，由顶部“当前组件 · 中文名”触发条打开；点击导航、Esc、点击遮罩都会关闭，Esc 后焦点回到触发按钮。
- 非法 slug 仍直接渲染 404，不进入文档壳。

宽度规则：全站不设页宽上限，`header` 与主内容满宽；`>75rem` 为左树 / 内容 / 右栏三列；`62–75rem` 右栏移到内容下方；`<62rem` 隐藏左树，启用抽屉。

### 2.3 组件详情内容模板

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

### 2.4 数据与校验

- 内容源：`apps/design/content/components.json`。
- 生成物：`apps/design/src/v1/generated/manifest.json`、`apps/design/docs/generated-catalog.md`。
- 校验脚本：`scripts/design-content.mjs --check`。
- 校验内容：slug、分类、状态、semver、tags、usage、avoid、tokens、states、a11y、keyboard、api 行、token 是否存在、slug 是否重复。

## 3. 明确不做

- 不做 Motion 规范和演示；Motion 仍保留占位页，建议 v0.4。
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
| C-23 | 视觉 | `yarn visual:check` | 16 张基线全部在阈值内 |
| C-24 | 文案 | 全站搜索 v0.2 版本号 | 设计站对外版本统一为 v0.3 |
| C-25 | 侧栏树 | 桌面打开 `/components` 与任一详情 | 侧栏含“总览”和 5 个分类下的 8 个组件 |
| C-26 | 当前项 | 在 `/components/:slug` 看侧栏 | 对应组件带 `aria-current="page"` 与强调线 |
| C-27 | 移动抽屉 | 390 打开详情，点触发条 | 抽屉显示总览与 8 个组件；点击组件后导航并关闭 |
| C-28 | 抽屉焦点 | 抽屉内按 Esc | 抽屉关闭，焦点回到触发按钮 |

## 5. 完成定义

同时满足以下条件才算 v0.3.1 完成：

- `/components` 是文档壳内的总览，不再是独立目录页。
- 8 个组件都有真实内容、真实预览、可复制代码，并能在左侧树中直接切换。
- 每个组件都能用键盘完成主要操作，焦点可见。
- Dialog 与 Tabs 有基本焦点管理。
- 亮/暗主题、1440 / 390 宽度正常。
- `design:content:check`、`design:check`、`design:rules`、`build:design`、`visual:check` 全绿。
- 文档记录了数据 schema、三栏文档壳、详情模板、代码片段策略与新增组件步骤。
- Git 提交与 `meark-design-v0.3.1` tag 完成（发布阶段）。
