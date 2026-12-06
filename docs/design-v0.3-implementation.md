# MeArk Design v0.3 实现与复刻手册（Components v0.1）

> 对应版本：`@meark/design-app@0.3.0` · 最后核对 2026-12-06
>
> 范围与验收标准见 [design-v0.3-scope](design-v0.3-scope.md)。本文记录实现结构、数据 schema、页面模板和新增组件流程，目标是让另一个人不看代码也能复刻同样的页面与交互。

## 1. 结果摘要

v0.3 把设计站的 Components 从占位页变成一套可复用的组件文档模板：

- 组件目录 `/components`：8 个组件、5 个分类、25 个状态、25 个唯一依赖 token。
- 组件详情 `/components/:slug`：实时 React 预览、状态 chips、使用建议、API 表、React / CSS 代码、无障碍与键盘说明、依赖 token、相关组件、上下篇。
- 组件内容源：`apps/design/content/components.json`。
- 组件预览：`src/v1/components/showcase/*.tsx`，每个组件一个文件。
- 组件代码片段：`src/v1/data/component-code.ts`，按 slug 提供 React 与 CSS 两段字符串。
- 样式：`src/v1/components.css`，包含 8 个组件的 `.ui-*` 原语与组件页 `.bl-component-*` 布局。
- 数据校验：`scripts/design-content.mjs`，校验后再生成 manifest 与 catalog。

生成统计：

| 项目 | 数量 |
| --- | --- |
| 颜色 token | 78 |
| 图标 | 42 |
| 组件 | 8 |
| 组件分类 | 5 |
| 组件状态 | 25 |
| 唯一依赖 token | 25 |

## 2. 数据流

```text
apps/design/content/
  tokens.json ─┐
  icons.json ──┼─→ scripts/design-content.mjs ─→ src/v1/generated/manifest.json
  components.json ┘                          └─→ docs/generated-catalog.md

components.json
  └─→ src/v1/data/components.ts
        ├─→ ComponentsPage.tsx      （目录、筛选、计数）
        ├─→ ComponentDetailPage.tsx （详情、API、tokens）
        └─→ HomePage.tsx            （组件数量与状态）

src/v1/data/component-code.ts
  └─→ ComponentDetailPage.tsx       （React / CSS 代码 tab）

src/v1/components/showcase/*.tsx
  └─→ ComponentDetailPage.tsx       （实时预览）
```

原则：`components.json` 只存内容和约束，不存 JSX；预览与代码片段各自独立。这样数据可以被脚本校验，预览可以真实交互，代码片段可以单独维护。

## 3. 内容 schema

文件根结构：

```json
{
  "version": 1,
  "components": []
}
```

单个组件字段：

| 字段 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `slug` | string | 是 | URL 片段，必须唯一，只使用小写字母、数字和连字符 |
| `name` | string | 是 | 英文名，例如 `Button` |
| `title` | string | 是 | 中文名，例如 `按钮` |
| `category` | enum | 是 | `Actions` / `Forms` / `Overlays` / `Navigation` / `Feedback` |
| `summary` | string | 是 | 一句话摘要，显示在卡片与详情页 |
| `description` | string | 是 | 详情页导语，解释组件职责 |
| `status` | enum | 是 | `stable` / `beta` / `draft` |
| `since` | semver | 是 | 引入版本，当前全部为 `0.3.0` |
| `tags` | string[] | 是 | 检索与分类辅助 |
| `usage` | string[] | 是 | 适用场景，详情页“适合”列 |
| `avoid` | string[] | 是 | 反例，详情页“避免”列 |
| `tokens` | string[] | 是 | 依赖 token，不带 `--mk-` 前缀 |
| `states` | `{ name, label }[]` | 是 | 关键状态，`name` 唯一，`label` 用于 chips |
| `a11y` | string[] | 是 | 无障碍要求 |
| `keyboard` | string[] | 是 | 键盘路径 |
| `api` | `{ name, type, default, description }[]` | 是 | API 表行；`default` 无值写 `—` |

`tokens` 的写法是 `"accent"`，生成时映射为 `--mk-accent`，并检查 `packages/design/src/tokens.css` 是否真的定义了该变量。这样避免文档里出现不存在的 token。

## 4. 校验与生成

脚本：`scripts/design-content.mjs`。

执行：

```bash
yarn design:content        # 重新生成 manifest 与 catalog
yarn design:content:check  # 只校验，不写文件
```

校验规则：

1. 根 `version` 为数字，`components` 为数组。
2. `slug` 匹配 `^[a-z0-9]+(?:-[a-z0-9]+)*$`，且不重复。
3. `name`、`title`、`summary`、`description` 非空。
4. `category` 属于五个固定分类。
5. `status` 属于 `stable` / `beta` / `draft`。
6. `since` 匹配 semver。
7. `tags`、`usage`、`avoid`、`a11y`、`keyboard` 为非空字符串数组。
8. `states` 非空，`name` 唯一，`label` 非空。
9. `api` 非空，每行四个字段齐全，`default` 允许 `—`。
10. `tokens` 每个值都能在 `tokens.css` 中找到 `--mk-<token>`。
11. 组件分类数量、状态总数、唯一 token 数由脚本统计，不手写。

生成物：

- `apps/design/src/v1/generated/manifest.json`：在原有 `colors`、`icons` 之外增加 `components` 条目，`type: "component"`。
- `apps/design/docs/generated-catalog.md`：增加 Components 表，列出 slug、名称、分类、状态、依赖 token。

## 5. 运行时数据层

`src/v1/data/components.ts`：

- `COMPONENT_LIBRARY`：按 JSON 顺序导出组件数组。
- `COMPONENT_CATEGORIES`：从组件数组去重得到分类顺序，顺序由数据决定，不另写一份。
- `COMPONENT_MAP`：slug 到组件的映射。
- `COMPONENT_COUNTS`：`total` / `categories` / `states` / `tokens`，其中 `tokens` 用 `Set` 去重。
- `componentBySlug(slug)`：详情页查表。
- `componentIndex(slug)`：上下篇定位。
- `componentNeighbours(slug)`：返回 `{ previous, next }`，首尾自动为空。

`src/v1/data/component-code.ts`：

- `COMPONENT_CODE: Record<string, { react: string; css: string }>`。
- 每个字符串是完整可复制的示例，不用模板字符串嵌套 JSX，避免转义错误。
- React 示例统一使用函数组件、显式 props 类型、`useId`、`useRef` 等真实实现；CSS 示例使用 `--mk-*` token，不写裸色值。
- 代码片段只用于复制，不参与运行时渲染；站点不提供 npm 安装与包导入。

## 6. 路由与页面

### 6.1 路由

`src/v1/router.tsx` 增加：

- `component-detail`：匹配 `/components/:slug`。
- `componentSlugFromPath(pathname)`：从路径中取 slug，取不到返回 `undefined`。

`src/v1/V1App.tsx` 的渲染顺序：

1. 路径为 `/components`：渲染 `ComponentsPage`。
2. 路径匹配 `/components/:slug` 且 slug 存在：渲染 `ComponentDetailPage`。
3. slug 不存在：渲染 404 页面。
4. 其他路径按原路由处理。

### 6.2 目录页

`src/v1/pages/ComponentsPage.tsx`：

- 顶部 hero：`Components` 标题、范围说明、统计（8 components / 5 categories / 25 states）。
- 工具条：
  - 搜索框，匹配 `name`、`title`、`summary`、`tags`。
  - 分类按钮组，包含“全部”和五个分类；按钮使用 `aria-pressed`。
  - 状态下拉，当前只有 `stable`，但保留筛选能力。
- 卡片网格：
  - 序号 `01`–`08`。
  - 英文名 + 中文名。
  - 分类、`stable` 状态。
  - 摘要。
  - `tokens` 数量、`states` 数量。
  - 底部“查看组件”箭头。
- 空结果：搜索无结果时显示说明与清除按钮，不报错。
- 计数来自 `COMPONENT_COUNTS`，不手写。

响应式：44rem 以下工具条改为单列 grid，分类与状态控件占满宽度；卡片单列。

### 6.3 详情页

`src/v1/pages/ComponentDetailPage.tsx` 拆成两层：

- 外层 `ComponentDetailPage`：只做 slug 存在性判断，找不到就交给 404。
- 内层 `ComponentDetailContent`：所有 hooks 与渲染逻辑放在这里，满足 Hooks 规则且避免条件调用。

详情页结构：

1. 面包屑：`Components / <Category> / <slug>`。
2. 标题：英文大标题 + 中文名。
3. 摘要、`status` chip、`since`、分类、路径。
4. 操作：复制 React、返回目录。
5. 预览区：
   - 标题“预览”，右侧说明“实时 React 渲染，跟随站点的亮暗主题”。
   - 预览框架标题栏：状态点、`LIVE PREVIEW`、`Full` / `390` 切换。
   - 画布：`data-width="390"` 时宽度切到 `--bl-demo-mobile: 24.375rem`。
6. 状态 chips：来自 `states`，只做展示，不强制切换预览。
7. “怎么用”：两列，适合 / 避免。
8. API：四列表格，窄屏横向滚动。
9. 代码：`React` / `CSS` 两个按钮，按钮组使用 `role="group"` + `aria-pressed`；代码块 `pre` 可横向滚动；复制按钮调用 `navigator.clipboard.writeText`，成功后显示 toast。
10. 无障碍：`a11y` 列表。
11. 侧栏：本页锚点、依赖 token、键盘、相关组件。
12. 上下篇：按 `COMPONENT_LIBRARY` 顺序，首尾隐藏对应方向。

侧栏 sticky 只在宽屏生效；窄屏回到正文下方。

## 7. 样式与原语

`src/v1/components.css` 分两层职责：

1. `.ui-*`：可复制的组件原语，页面预览与代码片段保持一致。
2. `.bl-component-*`：组件文档页布局，只服务于设计站，不进入代码片段。

关键变量：

| 变量 | 值 | 用途 |
| --- | --- | --- |
| `--bl-demo-mobile` | `24.375rem`（390px） | 预览画布的移动宽度 |
| `--mk-control-md` | 36px | 按钮、输入框、选择器的中号高度 |
| `--mk-control-sm` / `--mk-control-lg` | 28px / 44px | 小号与大号控件 |
| `--mk-space-1` … `--mk-space-6` | 4px 网格 | 所有间距 |
| `--mk-radius-xs` / `sm` / `md` | 2px / 4px / 8px | 圆角 |
| `--mk-accent` / `--mk-accent-strong` | 品牌蓝 | 主按钮、选中态、焦点环 |
| `--mk-line` / `--mk-line-strong` | 边框 | 默认与强调边框 |

组件原语类名：

| 组件 | 主要类名 |
| --- | --- |
| Button | `.ui-button`、`.ui-button--primary`、`.ui-button--ghost`、`.ui-button--sm`、`.ui-button--lg`、`.ui-button__spinner` |
| Input | `.ui-field`、`.ui-field__label`、`.ui-field__hint`、`.ui-field__error`、`.ui-input` |
| Select | `.ui-select` |
| Checkbox / Radio | `.ui-choice`、`.ui-choice__input`、`.ui-choice__box`、`.ui-choice__copy`、`.ui-choice__label`、`.ui-choice__description` |
| Dialog | `.ui-dialog`、`.ui-dialog__body`、`.ui-dialog__actions` |
| Tabs | `.ui-tabs`、`.ui-tablist`、`.ui-tab`、`.ui-tabpanel` |
| Toast | `.ui-toast`、`.ui-toast--success`、`.ui-toast--danger`、`.ui-toast__dot`、`.ui-toast__close` |
| Tooltip | `.ui-tooltip`、`.ui-tooltip__bubble`、`.ui-tooltip__bubble--top`、`.ui-tooltip__bubble--bottom` |

状态规则：

- 焦点统一使用 `:focus-visible`，显示 2px 强调色轮廓，偏移 2px。
- 禁用统一 `opacity: 0.5`，保留光标默认，不使用 `pointer-events: none` 作为唯一手段。
- 错误状态同时改边框、文字与 `aria-invalid`，不只靠颜色。
- 控件高度按 `sm` / `md` / `lg` 三档：28px / 36px / 44px；文档页按钮默认使用 `md`。

## 8. 八个预览的行为

| 组件 | 预览内容 | 关键行为 |
| --- | --- | --- |
| Button | 主 / 次 / 幽灵，三种尺寸，禁用，加载 | 原生 `button`；加载时 `aria-busy`，保留文案 |
| Input | 默认、聚焦、错误、禁用四组 | 错误文案通过 `aria-describedby` 关联；聚焦态用真实 focus-within |
| Select | 默认、聚焦、禁用三组原生选择器 | 保留系统选择器；聚焦组用样式模拟，仍可真实操作 |
| Checkbox / Radio | 多选组与单选组 | 原生 input 隐藏但可聚焦；选中、悬停、聚焦、禁用都有视觉反馈 |
| Dialog | 打开按钮 + 原生 `<dialog>` | `showModal()`、Esc 关闭、焦点回到触发按钮、`margin: auto` 居中 |
| Tabs | 预览 / API / 无障碍三个标签 | 点击切换；ArrowLeft / ArrowRight / Home / End；`aria-selected`、`tabIndex` 漫游 |
| Toast | Info / Success / Danger 三个触发按钮 | 5 秒自动关闭；`role="status"` 或 `role="alert"`；可手动关闭 |
| Tooltip | 上下两个图标按钮 | hover / focus 120ms 后显示；Esc 关闭；`aria-describedby` 只在打开时挂载 |

Dialog 细节：`base.css` 的全局 `* { margin: 0 }` 会覆盖原生对话框的默认居中，因此 `.ui-dialog` 必须显式写 `margin: auto`；代码示例同步包含这一行。

Tabs 细节：标签按钮使用 roving tabindex，只有当前标签是 `tabIndex=0`；面板使用 `role="tabpanel"`、`aria-labelledby` 与 `tabIndex=0`。点击标签后焦点留在按钮上，方向键移动焦点并同步选中。

Tooltip 细节：用 `aria-describedby`，不用 `aria-labelledby`；提示内容不承载必读信息；鼠标与键盘共用 120ms 延迟，Esc 立即关闭。

## 9. 代码片段策略

`component-code.ts` 里每个组件都有两段：

- `react`：完整组件实现，含 props 类型、必要 hooks、ARIA。复制后放进 React 项目即可使用。
- `css`：组件所需类名与状态样式，全部使用 `--mk-*` token；不包含页面布局样式。

约束：

1. 不写 `any`；联合类型用字面量类型。
2. 不使用 `...` 省略代码。
3. CSS 不写裸色值、不写非 4px 网格间距；边框宽度、图标尺寸等例外值需在评审中说明。
4. React 示例不依赖站点内部模块；图标用内联 SVG 或纯文本，避免复制后缺依赖。
5. 代码片段与预览共享同一套类名，但代码片段不直接 import 预览文件，保持可复制性。

## 10. 新增一个组件

以新增 `switch` 为例：

1. 在 `apps/design/content/components.json` 增加对象，填齐 16 个字段。
2. 在 `packages/design/src/tokens.css` 确认所需 token 已存在；没有就补 token，再跑 `design:check`。
3. 新建 `src/v1/components/showcase/SwitchDemo.tsx`，实现真实预览与键盘行为。
4. 在 `showcase/index.ts` 注册 `switch: SwitchDemo`。
5. 在 `src/v1/data/component-code.ts` 增加 `switch` 的 `react` 与 `css` 字符串。
6. 在 `src/v1/components.css` 增加 `.ui-switch` 原语；页面布局类不需要新增。
7. 跑 `yarn design:content` 重生成 manifest 与 catalog。
8. 跑 `yarn workspace @meark/design-app typecheck`、`yarn design:check`、`yarn design:rules`。
9. 用 Playwright 打开 `/components/switch`，验证预览、键盘、复制、390 宽度与亮色主题。

不需要改 `ComponentsPage`、`ComponentDetailPage`、路由或计数；它们都从数据层读取。

## 11. 文件清单

新增：

- `apps/design/content/components.json`
- `apps/design/src/v1/data/components.ts`
- `apps/design/src/v1/data/component-code.ts`
- `apps/design/src/v1/components.css`
- `apps/design/src/v1/components/showcase/ButtonDemo.tsx`
- `.../InputDemo.tsx`
- `.../SelectDemo.tsx`
- `.../ChoiceDemo.tsx`
- `.../DialogDemo.tsx`
- `.../TabsDemo.tsx`
- `.../ToastDemo.tsx`
- `.../TooltipDemo.tsx`
- `.../showcase/index.ts`
- `apps/design/src/v1/pages/ComponentsPage.tsx`
- `apps/design/src/v1/pages/ComponentDetailPage.tsx`

修改：

- `scripts/design-content.mjs`
- `apps/design/src/v1/types.ts`
- `apps/design/src/v1/router.tsx`
- `apps/design/src/v1/V1App.tsx`
- `apps/design/src/v1/components/Shell.tsx`
- `apps/design/src/v1/pages/HomePage.tsx`
- `apps/design/src/v1/pages/PlaceholderPage.tsx`
- `apps/design/src/main.tsx`
- `apps/design/package.json`
- `apps/design/src/v1/generated/manifest.json`（生成）
- `apps/design/docs/generated-catalog.md`（生成）

## 12. 验证记录

本地 2026-12-06：

| 命令 | 结果 |
| --- | --- |
| `yarn workspace @meark/design-app typecheck` | 通过 |
| `yarn build:design` | 通过，60 modules；CSS 66.60 kB，JS 426.73 kB |
| `yarn design:content:check` | 8 组件、5 分类、25 状态、25 token，全部通过 |
| `yarn design:check` | 30 项，红 0 |
| `yarn design:rules` | 43 项，红 0，黄 0 |

Playwright 功能验证：

- 目录 8 张卡；搜索 `dialog` 剩 1；Forms 分类 3。
- 8 个详情页标题、预览、代码均存在。
- 代码 CSS tab 可切换；复制 CSS 出现“已复制 CSS 代码。”toast。
- 390 预览切换成功。
- Tabs 点击 API 后 `aria-selected=true`，ArrowRight 移到“无障碍”。
- Dialog 打开后焦点在“保留”，Esc 关闭后焦点回到“打开对话框”。
- Toast 成功态 `role=status`。
- Tooltip 聚焦出现 1 个，Esc 后 0。
- 非法 slug 显示 404；移动端版本 `MeArk Design v0.3 · 2026`；水平溢出 0；console / page error 0。

## 13. 发布与回滚

发布：

```bash
source ~/.nvm/nvm.sh && nvm use 26.13.1
yarn build:design
yarn workspace @meark/design-app deploy
yarn smoke
yarn visual:update
yarn visual:check
```

部署记录（2026-12-06）：

- 代码提交：`ad67db1 feat(design): 上线 Components v0.1`。
- `meark-design` Worker 新版本 ID：`fc4973b6-b6b3-4763-b530-0fc64291a7da`。
- 上一可回滚版本 ID：`3e702b7a-ae14-40db-93ac-281400845885`（v0.2）。
- `yarn smoke`：7 项通过；`design.meark.cn` 首页 200，`/api/blocks` 410，旧域名跳转正常。
- 生产 Playwright：目录 8 张卡、搜索 `dialog` 剩 1；Dialog 打开焦点“保留”、Esc 返回“打开对话框”；Tooltip 聚焦出现、Esc 关闭；console / page error 0。
- `yarn visual:update` + `yarn visual:check`：16 张基线 0.00%。本次刷新时线上 wiki 首页已与旧基线不同，基线同时记录了该线上状态；v0.3 自身改动集中在 design 的 4 张。

回滚：在 Cloudflare Worker `meark-design` 选择上一版本重新部署；D1 与旧域名 Worker 本版未改，不需要回滚。客户端若缓存旧 JS，刷新即可；`index.html` 不设长缓存，静态资产带内容哈希。

## 14. 已知限制

- 代码片段是文档字符串，尚未纳入 CI；本轮已把 8 段 React 代码抽成临时 `.tsx` 用 `tsc --strict` 编译通过，并用 PostCSS 解析全部 CSS。新增或修改后仍需重复这一步。
- 详情页状态是“多状态同屏展示 + 可交互预览”，没有强制 hover / focus 的状态切换器。
- 组件数量固定为 8；Switch、Slider、Menu 等留给后续版本。
- Motion 仍是占位页。
- 设计站仍是静态 SPA，不读 D1；组件内容需要改仓库并重新部署。
- 旧 `src/App.tsx`、`public/effects` 与旧 `bl-` 组件仍保留，未在 v0.3 清理。
