# MeArk Design v0.4 范围与验收（Motion v0.1）

> 状态：已发布 `design.meark.cn` · 最后核对 2026-12-07
>
> 本文定义 v0.4 做什么、不做什么、按什么标准验收。v0.4 只做 Motion v0.1，不新增组件、不改后端、不把 Motion 拆成独立站点。实现细节与复刻步骤见 [design-v0.4-implementation](design-v0.4-implementation.md)。

## 1. 这一版解决什么

v0.3.1 已经有 8 个基础组件、全站文档导航、主题下拉和 AntD 式首页，但 Motion 仍是占位页。组件有了，状态之间的过渡还没有共同语言：按钮按下、面板进出、列表出现，各自的时间与曲线没有依据。

v0.4 只补这一层：

1. 把已有的 `--mk-dur-fast/base/slow` 与 `--mk-ease` 变成可查阅、可演示的动效 token。
2. 用三个真实场景解释动效的职责：反馈、进入 / 退出、顺序出现。
3. 让 `prefers-reduced-motion` 与页面内“减少动效”开关都能到达同一个最终状态。
4. 保留 Motion 一级入口，不拆分站点，不先造孤立效果。

## 2. 交付范围

### 2.1 动效 token

沿用共享层已有的四个 token，不新增没有使用场景的曲线：

| Token | 值 | 用途 |
| --- | --- | --- |
| `--mk-dur-fast` | `120ms` | 按下、hover、焦点反馈 |
| `--mk-dur-base` | `200ms` | 弹出菜单、轻量面板、状态切换 |
| `--mk-dur-slow` | `400ms` | 对话框、页面级进出；离开约为进入的 70% |
| `--mk-ease` | `cubic-bezier(0.22, 1, 0.36, 1)` | 进入与退出；起手快，落点稳 |

约束：

- 只动 `transform`、`opacity`、`clip-path`；不改 `width`、`height`、`top`、`left`、`margin`、`padding`。
- 键盘连续操作（输入、方向键重复）不加延迟动画。
- 不用 bounce、elastic、无限循环装饰。

### 2.2 Motion 页面

`/motion` 从占位页换成完整文档页，保留顶部一级入口。页面由五段组成：

1. **页头**：`Motion` 标题、版本 v0.4.0、三个 token 摘要、重播与减少动效控制。
2. **节奏实验**：三种 duration 可点击，轨道上的方块按所选时长移动；旁边是 `--mk-ease` 曲线示意。
3. **三个真实场景**：
   - 反馈：按钮按下 `scale(0.97)`，松手回弹；键盘 Space 同样可见。
   - 进入 / 退出：原生 `<dialog>`，使用 `@starting-style`、`allow-discrete` 与 `overlay` 做淡入与轻微位移；Esc、遮罩点击、关闭按钮都能退出。
   - 顺序出现：四行状态列表按 60ms 间隔依次上移淡入，可重播；减少动效时直接显示最终状态。
4. **规则**：只动合成属性、反馈要短、进出要短于进入、减少动效保留结果。
5. **代码**：token CSS 与顺序出现示例可复制，作为复刻入口。

### 2.3 减少动效

- 首屏读取 `matchMedia("(prefers-reduced-motion: reduce)")`；系统偏好变化时同步。
- 页面内提供“减少动效”开关，`aria-pressed` 表示状态；切换只影响本页演示，不写入 `localStorage`，不改变站点主题。
- 减少动效时：
  - 节奏实验的方块直接到终点，不播放位移。
  - 对话框只保留短淡入，不缩放、不位移。
  - 顺序列表直接显示全部行。
  - 颜色、背景、焦点轮廓的即时变化保留。

### 2.4 版本与入口

- `apps/design/package.json` 升到 `0.4.0`。
- 顶部版本号、移动抽屉版本号、DocsShell 版本、首页更新卡与资产行同步 v0.4.0 / Motion v0.1。
- 搜索里的 Motion 描述从“规划中”改为真实页面描述。
- 首页“3 张更新卡”的第一张改为 Motion v0.1，保留真实路由，不伪造 AntD 内容。

## 3. 不做

- 不做 Motion 独立站点或独立子域；继续保留 `/motion` 一级入口。
- 不新增组件；Components 仍是 8 个，下一版再扩。
- 不做滚动劫持、视差、自动轮播、无限循环装饰。
- 不做动效编辑器、时间轴、导出 GIF / 视频。
- 不引入动画库；只使用 CSS 与浏览器原生能力。
- 不改 Worker、D1、路由服务端行为。

## 4. 验收

| ID | 范围 | 操作 | 期望 |
| --- | --- | --- | --- |
| M-01 | 入口 | 顶部点 Motion | 进入 `/motion`，Motion 导航 active |
| M-02 | 版本 | 查看桌面 / 移动版本号 | 全部显示 v0.4.0 |
| M-03 | 节奏 | 依次点 120 / 200 / 400ms | 方块按对应时长移动，重播从头开始 |
| M-04 | 曲线 | 查看节奏面板 | 显示 `cubic-bezier(0.22, 1, 0.36, 1)`，不是装饰渐变 |
| M-05 | 反馈 | 鼠标按下 / 键盘 Space 按住按钮 | 按钮缩小，松开回弹；焦点轮廓保留 |
| M-06 | 对话框 | 点“打开面板” | 面板淡入并轻微上移；焦点进入关闭按钮 |
| M-07 | 对话框退出 | Esc / 点遮罩 / 点关闭 | 面板退出，焦点回到触发按钮 |
| M-08 | 顺序 | 点“重播顺序” | 四行按 60ms 间隔依次出现，不遮挡内容 |
| M-09 | 减少动效 | 打开页面开关 | 方块到终点、面板只淡入、列表直接显示；再关闭可恢复 |
| M-10 | 系统偏好 | 模拟 `prefers-reduced-motion: reduce` | 首屏直接是最终状态，不出现隐藏内容 |
| M-11 | 响应式 | 1440 / 1024 / 768 / 390 / 320 | 无横向溢出；面板不遮标题；轨道不越界 |
| M-12 | 无障碍 | Tab 走全部控件 | 顺序合理，焦点可见；对话框焦点返回；无 console error |
| M-13 | 质量 | `typecheck`、`build:design`、`design:rules`、`design:check` | 全部通过，红 0 |
| M-14 | 首页 | 打开 `/` | 第一张更新卡是 Motion v0.1，资产行显示 Motion 可用 |

## 5. 实现状态

实现已完成并部署 `design.meark.cn`，Worker 版本 `bd85ee38-f4b1-4edf-98f1-c8bb4f719127`；代码与复刻细节见 [design-v0.4-implementation](design-v0.4-implementation.md)。M-01–M-14 已在本地 Playwright、生产 preview 与线上通过；`typecheck`、`design:rules`（43 项红 0）、`design:check`（30 项红 0）、`build:design` 均通过；线上 smoke 7 项、SEO 34 项红 0、视觉基线 16 张 0.00%。已创建并推送 `meark-design-v0.4.0` tag。

## 6. 完成定义

v0.4.0 完成必须同时满足：

1. `/motion` 不再渲染占位页，三个演示都能从产品入口触发并恢复。
2. 系统 reduced-motion 与页面内开关都保留最终内容，无空白、无隐藏焦点。
3. 1440 与 390 完成截图验收，320–1920 无横向溢出。
4. `typecheck`、`build:design`、`design:rules`、`design:check` 通过。
5. 实现与复刻手册、README、AI_CONTEXT、CHANGELOG 与文档索引同步。
6. 部署后跑 smoke、SEO、视觉基线；按版本规则创建并推送 `meark-design-v0.4.0` tag。
