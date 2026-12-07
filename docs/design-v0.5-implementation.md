# MeArk Design v0.5 实现与复刻手册（Components v0.2）

> 状态：v0.5.0 已发布（2026-12-07）；v0.5.1 修复已上线；v0.5.2 UI 门禁与 Tooltip 修复已上线 · Worker `2282123a-2fd3-4fc8-915e-82688f77203f`
>
> 本文记录 v0.5.0 的实际代码、交互状态、CSS 结构、验收证据与复刻步骤；v0.5.1 的两个视觉修复见 [design-v0.5.1-fixes](design-v0.5.1-fixes.md)。范围与验收口径见 [design-v0.5-scope](design-v0.5-scope.md)。代码优先于本文；发现不一致时先核对 `apps/design/content/components.json`、`apps/design/src/v1/components/showcase/*`、`apps/design/src/v1/components.css` 与 `apps/design/src/v1/data/component-code.ts`。

## 1. 这一版做了什么

v0.5 只做 Components v0.2，不新增依赖、不改 Worker / D1、不拆独立站点：

1. 组件内容从 8 个扩到 12 个，新增 Switch、Slider、Dropdown、Pagination。
2. 为四个组件补实时 React demo、可复制的 React + CSS 代码、API 表、键盘与无障碍说明。
3. 新增 `.ui-switch*`、`.ui-slider*`、`.ui-dropdown*`、`.ui-pagination*` 原语，沿用现有 token 与 4px 网格。
4. 版本与入口同步到 v0.5.0；首页第一张更新卡改为 Components v0.2，搜索组件总数改为动态值。
5. 修复 Dropdown 菜单被预览画布 `overflow: auto` 裁切的问题。

不包含：第三方无头组件、真实剪贴板 / 删除 / 导出副作用、服务端分页、无限滚动、Dropdown 的视口翻转定位。

## 2. 文件地图

| 文件 | 作用 |
| --- | --- |
| `apps/design/content/components.json` | 12 个组件的唯一内容源；新增四个条目的全部字段 |
| `apps/design/src/v1/components/showcase/SwitchDemo.tsx` | Switch 实时预览：受控开关、整行点击、状态文案 |
| `apps/design/src/v1/components/showcase/SliderDemo.tsx` | Slider 实时预览：range、output、两侧刻度、禁用态 |
| `apps/design/src/v1/components/showcase/DropdownDemo.tsx` | Dropdown 实时预览：动作菜单、焦点管理、外点关闭、动作反馈 |
| `apps/design/src/v1/components/showcase/PaginationDemo.tsx` | Pagination 实时预览：当前页、省略号窗口、首尾禁用 |
| `apps/design/src/v1/components/showcase/index.ts` | 注册四个 `COMPONENT_DEMOS` 条目 |
| `apps/design/src/v1/data/component-code.ts` | 四个组件的 React + CSS 可复制代码 |
| `apps/design/src/v1/components.css` | 四个 `.ui-*` 原语；Dropdown 预览画布适配；移动端规则 |
| `apps/design/src/v1/pages/ComponentsPage.tsx` | `COMPONENT_ICONS` 新增四个 slug 映射 |
| `apps/design/src/v1/components/SearchDialog.tsx` | 组件总数改为 `COMPONENT_COUNTS.total`；页面关键词补齐 |
| `apps/design/src/v1/components/Shell.tsx` | 桌面 / 移动版本号 v0.5.0 |
| `apps/design/src/v1/components/DocsShell.tsx` | 设计 section 侧栏 meta v0.5.0 |
| `apps/design/src/v1/pages/MotionPage.tsx` | Motion 页头站点版本 v0.5.0 |
| `apps/design/src/v1/pages/HomePage.tsx` | 第一张更新卡 Components v0.2；footer v0.5.0 |
| `apps/design/package.json` | 版本 `0.5.0` |
| `apps/design/src/v1/generated/manifest.json` | 由内容脚本生成，含 12 个组件与统计 |
| `apps/design/docs/generated-catalog.md` | 由内容脚本生成，含四个新组件 |
| `docs/design-v0.5-scope.md` | 范围与 C-01–C-22 验收 |
| `docs/design-v0.5-implementation.md` | 本文 |

## 3. 数据层

### 3.1 组件顺序

`components.json.components` 的最终顺序：

```text
button, input, select, switch, slider, checkbox-radio,
dialog, dropdown, tabs, pagination, toast, tooltip
```

插入位置不是追加末尾：

- `switch`、`slider` 插在 `select` 与 `checkbox-radio` 之间，保持 Forms 连续。
- `dropdown` 插在 `dialog` 与 `tabs` 之间，归入 Overlays。
- `pagination` 插在 `tabs` 与 `toast` 之间，归入 Navigation。

这会改变已有组件的“上一个 / 下一个”关系，例如 Select 的下一个是 Switch、Switch 的下一个是 Slider、Tabs 的下一个是 Pagination；路由本身不变。

### 3.2 字段与统计

四个组件都使用现有 16 字段 schema，`status: "stable"`，`since: "0.5.0"`。汇总：

```text
12 个组件
5 个分类：Actions / Forms / Overlays / Navigation / Feedback
38 个状态
30 个唯一依赖 token（114 个引用）
```

`apps/design/src/v1/data/components.ts` 不需要改结构：它继续从 JSON 派生 `COMPONENT_LIBRARY`、`COMPONENT_CATEGORIES`、`COMPONENT_MAP`、`COMPONENT_COUNTS`。分类顺序仍按首次出现，计数全部动态。

### 3.3 新增组件必须同时补的三处

`ComponentDetailPage` 同时检查：

```ts
const Demo = COMPONENT_DEMOS[slug];
const code = COMPONENT_CODE[slug];
if (!component || !Demo || !code) return <NotFoundPage />;
```

因此新增组件只有 JSON 不够，必须同时具备：

1. `showcase/index.ts` 里的 demo 注册。
2. `data/component-code.ts` 里的 React + CSS 代码。
3. `ComponentsPage.tsx` 里的 `COMPONENT_ICONS` 映射；缺省才回退 `component`。

本轮映射：

```ts
switch: "dot",
slider: "sliders",
dropdown: "menu",
pagination: "chevron-right",
```

图标全部来自现有 42 个图标，不新增 SVG。

## 4. 组件实现

### 4.1 Switch

**真实结构**：

```tsx
<label className="ui-switch">
  <input className="ui-switch__input" type="checkbox" role="switch" />
  <span className="ui-switch__track" aria-hidden="true">
    <span className="ui-switch__thumb" />
  </span>
  <span className="ui-switch__copy">
    <span className="ui-switch__label">实时预览</span>
    <span className="ui-switch__description">改动会立即反映到当前页面。</span>
  </span>
</label>
```

**状态**：

- `checked` 由原生 checkbox 的 `checked` 控制；`role="switch"` 让读屏把它报告为开关。
- 关闭：轨道 `--mk-surface-2`、滑块 `--mk-text-3`。
- 开启：轨道 `--mk-accent`、1px inset ring `--mk-accent`、滑块 `--mk-bg`；滑块 `translate(var(--ui-switch-travel), -50%)`，不写死位移。
- 聚焦：`.ui-switch__input:focus-visible + .ui-switch__track` 画 2px `--mk-accent` 外框，`outline-offset: 2px`。
- 禁用：轨道 `opacity: 0.4`，整行 `cursor: not-allowed`。

**尺寸**：轨道 `2.5rem × 1.5rem`，滑块 `1rem × 1rem`，圆角 `--mk-radius-pill`。轨道用 `border: 0` + `box-shadow: inset 0 0 0 1px` 画描边，避免 1px 边框把 `padding-box` 压成非对称；滑块用 `inset-block-start: 50%` + `translateY(-50%)` 垂直居中。水平位移 `--ui-switch-travel: calc(2.5rem - 1rem - var(--mk-space-2))`，保证关闭态左 4px、开启态右 4px。

**交互**：点击整行标签由原生 label 触发 input；键盘 Space 切换；demo 使用 `useState(true)`，底部 `aria-live="polite"` 文案显示“实时预览已开启 / 关闭”。

### 4.2 Slider

**真实结构**：

```tsx
<div className="ui-slider">
  <div className="ui-slider__head">
    <label htmlFor={id}>内容间距</label>
    <output className="ui-slider__value" htmlFor={id}>16px</output>
  </div>
  <input id={id} className="ui-slider__input" type="range" min={4} max={32} step={4} />
  <span className="ui-slider__scale" aria-hidden="true"><span>4</span><span>32</span></span>
</div>
```

**状态与数值**：

- 主滑块初始 16，min 4，max 32，step 4；按 ArrowRight 后为 20，`<output>` 与 `aria-valuetext` 都变为 `20px`。
- 禁用滑块固定 12px，范围 0–24，保留可见输出和刻度。
- 输入值由 `useState` 控制；`Number(event.target.value)` 写入状态，不用字符串参与计算。

**样式**：

- `.ui-slider__input` 使用 `appearance: none`，高度 `1.5rem`，透明背景。
- WebKit：`::-webkit-slider-runnable-track` 8px、`--mk-line-strong`；`::-webkit-slider-thumb` 16px、2px `--mk-accent` 边框、`--mk-bg` 填充、`margin-block-start: -0.25rem` 居中。
- Firefox：`::-moz-range-track` 与 `::-moz-range-thumb` 使用相同参数。
- 聚焦：2px accent 外框，`outline-offset: 4px`；禁用：`opacity: 0.4`。

### 4.3 Dropdown

**定位**：动作菜单，不是 Select。菜单项执行命令，当前值不写回触发器；需要选值时继续使用 `Select`。

**真实结构**：

```tsx
<button aria-haspopup="menu" aria-expanded={open} aria-controls={open ? menuId : undefined}>
  更多操作
</button>
{open && (
  <div id={menuId} role="menu" aria-labelledby={triggerId}>
    <button role="menuitem" tabIndex={-1}>复制链接</button>
    <button role="menuitem" tabIndex={-1}>查看代码</button>
    <button role="menuitem" tabIndex={-1}>归档草稿</button>
  </div>
)}
```

**状态机**：

| 事件 | 结果 |
| --- | --- |
| 点击触发器 | 打开，`aria-expanded=true`，焦点进入第一项 |
| Enter / Space | 原生按钮 click，打开 |
| ArrowDown | 打开并聚焦第一项 |
| ArrowUp | 打开并聚焦最后一项 |
| ArrowDown / ArrowUp（菜单内） | 在 3 项内循环 |
| Home / End | 聚焦第一 / 最后一项 |
| Enter / Space（菜单项） | 执行动作、关闭、焦点回触发器 |
| Esc | 关闭、焦点回触发器 |
| 点击外部 | `pointerdown` 命中 root 外，关闭 |
| Tab | 关闭；焦点继续离开 root |

**演示项**：

- 复制链接（copy，`⌘C`）
- 查看代码（code，`⌘E`）
- 归档草稿（trash / danger，`⌘⌫`）

Demo 不调用真实剪贴板或删除接口，只在底部显示“已执行：查看代码”一类可观察文案；危险项只演示样式和末端位置，不产生真实副作用。

**样式**：触发器根节点 `width: fit-content`，避免作为 grid 子项被拉伸；菜单 `position: absolute`、`inset-block-start: calc(100% + 4px)`、`inset-inline-start: 0`、`min-width: 16rem`、`max-width: calc(100vw - 32px)`、`--mk-surface`、`--mk-line-strong`、`--mk-shadow-2`、`--mk-radius-sm`。菜单左边缘与触发器左边缘对齐；`16rem` 下限保证动作说明不被压成多行、菜单高度不越过画布。菜单项最小高度 `--mk-control-md`，hover / focus 使用 `--mk-surface-2` 与 `--mk-line`。

**预览画布修正**：`.bl-demo-frame__canvas` 默认 `overflow: auto` 会把绝对定位菜单裁掉。Dropdown 页面用 `:has(.ui-dropdown)` 覆盖：

```css
.bl-demo-frame__canvas:has(.ui-dropdown) {
  place-items: start center;
  overflow: visible;
  padding-block-start: var(--mk-space-6);
}
```

`<=30rem` 再给 `min-height: 22rem`，菜单向下展开时不压住底部状态 chips；`1440` 画布高度约 266px，菜单底部仍在画布内。

### 4.4 Pagination

**窗口算法**：

```ts
type PageItem = number | "ellipsis";

function buildPages(current: number, total: number): PageItem[] {
  if (total <= 5) return Array.from({ length: total }, (_, index) => index + 1);
  if (current <= 3) return [1, 2, 3, 4, "ellipsis", total];
  if (current >= total - 2) return [1, "ellipsis", total - 3, total - 2, total - 1, total];
  return [1, "ellipsis", current - 1, current, current + 1, "ellipsis", total];
}
```

演示固定 `total = 8`，初始 `page = 3`：

- 第 3 页：`1 2 3 4 … 8`
- 第 4 页：`1 … 3 4 5 … 8`
- 第 8 页：`1 … 5 6 7 8`

**真实结构**：

```tsx
<nav className="ui-pagination" aria-label="分页">
  <button aria-label="上一页" disabled={page === 1}>…</button>
  {items.map((item) => item === "ellipsis"
    ? <span className="ui-pagination__ellipsis" aria-hidden="true">…</span>
    : <button aria-label={"第 " + item + " 页"} aria-current={item === page ? "page" : undefined}>{item}</button>
  )}
  <button aria-label="下一页" disabled={page === total}>…</button>
</nav>
```

**状态**：第一页禁用上一页；最后一页禁用下一页；当前页 `aria-current="page"`，背景 `--mk-accent-soft`、文字 `--mk-accent`；按钮 32px 高、间距 4px，`flex-wrap` 保证 320 宽不溢出。

## 5. 样式与响应式

### 5.1 新增原语

全部追加在 `apps/design/src/v1/components.css` 的 `@layer bl` 内：

- `.ui-switch`、`.ui-switch__input`、`.ui-switch__track`、`.ui-switch__thumb`、`.ui-switch__copy`、`.ui-switch__label`、`.ui-switch__description`
- `.ui-slider`、`.ui-slider__head`、`.ui-slider__value`、`.ui-slider__input`、`.ui-slider__scale`
- `.ui-dropdown`、`.ui-dropdown__menu`、`.ui-dropdown__item`、`.ui-dropdown__copy`、`.ui-dropdown__label`、`.ui-dropdown__description`、`.ui-dropdown__shortcut`
- `.ui-pagination`、`.ui-pagination__button`、`.ui-pagination__button--nav`、`.ui-pagination__ellipsis`

### 5.2 断点

- `>30rem`：Dropdown 菜单右对齐触发器，显示快捷键；预览画布顶部留 24px。
- `<=30rem`：菜单改为左对齐、`width: max-content`、隐藏快捷键；画布 `min-height: 22rem`，保证菜单完整落在画布内。
- 四个 demo 在 320 / 390 / 768 / 1024 / 1440 / 1920 纵向排列，不出现横向滚动；Pagination 在窄屏自动换行。

### 5.3 颜色与 token

所有颜色、字号、间距、圆角、时长均走 `--mk-*` / `--bl-text-*`。新增引用：

```text
--mk-accent, --mk-accent-soft, --mk-accent-strong, --mk-accent-line,
--mk-bg, --mk-surface, --mk-surface-2, --mk-text, --mk-text-2, --mk-text-3,
--mk-line, --mk-line-strong, --mk-danger, --mk-control-md, --mk-control-sm,
--mk-radius-xs, --mk-radius-sm, --mk-radius-pill, --mk-shadow-2,
--mk-dur-fast, --mk-ease, --mk-font-mono, --mk-leading-base, --mk-leading-snug,
--mk-z-overlay, --mk-space-1/2/3/6/8, --bl-text-xs/sm/md
```

## 6. 版本与入口同步

| 位置 | 值 |
| --- | --- |
| `apps/design/package.json` | `0.5.0` |
| `Shell.tsx` 桌面 header | `v0.5.0` |
| `Shell.tsx` 移动抽屉 | `MeArk Design v0.5.0 · 2026` |
| `DocsShell.tsx` | `v0.5.0` |
| `MotionPage.tsx` 页头 | `v0.5.0` |
| `HomePage.tsx` footer | `v0.5.0` |
| `HomePage.tsx` 第一张更新卡 | `Components v0.2` / `v0.5.0` / `NEW` / `/components` |
| `SearchDialog.tsx` Components 页面 meta | `${COMPONENT_COUNTS.total} 个基础组件与用法` |
| `README.md` / `AI_CONTEXT.md` | 12 个基础组件 / v0.5.0 |

## 7. 验收记录（本地）

执行环境：Node `26.13.1`，Yarn `1.22.22`，Chromium 1255，生产 preview `http://127.0.0.1:5181`。

### 7.1 静态门禁

| 命令 | 结果 |
| --- | --- |
| `yarn workspace @meark/design-app typecheck` | 通过 |
| `yarn design:content:check` | 通过：78 个颜色 token、42 个图标、12 个组件 |
| `yarn design:rules` | 43 项，红 0，黄 0 |
| `yarn design:check` | 30 项，红 0 |
| `yarn build:design` | 70 modules；CSS 94.54 kB；JS 478.79 kB |

### 7.2 交互证据

Playwright 实测：

```text
Switch: 初始 true → 点击 label 后 false → 聚焦按 Space 后 true
Slider: 初始 16 → ArrowRight 后 20；output=20px；aria-valuetext=20px
Dropdown: aria-expanded=true；3 个 menuitem；首项获得焦点；
          ArrowDown 到“查看代码”；End 到“归档草稿”；Esc 关闭且焦点回“更多操作”；
          点击“查看代码”后文案“已执行：查看代码”，菜单关闭；点击外部关闭
Pagination: 3 → 下一页 4 → 第 8 页 8（下一页禁用）→ 上一页 7 → 第 1 页 1（上一页禁用）
Search: 输入 switch，第一项“Switch · 开关”，meta 为 Forms 与摘要
```

### 7.3 响应式与错误

四个详情页与 `/components` 总览在 1920 / 1440 / 1024 / 768 / 390 / 320 的 `documentElement.scrollWidth - innerWidth` 均为 0；console / page error 为 0。Dropdown 展开后菜单底部在画布内：1440 为 734 / 744，390 为 752 / 832，320 为 803 / 883。

### 7.4 截图

本地验收截图（`/tmp`，不提交）：

- `v05-components-1440.png`、`v05-components-390.png`
- `v05-switch-1440.png`、`v05-switch-390.png`
- `v05-slider-1440.png`、`v05-slider-390.png`
- `v05-dropdown-open4-1440.png`、`v05-dropdown-open4-390.png`、`v05-dropdown-open4-320.png`
- `v05-pagination-1440.png`、`v05-pagination-390.png`
- `v05-*-dark2.png`、`v05-dropdown-dark-open2.png`、`v05-home-dark2.png`

## 8. 复刻步骤

1. 在 `components.json` 按分类插入四个组件对象，字段齐全，`since` 写 `0.5.0`。
2. 运行 `yarn design:content`，生成 `generated/manifest.json` 与 `apps/design/docs/generated-catalog.md`。
3. 在 `showcase/` 新建四个 demo，并在 `showcase/index.ts` 注册。
4. 在 `component-code.ts` 增加四个 `{ react, css }`，React 代码必须可独立复制运行，CSS 使用 `--mk-*`。
5. 在 `ComponentsPage.tsx` 补 `COMPONENT_ICONS`；图标必须已存在于 `content/icons.json`。
6. 在 `components.css` 补四个 `.ui-*` 原语和 Dropdown 预览画布规则；移动端补 `<=30rem` 菜单与画布高度。
7. 同步版本号与首页更新卡、搜索计数、Motion 页头、README / AI_CONTEXT / CHANGELOG / docs 索引。
8. 跑 `typecheck`、`design:content:check`、`design:rules`、`design:check`、`build:design`。
9. 从 `/components` 进入四个详情页，按 C-01–C-21 做 Playwright 验收；截图 1440 / 390，检查 320 / 768 / 1024。
10. 部署后跑 `yarn smoke`、`yarn design:check:seo`、`yarn visual:check`；按版本规则创建并推送 `meark-design-v0.5.0` tag。

## 9. 已知限制

1. Dropdown 菜单按触发器下方定位，不做视口底部翻转；当前预览画布已通过顶部对齐和移动端最小高度避免裁切，但真实页面在极窄视口底部仍应由宿主决定是否翻转。
2. Dropdown 的菜单项快捷键只是视觉提示，没有绑定全局键盘快捷键；避免 Demo 抢占页面快捷键。
3. Switch / Slider 的代码片段是可复制的独立示例，不是发布到 npm 的包；项目中真实交互以 showcase 为准。
4. Pagination 演示固定 8 页；`buildPages` 是纯函数，接入真实数据时需由宿主提供 `total` 与 `page`。
5. `design:check` 的 V-03 仍允许基线内 3 处字面量；新增代码没有新增字面量，但基线未主动收紧。

## 10. 发布记录

已发布 `design.meark.cn`（2026-12-07）：

- 功能提交：`aeee23d` `feat(design): 新增 Switch、Slider、Dropdown 与 Pagination`。
- Worker：`meark-design`，当前版本 `f1d01154-efa9-4e31-8f8e-85e8096d8788`；上一可回滚 `bd85ee38-f4b1-4edf-98f1-c8bb4f719127`（v0.4.0）。
- 构建：70 modules；CSS 94.54 kB（gzip 14.13 kB）；JS 478.79 kB（gzip 133.86 kB）；上传 3 个新静态资产。
- `yarn smoke`：7 项全部 PASS（admin health、web / wiki / design 首页、design API 410、blocks 301、blocks API 410）。
- `yarn design:check:seo`：34 项，红 0；design V-06 的 h1 运行时复核通过（`MeArk Design` / `组件总览` / 四个详情页均有 h1）。
- `yarn visual:check`：16 张 0.00%；仅刷新 design 的 4 张首页基线与 `meta.json`。
- 线上 Playwright：Switch true → false → true；Slider 16 → 20（output / aria 均 `20px`）；Dropdown 3 项、首项聚焦、ArrowDown / End、Esc 回焦、Tab / 外点关闭；Pagination 3 → 4 → 8（下一页禁用）→ 7 → 1（上一页禁用）；四个详情页在 1440 / 390 横向溢出 0；总览 12 卡、390 横向溢出 0；console / page error 0。
- Tag：`meark-design-v0.5.0`，annotated，指向本次发布提交（tag 推送后以远端为准）。


### v0.5.1（2026-12-07）

修复 Switch 白点偏移与 Dropdown 菜单定位；只改样式、可复制代码与版本号，不新增组件或接口。当前 Worker `b8f80fff-a762-4a28-9cdf-10a02cdbacaa`，上一可回滚 `f1d01154-efa9-4e31-8f8e-85e8096d8788`。根因、几何验收与发布证据见 [design-v0.5.1-fixes](design-v0.5.1-fixes.md)。


### v0.5.2（2026-12-07）

补 UI 几何 / 动效合同、12 个组件页审计与 42 张组件级视觉基线；修复门禁抓到的窄屏 Tooltip 裁切。站点版本升至 `0.5.2`，Worker `2282123a-2fd3-4fc8-915e-82688f77203f`。实现与命令见 [design-v0.5.2-qa](design-v0.5.2-qa.md)。
