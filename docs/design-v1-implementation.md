# MeArk Design v1 实现与复刻手册

> 状态：现状 · 最后核对 2026-12-06
> 适用：`apps/design` 的个人设计语言站 v1 基线（Colors / Icons 可用）。
>
> **v0.3 更新**：Components 已从占位页升级为 8 个基础组件；v0.3.1 再把顶部导航收为 4 项并加入搜索，Colors / Icons / Tokens / Components 共用 `DocsShell` 左侧分组导航。v0.3.1 同日第二轮又把导航改为右对齐、主题三态按钮改为下拉菜单、首页改为 AntD 式；本文中 `/components` 占位、顶部六项导航、三段式主题按钮等描述只描述 v1 阶段，当前实现见 [design-v0.3-implementation](design-v0.3-implementation.md)。
> 验收标准见 [design-v1-acceptance](design-v1-acceptance.md)；旧版 20 块积木见 [blocks](blocks.md)。本文记录“现在怎么实现、怎么复刻”，不替代验收标准。

## 1. 一句话与命令

### 1.1 本地与线上命名

v0.1.0 只改本地命名，v0.2.0 已完成线上迁移。当前线上状态如下：

| 层 | 当前 | 状态 |
|---|---|---|
| 应用目录 | `apps/design` | 原 `apps/blocks` |
| workspace 包名 | `@meark/design-app` | 不能叫 `@meark/design`，会与共享令牌包冲突 |
| 内容脚本 | `scripts/design-content.mjs` | 原 `scripts/blocks-content.mjs` |
| 线上 Worker | `meark-design` | 服务 `design.meark.cn` |
| 线上域名 | `design.meark.cn` | canonical / OG / CORS 已改 |
| 旧域名 | `blocks.meark.cn` | `meark-blocks` 只做 301；`/api/*` 410 |
| D1 site key | `design` | `blocks` / `settings` 已迁移 |
| 站点主题 / 预设 key | `meark-design-site-theme` / `meark-design-colors-v1` | 本地与线上一致 |

v1 的公开积木 API 已在 v0.2 下线；后台 `POST /api/blocks` 仍保留为历史数据导入入口。旧 Worker、域名和 D1 的迁移记录见 [design-v0.2-implementation](design-v0.2-implementation.md)。

v1 是一个 React 19 + Vite 8 的单页站，路由用自写 History API，不引入 `react-router-dom`；Colors / Icons 的源数据在 `content/*.json`，由脚本生成 manifest 与目录文档；站点自身 UI 使用 `@meark/design` 令牌与自有 SVG 图标库。

```bash
cd /Users/philia093/Code/MeArks/meark-platform

yarn workspace @meark/design-app dev --host 127.0.0.1   # http://127.0.0.1:5180
yarn workspace @meark/design-app typecheck
yarn workspace @meark/design-app build                  # 先跑 design-content --check，再 typecheck + vite build

node scripts/design-content.mjs                     # 重新生成 manifest 与 docs/generated-catalog.md
node scripts/design-content.mjs --check             # 只校验，不写文件
node scripts/design-check.mjs
node scripts/design-rules-check.mjs
```

根 `package.json` 另有 `design:content` / `design:content:check` 两个快捷命令。

## 2. 文件树与职责

```text
apps/design/
├── index.html                         # 标题、OG、主题初始化脚本
├── package.json                       # build 先跑内容校验
├── wrangler.toml                      # SPA 回退 /api/*
├── content/
│   ├── tokens.json                    # Colors 唯一源数据
│   └── icons.json                     # Icons 唯一源数据
├── docs/
│   └── generated-catalog.md           # 自动生成的颜色 / 图标目录
└── src/
    ├── main.tsx                       # 挂载 V1App + v1/styles.css
    ├── App.tsx / components/ / lib/    # 旧版 20 块代码，legacy，不参与 v1 路由
    └── v1/
        ├── V1App.tsx                  # Shell + 路由出口
        ├── router.tsx                 # History API 路由
        ├── types.ts                   # 全部 v1 类型
        ├── styles.css                 # v1 全部样式，包在 @layer bl
        ├── data/
        │   ├── tokens.ts              # 把 tokens.json 展开为 TokenDefinition
        │   └── icons.ts               # 图标 SVG / React 代码生成
        ├── generated/manifest.json    # 生成物，勿手改
        ├── lib/
        │   ├── color.ts               # sRGB / OKLCH / WCAG / alpha
        │   ├── theme.ts               # 亮色推导与对比度 pair
        │   ├── presets.ts             # localStorage、导入导出、校验
        │   ├── history.ts             # 30 步 undo/redo，500ms 合并
        │   ├── exports.ts             # 四类导出与单文件 HTML
        │   ├── zip.ts / download.ts   # store-only ZIP 与下载
        │   ├── site-theme.ts          # 站点明暗主题
        │   └── toast.ts               # 瞬时 Toast
        ├── components/
        │   ├── Shell.tsx              # 顶部导航 / 移动导航
        │   ├── Icon.tsx               # 自有图标库渲染器
        │   ├── PageHeader.tsx
        │   ├── ThemeToggle.tsx
        │   ├── Toast.tsx
        │   └── editor/                # PreviewPane / TokenRow
        └── pages/
            ├── HomePage.tsx
            ├── ColorsCatalogPage.tsx
            ├── ColorsEditorPage.tsx
            ├── IconsPage.tsx
            ├── TokensPage.tsx
            └── PlaceholderPage.tsx
```

旧版 `App.tsx`、`components/BlockCard.tsx`、`lib/*`、`styles.css` 保留但不再被 `main.tsx` 引用；v1 的 Design 规则扫描也只扫描 `src/v1`。

## 3. 数据源与生成

### 3.1 Colors 源数据

`content/tokens.json` 分三块：

- `semantic`：19 个语义色。键名是 kebab-case，最终变量为 `--mk-{key}`；字段为 `value / label / subgroup / role / description / fixedLight?`。
- `scales`：`neutral / blue / green / amber / red` 五组，每组 11 阶（50–950）；每阶最终变量为 `--mk-{family}-{step}`。
- `alpha`：4 个透明层，最终变量 `--mk-alpha-soft / strong / accent / ink`。

当前展开后共 **78 个颜色 token**：19 语义 + 55 色阶 + 4 alpha。语义色分组为 `brand / surface / text / inverse / status / line`，顺序由 `SEMANTIC_SUBGROUPS` 固定。

`semantic` 里的 `fixedLight`：

- `inverse-bg / inverse-ink / inverse-muted` 固定墨底，不随站点主题翻面。
- `line / line-strong / line-accent` 是暗色底上的发丝线，v1 固定不翻转。
- 原始色阶与 alpha 在 `data/tokens.ts` 里统一 `fixedLight: true`，亮色保持暗色原值。

### 3.2 Icons 源数据

`content/icons.json`：

```json
{
  "viewBox": "0 0 24 24",
  "strokeWidth": 1.5,
  "icons": [
    {
      "slug": "home",
      "title": "首页",
      "category": "导航",
      "tags": ["nav", "home"],
      "description": "回到设计语言站首页。",
      "elements": [{ "tag": "path", "d": "M4 10.5 12 4l8 6.5V20..." }]
    }
  ]
}
```

约束：

- `slug` 必须 kebab-case，全局唯一。
- `category` 当前为 `导航 / 编辑 / 文件 / 状态 / 主题` 五类。
- `tags` 至少一个。
- `elements` 支持 `path / circle / rect / line`；path 必须有 `d`，几何元素必须有数值字段。
- 所有图标 24×24 viewBox、1.5 描边、`fill="none"`、`stroke-linecap="round"`、`stroke-linejoin="round"`、`currentColor`。

当前 **42 个图标**：

| 分类 | slug |
|---|---|
| 导航 | `home`、`palette`、`shapes`、`component`、`motion`、`type`、`menu`、`chevron-down`、`chevron-right`、`arrow-left`、`arrow-up-right`、`external`、`close` |
| 编辑 | `search`、`sliders`、`filter`、`pencil`、`plus`、`trash`、`undo`、`redo`、`reset`、`save`、`copy`、`eye` |
| 文件 | `upload`、`download`、`code`、`book`、`braces`、`layers`、`scale`、`alpha` |
| 状态 | `lock`、`check`、`alert`、`info`、`dot`、`bolt` |
| 主题 | `sun`、`moon`、`monitor` |

### 3.3 生成脚本

`scripts/design-content.mjs` 做四件事：

1. 读取并校验 `tokens.json` / `icons.json`；缺字段、重复 name、非法颜色、色阶不是 11 阶、图标元素结构错误都会以非零退出。
2. 生成 `apps/design/src/v1/generated/manifest.json`，当前为 78 条 `type:"color"` + 42 条 `type:"icon"`；`component` / `motion` 为 0。
3. 生成 `apps/design/docs/generated-catalog.md`，颜色表 + 图标表都从源数据展开。
4. `--check` 不改文件，只比对生成文本；`apps/design` 的 `build` 与 CI 都用它防止“改了源数据但没重新生成”。

manifest 每条字段固定为：

```text
type / name / title / description / categories / tags / files / docs / meta
```

- color `meta`：`tokenName / group / role`
- icon `meta`：`viewBox / strokeWidth / reactExportName`

`name` 在颜色与图标之间也共用唯一集合，重复会直接失败。

## 4. 路由与站点外壳

### 4.1 路由

`src/v1/router.tsx` 用 `history.pushState`、`popstate` 与 `<a>` 拦截实现，不依赖路由库。

| 路径 | 页面 |
|---|---|
| `/` | 首页 |
| `/colors` | Colors 只读目录 |
| `/colors/editor` | Colors 工作台 |
| `/icons` | Icons 列表 + Drawer |
| `/tokens` | 字号 / 间距 / 颜色入口 / manifest |
| `/components` | 组件总览（`DocsShell` 组件 section） |
| `/components/:slug` | 组件详情（`DocsShell` 三栏，右栏为本页锚点 / token / 键盘） |
| `/motion` | 占位页（不套 `DocsShell`） |
| 其他 | 404 |

`wrangler.toml` 的 `[assets] not_found_handling = "single-page-application"` 负责静态资源回退，直接访问 `/colors`、`/icons` 等路径由 `index.html` 接手。

### 4.2 顶部导航

v1 是“全局顶部导航 + 文档页左侧栏”。首页、Colors 工作台与 Motion 不套侧栏；Colors / Icons / Tokens / Components 使用 `DocsShell`，组件详情多一列右侧信息栏。工作台内部的左侧 token 面板是任务面板，不是站点导航。

- 桌面：sticky header 高 `4rem`（根字号 14px 下约 56px，加 1px 下边线）；header 内层与主内容都满宽（`width: 100%`），不设页宽上限，左右 padding 为 `--mk-page-pad`。
- 左侧品牌；搜索、主导航（总览 / 设计 / 组件 / Motion）、版本号 / GitHub / 主题控制组成右侧簇；搜索在导航左侧，显示 `/` 快捷键，可点击、按 `/` 或 `Cmd/Ctrl + K` 打开原生 `<dialog>` 搜索面板。主题控制已从三态按钮改为单按钮下拉菜单。
- `设计` 覆盖 `/colors`、`/colors/editor`、`/icons`、`/tokens`；`组件` 覆盖 `/components` 与 `/components/:slug`。导航项是文字 tab，选中态用 2px `--mk-accent` 下边线与强调色文字，不做整块填充。
- Colors / Icons / Tokens / Components 使用 `DocsShell` 左侧栏：设计页为“设计 + 全局样式（Colors / Icons / Tokens）+ 工具（Colors 工作台）”，组件页为“组件 + 总览 + 5 个分类”；分类可折叠，当前项用浅强调色 pill 与 `aria-current="page"`。
- 桌面不显示汉堡；`<= 62rem`（992px）隐藏主导航和 GitHub 入口，保留品牌、搜索、主题、汉堡。移动导航是全屏原生 `<dialog>`，底部提供 GitHub、主题和版本号；文档页左侧栏同时收进“当前页 / 当前组件”触发的原生 `<dialog>` 抽屉。
- 不再有面包屑；每个页面由 `PageHeader` 自己说明当前路由。主题 key 为 `meark-design-site-theme`，`index.html` 在 React 前写入 `data-theme`，避免闪白。主题菜单的选项、键盘与移动端细节见 v0.3 实现手册。
- 断点：
  - `> 62rem`（992px）：显示桌面顶部导航。
  - `<= 62rem`（992px）：汉堡 + 全屏移动导航。
  - `<= 44rem`（704px）：页面内边距、字号、统计块进一步收紧。
  - 媒体查询里的 `rem` 按浏览器初始 16px 计算，不跟随站点根字号 14px。
- 设计语言：单一 `--mk-accent`；`success / warning / danger` 只做状态色；无装饰渐变、无 emoji、无卡片套卡片、无静态阴影；阴影只给 Toast / Drawer / Dialog 等浮层。

## 5. Colors 目录

`/colors` 是只读页：

1. 页头：标题、说明、`复制 CSS`、`打开工作台`、5 个统计（总数 / 语义 / 色阶 / 透明层 / 自定义）。
2. 工具栏：搜索 token 名称 / 用途 / 色阶；分组筛选：全部、语义色、原始色阶、描边 / 透明层、自定义。
3. 语义色区：按 subgroup 分 `<details>`，默认展开；每个 token 卡显示暗/亮双色块、名称、token 名、说明、Dark/Light 值。
4. 原始色阶区：每组一行，11 个色块横向排列；显示阶名与 token 名。
5. 描边 / 透明层区：4 个卡片。
6. 自定义区：若有自定义 token，单独成组。

目录只读，不提供色值编辑。`复制 CSS` 与工作台共用 `allPairsPass(pairs)` 门禁：导入了一个对比度失败的预设时，按钮禁用并显示锁定提示，不能绕过。

## 6. Colors 工作台

### 6.1 布局

- `>= 1280px`：三栏并排，左 `18rem`（252px）token 列表，中 `minmax(0,1fr)` 预览，右 `20rem`（280px）检查 / 代码 / 导出。
- `1280px` 时仍保持三栏；预览的两块（Dark / Light）单列堆叠，避免中栏过窄。
- `< 1280px`：三栏折叠为 `Tokens / 预览 / 检查` 三个 tab，页面不横向滚动。
- 左栏 token 列表自身滚动，底部固定 token 编辑器。
- 中栏预览只读取当前预设的 CSS 变量；站点外壳、目录、Drawer 不受编辑影响。
- 右栏三个 tab：对比度 / 代码 / 导出。

### 6.2 状态与数据流

```text
loadPresetState() → presets[] + activeId
        ↓
useDraftHistory(copyDraft(activePreset)) → draft / past / future
        ↓
buildLightValues(draft.tokens, customNames) → light
        ↓
buildContrastPairs(draft.tokens, light) → 37 组 × 2 模式 = 74 条
        ↓
allPairsPass → 保存 / 导出 / 复制 CSS 的门禁
```

- `draft.tokens` 是唯一编辑状态；颜色选择器与文本输入都走 `parseColor` + `formatColor`。
- 文本输入允许 hex / rgb / rgba；非法值只显示错误，不写回 draft。
- `selectedName` 默认 `--mk-accent`；切换 token 时输入框重置为当前值。
- `isDirty` 用 token 与 custom 的 JSON 比较；保存后状态回到“已保存”。

### 6.3 亮色推导

`lib/theme.ts`：

1. 对每个 `TokenDefinition`：`fixedLight` 直接复制暗色；否则用 `mirrorLightness` 保留 H/C/alpha、将 L 镜像为 `clamp(1 - L, 0.08, 0.97)`。
2. 只对 7 个前景 + 5 个背景做自动微调；在 0.08–0.97 内按离初始 L 最近的候选逐个尝试，选第一个达到 4.5:1 的值。
3. 最多再跑 3 轮，直到所有参与 pair 通过；仍失败就返回当前最佳值，由 `allPairsPass` 锁住保存/导出。
4. `inverse-*` 与 `line-*` 不参与自动微调（固定墨底/发丝线）。

### 6.4 对比度

固定 37 组 / 模式：

- 前景：`--mk-text`、`--mk-text-2`、`--mk-text-3`、`--mk-accent`、`--mk-success`、`--mk-warning`、`--mk-danger`。
- 背景：`--mk-bg`、`--mk-bg-sunken`、`--mk-surface`、`--mk-surface-2`、`--mk-surface-3`。
- 另加 `--mk-inverse-ink`、`--mk-inverse-muted` 对 `--mk-inverse-bg`。
- 暗/亮各一遍，共 74 条；WCAG 2.x 相对亮度，统一 4.5:1。
- 右侧面板显示全部通过/存在失败、通过数、只看失败、当前 token 的 Aa 预览、每条 pair 的比值和状态。
- 失败时：保存按钮、导出预设 JSON、代码复制/下载、四类导出、目录复制 CSS 全部不可用；修复后自动恢复。

### 6.5 预设

- localStorage key：`meark-design-colors-v1`；结构 `{ version: 1, activeId, presets }`。
- 默认预设 `MeArk Dark`，内置 `builtIn: true`。
- 支持新建 / 重命名 / 复制 / 删除 / 重置 / 导入 JSON / 导出 JSON。
- 删除至少保留 1 个预设；重置会恢复 `BASE_TOKENS` 并清空自定义 token 与历史。
- 切换预设时若有未保存修改，`window.confirm` 确认；取消保留当前 draft，确认才 reset。
- 导入接受 `tokens` 或 `cssVars.dark` 两种形状；导入时会校验：
  - 全部内置 token 必须存在；
  - 不能有未声明 token；
  - 自定义 token 名必须是 `--mk-custom-{semantic|scale|alpha}-kebab-name`；
  - 自定义 token 不能覆盖内置、不能重复、必须出现在 tokens 里；
  - 值必须是合法颜色。
- 非法导入只显示 Toast，不改变当前预设。

### 6.6 自定义 token

- 工作台“新增自定义 token”弹窗：选分组（semantic / scale / alpha）、填 kebab 后缀、暗色值、显示名、说明。
- 完整名称由前端拼成 `--mk-custom-{group}-{slug}`；不能覆盖内置 token，不能重复。
- 加入后写入 `draft.tokens` 与 `draft.custom`，自动选中；目录页单列“自定义”组。
- 删除自定义 token 需确认；删除时从 tokens 与 custom 同时移除。

### 6.7 Undo / Redo

`lib/history.ts`：

- 最多 30 步。
- 500ms 内的连续修改合并为一步：同一 burst 内只保留 burst 开始前的 base，不重复 push。
- `undo` 从 `past` 取最后一项；`redo` 从 `future` 取第一项。
- 撤销/重做只作用于 editor draft；重置 / 切换预设清空历史。
- 已验证：500ms 内连续 5 次改色，按一次撤销回到 burst 前；再重做回到 burst 后。

## 7. Icons

### 7.1 列表

- 页头统计：42 图标 / 5 分类 / 24 viewBox / 1.5 描边。
- 搜索：名称、slug、标签。
- 筛选：分类、标签（两个 `<select>`）。
- 网格：`repeat(auto-fill, minmax(9rem, 1fr))`；卡片显示 3rem 图标框、显示名、slug、分类。
- 图标由 `Icon` 组件按 slug 从 `ICON_LIBRARY` 渲染；站点自身 UI 图标全部来自该库。

### 7.2 Drawer

- 原生 `<dialog>` + `showModal()`；右侧 `width: min(30rem, 100vw)`，`height: 100dvh`。
- 点击卡片打开；`autoFocus` 在关闭按钮上；Esc 由浏览器关闭；关闭后焦点回到原卡片；网格不卸载，滚动位置保持。
- 内容：图标预览（当前颜色/尺寸）、说明、尺寸 16/20/24/32、颜色 `currentColor` / 自定义、SVG/React tabs、复制 SVG、复制 React、下载 SVG、元数据。
- React 产物：`import type { SVGProps } from "react"`，组件 props 继承 `SVGProps<SVGSVGElement>`，24×24、1.5 描边、`aria-hidden`、`{...props}`。
- 复制走 `navigator.clipboard.writeText`，失败时 Toast 提示；已验证 SVG / React 复制内容。

## 8. Tokens 页

- 标题与说明：字号不设上限，但每个字号必须 token 化；颜色/间距/图标/manifest 同源。
- 统计：12 字号、78 颜色 token、42 图标、120 manifest 条目。
- Typography：12 行，显示 `Aa` 样例、token 名、rem 值、用途。
- Spacing：9 个常用步骤（`--mk-space-1/2/3/4/5/6/8/10/12`），4px 网格条。
- Colors：目录 / 工作台两个入口卡。
- Manifest：从 `generated/manifest.json` 读取，显示 color/icon/component/motion 计数与生成文件路径；提供下载 manifest。
- 字号 token 定义在 `styles.css` 的 `--bl-text-xs..7xl`；页面不写裸 `font-size`。

## 9. UI 规范速查

### 9.1 骨架

- 根字号 14px；页面与工作台都满宽，不设 `--bl-page-max` / `--bl-editor-max`；页面左右 padding 为 `--mk-page-pad`（`clamp(20px, 4vw, 48px)`）。
- 顶部导航 `4rem`；header 内层与 `.bl-main` 都使用 `width: 100%`，共用同一组页面 padding，不占用横向内容宽度。
- 所有面板是 1px `--mk-line` 边框；没有静态阴影；浮层（Toast / Drawer / Dialog）才允许阴影。
- 圆角只用 `--mk-radius-xs`（4px）/ `sm`（6px）/ `md`（8px）/ `lg`（12px）。

### 9.2 排版

| token | 值 | 用途 |
|---|---|---|
| `--bl-text-7xl` | 5.5rem | 首页 hero 上限 |
| `--bl-text-6xl` | 4rem | 页面 h1（桌面） |
| `--bl-text-5xl` | 3rem | 页面 h1（窄屏） |
| `--bl-text-4xl` | 2.25rem | 区块大标题 |
| `--bl-text-3xl` | 1.75rem | 区块标题 |
| `--bl-text-2xl` | 1.375rem | 统计数字 / 小节标题 |
| `--bl-text-xl` | 1.125rem | 卡片标题 |
| `--bl-text-lg` | 1rem | 引导段 |
| `--bl-text-md` | 0.9375rem | 正文强调 |
| `--bl-text-base` | 0.875rem | 根字号基准（实际根字号 14px） |
| `--bl-text-sm` | 0.8125rem | 常规说明 |
| `--bl-text-xs` | 0.75rem | 元数据 / 代码标签 |

字重只用 500 / 600 / 650 / 700（正文继承 400）；标题字距用 `--mk-tracking-display/tight`，标签用 `--mk-tracking-label`。正文行高 `--mk-leading-base`，紧凑行高 `--mk-leading-tight/snug`。

### 9.3 颜色

- 颜色唯一来源是 `content/tokens.json`；站点组件不允许写 hex / rgb / hsl。
- 19 个语义色分 `brand / surface / text / inverse / status / line` 六组；5 组原始色阶各 11 阶；4 个 alpha 层。
- 默认暗色；亮色由 `theme.ts` 推导。原始色阶、alpha、`inverse-*`、`line-*` 固定沿用暗色值。
- 强调色只用 `--mk-accent`；`--mk-accent-strong` 只做 hover/active，不引入第二品牌色。
- 完整色值、标签、用途以 `content/tokens.json` 和 `apps/design/docs/generated-catalog.md` 为准；文档不复制第二份色值，避免漂移。

### 9.4 交互与动效

- 焦点环：`2px solid var(--mk-accent)`，offset `2px`；所有交互元素必须有可见焦点。
- 正文选中：背景 `--mk-accent`，文字 `--mk-bg`。
- 过渡只用 `--mk-dur-fast` / `base` / `slow` 与 `--mk-ease`；`prefers-reduced-motion: reduce` 下过渡和动画压到 0.01ms。
- 抽屉 / 弹窗用原生 `<dialog>`；移动导航用全屏 `<dialog>`；打开后焦点进入，关闭后回到触发点。
- 图标按钮与主要按钮统一使用 `--mk-control-md`（36px）作为点击区高度；行内链接不做伪按钮。

### 9.5 响应式

| 条件 | 行为 |
|---|---|
| `> 62rem` (992px) | 显示桌面顶部导航 |
| `<= 62rem` (992px) | 隐藏主导航，显示汉堡与移动导航；统计 2×2 |
| `>= 80rem` (1280px) | 工作台三栏 |
| `< 80rem` | 工作台折叠为 Tokens / 预览 / 检查 tabs |
| `<= 44rem` (704px) | 页面 h1 降为 `--bl-text-5xl`；工具栏纵排；色阶容器内横向滚动 |

## 10. 导出

`lib/exports.ts` 四种：

1. **单文件片段** `meark-colors.html`：完整可打开的 token 预览，含语义色 19、原始色阶 5 组、透明层 4、可选自定义；每张 token 卡有暗/亮双色块与值；色阶 chip 根据亮度自动选深/浅文字。
2. **多文件 zip** `meark-design-kit.zip`：`tokens.css`、`tailwind.css`、`tokens.json`、42 个 SVG、42 个 React TSX、`icons/index.ts`、README。
3. **设计系统 starter** `meark-design-starter.zip`：React 19 + Vite + TS，含首页、Colors 目录、Icons 列表/详情、Tokens、Components/Motion 占位、主题切换；不含工作台编辑/预设；`packageManager: "yarn@1.22.22"`。
4. **Tokens / config only** `meark-tokens.zip`：`tokens.css`、`tailwind.css`、`tokens.json`、README。

CSS 导出形状：

- `:root` 暗色默认；
- `@media (prefers-color-scheme: light)` 亮色覆盖；
- `:root[data-theme="light"]` / `[data-theme="dark"]` 显式覆盖；
- 暗/亮键名完全一致。

JSON 导出形状：`{ cssVars: { dark, light } }`；预设 JSON 导出为 `{ name, version, tokens, custom }`。

ZIP 用自写 store-only writer（`lib/zip.ts`），不依赖 JSZip；下载用 Blob + `<a download>`。

单文件 HTML 与 starter 模板都会补一份结构变量：`--mk-space-1/2/3/4/5/6/8/10/12`（从 `SPACING_TOKENS` 生成）、`--mk-radius-sm`、`--mk-font-mono`。`tokens.json` 只含颜色，模板不能假设宿主项目已经提供这些变量；色阶 chip 的深/浅文字分别用 `--mk-inverse-bg` / `--mk-inverse-ink`，两者都在颜色导出里。

## 11. 质量闸门与实测证据

2026-12-06 本地实测：

| 项目 | 命令 / 动作 | 结果 |
|---|---|---|
| 内容校验 | `node scripts/design-content.mjs --check` | 通过：78 颜色 + 42 图标 |
| 类型 | `yarn workspace @meark/design-app typecheck` | 通过（app + worker 两份 tsconfig） |
| 构建 | `yarn build:design` | 通过；63 modules，CSS 77.26 kB，JS 437.79 kB（v0.3.1 当前） |
| 设计检查 | `node scripts/design-check.mjs` | 30 项红 0 |
| 规则检查 | `node scripts/design-rules-check.mjs` | 43 项红 0、黄 0；design R-01 13 种字号声明（12 个字号 token + 1 个 clamp 组合）全部 token 化 |
| 顶部导航 | 桌面 / 992px / 390px | 桌面 4 项主导航、搜索与 active 下划线；桌面无汉堡；992px 以下切全屏抽屉 |
| 浏览器 smoke | `/`、`/colors`、`/icons`、`/colors/editor`、`/tokens` | 无 console/page error |
| 移动端 | 390px 全部路由 | 无页面横向溢出；Colors 色阶改为容器内横向滚动；汉堡 / 移动导航、文档抽屉、搜索图标可用 |
| Drawer | 打开 → Esc / backdrop → 焦点；下载 SVG | 打开、两种关闭方式、焦点回 `.bl-icon-card`；下载 `home.svg` 成功 |
| 对比度锁 | accent 改成 `#08080a` | 保存、导出 JSON、代码复制/下载、四类导出全部禁用；撤销恢复 |
| 预设 | 新建 / 重命名 / 删除 / 切换 | CRUD 与切换均成功；未保存切换会确认 |
| 复制 | SVG / React / CSS | 剪贴板内容前缀正确 |
| 导出 | 四个下载 | 文件生成成功；starter `yarn install` + `yarn dev`（HTTP 200）+ `yarn build` 通过 |
| 生成失败 | 删 label / 重复 slug | 均以非零退出 |

## 12. 已知限制

- v0.2 已部署 `design.meark.cn`，旧 `blocks.meark.cn` 301；v1 功能范围仍是 Colors / Icons，Components / Motion 占位。
- 旧版 `lucide-react` 依赖仍留在 `apps/design/package.json`，只服务未挂载的 legacy 代码；v1 不引用，R-05 对 design 判定自有图标库。
- 原始色阶与 alpha 固定沿用暗色值；如果未来要让它们在亮色主题下翻转，需要同时改 `data/tokens.ts`、`theme.ts` 与验收标准。
- 自定义 semantic token 会做亮色镜像推导，但不进入固定 37 组对比度检查；自定义 scale/alpha 固定亮色。
- 预设 JSON 的 `name` 上限 40 字符；导入规则比 v1 初版更严格（必须含全部内置 token）。
- 浏览器端只做了 Chromium（Playwright）验收；Safari / Firefox 的原生 `<dialog>`、`color input`、clipboard 行为未逐项验证。
- 复制/下载依赖浏览器权限；无权限时 Toast 会提示失败，不静默成功。

## 13. 复刻步骤

1. 从 `apps/design/content/tokens.json` 与 `icons.json` 建立唯一数据源；不要先写页面再补数据。
2. 跑 `node scripts/design-content.mjs` 生成 manifest 与目录；把 `--check` 接进 build/CI。
3. 建 `src/v1/types.ts`、`data/tokens.ts`、`data/icons.ts`，先把数据展开为运行时结构。
4. 建 `router.tsx` + `Shell.tsx`，先打通 7 条路由、顶部导航、主题与移动导航。
5. 先做 `/colors` 只读目录与 `/icons` 列表，再做 `/colors/editor`；工作台依赖目录同一份数据，不能另写一套 token。
6. 实现 `color.ts` → `theme.ts` → `presets.ts` → `history.ts` → `exports.ts`，每层只做一件事。
7. 按第 11 节命令逐项跑；对比度锁、undo burst、drawer 焦点、移动端溢出、starter 独立构建必须实测。
8. 最后才改 `docs/` 与 CI；文档里的数字必须来自脚本输出，不手写第二份计数。

## 14. 改动检查清单

- [ ] 新增/修改 token：先改 `content/tokens.json`，再跑生成；不要手改 manifest。
- [ ] 新增/修改图标：先改 `content/icons.json`，保证 slug、分类、标签、elements 合法；再跑生成。
- [ ] 新增 UI 图标：必须进 `icons.json`，不能内联临时 SVG。
- [ ] 新增字号：只能加到 `styles.css` 的 `--bl-text-*`，并同步 `/tokens` 的 `TYPOGRAPHY_TOKENS`。
- [ ] 新增颜色：只能走 token；不能在组件里写 hex。
- [ ] 改对比度：同步 `theme.ts` 的 pair 列表、验收文档与测试。
- [ ] 改导出：四个下载都要重新打开验证；starter 要在临时目录独立 `yarn install && yarn build`。
- [ ] 改 CI：必须保留生成 + diff + status 三段，防止未跟踪的生成物漏检。
