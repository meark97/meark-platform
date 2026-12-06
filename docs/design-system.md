# 设计系统

> 状态：现状 · 最后核对 2026-12-06
> 事实源：`packages/design/src/tokens.css`、`base.css`、`recipes.css`、`tailwind.css`、`fonts/`。规范约束见根 `AGENTS.md`、[design-rules](design-rules.md)、[ui-spec](ui-spec.md) 与 [theme-boundary](theme-boundary.md)。与 `AGENTS.md` 冲突时，以 `AGENTS.md` 为准。

## 1. 分层

```
tokens.css     值：颜色、字体、字号、间距、圆角、阴影、动效、控件高度、布局
base.css       最小重置：盒模型、body 排版、标题、链接、焦点环、skip link
recipes.css    框架无关组件：mk-card / mk-btn / mk-field / mk-badge / mk-table / mk-prose…
tailwind.css   @theme 映射：bg-surface / text-ink / border-line / text-accent…
apps/*/styles 站点特色层：wb- / wk- / bl- / ad- 前缀，只消费令牌
```

依赖方向单向：**tokens → base → recipes → tailwind → 站点样式**。站点之间不互相 import。

## 2. 颜色（暗色 / 亮色）

亮色跟随系统 `prefers-color-scheme: light`，不提供手动切换。加 token 必须两栏都写。

| Token | 暗色 | 亮色 | 用途 |
|---|---|---|---|
| `--mk-bg` | `#08080a` | `#fbfbfc` | 页面底 |
| `--mk-bg-sunken` | `#050506` | `#f3f3f5` | 下沉区 / 图片占位 |
| `--mk-surface` | `#0f0f12` | `#ffffff` | 卡片 / 面板 |
| `--mk-surface-2` | `#15151a` | `#f6f6f8` | 次级面 / hover |
| `--mk-surface-3` | `#1c1c22` | `#ececf0` | 三级面 / 轨道 |
| `--mk-surface-glass` | `rgba(20,20,25,.72)` | `rgba(255,255,255,.72)` | 玻璃层（当前只有旧版 blocks 抽屉遮罩用 blur） |
| `--mk-line` | `rgba(255,255,255,.08)` | `rgba(15,15,20,.1)` | 默认描边 |
| `--mk-line-strong` | `rgba(255,255,255,.16)` | `rgba(15,15,20,.2)` | 强描边 / hover |
| `--mk-line-accent` | `rgba(120,166,255,.32)` | `rgba(31,91,226,.24)` | 强调描边 |
| `--mk-highlight-line` | `rgba(255,255,255,.04)` | `rgba(255,255,255,.9)` | 卡片顶部高光 |
| `--mk-track` | `rgba(255,255,255,.1)` | `rgba(15,15,20,.08)` | 进度 / 滑轨 |
| `--mk-text` | `#f2f2f4` | `#111114` | 主文字 |
| `--mk-text-2` | `#a6a6b0` | `#55555f` | 次级 |
| `--mk-text-3` | `#8a8a95` | `#6a6a75` | 弱化 / 占位 |
| `--mk-text-inverse` | `#0a0a0c` | `#ffffff` | 反色文字 |
| `--mk-inverse-bg` | `#111114` | `#111114` | 固定墨底（工具台 / 已选条） |
| `--mk-inverse-ink` | `#f6f6f8` | `#f6f6f8` | 墨底上的文字 |
| `--mk-accent` | `#78a6ff` | `#1f5be2` | 唯一强调色 |
| `--mk-accent-strong` | `#5b8dff` | `#1a52cc` | 强调 hover |
| `--mk-accent-soft` | `rgba(120,166,255,.12)` | `rgba(31,91,226,.1)` | 强调浅底 |
| `--mk-accent-line` | `rgba(120,166,255,.28)` | `rgba(37,99,235,.22)` | 强调边 |
| `--mk-accent-2` | `#e8b86d` | `#8a5a12` | **只给 blocks 特效画布** |
| `--mk-success` | `#59d99a` | `#146b45` | 成功 / 已发布 |
| `--mk-warning` | `#e8c069` | `#7f5409` | 警告 / 草稿 |
| `--mk-danger` | `#f2777a` | `#a32a2d` | 危险 / 错误 |

光效：`--mk-glow`、`--mk-glow-warm` 是遗留令牌，当前站点未使用；按 `AGENTS.md` 规则 2，新代码不得引用。骨架屏 shimmer 属于加载态，保留。

## 3. 字体与排版

- **sans**：`Inter`（自托管 latin 可变字重）→ `Geist` → 系统无衬线 → `PingFang SC / 微软雅黑`。中文走系统字体，避免跨机差异。
- **mono**：`JetBrains Mono`（自托管 latin）→ `SF Mono` → `ui-monospace`。只给代码、slug、URL、快捷键、等宽小标签。
- **display**：等同 sans，不另设展示字体。
- 字重只用 400 / 500 / 600；标题 600，正文 400。

| Token | 值 | 典型用途 |
|---|---|---|
| `--mk-text-micro` | 11px | 保留令牌；共享配方已不使用 |
| `--mk-text-xs` | 12px | 辅助说明、表格表头 |
| `--mk-text-sm` | 13px | 保留令牌；共享配方已不使用 |
| `--mk-text-base` | 15px | 默认正文 |
| `--mk-text-md` | 16px | 段落、导航 |
| `--mk-text-lg` | 18px | 导语、文章正文 |
| `--mk-text-xl` | 22px | 通用页面标题（admin 另用 24px） |
| `--mk-text-2xl` | 28px | 保留令牌；共享配方已不使用 |
| `--mk-text-3xl` | 36px | 大区块标题 |
| `--mk-text-display` | `clamp(2.5rem, 6vw, 4.5rem)` | 通用展示标题（40–72px） |
| `--mk-text-hero` | `clamp(1.75rem, 4.6vw, 3.75rem)` | hero 紧凑档（28–60px） |
| `--mk-text-hero-full` | `clamp(1.75rem, 6vw, 4.5rem)` | hero 满档（28–72px） |
| `--mk-text-poster` | 132px | 图形字；仅图形锚点，不进入正文阶梯（当前仅 web 宣言） |
| `--mk-text-wordmark` | 180px | 图形字；仅图形锚点，不进入正文阶梯（当前仅 web 页脚） |

行高：`tight 1.1` / `snug 1.35` / `base 1.65`。字距：display `-0.035em`、标题 `-0.02em`、标签 `0.14em`。

132 / 180 是图形字，不属于正文/标题阶梯；其行高按图形档单独处理，不参与正文行高比较。

## 4. 间距 / 圆角 / 阴影 / 动效

| 类别 | 值 |
|---|---|
| 间距 | 4 / 8 / 12 / 16 / 20 / 24 / 32 / 40 / 48 / 64 / 96 |
| 圆角 | 4 / 6 / 8 / 12 / 16 / 999 |
| 阴影 | `0 1px 2px`（1） / `0 8px 24px`（2） / `0 24px 64px`（3），暗色更重 |
| 缓动 | `cubic-bezier(0.22, 1, 0.36, 1)` |
| 时长 | 120ms（快） / 200ms（默认） / 400ms（慢） |
| 控件 | 28 / 36 / 44px |
| 布局 | 不设页宽上限（满宽）；页边距 `clamp(20px,4vw,48px)`；页头 56px；侧栏 244px（令牌）；章节轨 176px；时间线年份 132px |
| 层级 | sticky 10 / overlay 40 / toast 60 |
| 反馈 | 站内 Toast 固定底部 80px；`role="status"`、`aria-live="polite"`；成功 1.5–2.2s 自动消失；不抢焦点 |

## 5. 组件配方（`mk-`，各站通用）

### 卡片

- `.mk-card`：`--mk-surface` 底、1px `--mk-line` 边、12px 圆角、24px 内边距。
- `.mk-card--flush`：去内边距、裁切溢出（图片卡）。
- `.mk-card--hover`：200ms 过渡；hover 边框加强、底色到 surface-2、上移 2px。

### 按钮

| 变体 | 表现 |
|---|---|
| 默认 `.mk-btn` | 透明底、1px 边、次色文字；hover 主色 + surface-2 |
| `.mk-btn--primary` | 主文字色底、反色文字；hover 到 text-2 |
| `.mk-btn--accent` | 强调浅底 + 强调边 + 强调文字 |
| `.mk-btn--danger` | 危险色文字 + 危险边；hover 危险浅底 |
| `.mk-btn--ghost` | 无边；hover surface-2 |

尺寸：默认 36px / 继承宿主字号（当前 lab 为 13px）；`--sm` 28px / 12px；`--lg` 44px / 16px；`--icon` 正方形。禁用透明度 0.45。

### 表单

- `.mk-field`：纵向 8px 间距。
- `.mk-label`：等宽 12px、次色。
- `.mk-input` / `.mk-textarea` / `.mk-select`：最小高 36px，8×12 内边距，1px 边，6px 圆角，15px 字；focus 强调边 + 3px 软环。
- `.mk-textarea`：最小高 120px，等宽 15px / 1.7。
- `.mk-hint` 12px 次色；`.mk-error` 12px 危险色。

### 徽章 / 表格 / 其他

- `.mk-badge`：24px 高、pills、等宽 12px；语义变体 accent / success / warning / danger。
- `.mk-table`：15px；表头等宽 12px 大写、次级色；单元格 12×16；行 hover surface-2。
- `.mk-kbd`：20px 高、4px 圆角、等宽 12px。
- `.mk-empty`：64px 上下、24px 左右，居中，15px 次色。
- `.mk-skeleton`：6px 圆角，微光扫过。
- `.mk-prose`：16px / 1.65；h2 24px、h3 16px、h4 16px 等宽；链接强调色；引用左侧 3px 强调边；代码行内浅底。

## 6. 站点角色

| 站点 | 角色 | 实际材质 | 前缀 |
|---|---|---|---|
| 主站 | 个人主页 / 作品联系表 | 纯色块 + 超大字号 + 截图；无圆角、无玻璃、无装饰渐变、无阴影；页宽上限 1440px | `wb-` |
| 知识库 | 长文阅读 | 深色编辑室：`#0a0a0c` 底、`#f0f0f2` 字、发丝线、大留白；无卡片、无圆角 | `wk-` |
| 积木库（旧版） | 工具台 | 黑 hero + 强调色演示台 + 无边框截图；抽屉玻璃遮罩 | `bl-` |
| 后台 | 控制台 | 一档描边、低层级、密排；无营销装饰 | `ad-` |
| 实验场 | 交互 / 视觉原型 | 黑底、单列、少说明；成熟一个放出一个 | `lab-` |
| API | 接口入口 | 单页说明 + 接口组；只读、无演示 | `api-` |

`apps/design` 旧版是工具台；v1 重构为个人设计语言站，页面与材质以 [design-v1-acceptance](design-v1-acceptance.md) 为准。

- 共享层（六站必须一致）：色值、间距档、圆角档、控件高度、焦点环、动效曲线。
- 字号：内容站每站最多 4 档，按站点气质自定；例外：`apps/design` 设计语言站不设上限，但必须全部 token 化并在 `/tokens` 登记；共享组件自身也是 4 档（12 / 15 / 16 / 24）。
- 特色层（各站可声明）：页面骨架、栅格、图片比例、导航项数、密度、材质、文案。
- `--mk-accent-2` 只用于 blocks 的旧版 demo 画布；其他站用了算违规（V-08 / V-10）。v1 设计语言站不使用 `--mk-accent-2`，只保留一个品牌强调色。

## 7. 后台控制台覆盖

后台 import 了 `recipes.css`，但按钮、输入、表格、徽章都用 `.ad-*` 重写，原因是要更密的控制台节奏：

| 项 | 共享配方 | 后台实际 |
|---|---|---|
| 字号阶梯 | 12 / 15 / 16 / 24 | 12 / 14 / 18 / 24，共 4 档 |
| 按钮 | 36 / 28 / 44，15 / 12 / 16px | 36 / 28，圆角 6，14px |
| 输入 | 36px，15px | 36px，圆角 6，14px |
| 卡片 | 12px 圆角、24px 内边距 | 8px 圆角、16px 内边距、无阴影 |
| 表格 | 15px | 表头 36px / 12px、行 44px / 14px |
| 页面标题 | 无 | 24px |
| 侧栏 | 令牌 244px | 232px |
| 章节轨 | 令牌 176px | 184px（资料 / 设置） |
| 编辑器属性栏 | — | 320px（20rem）；≤1024 进 Drawer |

这些偏差是有意的控制台密度，不是遗漏；改后台时以 [admin.md](admin.md) 的视觉表为准。

## 8. 主题与对比度

- 两套主题共享同一批语义 token 名，只换值。
- 默认跟随系统；admin 额外提供显式亮 / 暗三态，用 `:root[data-theme="light"]` 与 `:root[data-theme="dark"]` 锁定；显式亮色块必须与系统亮色块逐键同值，V-05 校验。
- 正文 / 次级 / 弱化 / 强调在五个底色（bg、surface、surface-2、surface-3、inverse）上都要求 ≥ 4.5:1；V-05 校验。
- 强调色只做“动作 / 选中 / 链接”，不做大面积背景（主站联系区与 wiki 篇数块例外，文字用反色）。
- 图片上不放文字；必须放时加深色遮罩并保证 4.5:1。

## 9. Tailwind 映射

`@import "@meark/design/tailwind.css"` 后可用：

- 表面：`bg-bg`、`bg-sunken`、`bg-surface`、`bg-surface-2`、`bg-surface-3`、`bg-glass`
- 描边：`border-line`、`border-line-strong`、`border-line-accent`
- 文字：`text-ink`、`text-ink-2`、`text-ink-3`、`text-ink-inverse`
- 强调：`text-accent`、`bg-accent`、`bg-accent-soft`、`text-danger`
- 字体：`font-sans`、`font-mono`
- 字号：`text-micro / xs / sm / base / md / lg / xl / 2xl / 3xl / hero / poster / wordmark`
- 圆角：`rounded-xs / sm / md / lg / xl`
- 阴影：`shadow-1 / 2 / 3`
- 缓动：`ease-mk`

映射里没有 `--mk-text` 之外的任意值；Tailwind 任意值（`text-[#123456]`）会被 V-03 字面量检查拦下。

## 10. 加令牌 / 加组件

### 加令牌

1. 在 `:root` 与 `@media (prefers-color-scheme: light)` 两处都写。
2. 命名用语义（`--mk-danger`），不用外观（`--mk-red`）。
3. 同步 `tailwind.css` 的 `@theme` 映射（需要工具类时）。
4. 跑 `yarn design:check`：对比度、字面量、双主题都会查。
5. 更新本文表格。

### 加组件

1. 先看 `recipes.css` 有没有可复用基础件；没有再加 `mk-` 组件。
2. 组件只消费令牌，不写 hex / px（1px 边、0 除外）。
3. 必须有 hover / focus-visible / disabled / loading（如适用）四态。
4. 站点专属组件用站点前缀，不放进 recipes。
5. 加进本文“组件配方”与验收清单。

## 11. 复刻清单

- [ ] 两套主题色值与本文一致；`color-scheme` 声明正确
- [ ] 字体自托管 latin 子集，中文回退系统字体；无 FOUT 抖动
- [ ] 字号、间距、圆角、阴影、时长全部来自令牌，没有裸值
- [ ] 按钮 28/36/44，输入 36，卡片 12px 圆角 / 24px 内边距
- [ ] 焦点环 2px 强调色、偏移 2px；键盘可达
- [ ] 六站前缀不串用；`mk-` 只出现在共享层
- [ ] 强调色唯一；`accent-2` 只在 blocks 的旧版 demo 画布；v1 设计语言站不用
- [ ] 正文对比度 ≥4.5:1（五个底色 × 两套主题）
- [ ] `prefers-reduced-motion` 下所有位移 / 缩放 / 漂移停止
- [ ] 短暂反馈用 `role=status`，自动消失不抢焦点；失败反馈不静默
- [ ] 作品浮层 / 标签筛选 / 复制按钮均可键盘触达，焦点态可见
