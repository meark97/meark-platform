# UI 设计规范（前端执行版）

> **状态：规范（目标态），不是现状。** 2026-11-30 核对；2026-12-06 补 blocks 例外。本文档定义的 **角色 token 层**（`--mk-color-*` / `--mk-type-*`）**尚未落地**，四端代码仍直接使用 `--mk-text-2`、`--mk-space-6` 等原子 token。照抄本文的 `var(--mk-color-*)` 会得到未定义变量。
>
> **执行口径**：值以 `tokens.css` 为准，用法以 `site.contract.json` + [theme-boundary](theme-boundary.md) 为准；本文档作为迁移目标与设计原则保留，未经 ADR 不强制。§0 的“体检结论”和 §8 的整改清单是 **2026-11-22 快照**，其中字体自托管、亮色主题、blocks 卡片形态等已经变化，阅读时先看 §8 顶部注记。
>
> 适用：`apps/web` / `apps/wiki` / `apps/design` / `apps/admin`，四站共用一份。
> **硬约束**：7 条设计规则见仓库根 `AGENTS.md`，执行口径见 [design-rules](design-rules.md)。与本文冲突时，以 `AGENTS.md` 为准；本文的“同屏 ≤4 档字号”是评审规则，`AGENTS.md` 的“内容站每站 ≤4 种字号”是更严格的当前目标；`apps/design` 设计语言站例外，字号不设上限但必须全部 token 化。
> 上游：`packages/design/src/{tokens.css, base.css, recipes.css}`。
> 定位：**本文档不改动任何原子值**，只在原子层之上补一层「角色 token + 使用规则」。所有色值、字号、间距均引用 `tokens.css` 现有变量。少数由现有值换算出来的，标 〔推导〕 并写明换算方式；用到 `recipes.css` 里已存在的字面量的，标 〔现有字面量〕。
> 与 `docs/design-system.md` 的关系：那份描述「现在是什么」，本文档规定「目标是什么」。冲突时：**值看 `tokens.css`，用法看 contract**；本文档未落地的部分不构成阻塞项。

## 目录

0. 补写动因（体检结论）
1. 语义 Token 层
2. 间距节奏
3. 排版层级
4. 组件规则
5. 布局规则
6. 克制约束
7. Do's & Don'ts
8. 整改清单（按站点）
9. 落地顺序、例外登记、待批准项
附录 A. 可直接追加的角色层 CSS

---

## 0. 补写动因（体检结论）

一句话：**原子值方向是对的，缺的是语义层和约束层**——同一份 token 被四个应用各自解释了一遍，所以单看每页都"没错"，合起来不成体系。

| # | 病根 | 证据（实测） | 优先级 |
|---|---|---|---|
| 1 | 只有原子值，没有角色 token | 组件层自己解释含义：`mk-card` 用 `radius-lg`(12)，`apps/design` 卡片却写 `rounded-xl`(16)；hero 64 / 68 / 60 三站三个值 | P0 |
| 2 | 表面层级几乎不可辨 | `surface #0f0f12` 对 `bg #08080a` = **1.05:1**；`surface-2` 对 `surface` 也是 1.05；卡片描边 8% 白 ≈ 1.2:1 | P0 |
| 3 | 小字对比不达标 + 字阶过密 | `text-3` 原为 `#74747f`，在 surface 上只有 **4.14:1**（已修正为 `#8a8a95`，5.60:1，见 §9.1）；`web.css` 仍同时存在 11 / 11.5 / 12 / 12.5 / 13 / 13.5px | P0 |
| 4 | 间距没有节奏 | 原子值齐全，页面层却出现 3 / 6 / 7 / 10 / 11 / 14 / 18 / 22 / 26 / 30 / 34px | P1 |
| 5 | 组件规则不统一 | 卡片 padding 24 vs 16、圆角 12 vs 16；按钮 28 / 36 / 40 / 44 混用 | P1 |
| 6 | 布局只有容器，没有约束 | 有 page-max / page-pad / header，无栅格、gutter、行长、区块间距 token | P1 |
| 7 | 字体宣言未落地 | token 首选 Inter/Geist，仓库无 `@font-face`、无 Google Fonts/fontsource 引用，实际落 PingFang / 雅黑 | P1 |
| 8 | 克制度不足 | 全站字号近邻 6 档、圆角实际 7 种、`recipes.css` 有硬编码色 | P2 |

### 0.1 三层模型（本文档的组织依据）

```
原子层 primitives   tokens.css        #08080a / 24px / 12px …     —— 只被角色层引用，业务不直接用
角色层 role        本文档第 1 章      --mk-color-text-primary …   —— 只被组件与页面引用
组件层 slot        recipes.css        .mk-card / .mk-btn …        —— 只吃角色层 + 少数尺寸槽位
```

**硬规则**：业务样式里出现 `var(--mk-text-2)` / `12px` / `#0f0f12` 任一形式，都算违规；只能出现 `var(--mk-color-text-secondary)` / `var(--mk-radius-card)` 这类角色名。

---

## 1. 语义 Token 层

命名统一 `--mk-` 前缀。**为什么颜色不用 `--mk-text-primary`**：`--mk-text-xs`…`--mk-text-display` 已经是字号，`text` 这个词被占用了，颜色层改用 `--mk-color-*`；字号层改用 `--mk-type-*`。

### 1.1 文字

| Token | 引用原子值 | 使用场景 | 禁止用法 |
|---|---|---|---|
| `--mk-color-text-primary` | `--mk-text` `#f2f2f4` | 页面主标题、区块标题、卡片标题、表格主列、正文里的 `strong` | 整段正文用它（会失去层级）；12px 以下小字用它（过亮，抢标题） |
| `--mk-color-text-secondary` | `--mk-text-2` `#a6a6b0` | 正文、卡片描述、表格单元格、次要按钮文字、**≤12px 的元信息** | 用在需要一眼看到的金额/数字上（数字用 primary） |
| `--mk-color-text-tertiary` | `--mk-text-3` `#8a8a95` | 辅助说明、空状态文案、禁用态文字、可低于正文一级的元信息 | 不得用于正文（正文是 secondary）；12px 元信息优先 secondary（已达 AA，属风格偏好而非合规要求）；不得用 `opacity` 再压暗 |
| `--mk-color-text-disabled` | `--mk-text-3` + 明确背景 `--mk-surface-2` | 禁用按钮、禁用输入框的文字 | 不得用整块 `opacity` 实现禁用（描边会一起虚掉，看不出是禁用还是加载） |
| `--mk-color-text-link` | `--mk-accent` `#78a6ff` | 行内链接、可点击的 slug、跳转图标 | 不得用它做正文强调（强调用字重或 `primary`）；不得给普通文本上色模拟链接 |
| `--mk-color-text-inverse` | `--mk-text-inverse` `#0a0a0c` | 实底主按钮（`--mk-text` 底）上的文字、浅色 chip 上的文字 | 不得用于深底上的普通文字；不得与 `primary` 混用在同一条文案里 |

### 1.2 背景

| Token | 引用原子值 | 使用场景 | 禁止用法 |
|---|---|---|---|
| `--mk-color-bg-page` | `--mk-bg` `#08080a` | 页面底、吸顶栏未加毛玻璃时的底 | 不得作为卡片底（与卡片只差 1.05:1，等于没有卡片） |
| `--mk-color-bg-surface` | `--mk-surface` `#0f0f12` | 标准卡片、面板、侧栏、抽屉主体 | 不得单独使用：必须同时给 `--mk-color-border-subtle`（差 1.05:1，靠底色分不出来） |
| `--mk-color-bg-elevated` | `--mk-surface-2` `#15151a` ／ 更上层 `--mk-surface-3` `#1c1c22` | 输入框、下拉、Popover、Toast、卡片的 hover 底、表格悬停行 | 不得用于页面级区块底（会把层级拉平）；不得与 `elevated` 再叠阴影（浮层已有一档阴影） |
| `--mk-color-bg-hover` | `--mk-surface-2` | 所有可交互元素的 hover 底 | 不得用改文字色的方式代替 hover（几乎看不见）；不得在 hover 里改尺寸（会抖） |
| `--mk-color-bg-selected` | `--mk-surface-3` + `--mk-line-accent` 描边 | 选中卡片、选中列表项、当前 Tab 的背景 | 不得只改描边不换底（描边 32% 白在暗底上太弱）；不得同时用强调色实底（和主按钮抢） |
| `--mk-color-bg-sunken` | `--mk-bg-sunken` `#050506` | 代码块、`pre`、凹槽、进度槽 | 不得用于卡片（比页面底还深，会像挖了个洞） |
| `--mk-color-bg-glass` | `--mk-surface-glass` `rgba(20,20,25,.72)` | 吸顶栏、底部浮条 | 不得在没有 `backdrop-filter` 的地方单用（透出的是脏底） |

### 1.3 边框

| Token | 引用原子值 | 使用场景 | 禁止用法 |
|---|---|---|---|
| `--mk-color-border-subtle` | `--mk-line` `rgba(255,255,255,.08)` | 装饰性分隔线、卡片外框、表格行线 | 不得用在输入框（8% 白在 `surface-2` 底上几乎不可见，要 3:1 才达 AA） |
| `--mk-color-border-default` | `--mk-line-strong` `rgba(255,255,255,.16)` | 输入框、下拉、可点击控件的默认可辨边 | 不得用作悬停态（悬停要比它再亮一档，用 `focus` 系或 `accent-line`） |
| `--mk-color-border-strong` | `rgba(255,255,255,.24)` 〔推导：`line-strong .16` → `.24`，取 3:1 下限〕 | 唯一识别线索时（拖拽边、选中框、必填标记旁的框） | 不得与 `subtle` 同时出现在一条边上（双层描边） |
| `--mk-color-border-focus` | `--mk-line-accent` `rgba(120,166,255,.32)` + `0 0 0 3px --mk-accent-soft` | 输入框/按钮的 `:focus-visible`、当前 Tab 指示 | 不得 `outline: none` 而无替代；不得用 `border-focus` 表达"选中"（选中是背景，见 1.2） |

### 1.4 功能色（实色 / 浅底 / 描边 / 文字 四件套）

现有 token 只给了实色与浅底，描边与"浅底上的文字色"此前是 `recipes.css` 里的字面量，这里收编为角色 token。

| 语义 | Token | 引用原子值 | 使用场景 | 禁止用法 |
|---|---|---|---|---|
| 成功 | `--mk-color-success` | `--mk-success` `#59d99a` | 已发布状态点、成功图标、成功数字 | 不得做装饰色；一屏最多 1 处 |
| | `--mk-color-success-soft` | `--mk-success-soft` `.12` | 成功 Badge / 提示条底 | 不得铺满整张卡片 |
| | `--mk-color-success-border` | `rgba(89,217,154,.28)` 〔现有字面量，`recipes.css` `.mk-badge--success`〕 | Badge/提示条描边 | 不得用于输入框正常态 |
| | `--mk-color-success-text` | `--mk-success` | 浅底上的文字 | 暗色下不要用更深的绿（对比会掉到 3:1 以下） |
| 警告 | `--mk-color-warning` | `--mk-warning` `#e8c069` | 草稿状态、待办数、注意图标 | 不得当强调色用（`accent` 只允许蓝） |
| | `--mk-color-warning-soft` | `--mk-warning-soft` `.12` | 警告 Badge / 提示条底 | 不得用于"可点但未选中" |
| | `--mk-color-warning-border` | `rgba(232,192,105,.28)` 〔现有字面量〕 | Badge 描边 | — |
| | `--mk-color-warning-text` | `--mk-warning` | 浅底上的文字 | — |
| 错误 | `--mk-color-error` | `--mk-danger` `#f2777a` | 表单错误边、错误文案、删除按钮文字 | 不得做"必填"标记之外的普通强调（红色一多就没有警示） |
| | `--mk-color-error-soft` | `--mk-danger-soft` `.12` | 错误提示条底、危险按钮 hover 底 | 不得铺满整屏 |
| | `--mk-color-error-border` | `rgba(242,119,122,.32)` 〔现有字面量，`.mk-btn--danger`〕 | 错误输入框边、危险按钮边 | — |
| | `--mk-color-error-text` | `--mk-danger` | 浅底上的文字 | — |
| 信息 | `--mk-color-info` | `--mk-accent` `#78a6ff` 〔现有无 info 原子，映射到强调色家族，不新增色值〕 | 中性提示、引导、"了解更多" | 不得与 `success` 同时出现表达同一件事（一个状态只用一种色） |
| | `--mk-color-info-soft` | `--mk-accent-soft` `.12` | 信息条底 | — |
| | `--mk-color-info-border` | `--mk-line-accent` `.32` | 信息条描边 | — |
| | `--mk-color-info-text` | `--mk-accent` | 浅底上的文字 | — |

**四件套必须成套使用**：`soft` 底只配 `text` 色 + `border` 描边，三者不许一个来自 A 语义、一个来自 B 语义。例外只有一个：Badge 用 `soft + border + text`，提示条用 `soft` 底 + `border` 左描边 + `secondary` 正文。

### 1.5 间距

| Token | 引用原子值 | 使用场景 | 禁止用法 |
|---|---|---|---|
| `--mk-space-page` | `--mk-page-pad` `clamp(20px,4vw,48px)` | 容器左右内边距 | 不得用在卡片内（会随视口抖动）；不得在 `<lg` 手动改成固定 16 |
| `--mk-space-section` | `--mk-space-24` `96px`（桌面）／`--mk-space-16` `64px`（平板）／`--mk-space-12` `48px`（手机） | 页面大区块之间的上下间距 | 不得用于区块内部；不得出现 72 / 88 / 100 这类非档值 |
| `--mk-space-group` | `--mk-space-6` `24px`（宽松）／`--mk-space-4` `16px`（标准） | 区块内的组之间：标题与内容、卡片与卡片、表单段之间 | 不得用它代替 `section`（会让区块失去节奏） |
| `--mk-space-component` | `--mk-space-6` `24px`／`--mk-space-4` `16px`／`--mk-space-3` `12px` | 卡片内边距 24、紧凑卡片 16、控件水平内距 12 | 不得用 `padding` 简写覆盖容器的 `padding-inline`（历史踩坑，见 `design-system.md` 第 9 节） |
| `--mk-space-component-gap` | `--mk-space-2` `8px`／`--mk-space-3` `12px` | 图标与文字 8、label 与控件 8、按钮成组 12 | 不得用 6 / 10 / 14 这类"看起来差不多"的值 |
| `--mk-space-inline` | `--mk-space-1` `4px` | 图标与数字、单位与前值、chip 内左右 8 | 不得用于纵向间距（纵向下限是 8） |

### 1.6 圆角

| Token | 引用原子值 | 使用场景 | 禁止用法 |
|---|---|---|---|
| `--mk-radius-inline` | `--mk-radius-xs` `4px` | 行内代码、kbd、小方块序号 | 不得用于按钮或输入框（太方，与 6px 控件不成族） |
| `--mk-radius-control` | `--mk-radius-sm` `6px` | 按钮、输入框、下拉、Badge 的方形变体 | 不得用于卡片（控件与容器必须不同档，否则层次消失） |
| `--mk-radius-card` | `--mk-radius-lg` `12px` | 标准卡片、列表容器、表格外框 | **不得用 16px 做卡片**（`apps/design` 现为 16，见第 8 章） |
| `--mk-radius-panel` | `--mk-radius-xl` `16px` | 抽屉、弹窗、Popover、大面板 | 不得用在卡片上；不得用 20px+ 的"大圆角" |
| `--mk-radius-chip` | `--mk-radius-pill` `999px` | 分类 chip、状态徽标、头像 | 不得用于矩形按钮（会与控件族脱节） |

同心规则：`内圆角 = 外圆角 − 内边距`。卡片 12 + 内距 24 → 内层元素若贴边，用 `--mk-radius-inline`(4)；卡片 12 + 内距 16 → 内层图片用 6。

### 1.7 阴影、动效、层级

| Token | 引用原子值 | 使用场景 | 禁止用法 |
|---|---|---|---|
| `--mk-elevation-raised` | `--mk-shadow-1` | 静态浮起元素（sticky 筛选栏、浮条） | 不得用于卡片（卡片用描边 + 底色，见 §6） |
| `--mk-elevation-overlay` | `--mk-shadow-2` | 下拉、Popover、Toast | 不得与 `raised` 叠用（两层影子会糊） |
| `--mk-elevation-modal` | `--mk-shadow-3` | 弹窗、抽屉 | 不得用于页面区块 |
| `--mk-motion-fast` | `--mk-dur-fast` `120ms` | 颜色、描边、hover | 不得用于位移（太快像闪） |
| `--mk-motion-base` | `--mk-dur-base` `200ms` | 位移 2px、展开、抽屉推入 | 不得超过 400ms |
| `--mk-motion-slow` | `--mk-dur-slow` `400ms` | 页面级过渡（hero 淡入） | 不得用于 hover（一次悬停等 400ms 就废了） |
| `--mk-motion-ease` | `--mk-ease` `cubic-bezier(.22,1,.36,1)` | 全站唯一 easing | 不得混用 `ease-in-out` / `linear`（节奏会散） |
| `--mk-z-sticky` / `--mk-z-overlay` / `--mk-z-toast` | `10` / `40` / `60` | 吸顶 / 浮层 / Toast | 不得新增 `9999` 这类数字 |

### 1.8 字号（角色化，不改值）

| Token | 引用原子值 | 使用场景 | 禁止用法 |
|---|---|---|---|
| `--mk-type-display` | `--mk-text-display` `clamp(40px,6vw,72px)` | 首屏主标题，每页仅 1 个 | 不得用于区块标题（页面会全是巨字） |
| `--mk-type-h1` | `--mk-text-3xl` `36px` | 内页/后台页标题 | 不得与 `display` 同页出现两个 |
| `--mk-type-h2` | `--mk-text-2xl` `28px` | 区块标题 | 不得用 38px（`web.css` 现状越档，见第 8 章） |
| `--mk-type-h3` | `--mk-text-xl` `22px` | 卡片组标题、抽屉标题 | 不得用于卡片内单个标题（那用 h4） |
| `--mk-type-h4` | `--mk-text-lg` `18px` | 卡片标题、列表主行标题 | 不得加 `uppercase`（中文会变形） |
| `--mk-type-body-lg` | `--mk-text-md` `16px` | 长文正文（`.mk-prose`）、说明段 | 不得用于 UI 控件 |
| `--mk-type-body` | `--mk-text-base` `15px` | 默认正文、段落 | 不得用于表格单元格（用 13） |
| `--mk-type-body-sm` | `--mk-text-sm` `13px` | 控件、表格、按钮、卡片描述 | 不得承载主标题 |
| `--mk-type-caption` | `--mk-text-xs` `12px` | 元信息、时间、单位、hint | 颜色只能用 `secondary`，不能用 `tertiary` |
| `--mk-type-micro` | `11px` 〔现有字面量：`.mk-badge` / `.mk-table th` / `.mk-kbd`〕 | 等宽大写标签 | **仅限等宽字体 + 全大写 + 西文**；不得用于中文、不得用于正文 |

---

## 2. 间距节奏

### 2.1 Scale（4 基数，8 节奏）

沿用现有 11 档，不再新增：`4 / 8 / 12 / 16 / 20 / 24 / 32 / 40 / 48 / 64 / 96`。

### 2.2 四个语义档位

| 层级 | 用哪个 token | 值 | 用在哪 | 不用于 |
|---|---|---|---|---|
| 组件内（控件） | `--mk-space-inline` | 8 | 图标↔文字、单位↔数值、chip 左右 | 纵向任何间距 |
| 组件内（容器） | `--mk-space-component` | 12 / 16 / 24 | 按钮水平 12–16、输入框 12、卡片 24（紧凑 16） | 页面边距 |
| 组件间 | `--mk-space-component-gap` | 8 / 12 / 16 | label↔控件 8、按钮组 12、卡片之间 16 | 区块之间 |
| 区块间 | `--mk-space-section` | 96 / 64 / 48（桌面/平板/手机） | 页面大区块上下；首屏上内距 128（96+32，补偿 56px 吸顶栏）〔推导〕 | 区块内部 |
| 页面边距 | `--mk-space-page` | `clamp(20px,4vw,48px)` | 容器左右 | 卡片内距 |

口诀：**组内 8 / 组间 16–24 / 区块 48–96 / 页面 20–48**。口诀之外的值一律视为违规。

### 2.3 页面里允许出现的间距值

- 纵向 → 8 / 12 / 16 / 24 / 32 / 48 / 64 / 96（8 个）
- 横向 → 8 / 12 / 16 / 24（4 个）+ `--mk-space-page`（1 个）
- 单页 ≤5 个不同间距值（同一区块内 ≤3 个）

### 2.4 正反例

```css
/* ✅ 全部走角色 token，纵向只用 16/24/64 */
.section { padding-block: var(--mk-space-section); }
.section .list { gap: var(--mk-space-group); }
.card { padding: var(--mk-space-component); }

/* ❌ 现状里真实存在的写法：26px / 30px / 34px / 18px / 11px，全部破坏 4 网格 */
.section { padding-block: 26px 34px; }
.card { padding: 18px; gap: 11px; margin-top: 30px; }
```

> **Do** 区块上下内距用同一个值（上下对称可制造节奏）。
> **Don't** 上 96 下 56 —— 会让区块看起来被下一块"压住"。
>
> **Do** 卡片之间 16，卡片内 24 —— 内紧外松，读者会自动分组。
> **Don't** 卡片之间 24、卡片内 24 —— 分组失效，读者不知道哪几行是一张卡。
>
> **Do** 移动端只降 `section`（96→48），组件内距保持不变。
> **Don't** 移动端把卡片内距从 24 降到 12 —— 手机上会更挤，而不是更"紧凑精致"。

---

## 3. 排版层级

### 3.1 组合表（字号 / 字重 / 行高 / 字距 / 颜色）

| 层级 | 字号 | 字重 | 行高 | 字距 | 颜色 | 用途 |
|---|---|---|---|---|---|---|
| Display | `--mk-type-display` 40–72 | 600 | `--mk-leading-tight` 1.1 | `--mk-tracking-display` -0.035em | primary | 首屏主标题，每页 1 个，最多 2 行 |
| Hero 满档 | `--mk-text-hero-full` 28–72 | 600 | `--mk-leading-tight` 1.1 | -0.035em | primary | 仅限 `heroScale: full` 的站点首屏；移动端 28px 保 ≥2 行可排版 |
| Hero 紧凑档 | `--mk-text-hero` 28–60 | 600 | `--mk-leading-tight` 1.1 | -0.035em | primary | 仅限 `heroScale: compact` 的站点首屏 |
| H1 | 36 | 600 | 1.1 | -0.035em | primary | 内页/后台页标题 |
| H2 | 28 | 600 | 1.35 | `--mk-tracking-tight` -0.02em | primary | 区块标题 |
| H3 | 22 | 600 | 1.35 | -0.02em | primary | 卡片组标题、抽屉标题 |
| H4 | 18 | 600 | 1.35 | 0 | primary | 卡片标题、列表主行 |
| 正文 L | 16 | 400 | `--mk-leading-base` 1.65 | 0 | secondary | 长文正文（`.mk-prose`） |
| 正文 | 15 | 400 | 1.65 | 0 | secondary | 默认段落 |
| 正文 S | 13 | 400 | 1.5 | 0 | secondary | 控件、表格、卡片描述 |
| 辅助 | 12 | 400 | 1.5 | 0 | secondary | 元信息、时间、单位、hint |
| 标签 | 12 | 500 | 1.4 | `--mk-tracking-label` 0.14em | secondary | 等宽大写 eyebrow |
| 微型 | 11 | 500 | 1.3 | 0.04em | secondary | Badge、表头、kbd（仅西文大写） |
| 数字 | 36 | 600 | 1.1 | -0.02em | primary | 统计数字；单位用 12 secondary |
| 表格数字 | 13 | 500 | 1.5 | 0 | primary | `font-variant-numeric: tabular-nums` |

### 3.2 对比关系（必须满足）

1. 相邻层级字号比 ≥ **1.25**（36→28 是 1.29 ✅；13→12 是 1.08 ❌，所以 12 只能做辅助，不能当"小正文"）。
2. 标题与正文至少跨 **2 档**（H2 28 对正文 15 ✅）。跨 1 档的（22 对 18）只允许 H3 与 H4 之间，且必须同时用字重区分。
3. 同屏字号 ≤ **4 档**；字重全站只准 `400 / 500 / 600` 三档。
4. 层级不能只靠颜色：小字换色不改字号，读者还是会觉得"平"。

> `apps/design` 设计语言站不套用“同屏 ≤4 档”：字号不设上限，但必须全部 token 化并在 `/tokens` 登记；其余站点仍按本规则评审。

### 3.3 正反例

> **Do** 卡片标题 18/600 + 描述 13/400 + 底行 12/400 → 三级对比一次成立。
> **Don't** 卡片标题 13/500、描述 12/400、底行 11/400 —— 三档挤在 2px 里，等于没有层级（`apps/web` 的 "now" 卡现状）。
>
> **Do** 中文标题用 600、负字距，交给字号建立体量。
> **Don't** 用 700/800 加粗找层级 —— 仓库未加载 Inter 700，中文会落到合成粗体，边缘发糊。
>
> **Do** 数字统一 `tabular-nums` + 右对齐（表格、统计行）。
> **Don't** 统计卡数字用 15px —— 数字是这一屏第二重要的信息，至少 28。

---

## 4. 组件规则

### 4.0 通用六态矩阵（所有可交互元素逐条过）

| 状态 | 视觉手段 | 必须引用的 token | 陷阱 |
|---|---|---|---|
| default | — | 各自基础 token | — |
| hover | 底升一档（暗底变**亮**） | `--mk-color-bg-hover` + `--mk-color-border-default` | 只改文字色 = 看不见 |
| focus-visible | 2px 焦点环 + 2px 偏移 | `--mk-color-border-focus` + 3px `--mk-accent-soft` | `outline:none` 且无替代 = 违规 |
| active | 比 hover 再加一档底，`translateY(.5px)` | `--mk-color-bg-selected` | 用 `scale(.98)` 会让文字亚像素发虚 |
| disabled | 文字 `--mk-color-text-disabled` + 底 `--mk-surface-2`，`cursor:not-allowed` | `--mk-color-text-disabled` | 整块 `opacity` 会把描边一起虚掉 |
| loading | 保留原宽高，文字 `visibility:hidden` + 居中 spinner，`aria-busy="true"` | `--mk-motion-base` | 直接换文案 → 布局跳动 |

另外三态必须有设计：**空 / 错误 / 无权限**，文案三段式（结论 + 原因 + 出口）。

### 4.1 按钮 `.mk-btn`

| 尺寸 | 高度 | 水平内距 | 字号 | 用在哪 | 禁用于 |
|---|---|---|---|---|---|
| `--sm` | 28 | 12 | 12 | 表格行内操作、工具栏、chip 级操作 | 首屏 CTA |
| 默认 | 36 | 16 | 13 | 全站默认 | — |
| `--lg` | 44 | 24 | 15 | 首屏唯一主 CTA、移动端主操作 | 表格内（行会被撑高） |

- 变体：默认（描边灰字）／`--primary`（`--mk-text` 实底 + `--mk-color-text-inverse` 字，**一屏只能 1 个**）／`--accent`（`--mk-accent-soft` 底 + `--mk-accent` 字）／`--danger`／`--ghost`／`--icon`。
- 必须引用：`--mk-control-h-*`（待登记，见 §9.3）、`--mk-radius-control`、`--mk-space-component`（水平）、`--mk-type-body-sm`、`--mk-color-border-*`。
- 状态差异：`--primary` 的 hover **不能用 accent**（会与 `--accent` 变体撞色），用 `--mk-text-2` 底；`--danger` hover 用 `--mk-color-error-soft` 底。
- 内容规则：动词 + 宾语（"保存草稿""导出 CSV"），不写"确定/提交"；主按钮旁最多 1 个次按钮；超过 3 个操作收进「更多」；破坏性按钮文案写动作本身（"删除 3 个积木"）。
- 禁止：40px 这一档（`apps/design` 抽屉里出现过，系统只有 28/36/44）；同一组按钮混用两档高度；图标按钮无 `aria-label`。

> **Do** 一屏 1 个 `--primary` + 其余 `--ghost`，层级靠底不靠色。
> **Don't** 主按钮用 `--accent`（12% 淡蓝底）承担首屏 CTA —— 与背景同族，看起来是"贴纸"而不是按钮（`apps/design` 首版踩过）。
>
> **Do** hover 只改底色与描边，120ms。
> **Don't** hover 加 `box-shadow` + `translateY` + 改字重三件套 —— 抖且廉价。

### 4.2 输入框 / 表单 `.mk-input` `.mk-textarea` `.mk-select`

| 尺寸 | 高度 | 内距 | 字号 | 用在哪 |
|---|---|---|---|---|
| 默认 | 36 | 8 / 12 | 13 | 全站表单 |
| 紧凑（表格行内编辑） | 28 | 6 / 8 | 12 | 后台表格内联编辑 |

- 必填引用：`--mk-color-bg-elevated`（底）、`--mk-color-border-default`（**不是** subtle，见 1.3）、`--mk-radius-control`、`--mk-space-component-gap`（label↔控件 8）。
- 状态：hover 描边 → `--mk-color-border-strong`；focus → `--mk-color-border-focus` + 3px `--mk-accent-soft` 外环；error → `--mk-color-error-border` + 下方 12px 错误文案 + `aria-invalid`；disabled → 底 `--mk-surface-2` + 文字 `--mk-color-text-disabled`，**不给描边高亮**。
- 内容规则：label 常驻上方，永不用 placeholder 当 label；说明文字在控件下方 8px；错误文案说"怎么改"（"需要 11 位数字，当前 8 位"），不说"格式错误"；一行 1–2 个字段。
- 现状缺口（第 8 章整改）：`recipes.css` 没有 `error` / `disabled` 类，只有 `.mk-error` 文案类；下拉箭头 SVG 里硬编码了 `%2374747f`。

> **Do** 错误同时给红边 + 红字 + `aria-invalid`。
> **Don't** 只把边变红 —— 色弱用户与暗底都读不出来。
>
> **Do** `readonly` 用正常文字色、去描边（用户要能复制）。
> **Don't** 用 `disabled` 表达只读 —— 用户复制不了，也选不中。

### 4.3 卡片 `.mk-card`

| 尺寸 | 内距 | 圆角 | 用在哪 |
|---|---|---|---|
| 标准 | 24 | `--mk-radius-card` 12 | 内容卡、统计卡、表单卡 |
| 紧凑 | 16 | 12 | 网格卡（`apps/design` 卡片、列表行卡） |
| flush | 0 | 12 | 上媒体 + 下信息的卡（媒体自带裁切） |

- 必填引用：`--mk-color-bg-surface` + `--mk-color-border-subtle` + `--mk-radius-card` + `--mk-space-component`。
- **暗底补偿**（解决 1.05:1 的病根，不改原子值）：卡片必须在描边之外再加一条顶部高光 `box-shadow: inset 0 1px 0 rgba(255,255,255,.04)`，视觉上才有"浮起 1px"的边。这是规则要求，不是装饰。
- hover（仅可点卡片）：底 `--mk-surface-2`、描边 `--mk-color-border-default`、`translateY(-2px)`、200ms。
- 禁止：16px 圆角做卡片（`apps/design` 现状）；卡片叠大阴影；卡片半透明底（`surface/50`）—— 会把 1.05:1 拉到更低，等于放弃分层的对手；卡片内再套卡片（超过 2 层就改用分隔线）。

> **Do** 一层容器只用一个手段：底色 + 描边，或底色 + 阴影，不叠加。
> **Don't** 卡片描边 + 阴影 + 半透明底三件套 —— 三个都弱，加起来还是分不出层。
>
> **Do** 卡片标题 18/600、描述 13/400、底行 12/400（三级对比）。
> **Don't** 卡片标题和页面标题一个色号同一个字号 —— 卡片会变成"第二页"。

### 4.4 表格 `.mk-table`

| 部位 | 内距 | 字号/字重 | 颜色 |
|---|---|---|---|
| 表头 | 10 / 16 | 11 / 500 / 大写 0.14em 等宽 | `--mk-color-text-secondary`（**不能** tertiary，11px 会不达标） |
| 行 | 12 / 16 | 13 / 400 | `--mk-color-text-secondary` |
| 主列 | — | 13 / 500 | `--mk-color-text-primary` |

- 行高目标 44–48：13px × 1.5 + 上下 12 × 2 = 43.5 ≈ 44 〔推导〕。
- 必填引用：`--mk-color-border-subtle`（仅横线）、`--mk-color-bg-hover`（行悬停）、`--mk-space-component`。
- 规则：无竖线、无斑马纹、数字右对齐 + `tabular-nums`、状态用 Badge 不用纯文字、空表格给空状态（`.mk-empty` 三段式）、表头 sticky 时给容器 `scroll-padding-top: calc(var(--mk-shell-header) + 24px)`。
- 禁止：一行里出现两种字重以上；操作列用文字链（用 `--sm` 图标按钮 + `aria-label`）。

> **Do** 分组靠底色差（`--mk-color-bg-sunken` 隔行或分组头）。
> **Don't** 全框线 + 斑马纹 —— Excel 感，且和 8% 描边一起会变成灰网。

### 4.5 弹窗 / 抽屉

| 类型 | 宽度 | 圆角 | 阴影 | 用在哪 |
|---|---|---|---|---|
| 确认弹窗 | 480（`--mk-page-max` 40%）〔推导〕 | `--mk-radius-panel` 16 | `--mk-elevation-modal` | 破坏性确认、小表单 |
| 大弹窗 | 720（60%）〔推导〕 | 16 | modal | 多字段表单、预览 |
| 抽屉 | 680（`apps/design` 已落地） | 贴边侧取 0，另一侧 16 | modal | 看/改同一条数据的详情 |

- 遮罩：`rgba(5,5,6,.72)`〔推导：`--mk-bg-sunken` + `--mk-surface-glass` 的 .72 透明度〕。
- 必填引用：`--mk-z-overlay`、`--mk-motion-base`（推入）、`--mk-color-border-subtle`（分界）、`--mk-space-section`（内容内距 48）。
- 规则：标题 22/600，正文 15/400；底部按钮右对齐（次左主右）；关闭按钮 28 图标按钮 + `aria-label="关闭"`；`Esc` 关闭、焦点回到触发元素；弹窗内不再出现第二个滚动区（除抽屉里的预览）。
- 破坏性确认文案写动作："删除 3 个积木"，不写"确定"。
- 禁止：抽屉宽度超过 720（会盖掉页面语义）；遮罩用纯黑 100%。

> **Do** 抽屉只承载"同一条数据的详情"，弹窗只承载"确认/小表单"。
> **Don't** 用弹窗做列表编辑 —— 一律改用抽屉或独立页。

### 4.6 标签 / Badge / Chip

| 类型 | 高度 | 圆角 | 字号 | 底色 |
|---|---|---|---|---|
| Badge（状态） | 22 | `--mk-radius-chip` | 11 等宽 | `<语义>-soft` + `<语义>-border` + `<语义>-text` |
| Chip（分类/筛选，可点） | 28 | chip | 12 | 未选：`--mk-surface-2` + subtle 边；选中：`--mk-surface-3` + `--mk-line-accent` |
| Chip（只读） | 22 | chip | 12 | `--mk-surface-2` + subtle 边，文字 secondary |

- 状态映射固定：`published → success 已发布`、`draft → warning 草稿`、`archived → error 已归档`。全站一套，不许某站自定义。
- 内容规则：Badge 只放状态词（2–4 字），不放句子；Chip 计数用 `12 / 500` 等宽数字；可点 Chip 必须有 hover 与 `aria-pressed`。
- 禁止：一屏 5 个不同色的 Badge（颜色语义会失效）；Badge 内放长文案；chip 用阴影。

> **Do** Badge 用 `soft+border+text` 三件套。
> **Don't** Badge 用实色底 + 白字 —— 在近黑页上会变成 5 个发光小灯。

---

## 5. 布局规则

### 5.1 栅格

| 项 | 内容站（web/wiki/blocks） | 后台（admin） |
|---|---|---|
| 列数 | 12 | 24 |
| gutter | 24（`--mk-space-6`） | 16（`--mk-space-4`） |
| 外侧边距 | `--mk-space-page` | 24 |
| 容器最大宽 | `--mk-page-max` 1200 | 1200（与 token 一致；`design-system.md` 第 5 节写的 1240 与实现不一致，以 token 为准） |

单列宽推算：`(1200 − 2×48 − 11×24) / 12 = 70px`〔推导〕。常用跨度：`3 列=282`、`4 列=376`、`6 列=564`、`8 列=752`、`12 列=1104`。

### 5.2 页面骨架

```
[ 吸顶栏 56px，玻璃底，下方 1px subtle 描边 ]
[ 首屏：上内距 128（96+32，补偿吸顶栏）〔推导〕，下内距 64 ]
[ 区块 A：上下各 96 ]
[ 区块 B：上下各 96 ]
[ 页脚：上 96，下 48 ]
```

- 页头（列表/详情页）：eyebrow 12 + H1 36 + 描述 13 + 右侧操作区；下边框 1px subtle，底部 `--mk-space-group` 24。
- 内容区：主轴左对齐，最大宽 1200 居中；**正文行长 ≤ 68 个西文字符**（中文约 32–38 字）〔推导：68ch ≈ 0.6×字号〕。
- 操作区：与内容区同宽、右对齐；吸顶时高度不变（避免内容跳动）。
- 后台：侧栏 244 固定 + 内容区 1200；`<lg` 收起侧栏 → 56 顶栏 + 横向导航。

### 5.3 留白比例与对齐

- 首屏留白密度（空白/总面积）**60–75%**〔经验值，无实验依据，仅作为团队内的可检查阈值〕；首屏高对比元素 ≤3 个。
- 对齐规则：同一区块内所有元素的左边界只允许落在栅格线上；标题与内容同 x；卡片内文字与卡片边距严格等于 `--mk-space-component`；不允许"看起来差不多"的 2px 偏移。
- 区块之间的间距必须一致（同页同值），区块内组间距必须小于区块间距（内外比 ≥ 2:1）。

### 5.4 正反例

> **Do** 三列卡：`grid-template-columns: repeat(3, 1fr); gap: 24px`，容器 1200 + page-pad。
> **Don't** `grid-template-columns: repeat(auto-fill, minmax(300px, 1fr))` 且不给 max-width —— 1440 上会变 4 列，右侧留白和左侧不等（`apps/design` 现状需按 12 栅格回归）。
>
> **Do** 移动端把 3 列 → 1 列，gutter 保持 16/24。
> **Don't** 移动端把 page-pad 从 48 直降到 12 —— 内容会顶到屏幕边，观感立刻廉价。
>
> **Do** 文章正文 `max-width: 68ch` 并居中。
> **Don't** 正文铺满 1200px —— 一行 60 个汉字，读者会跳行。

---

## 6. 克制约束（可检查的硬规则）

| # | 规则 | 怎么查 | 为什么 |
|---|---|---|---|
| 1 | 一个页面 ≤1 种强调色（`--mk-accent`），功能色只出现在语义位置 | 截图/DevTools 数彩色元素，同屏 ≤2 类 | 强调色一多，重点失效，页面变"彩页" |
| 2 | 同屏字重 ≤2 档（全站 ≤3：400/500/600） | 检查 `font-weight` 声明 | 字重越多，标题越要靠加粗找存在感，最后整页发胖 |
| 3 | 同屏字号 ≤4 档 | 数 `font-size` 唯一值 | 相邻 1px 的字号不构成层级，只增加噪音 |
| 4 | 同屏圆角 ≤2 档，且同心（内 = 外 − padding） | 数 `border-radius` 唯一值 | 圆角是"物件材质"，超过 2 种就没有材质统一感 |
| 5 | 同屏阴影 ≤2 档，且只给浮层 | 数 `box-shadow` 唯一值；卡片必须为 0 | 阴影在近黑底上是无效手段，多了只是脏 |
| 6 | 同屏描边 ≤2 档（subtle / default） | 数 `border-color` | 三层描边会变成灰网格 |
| 7 | 页面间距 ≤5 档，同一区块 ≤3 档 | 数 `padding/margin/gap` 唯一值 | 节奏来自"重复"，不来自"合适" |
| 8 | 控件高度 ≤2 档/屏（28/36/44 选两个） | 数 `height` | 混三档时按钮像"随手做的" |
| 9 | 动效时长 ≤2 档（120 / 200），easing 全站 1 个 | 数 `transition-duration` | 节奏不一致比动画本身更显业余 |
| 10 | 颜色/字号/间距字面量为 **0** 个 | `rg -n '#[0-9a-f]{3,6}|\\b\\d+(\\.\\d+)?px' apps/*/src --glob '!*.test.*'`（白名单：`0`、`1px`、`1fr`、`100%`） | 字面量是主题失效的唯一入口 |
| 11 | 圆角/阴影/间距不许出现新的"看起来差不多"值 | 同上 grep | 3/7/11/18/26/34 这类值全部来自手感，不是系统 |
| 12 | 图标只有三档（14/16/20）+ 线性 1.5px 描边 | 数 `<svg width>` | 图标尺寸混乱最容易被感知为"没做完" |

落地口径：**规则 1–3 是观感规则，规则 4–9 是一致性规则，规则 10–12 是可自动化检查规则**。前两类在设计评审过，后一类进 CI（`grep` + 失败即阻断）。

---

## 7. Do's & Don'ts

### 7.1 颜色

> **Do** 用"底色 + 描边 + 顶部 1px 高光"三层表达卡片浮起。
> **Don't** 用 `opacity` 叠白色来提亮表面 —— 会把描边一起虚掉，且无法静态验收对比度。
>
> **Do** 一个状态只用一种语义色（发布=绿、草稿=黄、错误=红、信息=蓝）。
> **Don't** 用两种色表达同一件事（绿点 + 蓝边表示"已上线"）。

### 7.2 排版

> **Do** 标题靠字号 + 字重 + 负字距三点建立体量。
> **Don't** 只靠字号，字重仍写 400 —— 大而不重的中文标题会显松、显软。
>
> **Do** 12px 及以下文字一律用 `--mk-color-text-secondary`。
> **Don't** 用 `--mk-color-text-tertiary` 承载正文或 11px 中文标签（视觉上会"灰成一片"，语义上也轮不到三级色）。

### 7.3 间距与布局

> **Do** 区块间距上下同值、全页统一。
> **Don't** 靠"这块内容多，所以间距小一点"来省空间 —— 省出来的是节奏感。
>
> **Do** 用 12 栅格 + 24 gutter 摆列，跨列取 3/4/6/8/12。
> **Don't** 用 `auto-fill + minmax` 让列数随窗宽漂移（跨页宽窄不一，像不同人做的）。

### 7.4 组件

> **Do** 每个可交互元素六态齐全，`focus-visible` 键盘可见。
> **Don't** 只写 hover，把 focus 留给浏览器默认 —— 默认环在不同底色上常常看不见。
>
> **Do** 一屏只有 1 个 `--primary`。
> **Don't** 用 `--accent` 淡底承担主 CTA；不要 4 个同级按钮并排。

### 7.5 交付前自检（12 条，逐条过）

1. 一屏只有 1 个 `--primary` 按钮？
2. 同屏字重 ≤2、字号 ≤4？
3. 所有间距都在 §2.3 白名单里？
4. 一个视界内描边 ≤2 档，阴影只出现在浮层？
5. 圆角 ≤2 档且同心？
6. 卡片有"底色 + 描边 + 顶高光"三件套？
7. 12px 及以下文字是否都是 secondary 色？
8. 每个交互元素六态齐全、`focus-visible` 可见？
9. 表格无竖线无斑马纹，数字右对齐等宽？
10. 空 / 加载 / 错误三态都有设计且都有出口？
11. 正文对比 ≥4.5:1、控件边 ≥3:1、点按区 ≥24px？
12. 业务样式里没有色值 / 字号 / 间距字面量（grep 通过）？

---

## 8. 整改清单（按站点，只改用法不改原子值）

> **2026-11-22 快照，部分已关闭，不要当作当前缺陷清单。** 已确认变化：
> - 字体：Inter / JetBrains Mono 已自托管 latin 子集，§0 第 7 条与下表“全仓字体”已关闭。
> - 亮色主题：已改为 `prefers-color-scheme` 跟随系统，双主题卡点已上，最后一行已关闭。
> - blocks 卡片：当前无边框、无圆角、静态 16:10 预览图，“圆角 16 / surface 50%”已不适用。
> - wiki 标题：文章标题 64px、列表标题 64px，与表中 68px 不同。
> - blocks hero：实际 `clamp(2.5rem, 6.2vw, 5.5rem)`，最大 88px，不是表中的 60px。
>
> 当前有效的问题以 [theme-boundary](theme-boundary.md) §8、[architecture](architecture.md) §9 与 `yarn design:check` 输出为准。

> 2026-12-06：web / wiki / admin / lab / api 的字号与 4px 间距已按 `AGENTS.md` 收口；下表保留为当时审计快照，不再代表当前实现。

| 站点 | 现状（实测） | 应改为 | 优先级 |
|---|---|---|---|
| `apps/web` | h2 38px；卡片圆角 12 ✅；section 96/96 ✅；`web.css` 出现 3/6/7/10/11/14/18/22/26/28/30/34px | h2 → 28（`--mk-type-h2`）；间距全部落到 §2.3 白名单 | P0–P1 |
| `apps/web` | 字号 11 / 11.5 / 12 / 12.5 / 13 / 13.5 六档并存 | 收为 12 / 13 / 16 三档（辅助 / 正文S / 正文L） | P0 |
| `apps/web` | 技能卡标题 13/500、"now" 卡标题 11.5/600（原用 `#74747f`，原子已提亮） | 卡片标题 18/600（h4），元信息 12/400 secondary | P0 |
| `apps/wiki` | h1 68px（快照时；现文章/列表均为 64px）、h2 22px；article padding-block 72/96 | 文章页 h1 可继续用 `--mk-type-display`（每页 1 个、≤2 行），列表页 h1 → 36；h2 → 28；padding 72 → 64 | P1 |
| `apps/wiki` | TOC / 页脚 12px 用 tertiary | → secondary | P0 |
| `apps/design` | 卡片圆角 16、padding 16、底 `surface/50` | 圆角 12（`--mk-radius-card`）、padding 16 保留（紧凑档）、底改 `--mk-color-bg-surface` 全值 + 顶高光 | P0 |
| `apps/design` | 按钮 28 / 36 / 40 混用（抽屉 40） | 去掉 40 → 28/36/44 三档并按 §4.1 用途分配 | P1 |
| `apps/design` | hero `clamp(32px,4.6vw,60px)`（快照时；现 `clamp(2.5rem,6.2vw,5.5rem)` = 40–88px） | 登记为站级例外（§9.2），或指向 `--mk-type-display` 并接受 72px 上限 | P2 |
| `apps/design` | section 32/96 不对称 | 上下同值 96（移动 48） | P1 |
| `packages/design` | `recipes.css` 硬编码：47–51（spotlight `rgba(120,166,255,.35)`）、118（accent hover `.18`）、123/129（danger 边 `.32/.50`）、224（下拉箭头 `%2374747f`）、264/271/277（Badge 边） | 全部换成 `--mk-color-*` 角色 token（第 9 章待落地） | P1 |
| `packages/design` | `.mk-btn:disabled` 用 `opacity .45` | 改文字 `--mk-color-text-disabled` + 底 `--mk-surface-2` | P1 |
| `packages/design` | 输入框无 error/disabled 类；按钮无 loading | 补 `.mk-input--error` / `[disabled]` / `.mk-btn--loading` | P1 |
| 全仓 | 字体 stack 首选 Inter，但无 `@font-face` | 自托管 Inter + JetBrains Mono woff2（`font-display: swap`），或明确改系统字体并重调字距 | P1 |
| 全站 | 亮色主题定义完整但无入口，且被硬编码破坏 | **已关闭（2026-11-22 晚）**：改为 `@media (prefers-color-scheme: light)` 跟随系统、无手动开关；硬编码清零 + 对比度重算 + 双主题键集合卡点，四站已部署 | P2 · 已关闭 |

---

## 9. 落地顺序、例外登记、待批准项

### 9.1 已批准并落地的原子值修正（2026-11-22）

| 主题 | 原子 | 原值 | 新值 | 依据 |
|---|---|---|---|---|
| 暗色 | `--mk-text-3` | `#74747f`（surface 4.14:1） | `#8a8a95`（surface 5.60:1 / bg 5.86:1） | AA 4.5:1 |
| 亮色 | `--mk-text-3` | `#85858f`（`#fbfbfc` 上 3.53:1） | `#6a6a75`（4.90:1，五底最低 4.53） | 保留亮色主题的连带修正 |

已写入 `tokens.css`（第 26、140 行）。除这两处外，原子值一律未动。连带影响三条：

1. §1.1「12px 以下禁用三级色」从合规硬约束降为风格偏好——已达 AA，但 12px 仍建议 secondary，以保住三级层级。
2. `recipes.css` 第 224 行下拉箭头 SVG 仍写死 `%2374747f`，改造配方时需同步，否则箭头比文字暗一档。
3. 已上线站点需重新部署后才生效（token 是构建时内联的 CSS 变量）。

### 9.2 例外登记（已批准，2026-11-22；额度 ≤3 条/站，新增需替换旧条）

| # | 偏离 | 站点 | 归属特色项 | 理由 | 期限 | 状态 |
|---|---|---|---|---|---|---|
| 1 | hero 字号上限 60px（非 72） | `apps/design` | F-02 | 1200 容器内 72px 会把中文主标题推到 3 行 | 2027-02-28 复评 | 已批准 |
| 2 | 抽屉宽 680px（非 720） | `apps/design` | F-05 | 与实时 iframe 预览的 1.6 倍逻辑宽度绑定 | 长期 | 已批准 |
| 3 | 卡片 padding 16（紧凑档） | `apps/design` | F-03 | 网格密度需要，属 §4.3 已定义的合法档位 | 长期 | 已批准 |

特色项编号（F-*）与判定表见 [`theme-boundary.md`](theme-boundary.md)。

**复审结论（2026-11-22 第二轮）**：上表三条经逐条对照封闭集合复核，实际均未离档——① hero 60 正是 F-03 上限，落 `heroScale: compact`；② 抽屉 680 正是 F-05 上限（「≤680」）；③ 卡片 padding 16 就是 F-04 的 `cardDensity: compact` 定义值。因此三条不再占用例外额度，四站 `site.contract.json` 的 `exceptions` 均为 `[]`，额度 0/3 全空。此表保留为历史记录，不作为后续改动的许可。

### 9.3 站级插值 token 的边界（2026-11-22 新增口径，待站长确认）

web 原先三处裸 `clamp()`（hero 34–64、分区 26–38、联系 28–52）已改成站级 token：

```css
.wb-shell {
  --wb-type-hero: var(--mk-text-hero-full);                       /* 28–72，F-03 满档 */
  --wb-type-section: clamp(var(--mk-text-2xl), 3.2vw, var(--mk-text-3xl));  /* 28–36 */
  --wb-type-contact: var(--mk-text-display);                      /* 40–72 */
}
```

这带来一条原文档没写清的边界，现补为规则 **F-03b**：允许站点定义 `--<prefix>-type-*` 作为 clamp 插值 token，条件是——

1. min 与 max 必须取自 §1 阶梯里的既有 token，不得写裸值；
2. 中间的 vw 系数允许站级自定义（这是"同一档位在不同容器里的流动速率"，不是新档位）；
3. 只可用于本站在 §6 已声明为特色的位置，不得用于正文与表单。

任一条不满足，仍按"自定义字号"判违规。

### 9.4 控件高度已进 token（2026-11-22 已落地）

`--mk-control-sm/md/lg: 28 / 36 / 44px` 已写入 `tokens.css`，`recipes.css` 已全部改吃这三个变量，原字面量清零。下文为最初的提议记录，保留作依据。

```css
--mk-control-h-sm: 28px;  --mk-control-px-sm: 12px;
--mk-control-h-md: 36px;  --mk-control-px-md: 16px;
--mk-control-h-lg: 44px;  --mk-control-px-lg: 24px;
```

这样 §4.1 / §4.2 的"高度与内距必须成对"才能被检查。

### 9.5 落地顺序（每步都可单独上线、可回滚）

| 步 | 动作 | 影响面 | 验收 |
|---|---|---|---|
| 1 | 追加角色层 alias（附录 A），不动任何现有类 | 纯新增，零风险 | 四站视觉无变化；`grep` 角色名可用 |
| 2 | 组件配方改吃 alias（`recipes.css` 的 9 处硬编码） | 后台 + wiki + blocks 的按钮/Badge | 对比度与色值不变，仅命名变 |
| 3 | 卡片三件套 + 圆角 12 + 全值底（`apps/design` 先试） | blocks 网格 | 卡片可辨度提升；截图对比 |
| 4 | 字号与间距回归白名单（`web.css` → `wiki` → `blocks`） | 三站排版 | 同屏 ≤4 档、间距全部合规 |
| 5 | 补状态类（error / disabled / loading） | 表单与按钮 | 六态矩阵逐条过 |
| 6 | 字体自托管 | 全站字形 | 数字与西文宽度一致 |

---

## 附录 A. 可直接追加的角色层 CSS（未落盘，待批准后并入 `tokens.css` 末尾）

只引用现有原子值，不产生新色值（唯一例外已在 §9.1 标注为待批准）。

```css
:root {
  /* 文字 */
  --mk-color-text-primary: var(--mk-text);
  --mk-color-text-secondary: var(--mk-text-2);
  --mk-color-text-tertiary: var(--mk-text-3);
  --mk-color-text-disabled: var(--mk-text-3);
  --mk-color-text-link: var(--mk-accent);
  --mk-color-text-inverse: var(--mk-text-inverse);

  /* 背景 */
  --mk-color-bg-page: var(--mk-bg);
  --mk-color-bg-sunken: var(--mk-bg-sunken);
  --mk-color-bg-surface: var(--mk-surface);
  --mk-color-bg-elevated: var(--mk-surface-2);
  --mk-color-bg-raised: var(--mk-surface-3);
  --mk-color-bg-hover: var(--mk-surface-2);
  --mk-color-bg-selected: var(--mk-surface-3);
  --mk-color-bg-glass: var(--mk-surface-glass);

  /* 边框 */
  --mk-color-border-subtle: var(--mk-line);
  --mk-color-border-default: var(--mk-line-strong);
  --mk-color-border-strong: rgba(255, 255, 255, 0.24); /* 〔推导〕3:1 下限 */
  --mk-color-border-focus: var(--mk-line-accent);

  /* 功能色 */
  --mk-color-success: var(--mk-success);
  --mk-color-success-soft: var(--mk-success-soft);
  --mk-color-success-border: rgba(89, 217, 154, 0.28);
  --mk-color-success-text: var(--mk-success);
  --mk-color-warning: var(--mk-warning);
  --mk-color-warning-soft: var(--mk-warning-soft);
  --mk-color-warning-border: rgba(232, 192, 105, 0.28);
  --mk-color-warning-text: var(--mk-warning);
  --mk-color-error: var(--mk-danger);
  --mk-color-error-soft: var(--mk-danger-soft);
  --mk-color-error-border: rgba(242, 119, 122, 0.32);
  --mk-color-error-text: var(--mk-danger);
  --mk-color-info: var(--mk-accent);
  --mk-color-info-soft: var(--mk-accent-soft);
  --mk-color-info-border: var(--mk-line-accent);
  --mk-color-info-text: var(--mk-accent);

  /* 字号角色 */
  --mk-type-display: var(--mk-text-display);
  --mk-type-h1: var(--mk-text-3xl);
  --mk-type-h2: var(--mk-text-2xl);
  --mk-type-h3: var(--mk-text-xl);
  --mk-type-h4: var(--mk-text-lg);
  --mk-type-body-lg: var(--mk-text-md);
  --mk-type-body: var(--mk-text-base);
  --mk-type-body-sm: var(--mk-text-sm);
  --mk-type-caption: var(--mk-text-xs);
  --mk-type-micro: 11px; /* 〔现有字面量〕仅等宽大写标签 */

  /* 间距角色 */
  --mk-space-page: var(--mk-page-pad);
  --mk-space-section: var(--mk-space-24);
  --mk-space-section-md: var(--mk-space-16);
  --mk-space-section-sm: var(--mk-space-12);
  --mk-space-group: var(--mk-space-6);
  --mk-space-group-tight: var(--mk-space-4);
  --mk-space-component: var(--mk-space-6);
  --mk-space-component-compact: var(--mk-space-4);
  --mk-space-component-gap: var(--mk-space-2);
  --mk-space-inline: var(--mk-space-1);

  /* 圆角角色 */
  --mk-radius-inline: var(--mk-radius-xs);
  --mk-radius-control: var(--mk-radius-sm);
  --mk-radius-card: var(--mk-radius-lg);
  --mk-radius-panel: var(--mk-radius-xl);
  --mk-radius-chip: var(--mk-radius-pill);

  /* 阴影 / 动效 / 层级角色 */
  --mk-elevation-raised: var(--mk-shadow-1);
  --mk-elevation-overlay: var(--mk-shadow-2);
  --mk-elevation-modal: var(--mk-shadow-3);
  --mk-card-top-highlight: inset 0 1px 0 rgba(255, 255, 255, 0.04); /* 〔推导〕补 1.05:1 的表面层级 */
  --mk-motion-fast: var(--mk-dur-fast);
  --mk-motion-base: var(--mk-dur-base);
  --mk-motion-slow: var(--mk-dur-slow);
  --mk-motion-ease: var(--mk-ease);
}

/* 区块间距随视口降档，组件内距保持不变 */
@media (max-width: 1024px) {
  :root { --mk-space-section: var(--mk-space-section-md); }
}
@media (max-width: 640px) {
  :root { --mk-space-section: var(--mk-space-section-sm); }
}
```

**为什么用别名而不是改原子**：`wb-*` / `wk-*` / `mk-*` / blocks 的 Tailwind 类都能原地指到新别名，页面不用重写；将来换肤只改 `tokens.css` 一处。这也是本文档坚持"不动原子值"的实际理由——不是保守，而是这样最小、可回滚。

## 10. B 档视觉升级（2026-11-27）

### 10.1 一站点一材质（B1）

> 2026-12-06 注：本节是历史方案，其中 web 光晕已被 `AGENTS.md` 规则 2 取代；当前站点 UI 不使用 `--mk-glow`。

材质不是换皮，是"同一骨架下的识别符号"；全部由 token + `color-mix` 生成，双主题自动成立。

- **web / 光晕**：`.wb-glow` 由单层冷光改为 `var(--mk-glow-warm), var(--mk-glow)` 双层，仍只算一处 glow。
- **wiki / 深色编辑室**：`--mk-bg` 纯色底，无纸纹 / 网点；用 1px 发丝线、等宽元信息和大留白建立层次；文章正文 680px。
- **blocks / 玻璃**：`.bl-stage::after` 内描边 `--mk-highlight-line` + 底部内阴影；`.bl-card:hover` 换 `--mk-line-accent`；`prefers-reduced-motion` 下无过渡。
- **admin / 终端**：`.ad-login::before` 点阵 24px（`--mk-space-6`）+ mono eyebrow；登录卡 `z-index: 1` 压住底纹。

### 10.2 主站滚动叙事（B2）

- 结构：`#timeline` 与 `#works` 合并进 `.wb-journey`（`rail 176px + flow`），锚点保留，页头 4 项不变。
- 交互：`data-for` / `data-journey` 一一对应；滚动读数线取视口 16%，取“最后一条越过读数线”的条目；`#timeline` / `#works` 锚点跳转时先高亮目标章节首条并锁 800ms；`is-active` 只改颜色/渐变，不改字号与位置。
- 降级：无 JS 顺序阅读完整；≤960 轨隐藏、年份列恢复两列（`--mk-timeline-year`）；宽度用 `--mk-shell-rail`。
- 动效：仅 `color / background` 过渡，`--mk-dur-base` 以内，不做位移。

### 10.3 第二强调色（B3）

- `--mk-accent-2 / -soft / -line` 已进 tokens（暗 `#e8b86d`，亮 `#8a5a12`），仅用于 blocks 特效画布。
- 机器校验：V-05 校验 accent-2 × 五底 ≥4.5；V-10 校验画布 `--accent` 与 tokens `--mk-accent-2` 逐主题相等。
- 使用禁区：web / wiki / admin 不得引用 accent-2；需要暖色时用 `--mk-warning` 或 `color-mix`。

### 10.4 本地验收口径

四站本地均可启动并逐页可达：web `4321`、wiki `4323`、blocks `5180`（需 API `8790`）、admin `5175`（需 API `8787` 且 `ALLOW_DEV_AUTH=1`）。验收项：双主题 × 1440/375 无横向溢出、激活态正确、无 JS 可读、对比度不变。
