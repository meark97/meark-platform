# MeArk Design v0.4 实现与复刻手册（Motion v0.1）

> 状态：已发布 `design.meark.cn` · 最后核对 2026-12-07
>
> 本文记录 v0.4.0 的实际代码、交互状态、CSS 结构、验收证据与复刻步骤。范围与验收口径见 [design-v0.4-scope](design-v0.4-scope.md)。代码优先于本文；发现不一致时先核对 `apps/design/src/v1/pages/MotionPage.tsx`、`data/motion.ts` 与 `motion.css`。

## 1. 这一版做了什么

v0.4 只做 Motion v0.1，不新增组件，不改 Worker / D1，不拆独立站点。Motion 仍是一级入口 `/motion`，从占位页换成可交互文档页，补齐四件事：

1. 把共享层已有的三档时长与一条缓动曲线变成可查阅、可演示的 token。
2. 用反馈、进入 / 退出、顺序出现三个真实场景解释动效职责。
3. 把系统 `prefers-reduced-motion` 与页面内“减少动效”开关接到同一个最终状态。
4. 把版本号、首页更新卡、资产行、搜索描述同步到 v0.4.0。

不包含：动画库、滚动劫持、视差、自动轮播、无限循环装饰、动效编辑器、时间轴、GIF / 视频导出。

## 2. 文件地图

| 文件 | 作用 |
| --- | --- |
| `apps/design/src/v1/data/motion.ts` | 动效数据源：三档时长、缓动、三个场景、四条规则、三个代码片段、计数 |
| `apps/design/src/v1/pages/MotionPage.tsx` | Motion 页面、状态机、原生 `<dialog>`、顺序重播、代码复制、减少动效控制 |
| `apps/design/src/v1/motion.css` | 页面布局、节奏轨道、场景卡、对话框进出、顺序动画、reduced-motion 覆盖、响应式 |
| `apps/design/src/main.tsx` | 在 `components.css` 后导入 `./v1/motion.css` |
| `apps/design/src/v1/V1App.tsx` | `route === "motion"` 渲染 `<MotionPage />` |
| `apps/design/src/v1/pages/PlaceholderPage.tsx` | 删除 Motion 占位；只保留 `NotFoundPage` |
| `apps/design/src/v1/components/Shell.tsx` | 顶部版本与移动抽屉版本改为 v0.4.0 |
| `apps/design/src/v1/components/DocsShell.tsx` | 设计 section 侧栏 meta 改为 v0.4.0 |
| `apps/design/src/v1/components/SearchDialog.tsx` | Motion 搜索结果 meta 改为“动效 token、反馈与进出场”，keywords 增加 `duration easing reduced` |
| `apps/design/src/v1/pages/HomePage.tsx` | 第一张更新卡改为 Motion v0.1；资产行 Motion 显示实际场景数；footer v0.4.0 |
| `apps/design/package.json` | 版本 `0.4.0` |
| `docs/design-v0.4-scope.md` | 范围与 M-01–M-14 验收 |
| `docs/design-v0.4-implementation.md` | 本文 |

## 3. 数据层

### 3.1 类型

```ts
export interface MotionDuration {
  id: "fast" | "base" | "slow";
  label: string;
  token: string;
  value: string;
  usage: string;
}

export interface MotionPattern {
  id: "feedback" | "overlay" | "sequence";
  label: string;
  title: string;
  summary: string;
}
```

### 3.2 三档时长与缓动

`MOTION_DURATIONS` 是 `as const satisfies readonly MotionDuration[]` 的 tuple。这样在 `noUncheckedIndexedAccess` 下，`MOTION_DURATIONS[1]` 仍是确定存在的元素，不需要非空断言。

| id | label | token | 值 | 用途 |
| --- | --- | --- | --- | --- |
| `fast` | 快 | `--mk-dur-fast` | `120ms` | 按下、hover、焦点反馈 |
| `base` | 中 | `--mk-dur-base` | `200ms` | 菜单、轻量面板、状态切换 |
| `slow` | 慢 | `--mk-dur-slow` | `400ms` | 对话框、页面级进出 |

`MOTION_EASE`：

```ts
{
  token: "--mk-ease",
  value: "cubic-bezier(0.22, 1, 0.36, 1)",
  label: "进入快，落点稳",
}
```

没有新增曲线。页面中的曲线图是这条 `cubic-bezier` 的示意，不是装饰渐变。

### 3.3 场景与计数

`MOTION_PATTERNS` 为三个 tuple 元素：

1. `feedback` / Feedback / 反馈：按下缩小，松手回弹；只回答“我按到了没有”。
2. `overlay` / Enter / Exit / 进入与退出：面板从触发点附近淡入；Esc、遮罩、关闭按钮走同一条退出路径。
3. `sequence` / Sequence / 顺序出现：一组内容按阅读顺序出现，每行间隔 60ms。

`MOTION_COUNTS`：

```ts
{
  durations: MOTION_DURATIONS.length, // 3
  patterns: MOTION_PATTERNS.length,   // 3
  tokens: MOTION_DURATIONS.length + 1 // 4（三档时长 + 一条曲线）
}
```

首页资产行读取 `MOTION_PATTERNS.length`，当前显示 `Motion 3 patterns`；页头统计读取 `MOTION_COUNTS`，显示 3 时长档 / 3 场景 / 4 token / v0.4.0。

### 3.4 代码片段

`MOTION_CODE` 含三个 key，和页面代码 tab 一一对应：

- `tokens`：`:root` 的 `--mk-ease`、`--mk-dur-fast/base/slow`。
- `sequence`：`@media (prefers-reduced-motion: no-preference)` 下的 `row-in` 动画，`--row` 控制 60ms 间隔。
- `dialog`：`opacity + transform + display + overlay` 过渡、`transition-behavior: allow-discrete`、`[open]` 与 `@starting-style`。

代码片段与 `motion.css` 的真实实现保持同一写法；`dialog` 片段不把 `allow-discrete` 写进 `transition` 简写，避免旧浏览器丢掉整条过渡。

## 4. 页面结构与状态机

### 4.1 页面层级

```text
.bl-page.bl-motion[data-motion="full" | "reduced"]
├─ PageHeader
│  ├─ h1 Motion
│  ├─ lead
│  ├─ actions
│  │  ├─ button 重播顺序
│  │  └─ button.bl-motion-toggle[aria-pressed][disabled?]
│  └─ meta .bl-stats（3 / 3 / 4 / v0.4.0）
├─ section 先有节奏
│  ├─ .bl-section-head
│  └─ .bl-motion-rhythm
│     ├─ .bl-motion-rhythm__choices（3 个 duration button）
│     ├─ .bl-motion-rhythm__stage（axis / track / caption / live region）
│     └─ .bl-motion-rhythm__curve（svg / code / small）
├─ section 三种真实用法
│  └─ .bl-motion-patterns
│     ├─ article feedback
│     ├─ article overlay
│     └─ article sequence（跨两列）
├─ section 落地规则
│  └─ ul.bl-motion-rules（4 条）
├─ section 代码
│  └─ .bl-code-shell.bl-motion-code（tabs / pre / actions）
├─ dialog.bl-motion-dialog（原生 dialog，常驻 DOM）
└─ Toast
```

### 4.2 状态

| state | 类型 / 初始值 | 作用 |
| --- | --- | --- |
| `systemReduced` | `boolean`，首屏读 `matchMedia`，监听 `change` | 系统减少动效 |
| `manualReduced` | `boolean`，`false` | 页面内开关；不持久化 |
| `reduced` | `systemReduced || manualReduced` | 写入根节点 `data-motion` |
| `duration` | `MotionDuration`，`MOTION_DURATIONS[1]` | 当前节奏档，默认 `base` / 200ms |
| `run` | `number`，`0` | 节奏重播 key；变更时强制重挂载 `fill` |
| `sequenceRun` | `number`，`0` | 顺序重播 key；变更时强制重挂载 `<ol>` |
| `codeTab` | `"tokens" \| "sequence" \| "dialog"`，默认 `tokens` | 代码 tab |
| `message` | `useTransientMessage()` | 复制结果 Toast |

`useSystemReducedMotion` 的初始值用惰性函数读取 `window.matchMedia("(prefers-reduced-motion: reduce)").matches`，effect 里再同步一次并挂 `change` 监听；服务端渲染时 `typeof window` 守卫。当前设计站是纯客户端 SPA，但保留这个判断不会引入副作用。

### 4.3 节奏实验

- 三个 `.bl-motion-duration` 都是 `button`，`aria-pressed` 表示当前档位。
- 点击：`playDuration(next)` 同时 `setDuration(next)` 与 `setRun(v => v + 1)`。
- `fill` 元素带 `key={run}`，点击后重新挂载；`data-duration` 选择 `--mk-dur-fast/base/slow`。
- `@keyframes bl-motion-fill` 从 `scaleX(0)` 到 `scaleX(1)`，`animation-fill-mode: both`。
- 轴左侧固定 `0`，右侧显示当前 `duration.value`；caption 显示 `label · value` 与用途。
- 隐藏的 `aria-live="polite"` 文本播报当前时长与用途；装饰性轴、轨道、曲线都 `aria-hidden` 或 `role="img"` + `aria-label`。
- 重播顺序按钮只改 `sequenceRun`，不影响节奏。

### 4.4 反馈

`.bl-motion-feedback__button` 是普通 `button`：

- 默认 `transform: none`。
- `:active` 为 `transform: scale(0.97)`。
- `transition: transform var(--mk-dur-fast) var(--mk-ease)`。
- 鼠标按下、键盘 Space 按住都会进入 `:active`；松开回弹。
- `data-motion="reduced"` 下 `:active` 被覆盖为 `transform: none`，但焦点轮廓与按钮状态仍保留。

### 4.5 进入 / 退出

使用原生 `<dialog>`，不引入弹层库。

打开：

```tsx
dialogRef.current?.showModal();
```

关闭统一走：

```tsx
const closeDialog = () => {
  dialogRef.current?.close();
  dialogTriggerRef.current?.focus();
};
```

触发点：

- 点击“打开面板”按钮。
- 关闭按钮：绝对定位右上角，`aria-label="关闭面板"`，`autoFocus`，焦点进入该按钮。
- “取消”“确认”都调用 `closeDialog`。
- `dialog` 的 `onClick` 只在 `event.target === event.currentTarget` 时关闭，覆盖遮罩点击。
- Esc 由浏览器原生 `dialog` 处理；原生关闭会把焦点还给打开前的元素，实测回到“打开面板”。
- 焦点陷阱：`trapDialogFocus` 在 `Tab` 时取当前 dialog 内可聚焦元素；在最后一个按钮按 Tab 回到关闭按钮，在关闭按钮按 Shift+Tab 回到最后一个按钮，避免焦点跑到背后的页面。

CSS：

- 基础态 `opacity: 0`、`transform: translateY(var(--mk-space-2)) scale(0.98)`。
- `[open]` 为 `opacity: 1`、`transform: none`，并用 `@starting-style` 声明进入起点。
- `transition` 覆盖 `opacity`、`transform`、`display`、`overlay`，`transition-behavior: allow-discrete`。
- `::backdrop` 从 `transparent` 过渡到 `var(--mk-overlay)`，同样使用 `@starting-style`。
- `width: min(32rem, calc(100vw - var(--mk-space-8)))`，`max-height: min(80vh, 36rem)`，`margin: auto`。
- `data-motion="reduced"` 下只保留短淡入：`transform: none`、`transition-duration: var(--mk-dur-fast)`，不缩放、不位移。

### 4.6 顺序出现

四行数据：

1. 打开命令面板 / 用户按下 `/` 或 `Cmd + K`
2. 输入组件名 / 结果随输入更新
3. 选中结果 / 路由切换，焦点回到主内容
4. 关闭面板 / Esc 或再次点击触发按钮

实现：

```tsx
<ol className="bl-motion-sequence" key={sequenceRun}>
  {SEQUENCE_ROWS.map((row, index) => (
    <li className="bl-motion-sequence__item" style={{ "--row": index } as CSSProperties}>
      ...
    </li>
  ))}
</ol>
```

- `key={sequenceRun}` 使“重播”重新挂载列表，动画从头开始。
- CSS 只在 `[data-motion="full"]` 下播放：
  `animation: bl-motion-row-in var(--mk-dur-slow) var(--mk-ease) both;`
  `animation-delay: calc(var(--row) * 60ms + 80ms);`
- 起点 `opacity: 0; transform: translateY(var(--mk-space-3))`，终点 `opacity: 1; transform: none`。
- 延迟为 80 / 140 / 200 / 260ms，视觉上每行间隔 60ms。
- `data-motion="reduced"` 下 `animation: none; opacity: 1; transform: none`，不会把内容留在透明态。

## 5. 减少动效

### 5.1 两个入口

- 系统：`matchMedia("(prefers-reduced-motion: reduce)")`。
- 页面内：`.bl-motion-toggle` 切换 `manualReduced`。

`reduced = systemReduced || manualReduced`。系统已开启时，页面内开关 `disabled`，`aria-pressed=true`，`aria-label` / `title` 为“系统已开启减少动效”；避免让用户误以为关闭开关就能恢复动画。

### 5.2 最终状态

| 演示 | `data-motion="reduced"` |
| --- | --- |
| 节奏轨道 | `animation: none; transform: scaleX(1)`，直接到终点 |
| 反馈按钮 | `:active` 不回缩；焦点与颜色变化保留 |
| 顺序列表 | `animation: none; opacity: 1; transform: none` |
| 对话框 | `transform: none`，过渡缩短到 `--mk-dur-fast`；仍保留淡入与背景 |
| 主题 / 焦点 | 不接管；颜色、边框、焦点轮廓即时变化 |

页面内开关不写 `localStorage`，不改站点主题；刷新页面回到默认（除非系统偏好为 reduce）。

## 6. 布局与响应式

根节点沿用 `.bl-page` 的满宽与 `--mk-page-pad`；v0.4 不恢复首页 1260px 上限。

### 6.1 节奏区

- `>75rem`：`minmax(13rem, .75fr) minmax(0, 1.5fr) minmax(12rem, .75fr)` 三列：档位选择 / 轨道 / 曲线。
- `62–75rem`：两列，曲线跨两列放到下方，`chart` 最大高 4rem。
- `<=62rem`：单列；轨道上下加边框，档位仍三列。
- `<=44rem`：单列档位，节奏区 padding 降为 `--mk-space-3`。

### 6.2 场景卡

- `>62rem`：两列；feedback / overlay 各一列，sequence `grid-column: 1 / -1`，内部 `minmax(16rem, .7fr) / minmax(0, 1.3fr)` 两列：左侧标题与参数，右侧列表。
- `<=62rem`：全部单列，sequence 内部也单列。
- `<=44rem`：卡片 padding 降为 `--mk-space-4`；overlay 改为纵向排列。
- 每张卡使用 `--mk-surface` + 1px `--mk-line`，不新增圆角语言；参数行用 `--mk-font-mono`，token 名用 `--mk-accent`。

### 6.3 对话框

- 桌面 `min(32rem, 100vw - 32px)`。
- `<=44rem` 改为 `calc(100vw - var(--mk-space-6))`，body padding 降为 `--mk-space-4`。
- 320px 实测宽度 296px，页面横向溢出 0。
- 对话框内容在 `max-height` 内滚动；按钮区在窄屏可换行。

### 6.4 代码区

- `.bl-motion-code` 最大 60rem；`pre` 沿用 `.bl-code-block` 的横向滚动。
- 320px 下代码行在块内横向滚动，不把页面撑宽。

## 7. 版本与入口同步

| 位置 | 值 |
| --- | --- |
| `apps/design/package.json` | `0.4.0` |
| `Shell.tsx` 桌面版本 | `v0.4.0` |
| `Shell.tsx` 移动抽屉 | `MeArk Design v0.4.0 · 2026` |
| `DocsShell.tsx` 设计 section meta | `v0.4.0` |
| `HomePage.tsx` 第一张更新卡 | NEW / v0.4.0 / Motion v0.1 / “查看 Motion” |
| `HomePage.tsx` 资产行 | `Motion ${MOTION_PATTERNS.length} patterns` |
| `HomePage.tsx` footer | `v0.4.0` |
| `SearchDialog.tsx` Motion | “动效 token、反馈与进出场” |
| Motion 页头 | `v0.4.0` / `Motion v0.1` |

## 8. 验收记录

本地 2026-12-07，Node 26.13.1、Yarn 1.22.22。

| ID | 结果 | 证据 |
| --- | --- | --- |
| M-01 | 通过 | 顶部 Motion 进入 `/motion`，`aria-current="page"` 在 Motion |
| M-02 | 通过 | 首页、所有文档页 header 均为 `v0.4.0` |
| M-03 | 通过 | 点 400ms 后 `animation-duration: 0.4s`；`key={run}` 重播 |
| M-04 | 通过 | 曲线区显示 `cubic-bezier(0.22, 1, 0.36, 1)` |
| M-05 | 通过 | `:active` 为 `scale(0.97)`，`transition` 用 `--mk-dur-fast` |
| M-06 | 通过 | 打开后 `open=true`、焦点 `关闭面板`、最终 `opacity=1`、`transform=none` |
| M-07 | 通过 | Esc 与遮罩点击均关闭，焦点回到“打开面板” |
| M-08 | 通过 | 重播后四行 opacity 从 0 恢复，延迟 0.08 / 0.14 / 0.2 / 0.26s |
| M-09 | 通过 | 页面开关切到 reduced：`animation: none`、`scaleX(1)`、四行 opacity 1；再关恢复 |
| M-10 | 通过 | `reducedMotion: reduce` 首屏 `data-motion=reduced`、开关 disabled、列表直接可见 |
| M-11 | 通过 | 1440 / 1024 / 768 / 390 / 320 横向溢出 0；320 对话框 296px |
| M-12 | 通过 | Tab 顺序可达；对话框焦点进入关闭按钮并返回；console / page error 0 |
| M-13 | 通过 | `typecheck`、`build:design`、`design:rules` 43 项红 0、`design:check` 30 项红 0 |
| M-14 | 通过 | `/` 第一张卡为 Motion v0.1，资产行 Motion 3 patterns |

补充实测：

- 线上 9 条路由（`/`、`/colors`、`/colors/editor`、`/icons`、`/tokens`、`/components`、`/components/button`、`/motion`、未知路由）均返回 200；404 页面正常渲染。
- 首页第一张卡 `href="/motion"`，点击后路径 `/motion`、导航 active、h1 `Motion`。
- 搜索输入 `motion` 第一项为 Motion，meta 为“动效 token、反馈与进出场”；Enter / 点击进入 `/motion` 并关闭搜索。
- 对话框遮罩点击关闭、焦点返回；系统 reduce 下打开仍为最终可见状态。
- 线上 `https://design.meark.cn/motion` 1440 / 390 截图通过；9 条前端路由 200；console / page error 0。
- 构建：66 modules，CSS `88.98 kB`，JS `450.07 kB`（v0.4.0 最终本地构建）。

## 9. 复刻步骤

1. 在 `apps/design/src/v1/data/motion.ts` 建三档时长、缓动、三个场景、四条规则、三个代码片段与计数；数组用 `as const satisfies readonly ...`，避免 `noUncheckedIndexedAccess` 下的索引 undefined。
2. 新建 `MotionPage.tsx`：按第 4 节的结构与状态机实现。所有交互控件用原生 `button` / `dialog`；不使用动画库。
3. 新建 `motion.css`：按第 4–6 节的选择器与断点实现。对话框必须同时写基础态、`[open]`、`@starting-style`、`::backdrop` 与 `transition-behavior: allow-discrete`。
4. 在 `main.tsx` 导入 `motion.css`；在 `V1App.tsx` 把 `/motion` 从占位页换成 `<MotionPage />`；删除 `PlaceholderPage.tsx` 的 Motion 占位，只保留 404。
5. 同步第 7 节的版本与入口文案；首页第一张卡必须指向真实 `/motion`，不伪造内容。
6. 跑第 10 节质量闸门，再用 Playwright 覆盖 M-01–M-14；最后按发布流程部署、smoke、SEO、视觉基线、推送与 `meark-design-v0.4.0` tag。

## 10. 质量闸门

```bash
source ~/.nvm/nvm.sh && nvm use 26.13.1
yarn workspace @meark/design-app typecheck
yarn design:rules
yarn design:check
yarn build:design
```

v0.4.0 本地结果：

- `typecheck`：通过（前端 + Worker 两套 tsconfig）。
- `design:rules`：43 项，红 0，黄 0。
- `design:check`：30 项，红 0；design V-03 字面量 3 处仍在基线内。
- `build:design`：通过；`design-content.mjs --check` 通过（78 色、42 图标、8 组件）。

## 11. 已知限制

1. `<dialog>` 的 `@starting-style`、`overlay`、`allow-discrete` 依赖现代浏览器；不支持时退化为即时显示 / 隐藏，内容与焦点路径仍正确。
2. 页面内“减少动效”不持久化，刷新回到系统偏好；这是刻意设计，避免把演示开关写进站点设置。
3. 系统 reduce 下开关禁用，只提供状态说明，不能在页面内强制恢复动画；这与“系统偏好优先”一致。
4. 顺序出现的 60ms 间隔写在 CSS，不在 UI 暴露为可调参数；v0.4 不造动效编辑器。
5. 本次不新增组件，Components 仍是 8 个；Motion 页面不计入组件目录。

## 12. 发布记录（2026-12-07）

- 线上：`https://design.meark.cn`
- Worker：`meark-design`
- 当前版本：`bd85ee38-f4b1-4edf-98f1-c8bb4f719127`
- 上一可回滚版本：`54f298ac-d88a-4fa8-b837-ddef65decd48`（v0.3.1）
- 部署命令：`yarn deploy:design`（构建 + `wrangler deploy`）；本次上传 3 个新静态资产。
- 生产验证：smoke 7 项通过；`design:check:seo` 34 项红 0；Playwright 9 条路由 200、Motion 交互、reduced-motion、dialog 焦点与 console 0。
- 视觉基线：`yarn visual:update` 后 16 张 0.00%；design 4 张因首页 v0.4.0 更新卡变化；wiki 375 两张一并刷新，抽查无版式差异；其余 10 张未变。
- Tag：`meark-design-v0.4.0`（annotated，随发布记录提交）。
