# MeArk Design v0.6：Components v0.3（Badge / Avatar / Alert / Progress）

> 状态：已发布 v0.6.0（2026-12-07）· Worker `86e24fa4-7720-4cd0-a4ee-41e38039857e`
>
> 本文记录 v0.6.0 的范围、组件合同、实现文件、验收证据与复刻步骤。代码优先于本文；发现不一致时先核对 `apps/design/content/components.json`、`apps/design/src/v1/components/showcase/*`、`apps/design/src/v1/components.css` 与 `apps/design/src/v1/data/component-code.ts`。历史版本见 [design-v0.5-implementation](design-v0.5-implementation.md) 与 [design-v0.5.2-qa](design-v0.5.2-qa.md)。

## 1. 为什么是这四个

到 v0.5.2 为止，站点已经有 12 个组件，主路径稳定；继续打磨现有组件的收益开始低于补齐展示与反馈层的基础原语。v0.6 选择四个组件，目标不是做完整组件库，而是把“信息如何被标记、身份如何被表示、状态如何被说明、进度如何被读出”这四件事补齐：

- **Badge**：列表、标题和头像旁最常见的状态与数量标记。
- **Avatar**：用户、作者、团队成员的身份入口，必须有图片失败回退。
- **Alert**：页面内持续存在的提示，和会自动消失的 Toast 区分开。
- **Progress**：有明确总量的任务进度，使用原生 `<progress>`，完成时不抢焦点。

这一版仍然不引入依赖、不做复杂交互、不扩展后端；所有组件都沿用现有 token、文档壳和可复制代码结构。

## 2. 范围与不做什么

v0.6 只做 Components v0.3：

1. 组件数从 12 个扩到 16 个，新增 `Data Display` 分类。
2. 新增 Badge、Avatar、Alert、Progress 四个组件的内容、预览、API、可复制代码与无障碍说明。
3. 给 UI 门禁补四个组件的交互断言与 12 张新视觉基线。
4. 站点版本升到 `0.6.0`，首页更新卡改为 Components v0.3。
5. 修复窄屏组件 API 表的断字与横向裁切，改为按行堆叠。

不在本轮范围：

- 不新增运行时依赖，不改 Worker 路由、D1 或 API。
- 不做 Toast 队列、Alert 堆叠管理、头像上传、进度轮询等业务能力。
- 不重写现有 12 个组件的视觉语言。
- 不把组件拆成独立 npm 包；组件仍以文档和可复制代码为交付。

## 3. 内容模型与统计

`apps/design/content/components.json` 仍是唯一内容源，每个组件必须包含 16 个字段：`slug`、`name`、`title`、`category`、`summary`、`description`、`status`、`since`、`tags`、`usage`、`avoid`、`tokens`、`states`、`a11y`、`keyboard`、`api`。

v0.6 的汇总：

- **16 个组件**
- **6 个分类**：Actions、Data Display、Feedback、Forms、Navigation、Overlays
- **53 个状态**
- **40 个唯一依赖 token**
- 四个新组件的 `since` 均为 `0.6.0`，`status` 均为 `stable`

`scripts/design-content.mjs` 的允许分类集合新增 `Data Display`，并继续生成 `apps/design/src/v1/generated/manifest.json` 与 `apps/design/docs/generated-catalog.md`。`yarn design:content:check` 的结果为 78 个颜色 token、42 个图标、16 个组件。

### 3.1 图标 slug 冲突

新增组件 `alert` 与原有图标 `alert`、颜色 token `warning` 发生全局名称冲突。处理方式是把图标 slug 改为 `warning-triangle`，标题改为“警告”，图标总数仍为 42；组件 slug 保持 `alert`，颜色 token 保持 `warning`。

受影响的位置：

- `apps/design/content/icons.json`
- `apps/design/src/v1/components/showcase/AlertDemo.tsx`
- `apps/design/src/v1/pages/ComponentsPage.tsx`
- `apps/design/src/v1/pages/ComponentDetailPage.tsx`
- `apps/design/src/v1/pages/PlaceholderPage.tsx`

注意：`AlertDemo` 的 tone 类型和判断仍使用 `"warning"`，只有图标名改为 `warning-triangle`，两者不能混用。

## 4. 组件合同

### 4.1 Badge（徽标，Data Display）

用一个小标记补充状态、数量或分类，不承载点击和关键操作。

| 属性 | 类型 | 默认 | 说明 |
| --- | --- | --- | --- |
| `children` | `ReactNode` | — | 徽标文字或数量 |
| `tone` | `neutral / accent / success / warning / danger` | `neutral` | 语义色调 |
| `dot` | `boolean` | `false` | 只显示状态点；必须同时提供 `aria-label` |

状态示例：neutral、success、warning、danger；展示层另外演示 accent（Beta）和 dot-only 数量徽标。

实现要点：

- 用 `inline-flex`，最小高度 24px，`border-radius: 999px`，字体使用 `--mk-font-mono`。
- 有文字时 `gap` 使用 `--mk-space-2`；dot-only 固定 1.5rem 正方，只显示 6px 圆点。
- dot-only 的根节点使用 `role="img"` + `aria-label`（示例为“3 条未读”），不进入 Tab 顺序。
- 纯展示组件，不添加 `tabindex`，不加 button 角色。

### 4.2 Avatar（头像，Data Display）

用首字母或图片代表一个人或实体，图片失败时保留可读的姓名回退。

| 属性 | 类型 | 默认 | 说明 |
| --- | --- | --- | --- |
| `name` | `string` | — | 姓名或实体名，用于首字母和可访问名称 |
| `src` | `string` | — | 图片地址；为空或加载失败时回退首字母 |
| `alt` | `string` | — | 图片替代文本；装饰性头像传空字符串 |
| `size` | `sm / md / lg` | `md` | 24 / 32 / 40px |
| `status` | `online / busy / offline` | — | 可选状态点 |

实现要点：

- 外层是固定正方形的 `inline-grid`，`border-radius: 999px`，尺寸只使用 `--mk-control-sm/md/lg`。
- `initials()` 取姓名单词的首尾首字母；单个单词取前两个字符；没有名字时回退 `?`。
- 图片使用 `onError` 切换为 `failed`，回退节点带 `role="img"` 与 `aria-label={name}`。
- 状态点 `aria-hidden="true"`，旁边必须保留可见文字（在线 / 忙碌 / 离线），不能只靠颜色。
- 示例图片是 `apps/design/public/avatar-demo.svg`，避免在 `src` 中写十六进制颜色字面量。

### 4.3 Alert（警告提示，Feedback）

在页面内持续显示一条需要注意的信息，可关闭但不自动消失。

| 属性 | 类型 | 默认 | 说明 |
| --- | --- | --- | --- |
| `tone` | `info / success / warning / danger` | `info` | 语义色调，决定图标、边框与 live region |
| `title` | `string` | — | 一句话结论 |
| `children` | `ReactNode` | — | 原因、影响或下一步 |
| `dismissible` | `boolean` | `false` | 是否显示关闭按钮 |
| `onDismiss` | `() => void` | — | 关闭回调；调用方负责恢复焦点 |

实现要点：

- `info` 与 `success` 使用 `role="status"`；`warning` 与 `danger` 使用 `role="alert"`。
- 左侧 2px 语义色边框，无静止阴影；颜色由 `--ui-alert-tone` 局部变量切换。
- 关闭按钮 32×32，必须有可访问名称 `关闭警告：{title}`；使用 `Icon name="close"`，不把 `×` 直接写在按钮里。
- 示例的可关闭 Alert 在关闭后将焦点交给“重新显示警告”按钮，而不是落到 body；恢复按钮只在关闭后渲染。
- 不自动消失；需要短暂反馈时使用 Toast。

### 4.4 Progress（进度条，Feedback）

用原生 `<progress>` 显示一个已知任务的完成度，不在完成时抢焦点。

| 属性 | 类型 | 默认 | 说明 |
| --- | --- | --- | --- |
| `value` | `number` | `0` | 当前值，范围 0–max |
| `max` | `number` | `100` | 总量，必须大于 0 |
| `label` | `string` | — | 任务名称，用于可访问名称 |
| `showValue` | `boolean` | `true` | 是否显示右侧当前值文本 |
| `tone` | `accent / success` | `accent` | 进行中或完成的强调色 |

实现要点：

- 使用原生 `<progress value={clamped} max={max}>`，保留隐式 `progressbar` 语义与 `value / max`。
- 通过 `aria-labelledby` 关联任务名称；不把文字放进 `<progress>` 内部。
- 不给 progress 设置 `tabindex`，完成时也不调用 `focus()`；进度条不进入 Tab 顺序。
- 完成时只把状态文本更新为 `role="status"` 的“当前进度 100% · 已完成”，用户点击的按钮仍保持焦点。
- 示例按钮按 35% → 72% → 100% 推进，重置回到 35%；第二个示例 `showValue={false}`，演示无百分比文本。
- 不对 `inline-size` 做过渡；只用颜色和文本表达状态，避免动效改变布局。

## 5. 样式与文件地图

| 文件 | 作用 |
| --- | --- |
| `apps/design/content/components.json` | 16 个组件的唯一内容源；四个新组件追加在末尾，`since: "0.6.0"` |
| `apps/design/content/icons.json` | `alert` 图标改名为 `warning-triangle`，总数仍为 42 |
| `apps/design/src/v1/components/showcase/BadgeDemo.tsx` | Badge 的 tone、dot、dot-only 示例 |
| `apps/design/src/v1/components/showcase/AvatarDemo.tsx` | 首字母、图片、状态点示例与失败回退 |
| `apps/design/src/v1/components/showcase/AlertDemo.tsx` | 四种静态提示 + 可关闭示例 + 回焦 |
| `apps/design/src/v1/components/showcase/ProgressDemo.tsx` | 原生 progress、推进、完成、重置 |
| `apps/design/src/v1/components/showcase/index.ts` | 注册四个 Demo |
| `apps/design/src/v1/components.css` | Badge / Avatar / Alert / Progress 样式，以及窄屏 API 表堆叠 |
| `apps/design/src/v1/data/component-code.ts` | 四组 React + CSS 可复制代码 |
| `apps/design/src/v1/pages/ComponentsPage.tsx` | 四个组件的图标映射；alert 使用 `warning-triangle` |
| `apps/design/src/v1/pages/ComponentDetailPage.tsx` | API 表 `data-label`，供窄屏堆叠显示 |
| `apps/design/src/v1/pages/PlaceholderPage.tsx` | 404 图标改用 `warning-triangle` |
| `apps/design/public/avatar-demo.svg` | 头像示例图片，避免 demo 源码出现色值字面量 |
| `scripts/design-content.mjs` | 允许 `Data Display` 分类 |
| `scripts/design-ui-check.mjs` | 新增 Badge / Alert / Progress 交互断言 |
| `docs/ui-baseline/components/` | 54 张组件级基线 + `meta.json` |

### 5.1 窄屏 API 表

v0.6 在 390 / 320 宽度检查时发现组件 API 表的属性名会在单词中间断行（例如 `dismissible` 变成 `dismissi / ble`），第四列说明被挤出视口，必须先横向滚动才能读。修复方式：

- 30rem 以下把 `.bl-api-table` 改为按行堆叠，每个 API 行是一张带边框的卡片。
- 每个 `td` 加 `data-label`，用 `::before` 显示“属性 / 类型 / 默认 / 说明”。
- 表头使用视觉隐藏而不是 `display: none`，保留读屏可用的列标题。
- 属性、类型、默认三列在桌面端禁止单词中间断行；窄屏恢复换行，避免再次裁切。

## 6. 无障碍与交互合同

- **Badge**：dot-only 必须有可访问名称；纯展示徽标不进入 Tab 顺序。
- **Avatar**：图片 `alt` 必填或有明确空字符串；首字母回退仍能读出完整姓名；状态点旁必须有可见文字。
- **Alert**：信息/成功 `status`，警告/错误 `alert`；关闭按钮有名称；关闭后焦点回到恢复入口。
- **Progress**：原生 progress + `aria-labelledby`；不进入 Tab 顺序；完成状态用 `status` 文本播报，不移动焦点。

自动化验证的入口→动作→结果：

1. 打开 `/components/badge`，dot-only 数量徽标存在，`role="img"` 且 `aria-label` 含“未读”，尺寸不超过 28×28。
2. 打开 `/components/alert`，关闭可关闭 Alert 后元素数量减一；`document.activeElement` 是文本为“重新显示警告”的 `BUTTON`；点击后 Alert 恢复。
3. 打开 `/components/progress`，点击“推进进度”后原生 progress 值为 72，文本为 72%，`role="status"` 同步；再次推进到 100，切换到 success 色且焦点仍在按钮；点击“重置”回到 35。
4. 三个新页面在 1440 / 390 / 320 下无 console / pageerror，无页面横向溢出，控件不被画布裁切。

## 7. 验收结果

本地：

```bash
yarn build:design
yarn design:qa
```

结果：

- `yarn build:design`：74 modules；CSS 100.27 kB（gzip 14.96 kB）；JS 504.40 kB（gzip 140.55 kB）；Vite 提示 JS 超过 500 kB。
- `yarn design:content:check`：78 个颜色 token、42 个图标、16 个组件。
- `yarn design:rules`：43 项，红 0、黄 0。
- `yarn design:check`：30 项，红 0。
- `yarn design:ui:check`：600 项全部通过，0 失败。
- `yarn design:visual:components:check`：54 张组件基线一致。
- `yarn visual:check`：16 张全页基线；design 4 张按 v0.6 首页更新卡与版本号重写，其余站点 0 变化。
- `yarn smoke`：7 项 PASS；`yarn design:check:seo`：34 项，红 0。

线上（`https://design.meark.cn`）：

- `yarn design:ui:check`：600 项通过，0 失败；1440 / 390 / 320 均无 console / pageerror。
- `yarn design:visual:components:check`：54 张一致。
- 首页、组件总览、四个新组件页均显示 `v0.6.0`；首页更新卡为 Components v0.3；组件统计为 16 / 6 / 53 / 40。
- `yarn smoke`：7 项 PASS；`yarn design:check:seo`：34 项红 0。

## 8. 已知限制

- JS 单 chunk 504.40 kB，超过 Vite 500 kB 警告线；本版未做代码分割，属于体积提醒，不影响功能。
- Progress 使用浏览器原生外观，`::-webkit-progress-value` 只覆盖 WebKit；其他浏览器回退到原生进度条，这是有意的兼容选择。
- Alert 只演示单个可关闭项，不提供堆叠、自动超时或全局通知队列。
- Avatar 的示例图片是本地静态 SVG；没有上传、裁剪或图片代理能力。
- 窄屏 API 表使用 CSS 堆叠；表头通过视觉隐藏保留给读屏，但没有额外的 `aria-labelledby` 逐行关联。
- 54 张基线只能证明“与已确认视觉一致”，不能替代人眼审美评审；新组件第一次基线已人工检查。

## 9. 复刻步骤

1. 在 `components.json` 按分类追加四个组件对象，16 个字段齐全，`since` 写 `0.6.0`。
2. 在 `scripts/design-content.mjs` 的分类允许集合加入 `Data Display`。
3. 在 `showcase/index.ts` 注册四个 Demo，在 `components.css` 加组件样式，在 `component-code.ts` 加 React 与 CSS 片段。
4. 处理图标 slug 冲突：把图标 `alert` 改为 `warning-triangle`，并更新所有 `Icon name="alert"` 的使用点。
5. 运行 `yarn design:content` 生成 manifest 与目录；运行 `yarn build:design`、`yarn typecheck`。
6. 在 1440 / 390 / 320 检查四个页面，确认无 console / pageerror、无横向溢出；再跑 `yarn design:qa`。
7. 人工确认新组件视觉后运行 `yarn design:visual:components:update`，再跑 `yarn design:visual:components:check`；更新后必须查看 `docs/ui-baseline/components/`。
8. 部署 `yarn deploy:design`，用 `DESIGN_URL=https://design.meark.cn` 重跑 UI 与组件基线；按版本规则创建并推送 `meark-design-v0.6.0` tag。

## 10. 发布记录

- 功能提交：`471e5d2` `feat(design): 组件库扩展到 16 个并补齐验收门`
- 窄屏修正：`b7234ae` `fix(design): 修复组件 API 表在窄屏的断字与溢出`
- Worker：`meark-design`，当前版本 `86e24fa4-7720-4cd0-a4ee-41e38039857e`；上一可回滚 `2282123a-2fd3-4fc8-915e-82688f77203f`（v0.5.2）
- 构建：74 modules；CSS 100.27 kB（gzip 14.96 kB）；JS 504.40 kB（gzip 140.55 kB）；上传 2 个新静态资产
- 本地 `yarn design:qa`：43 项规则 + 30 项设计检查 + 600 项 UI 合同 + 54 张组件基线全部通过
- 线上：600 项 UI 合同通过；54 张组件基线一致；首页与组件页版本为 `v0.6.0`
- 线上 `yarn smoke`：7 项 PASS；`yarn design:check:seo`：34 项红 0；`yarn visual:check`：16 张通过（design 4 张按版本更新重写）
- Tag：`meark-design-v0.6.0`，annotated，指向本次发布文档提交（tag 推送后以远端为准）
