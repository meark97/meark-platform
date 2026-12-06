# MeArk Design v0.3 实现与复刻手册（Components v0.1）

> 对应版本：`@meark/design-app@0.3.1` · 最后核对 2026-12-06
>
> 范围与验收标准见 [design-v0.3-scope](design-v0.3-scope.md)。本文记录实现结构、数据 schema、三栏文档壳、详情内容和新增组件流程，目标是让另一个人不看代码也能复刻同样的页面与交互。

## 1. 结果摘要

v0.3 把设计站的 Components 从占位页变成一套可复用的组件文档模板；v0.3.1 再把全站文档导航收成 Ant Design 式的“顶部一级栏目 + 左侧分组导航 + 顶部搜索”：

- 顶部一级导航：总览 / 设计 / 组件 / Motion；`设计` 覆盖 Colors、Icons、Tokens 与 Colors 工作台，`组件` 覆盖组件总览与 8 个详情。Motion 仍是占位页，保留一级入口。
- 顶部搜索：`SearchDialog` 使用原生 `<dialog>`，支持点击、`/`、`Cmd/Ctrl + K`、上下键与 Enter。
- Colors / Icons / Tokens：共用 `DocsShell` 的两栏布局；侧栏分 `全局样式` 与 `工具` 两组，支持折叠与当前页 pill。
- `/components`：同一 `DocsShell` 的组件总览视图，8 个组件、5 个分类、25 个状态、25 个唯一依赖 token，保留搜索与筛选。
- `/components/:slug`：同一壳的详情视图，实时 React 预览、状态 chips、使用建议、API 表、React / CSS 代码、无障碍与键盘说明、依赖 token、相关组件、上下篇。
- 左侧组件树：总览入口 + 5 个可折叠分类下的 8 个组件；移动端收进原生 `<dialog>` 抽屉。
- 右侧信息栏：详情视图的本页锚点、依赖 token、键盘、相关组件。
- `/`、`/colors/editor`、`/motion` 不套文档壳，保持单页布局。
- 页面不设最大宽度，`header` 与主内容吃满视口，只保留 `--mk-page-pad` 左右边距；1440px 下主内容可用宽度为 1344px（48px 边距）。
- 组件内容源：`apps/design/content/components.json`。
- 组件预览：`src/v1/components/showcase/*.tsx`，每个组件一个文件。
- 组件代码片段：`src/v1/data/component-code.ts`，按 slug 提供 React 与 CSS 两段字符串。
- 样式：`src/v1/components.css` 包含 8 个组件的 `.ui-*` 原语、组件内容 `.bl-component-*` 与全站文档壳 `.bl-docs-*`；搜索框与搜索面板在 `src/v1/styles.css`。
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
        ├─→ DocsShell.tsx           （设计 / 组件侧栏、右栏、移动抽屉）
        ├─→ ComponentsPage.tsx      （总览、筛选、计数）
        ├─→ ComponentDetailPage.tsx （详情、API、tokens）
        ├─→ SearchDialog.tsx        （页面与 8 个组件的统一搜索）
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

`src/v1/router.tsx` 提供：

- `component-detail`：匹配 `/components/:slug`。
- `componentSlugFromPath(pathname)`：从路径中取 slug，取不到返回 `null`。

`src/v1/V1App.tsx` 的渲染顺序：

1. `/colors`、`/icons`、`/tokens`：渲染 `<DocsShell section="design">` + 对应页面。
2. `/components`：渲染 `<DocsShell section="components">` + `<ComponentsPage />`。
3. `/components/:slug` 且 slug 存在：渲染 `<DocsShell section="components">` + `<ComponentDetailPage />`。
4. slug 不存在：直接渲染 404，不进入文档壳。
5. `/`、`/colors/editor`、`/motion`：不套 `DocsShell`。
6. 其他路径按原路由处理。

`DocsShell` 自己调用 `componentSlugFromPath` 与 `componentBySlug`，保证侧栏、移动触发条和 aside 使用同一个 slug 来源，不在页面组件里重复解析路径。

顶部 Shell 从左到右为：品牌、搜索按钮、一级导航、右侧版本 / GitHub / 主题控制。搜索与导航紧邻，导航不再居中，视觉上更接近 Ant Design 文档站；`>75rem` 时搜索占 14rem，`<=75rem` 收为 36px 图标，`<=22rem` 隐藏品牌文字只留 M 标记。一级导航由 `Shell.tsx` 的 `NAV_ITEMS` 驱动，每一项可关联多条路由，active 只由当前 pathname 匹配结果决定。

### 6.2 全站文档壳

`src/v1/components/DocsShell.tsx` 是唯一的文档壳，`section` 只接受 `design` 或 `components`：

```tsx
<div className="bl-docs-shell" data-view={activeComponent ? "detail" : "index"}>
  <aside className="bl-docs-sidebar">…桌面侧栏…</aside>
  <div className="bl-docs-content">
    <div className="bl-docs-mobile-bar">
      <button aria-expanded={drawerOpen} aria-controls="docs-drawer" aria-haspopup="dialog">
        当前页 / 当前组件 · 中文名
      </button>
    </div>
    {children}
  </div>
  {activeComponent && <ComponentAside component={activeComponent} />}
  <dialog id="docs-drawer" className="bl-docs-drawer">…移动侧栏…</dialog>
</div>
```

侧栏配置由 `buildDocsNav(section, pathname)` 生成：

- `design`：头部“设计 / v0.3.1”；无总览入口；`全局样式` 组含 Colors、Icons、Tokens，`工具` 组含 Colors 工作台；当前项按 `pathname` 精确匹配。
- `components`：头部“组件 / 总数”；`总览` 入口；5 个分类组由 `COMPONENT_CATEGORIES` 生成，组内组件由 `COMPONENT_LIBRARY` 过滤；详情页当前项高亮对应 slug。
- 分类组是可折叠父组：按钮带 `aria-expanded` 与 `aria-controls`，列表 `hidden` 时 `display:none`，chevron 旋转 -90°。
- 当前项使用 `aria-current="page"`、`--mk-accent-soft` 背景与 `--mk-accent` 文字，不再使用旧版的左侧 2px 线。
- 桌面和抽屉复用同一个 `DocsSidebar`；两边通过 `idPrefix` 区分 `aria-controls` 与列表 id，避免 DOM 中重复 id。

移动端：

- 触发条在 `<62rem` 显示，sticky 在顶部导航下方；文案为当前页名，组件详情为 `Button · 按钮`，总览为 `组件总览`。
- 抽屉是原生 `<dialog>`，`showModal()` 打开；宽度 `min(20rem, 86vw)`，高度 `100dvh`，从左侧贴边。
- 抽屉头和桌面侧栏共用同一渲染函数，避免两套列表漂移；抽屉中隐藏侧栏头部，由抽屉头“组件目录 / 设计目录”承担标题。
- 点击导航链接、按 Esc、点击 `::backdrop` 都会关闭；Esc 与遮罩由原生 dialog 处理，`onClose` 把 `aria-expanded` 改回 `false`，焦点自动回到触发按钮。
- 路由变化时用 `useEffect` 关闭抽屉，处理浏览器前进/后退或外部导航。

顶部搜索在 `src/v1/components/SearchDialog.tsx`，不放在 `DocsShell` 内，因此首页、工作台和 Motion 也可用：

- 触发按钮在品牌右侧，文案“搜索文档...”，带 `<kbd>/</kbd>`。
- `/` 只在非输入框、非 textarea、非 select、非 contenteditable 时打开；`Cmd/Ctrl + K` 始终打开。
- 搜索面板是原生 `<dialog>`；输入框 `role="combobox"`，结果列表 `role="listbox"`，每项 `role="option"` 与 `aria-selected`。
- 结果来自 `PAGE_ENTRIES` 7 条页面 + `COMPONENT_LIBRARY` 8 条组件；匹配 title、meta、keywords。
- 排序分数：标题精确 0、标题前缀 1、标题包含 2、meta 包含 3、keywords 包含 4；同分保持原顺序。
- 上下键移动 `activeIndex`，Enter 导航，Esc 关闭；鼠标 hover 同步选中，点击结果导航并关闭。
- search input 使用 `type="search"`，通过 `::-webkit-search-cancel-button { appearance: none }` 隐藏浏览器自带清除按钮，只保留自定义关闭按钮。

### 6.3 总览视图

`src/v1/pages/ComponentsPage.tsx`：

- 标题改为 `组件总览`，说明 8 个基础组件与“实时预览、状态、API、代码、无障碍”的能力。
- 统计：8 组件 / 5 分类 / 25 状态 / 25 依赖 token，来自 `COMPONENT_COUNTS`。
- 工具条：
  - 搜索框，匹配 `name`、`title`、`summary`、`tags`。
  - 状态下拉，当前只有 `stable`，保留筛选能力。
- 分类按钮组：`全部` + 五个分类，按钮使用 `aria-pressed`。
- 结果行：显示当前数量、分类、状态与关键词。
- 卡片网格：序号、英文名 + 中文名、分类、状态、摘要、token / state 数量、打开箭头。
- 空结果：说明与“清空筛选”按钮，清空后回到 8 个组件。
- 页头不再保留“浏览组件 / 看组件规范”两个 CTA；总览本身就是壳的第一个视图，左侧树已经承担导航。

筛选是页面本地 state；从总览切到详情再回来会重置。这是 v0.3.1 的已知限制，不是数据丢失。

### 6.4 详情视图

`src/v1/pages/ComponentDetailPage.tsx` 拆成两层：

- 外层 `ComponentDetailPage`：只做 slug 存在性判断，找不到就交给 404。
- 内层 `ComponentDetailContent`：所有 hooks 与渲染逻辑放在这里，满足 Hooks 规则且避免条件调用。

v0.3.1 起，详情页不再自己渲染 `.bl-component-layout` 与 `<aside>`；它只输出中间列的内容：

1. 面包屑：`Components / <Category> / <slug>`。
2. 标题：英文大标题 + 中文名。
3. 摘要、`status` chip、`since`、分类、路径。
4. 操作：复制 React、返回目录。
5. 预览区：标题、`LIVE PREVIEW`、`Full` / `390` 切换、真实 React 预览。
6. 状态 chips：来自 `states`，只做展示，不强制切换预览。
7. “怎么用”：适合 / 避免两列。
8. API：四列表格，窄屏横向滚动。
9. 代码：`React` / `CSS` 两步按钮，`role="group"` + `aria-pressed`；复制调用 `navigator.clipboard.writeText`，成功后 toast。
10. 无障碍：`a11y` 列表。
11. 上下篇：按 `COMPONENT_LIBRARY` 顺序，首尾隐藏对应方向。

右侧栏移到 `src/v1/components/ComponentAside.tsx`，由壳在 `view="detail"` 时渲染：

- 本页：预览 / 怎么用 / API / 代码 / 无障碍锚点。
- 依赖 token：`--mk-*` chips。
- 键盘：`keyboard` 列表。
- 相关组件：同分类的其他组件；没有时显示“这个分类目前只有 X”。

### 6.5 宽度与断点

站点根字号 14px，但媒体查询的 rem 按浏览器初始 16px 计算。页面不设最大宽度：`.bl-main` 与 header 内层都是 `width: 100%`，只用 `--mk-page-pad` 控制左右边距。

| 条件 | 行为 |
| --- | --- |
| `>75rem`（>1200px） | 设计页 `15rem / minmax(0,1fr)`；组件详情 `15rem / minmax(0,1fr) / 15rem` |
| `62–75rem`（992–1200px） | 设计页仍为两栏，侧栏收窄到 `12.5rem`；组件详情右栏移到内容下方，占内容列，内部两列 |
| `<62rem`（<992px） | 左树隐藏，显示移动触发条；所有文档页变单列 |
| `<44rem`（<704px） | 右栏内部变单列；工具条、卡片、两列内容全部单列 |

左侧栏在宽屏使用 `position: sticky`，起始位置在顶部导航下方；最小与最大高度都为 `100svh - topbar - space-6`，内部可滚动，右边框一直延伸到视口底部。移动端触发条 sticky 在顶部导航下方，详情 section 增加 `scroll-margin-block-start`，锚点跳转不会被双层 sticky 遮住。

全宽实测：1440 下 `.bl-main` 1440、shell 1344、设计侧栏约 210、组件内容约 860；1920 下 main 1920、shell 1824；390 下 main 390、shell 350；均无横向溢出。

## 7. 样式与原语

`src/v1/components.css` 分两层职责：

1. `.ui-*`：可复制的组件原语，页面预览与代码片段保持一致。
2. `.bl-docs-*`：全站文档壳布局（设计 / 组件侧栏、折叠组、移动触发条、抽屉、两栏 / 三栏网格），只服务于设计站。
3. `.bl-component-*`：组件总览与详情内容布局，只服务于设计站，不进入代码片段。
4. `.bl-header__search` 与 `.bl-search-dialog__*`：顶部搜索触发按钮与原生 dialog 搜索面板，位于 `src/v1/styles.css`。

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
| 文档壳 | `.bl-docs-shell`、`.bl-docs-sidebar`、`.bl-docs-nav__*`、`.bl-docs-mobile-bar`、`.bl-docs-drawer` |
| 顶部搜索 | `.bl-header__search`、`.bl-search-dialog`、`.bl-search-dialog__result`、`.bl-search-dialog__group` |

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
7. 可选：在 `ComponentsPage.tsx` 的 `COMPONENT_ICONS` 中给 `switch` 指定图标；不指定会回退到通用组件图标。
8. 跑 `yarn design:content` 重生成 manifest 与 catalog。
9. 跑 `yarn workspace @meark/design-app typecheck`、`yarn design:check`、`yarn design:rules`。
10. 用 Playwright 打开 `/components/switch`，验证预览、键盘、复制、侧栏新条目、390 抽屉与亮色主题。

不需要改 `DocsShell`、`ComponentDetailPage`、路由或计数；左侧树、总览卡片、上下篇、搜索结果都从数据层读取。`ComponentsPage` 只在需要专属图标时改一行。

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
- `apps/design/src/v1/components/DocsShell.tsx`（v0.3.1）
- `apps/design/src/v1/components/ComponentAside.tsx`（v0.3.1）
- `apps/design/src/v1/components/SearchDialog.tsx`（v0.3.1）

删除：

- `apps/design/src/v1/components/ComponentsShell.tsx`（由 `DocsShell.tsx` 取代）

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

本地 2026-12-06（v0.3.1）：

| 命令 | 结果 |
| --- | --- |
| `yarn workspace @meark/design-app typecheck` | 通过 |
| `yarn build:design` | 通过，63 modules；CSS 74.29 kB，JS 435.14 kB |
| `yarn design:content:check` | 8 组件、5 分类、25 状态、25 token，全部通过 |
| `yarn design:check` | 30 项，红 0 |
| `yarn design:rules` | 43 项，红 0，黄 0 |
| `vite preview` 生产构建 | 9 条路由 200；DocsShell 挂载与排除路由正确；搜索 dialog 可用；console / page error 0 |

Playwright 功能验证（v0.3.0 已覆盖 + v0.3.1 新增）：

- v0.3.0：目录 8 张卡；搜索 `dialog` 剩 1；Forms 分类 3；8 个详情页标题、预览、代码存在；CSS tab 可切换；复制 CSS 出现 toast；390 预览切换；Tabs 方向键；Dialog Esc 焦点返回；Toast `role=status`；Tooltip 聚焦出现、Esc 关闭；非法 slug 404；console / page error 0。
- v0.3.1 桌面：总览左树 8 个组件、5 个分类、总览 `aria-current=page`；点击 Input 进入 `/components/input`，侧栏 Input `aria-current=page`，右栏可见；点总览返回 `/components`，8 张卡；水平溢出 0。
- v0.3.1 一级导航：`/colors`、`/icons`、`/tokens` 下“设计”active；`/components`、`/components/:slug` 下“组件”active；`/` 下“总览”active；`/motion` 下 Motion active。
- v0.3.1 设计侧栏：Colors 页侧栏 4 个链接（Colors / Icons / Tokens / Colors 工作台）、“全局样式”与“工具”两组；点击“全局样式”后 `aria-expanded=false` 且列表隐藏，再点恢复；Colors 当前项为 `aria-current=page` 与强调 pill。
- v0.3.1 搜索：`/` 与 `Cmd+K` 均打开 dialog，输入框自动聚焦；输入 `button` 时 Button 组件第一，Enter 跳到 `/components/button` 并关闭；输入 `dialog` 时 Dialog 组件第一；点击 Colors 结果跳 `/colors`；Esc 关闭（输入框有 query 时也直接关闭）；输入框内按 `/` 不会重复打开。
- 全宽：1440 下 `.bl-main` 1440、shell 1344（左右各 48）；1920 下 main 1920、shell 1824；390 下 main 390、壳 350；均无横向溢出。断点实测 1201 为三栏、1200 右栏下移、993 左树仍在、992 左树隐藏并显示触发条。
- v0.3.1 中宽：1024px 下组件详情右栏移到内容下方，左树仍在，水平溢出 0。
- v0.3.1 移动：390px 下左树隐藏、触发条显示“Button · 按钮”或“Colors”；打开抽屉后总览、5 个分类与 8 个组件可见，当前项高亮；点击 Toast 后跳到 `/components/toast`、抽屉关闭、`aria-expanded=false`；再打开按 Esc，焦点回到 `.bl-docs-mobile-trigger`；点击遮罩同样关闭并复位；水平溢出 0。
- v0.3.1 详情回归：aside 锚点点 API 后 `#api` 顶部约 80px；复制 React 得到完整代码；Dialog 打开/ Esc 关闭；Tooltip 悬停出现；Tabs 点击 API 后 `aria-selected=true`；浏览器后退/前进在工具提示与 Tabs 之间正常。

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

v0.3.0 部署记录（2026-12-06）：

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
- 总览筛选是本地 state，切到详情再返回会重置；暂不写入 URL。
- 右栏“本页”没有滚动监听高亮，只提供锚点跳转。
- `62–75rem` 时右栏落到详情内容之后，长页面需要滚到底才能看到 token 与键盘信息；这是避免中等宽度内容列过窄的取舍。
- 组件数量固定为 8；Switch、Slider、Menu 等留给后续版本。
- Motion 仍是占位页。
- 设计站仍是静态 SPA，不读 D1；组件内容需要改仓库并重新部署。
- 旧 `src/App.tsx`、`public/effects` 与旧 `bl-` 组件仍保留，未在 v0.3 清理。
