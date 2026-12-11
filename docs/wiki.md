# 数字花园（Meark Wiki）

> 状态：现状 · 最后核对 2026-12-03
> 代码：`apps/wiki`（Astro 7.4.14 SSR + `@astrojs/cloudflare` 14.4.10；Node ≥22.23.4）
> 数据：D1 共享库 `meark`，`posts` + `post_categories`；文章 `site` 固定 `wiki`

## 1. 定位

- 域名：`wiki.meark.cn`。
- 长文笔记：前端工程、AI 工具、通用方法；不追热点，写完就发。
- 视觉口径从“深色编辑室”收敛为“深色阅读空间”：`#0a0a0c` 底、`#f0f0f2` 字、发丝线分隔、大留白；首页只有居中的 Hero、圆角搜索和最新笔记列表（最多 6 条）；文章页没有全局页头 / 页脚，只留文章索引 + 680px 正文 + TOC。
- 页面之间使用浏览器原生 `@view-transition` 做 200ms 纯透明度淡入淡出；不移动整页，不引入 ClientRouter 或动画库，旧浏览器自动退化为普通跳转。
- 导入时渲染：后台从本地 Markdown / zip 生成 `body_html` 与 `toc_json`；公开请求只读 D1，不解析 Markdown。
- 本文件取代旧“编辑部序号目录 + About + 页脚 + 文章胶囊”的描述。旧 `/knowledge` 现在只做归档与 301。

## 2. 路由

| 路由 | 说明 |
|---|---|
| `/` | 首页：静态页头、Hero、圆角搜索、最新笔记列表（最多 6 条）；没有目录表、About、页脚 |
| `/posts/[slug]/` | 文章正文；按 `site + slug` 取，非 `published` 或不存在 `rewrite("/404")` |
| `/knowledge/` | 全部笔记归档列表（仍使用序号行） |
| `/knowledge/[category]/` | 分类归档；单段旧链接 `/knowledge/<slug>/` 在这里按 slug 反查后 301 |
| `/knowledge/[category]/[slug]/` | 旧文章地址，301 到 `/posts/<slug>/` |
| `/rss.xml` | RSS 2.0，最近 100 篇，链接指向 `/posts/<slug>/` |
| `/404` | 深色空态 |

**canonical 文章地址是 `/posts/<slug>/`**。分类不再进入文章 URL；分类只是导航维度。

## 3. 数据契约

- 文章列表：`listPosts({ site:'wiki', status:'published', limit })`，按 `updated_at` 降序。
- 首页取 100 篇；文章页外栏按分类分组展示全部公开文章。
- 文章详情：`getPostBySiteSlug(db, 'wiki', slug)`；`posts` 唯一键为 `(site, slug)`。
- 旧链接兼容：`getPostBySlug(db, 'wiki', category, slug)` 与 `postBySlugOnly` 只用于 301。
- 分类显示名：`post_categories` 的 `key → label`，每个页面入口取一次；未知 key 原样显示。
- 读取字段：`title`、`slug`、`description`、`category`、`reading_minutes`、`published_at`、`updated_at`、`body_html`、`toc_json`、`status`。
- `body_html` 已在写入时 sanitize；页面用 `set:html` 注入，并把 `<table` 替换为 `<table data-ui` 以启用横向滚动。
- `toc_json` 形如 `[{ id, text, level }]`；`id` 与正文 `h2/h3` 的 `id` 一致，`level` 只允许 2/3。
- 日期：`dateParts` 输出 `YYYY.MM.DD` 给界面、`YYYY-MM-DD` 给 `<time datetime>`。

## 4. 视觉 Token 与排版

`wiki.css` 在 `@meark/design/tokens.css` 之后加载，并在顶层 `:root` 局部覆盖（不放进 `@layer`，以确保覆盖共享层）：

| Token | 值 | 用途 |
|---|---|---|
| `--mk-bg` | `rgb(10 10 12)` / `#0a0a0c` | 全站底色、开屏底 |
| `--mk-bg-sunken` | `rgb(6 6 8)` | 预留下沉区 |
| `--mk-surface` | `rgb(13 13 18)` / `#0d0d12` | 文章左栏、代码块、引用、搜索框 |
| `--mk-surface-2` | `rgb(17 17 23)` | 复制按钮、当前文章底色 |
| `--mk-line` | `rgba(255 255 255 / .08)` | 发丝线、表格边 |
| `--mk-line-strong` | `rgba(255 255 255 / .18)` | 搜索边框、TOC 当前项、目录主分隔 |
| `--mk-text` | `rgb(240 240 242)` / `#f0f0f2` | 标题、主文字 |
| `--mk-text-2` | `rgb(164 164 176)` | 正文、摘要 |
| `--mk-text-3` | `rgb(128 128 142)` | 元信息、弱提示 |
| `--mk-accent` | `rgb(120 166 255)` / `#78a6ff` | 强调、链接、Hero 第二行 |
| `--mk-page-max` | `77.5rem` / 1240px | 页面内容上限 |
| `--mk-page-pad` | `clamp(1.25rem, 5.5vw, 4.5rem)` | 左右页边 |
| `--mk-shell-header` | `4.5rem`；≤48rem 为 `4rem`；doc 为 `0px` | 页头 / sticky / 进度条偏移 |
| `--wk-prose-width` | `42.5rem` / 680px | 文章正文上限 |

HTML 强制 `data-theme="dark"`，不随系统亮色；`<meta name="color-scheme" content="dark">` 避免原生控件闪白。

### 4.1 字体与字号

- 字号只用 4 档：`--wk-text-1` 12 / `--wk-text-2` 16 / `--wk-text-3` 24 / `--wk-text-4` 48；全站不再出现第五档。
- 正文与标题：`--mk-font-sans`；日期、阅读时长、归档序号：`--mk-font-mono`。
- 首页 Hero：`--wk-text-4`（48px），行高 `1.05`，字距 `-0.04em`，两行，第二行“开发笔记”用 `--mk-accent`。
- 首页导语：`--wk-text-2`（16px），行高 `1.65`，最大 `36rem`，居中。
- 最新标签：`--wk-text-1`（12px），字距 `0.08em`，`--mk-text-3`。
- 最新列表标题：`--wk-text-2`（16px），行高 `1.5`。
- 文章标题：`--wk-text-4`（48px），行高 `1.2`，字距 `-0.03em`。
- 文章正文：`--wk-text-2`（16px），行高 `1.8`；h2 `--wk-text-3`（24px），h3 `--wk-text-2`（16px，600）。
- 文章日期 / 阅读时长：`--wk-text-1`（12px）等宽。
- 左栏分类标题 `--wk-text-1`；文章标题 `--wk-text-2`；右栏 TOC 标题与目录项 `--wk-text-1`。
- 归档页标题：`--wk-text-4`（48px），行高 1.15。

### 4.2 防误选

- `body { user-select: none }`。
- 仅 `p, a { user-select: text }`。
- 搜索框、按钮、TOC、序号、SVG 一律不可选中；搜索输入仍可正常输入（`user-select` 不阻断键入）。
- 代码块不可拖选，统一走“复制代码”按钮；剪贴板回退用的隐藏 `textarea` 临时设 `user-select:text`，不可见且用完即删。

## 5. 全局外壳

`Base.astro` 有 `variant: "default" | "doc"`，当前只有文章页传 `variant="doc"`。

### 5.1 默认壳（首页、归档、404）

- 页头 `position: relative`，不再 sticky；高度 `var(--mk-shell-header)`（72px），无下边线，背景与页面同色。
- 页头内容最大 `--mk-page-max`，左右 `--mk-page-pad`；左侧 `BrandMark`（`5.25rem × 1.5rem`，2.5px 描边）+ 蓝色 `WIKI`；右侧 3 项：`笔记 / 归档 / RSS`。
- 导航有当前项状态：`笔记` 在 `/` 上 `aria-current="page"`，`归档` 在所有 `/knowledge*` 路由上 `aria-current="page"`；当前项文字转白，并在下方出现 1px 强调色横线。RSS 是 XML 路由，不出现 HTML 页头，因此没有激活态。
- **没有全局页脚**。旧 `wk-footer` 的 DOM 与 CSS 已删除。
- `mk-skip` 跳转链接指向 `#main`。
- `.wk-shell` 最低 `100dvh`。

### 5.2 文档壳（文章页）

- `<Base variant="doc">` 不渲染全局页头，也不渲染页脚。
- `.wk-shell--doc { --mk-shell-header: 0px; }`；文章页从页面顶部开始，左栏 / TOC 贴顶。
- 移动端只在正文上方保留一行 `← 首页` + `文章索引` 折叠入口；没有品牌大标题、没有移动 TOC。

## 6. 首页 `/`

DOM：`wk-home > wk-hero > wk-notes > wk-features`。

### 6.1 Hero

- 居中；`padding: clamp(4rem, 10vh, 8rem) var(--mk-page-pad) clamp(3rem, 6vw, 5rem)`。
- `h1`：`数字花园与<br /><em>开发笔记</em>。`；最大 `16ch`，居中。
- 导语：`沉淀长期有效的技术方案、架构思考与前端实践。这里没有快餐式的新闻，只有经过时间检验的思考。`；`前端实践`、`快餐式的新闻` 用 `.wk-nowrap` 保持词组完整。
- 搜索：宽 `min(100%, 30rem)`（480px），高 `3.5rem`（56px），圆角 `pill`，`--mk-surface` 底，`--mk-line-strong` 边框；聚焦边框转强调色并加 `0 0 0 0.25rem` 的 accent-soft 光圈；内联放大镜 SVG + `input[type=search]`，无 kbd 提示。
- 搜索状态行：`0.75rem`，居中；空查询时 `:empty`，不占高度。
- 没有 eyebrow、没有目录表、没有 About、没有页脚。

### 6.2 最新笔记

- 数据口径：不做人工精选，也没有 `featured` / 置顶字段；按 `updated_at` 倒序取最新 **6** 篇（`apps/wiki/src/pages/index.astro` 的 `HOME_LATEST_LIMIT = 6`），实际不足 6 篇时全部展示。
- 区块最大 `68.75rem`（1100px），左右页边，底部 `clamp(4rem, 8vw, 7rem)`。
- 标签 `最新笔记`：左对齐、`--mk-text-3`、`--wk-text-1`、`letter-spacing: .08em`，下方 `1rem`。
- 列表容器 `wk-note-list` 顶部 1px `--mk-line`。
- 每行 `wk-note-row` 是整行链接：`grid-template-columns: minmax(0, 1fr) auto`，gap `2rem`，基线对齐，padding-block `1.25rem`，底部 1px 线。
- 左侧标题 `wk-note-row__title`：`--wk-text-2` / 1.5 / `--mk-text`；hover 转强调色。
- 右侧元信息 `wk-note-row__meta`：12px mono、`--mk-text-3`，显示 `2026.10.15 · 前端工程`，不显示阅读时长、摘要、序号或箭头。
- 没有大图、没有摘要、没有 `阅读全文 →`、没有文章数量。搜索无结果时显示 `没有找到匹配的笔记。`。

## 7. 文章页 `/posts/[slug]/`

### 7.1 三栏结构

```
grid-template-columns: 17.5rem minmax(0, 1fr) 15rem;  /* 280 / 自动 / 240 */
gap: 0;
min-block-size: 100svh;
max-inline-size: none; margin: 0; padding: 0;
```

- 左栏 `wk-post__rail`：`position: sticky; top: 0; height: 100svh`；`--mk-surface` 底，右侧 1px 发丝线；padding `1.5rem 1.25rem 2rem`。
  - 顶部只有 `← 返回首页`（14px，白），没有品牌大字、没有“N 篇公开笔记”、没有 RSS / 主站贴底。
  - 下面直接是 `PostRail`：按 `post_categories` 顺序分组的全部公开文章；分类标题 12px 弱色，文章标题 16px、最多两行；当前文章 `aria-current="page"`，底色 `--mk-surface-2`、文字白、500 字重，不再使用蓝色底。
  - 索引内部可滚动，滚动条 thin，`overscroll-behavior: contain`。
- 中栏 `wk-post__body`：`max-inline-size: 42.5rem`（680px），`margin-inline:auto`，padding `4rem 0 6rem`。
  - 只有面包屑、标题、日期 / 阅读时长、分隔线、正文。
  - **没有 lead、没有更新日期、没有 pager、没有底部返回、没有移动 TOC、没有页脚。**
- 右栏 `wk-post__toc`：`sticky; top:0; max-block-size:100svh`，padding `4rem 1.5rem 2rem`；标题 `本页目录`，左边 1px 竖线，当前项用 `--mk-line-strong` 线和白字，不使用蓝色。
- 桌面 1440 实际列宽 `280 / 680 / 240`；正文与页面中心对齐。

### 7.2 文章头

- 面包屑：`首页 / 分类`，`--wk-text-1`，`--mk-text-3`，下方 `2rem`。
- 标题：`--wk-text-4`（48px）/ 700 / 1.2；`text-wrap: balance`。
- 元信息：`2026.10.15 · 约 1 分钟`，`--wk-text-1` mono；`time + span::before` 生成实心点；下方 `1rem`。
- 头部整体 `margin-block-end: 3rem`，底部 1px 线 + `1.5rem` 内边距。

### 7.3 正文排版

- 最大 680px；`mk-prose wk-prose` 复用共享 prose，再局部覆盖深色。
- 正文 `--wk-text-2`（16px）/ 1.8；h2 `--wk-text-3`（24px）/ 1.3；h3 `--wk-text-2`（16px）/ 1.4。
- 标题 `scroll-margin-top: calc(var(--mk-shell-header) + 2.5rem)`；文章页 header 为 0，因此是 40px。
- 表格：`<table data-ui>` 横向滚动；表头 `--mk-surface`；单元格 1px 线。
- 引用：左侧 2px 强调线 + `--mk-surface` 底。
- inline code：1px 线 + surface 底；`pre` 同样表面色、1px 线、8px 圆角；代码字号 `--wk-text-2`（16px）。
- 首尾子元素取消外边距，避免标题上下出现大洞。
- 移动端 `pre` 负 margin 到页边、`padding-inline` 回到页边，代码横向滑动而不撑破页面。

## 8. 文章交互

### 8.1 阅读进度

- 顶部固定 2px 轨道 `--mk-track`；内层 2px `--mk-accent`。
- 文章页 `--mk-shell-header:0`，所以轨道贴页面顶部；默认壳仍从 72px 页头下方开始。
- 公式：`start = 正文 top + scrollY - 32`，`distance = 正文高度 - viewportHeight`，`ratio = clamp((scrollY - start)/distance, 0, 1)`；文章不足一屏保持 0。
- `transform: scaleX(ratio)`，120ms linear；`scroll` / `resize` 用 `requestAnimationFrame` 合并。

### 8.2 TOC 高亮与滚动

- 标题范围：正文内 `h2[id]` / `h3[id]`。
- 当前项：从第一个标题往后遍历，取最后一个 `getBoundingClientRect().top <= 42` 的标题；触底时强制最后一项。
- 42 与 CSS `scroll-margin-top: 40px` 对齐，留 2px 取整容差。
- 高亮写到桌面 TOC；只保留一个 `aria-current="location"`。
- 点击目录：`target.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block:'start' })`；`history.replaceState` 写 hash；立即 `setActive(id)`。
- 标题补 `tabindex="-1"`；TOC 是 `nav`，有可读标签。

### 8.3 代码复制

- 正文所有 `pre` 自动包 `.wk-code`；右上角插入 `复制代码` 按钮与 `role=status` / `aria-live=polite` 状态。
- 优先 `navigator.clipboard.writeText(code.textContent)`；失败回退隐藏 `textarea` + `document.execCommand('copy')`。
- 成功按钮“已复制”、状态“已复制到剪贴板”；失败“复制失败”；1500ms 后恢复。
- `pre` 横向滚动，按钮绝对定位在右上；正文代码块 padding-right 预留按钮空间。

### 8.4 文章间切换

- 左栏是文章索引，不是分类筛选；点击任意文章直接换文。
- 打开文章时把当前项滚到索引可视区。
- 移动端用一行 `← 首页` + `文章索引` `<details>` 替代整块侧栏；展开面板宽 `min(20rem, 100vw - 2×页边)`，最大高 `60svh`，内部复用同一个 `PostRail`。
- 页面跳转使用 `@view-transition { navigation: auto }`：旧页 / 新页各 200ms 交叉淡化，只改变 `opacity`，不对 `root` 快照做 `translateY`，避免整页上下晃动；`prefers-reduced-motion: reduce` 时伪元素动画设为 `none`。

### 8.5 搜索

- 纯客户端过滤，不请求接口：`data-wk-note` 的 `data-search` 汇总 `title + description + category + tags`，`toLocaleLowerCase('zh-CN')` 后 `includes`。
- 无查询时 6 条列表可见；有查询时只显示命中的行；状态行显示 `找到 N 篇与“…”相关的笔记` 或 `没有找到与“…”相关的笔记`。搜索只覆盖首页这 6 条，不覆盖归档全量。
- 空态 `data-wk-empty` 按 `hidden` 切换，文案按查询动态变为 `没有找到匹配的笔记。` / `这里还没有公开笔记。`。
- `/` 聚焦搜索（输入框、文本域、contenteditable 内不拦截）；`Esc` 清空并失焦；`Enter` 仅在查询非空时点击第一张可见卡，空查询不跳转。
- 无 JS 时输入不生效，但 6 条最新列表仍在 DOM 中可见。

## 9. 开屏（Splash）

只在**首页 + 本次会话首访 + 非 reduced-motion**播放。`Splash.astro` 仅在首页由 `Base.astro` 挂载。

### 9.1 判定

- `Base` 头部内联脚本只在首页写 `sessionStorage["hasSeenSplash:v2"] = "true"`；直接进文章页不写标记，所以从文章页第一次回首页仍会播放；
- 只有 `pathname === "/"` 且非 `prefers-reduced-motion: reduce` 才加 `html.wk-splash-armed`；
- 刷新、站内跳转、减少动效：不播放；不提供主动重播入口；
- `#splash` 默认 `display:none`，只有 `html.wk-splash-armed` 才 `display:flex`，因此无 JS / CSS 失败都不会盖住正文；
- 900ms 兜底：若组件脚本没有设置 `data-wk-splash="on"`，移除 `wk-splash-armed` 并删除 `#splash`。

### 9.2 时间轴

| 时间 | 事件 |
|---|---|
| 0–2.1s | 7 条手写 path 依次 `stroke-dashoffset:300 → 0`，每条 500ms；延迟 `0 / 400 / 700 / 1000 / 1200 / 1400 / 1600ms` |
| 2.0–2.5s | `WIKI` 500ms 浮现 |
| 2.1–2.6s | 停顿 500ms |
| 2.6s | FLIP 起飞：`getBoundingClientRect()` 取大 Logo 与 `.wk-brand__mark`，`scale = target.width / from.width`，`translate(target.left-from.left, target.top+markInset-from.top)`，800ms `cubic-bezier(.7,0,.3,1)` |
| 3.2s | 飞行最后 200ms：大 Logo 淡出、导航品牌淡入、`wk-splash-reveal` 加给 `<html>`，黑底开始 800ms 淡出，首页内容错峰入场 |
| 4.0s | 开屏层 `display:none` |
| 4.5s | 删除 `#splash`、移除 armed / reveal、清理 `data-wk-splash` |

- `markInset = max(0, (to.height - to.width/5)/2)`：导航 mark 是 5:1 的 SVG 盒，补垂直留白让笔画而不是外框对准。
- 开屏 SVG 宽 `clamp(15rem, 38vw, 26rem)`，笔画 `--mk-text`；导航 mark `5.25rem × 1.5rem`、2.5px 描边。
- `BrandMark` 是唯一路径源，开屏与导航共用 7 条 path。
- 首页入场：`.wk-rise` 只在 `html.wk-splash-armed.wk-splash-reveal` 下播放 400ms，延迟 `0 / 80 / 160ms`（Hero 标题 / 导语 / 搜索）；没有 About 的 760 / 840ms。
- reduced-motion：CSS 强制隐藏开屏；导航品牌与正文 `opacity:1`；不执行任何飞行。

## 10. 响应式

| 断点 | 变化 |
|---|---|
| `>80rem`（>1280px） | 文章三栏 `280 / 680 / 240`；首页最新列表左标题右元信息；正文 680 |
| `≤80rem` | 文章改两栏：左栏 280 + 右侧正文；右 TOC 隐藏；正文 680 仍在剩余空间居中，标题不再贴左栏边线（1200 视口下正文从 x=400 开始） |
| `≤72rem` | 文章改单栏；左栏与右 TOC 都隐藏；顶部出现一行 `← 首页` + `文章索引` 折叠；正文最大 680 + 页边；首页保持 Hero + 卡列表 |
| `≤48rem` | 页头 4rem；Hero 标题 `clamp(2.5rem, 10vw, 3.25rem)`；导语 16px；搜索 100% 宽；最新行改单列（标题在上、日期 / 分类在下），标题 1rem、元信息 0.6875rem；归档行两列（序号 + 内容），日期 / 分类移到内容下；文章标题 2rem；正文 16px；代码块全宽 |
| `≤40rem` | 页头导航隐藏“笔记”，只留“归档 / RSS” |

其他：

- 页面最大 1240px，左右页边 20–72px。
- 跨页原生转场 200ms；只动 `opacity`，不移动整页；内容默认可见。
- 文章正文固定 680px 上限；390 视图下正文约 347px，无横向滚动（代码块自身横滑）。
- 移动文章索引 `<details>`：默认收起，summary 只有 `文章索引 ＋`；打开后变 `−`，浮层最大高 60svh，内部滚动。
- 不再有移动 TOC；文章页在移动端不渲染 TOC DOM 的可见入口。

## 11. 归档与旧路由

- `/knowledge/`：标题“全部笔记”（48px，无 eyebrow、无导语）、`CategoryNav` 横向分类（带总数 / 各分类计数）、`PostIndex` 序号列表；这是首页之外仅存的“编辑部列表”形态。
- 归档页 `wk-page` 顶部 padding 收紧到 `clamp(3rem, 6vw, 4.5rem)`，标题下方 `wk-page__head` 只留 `clamp(1.75rem, 3vw, 2.5rem)` 间距，不再用 76px 大标题和说明段。
- `/knowledge/[category]/`：分类标题、分类导航、该分类列表；若 `[category]` 是旧 slug 且无分类，`postBySlugOnly` 301 到 `/posts/<slug>/`。
- `/knowledge/[category]/[slug]/`：命中旧文章 301 到 `/posts/<slug>/`；否则 404。
- RSS：`/rss.xml` 的 `<link>` 与每篇 `<item><link>` 都是 `https://wiki.meark.cn/posts/<slug>/`。
- 旧 `/knowledge/<slug>/` 的 301 目标是 `/posts/<slug>/`，不是带分类的旧地址。

## 12. 脚本与兼容

- 框架基线：Astro 7.4.14 + Vite 8.4.1（Rust compiler / rolldown）+ `@astrojs/cloudflare` 14.4.10；根 `package.json` 声明 Node `>=22.23.4`。
- `astro.config.mjs` 显式 `compressHTML: true`（Astro 7 默认 `"jsx"`），保持既有 SSR 输出空格与版式；`session: false`；adapter 用 `imageService: "compile"`，因为 v14 默认改为 `cloudflare-binding`，本站不新增图片绑定。
- D1 访问改为 `import { env } from "cloudflare:workers"` 后读 `env.DB`；adapter v13+ 已移除 `Astro.locals.runtime`，`platformProxy` 选项也不再使用。
- `wrangler.toml` 的 `main` 指向 `@astrojs/cloudflare/entrypoints/server`；构建产物是 `dist/client` + `dist/server`，`wrangler deploy` 由 adapter 接管 assets。
- 导航当前项由 `src/lib/nav.ts` 的 `getPrimaryNav(pathname)` 派生；`isHomePath` 只匹配 `/`、`/index.html`，`isArchivePath` 只匹配 `/knowledge` 与 `/knowledge/*`，不会把 `/knowledgeable` 误判成归档。
- 单元测试：`apps/wiki/test/nav.test.mjs`，使用 Node 内置 `node:test`（Node ≥22.23.4 的类型剥离，无新增依赖），覆盖导航固定 href、路由分区和完整路径段边界；命令 `yarn workspace @meark/wiki test`。
- 本站未启用 `<ClientRouter />`；跨页转场使用浏览器原生 `@view-transition`，不拦截链接，也不改变 SSR 数据获取。所有脚本同时监听 `DOMContentLoaded`（主路径）与 `astro:page-load`（兼容未来启用 ClientRouter），并用 dataset 标记防重复 boot。
- 首页、文章页、Splash 的初始化都不直接依赖顶层 `window/document`，函数内先判断 `typeof window === 'undefined'`。
- 复制按钮、搜索、TOC 全部原生 DOM API；无第三方库、无 GSAP / Framer Motion / 图标库。
- 无 JS：搜索不工作、复制按钮不出现、TOC 不高亮；但最新列表、正文、桌面 TOC、归档列表全部可读，开屏层 `display:none`。
- 减少动效：页面过渡、进度线 transition、列表行 hover、开屏飞行全部关闭；TOC 点击改为 `auto`。

## 13. 验证

验证环境：Node 26.13.1 / Yarn 1.22.22 / macOS；Astro 7.4.14 / Vite 8.4.1 / `@astrojs/cloudflare` 14.4.10。

### 13.1 安装、静态检查与构建

- 安装：默认 `registry.yarnpkg.com` 在 `Fetching packages...` 阶段反复重试；改用 `yarn install --registry https://registry.npmmirror.com --network-timeout 600000` 后 35.7s 完成并写入 lockfile。
- 实际版本：`astro 7.4.14`、`@astrojs/cloudflare 14.4.10`、`@astrojs/rss 4.0.20`、`@astrojs/check 0.9.12`、`vite 8.4.1`、全仓 `wrangler 4.170.0`。
- `yarn typecheck:all`：0 error（仅 `execCommand` deprecation hint）。
- `yarn build:wiki` / `yarn build:web` / `yarn build:admin` / `yarn build:design`：全部通过；Astro 构建产物为 `dist/client` + `dist/server`。
- `yarn workspace @meark/wiki test`：3 个用例，3 pass / 0 fail；`/knowledgeable`、`/knowledge-old/` 不误激活归档。
- `yarn design:check`：30 项 0 红；wiki V-03 字面量 0、V-04 越档 0。
- `yarn design:check:seo`：34 项 0 红。
- `wrangler deploy --dry-run`（wiki / web）：均通过，输出识别 D1 `DB` 与 `ASSETS` 绑定；wiki 上传 15 个静态文件、web 42 个。
- `wrangler dev`（wiki 8792 / web 8793）：Worker entry 正常启动；`/`、`/knowledge/`、`/posts/css-grid-sucha/`、`/rss.xml` 全部 200，D1 的 3 篇文章正常渲染；旧 `/knowledge/frontend/css-grid-sucha/` 返回 301 到 `/posts/css-grid-sucha/`。
- `astro dev`（wiki 4322 / web 4321）：首页、归档、分类、文章、RSS 全部 200；D1 读取通过 `cloudflare:workers` 的 `env.DB` 完成。

### 13.2 UI 回归（1440 / 390）

- 首页 1440×1000：无页脚、无 About；最新列表 3 行；页面高 1000px（`min-height:100vh`）；Hero 导语 2 行，`前端实践` / `快餐式的新闻` 不被拆开。
- 首页 390：无横向溢出；最新行单列，单行高约 78.3px，标题在上、日期 · 分类在下。
- 首页搜索 `grid`：只剩 1 张卡，状态“找到 1 篇与“grid”相关的笔记”；`zzzz`：0 张卡，空态“没有找到匹配的笔记。”；空查询按 Enter 留在 `/`，`grid` 按 Enter 跳到 `/posts/css-grid-sucha/`。
- 文章 1440：无全局 header / footer；列宽 280 / 680 / 240；标题 48px、h2 24px；左栏 3 篇文章；当前文章白底 `--mk-surface-2`。
- 文章 1200：进入两栏，TOC 隐藏；左栏仍 280，正文 680 居中，标题 left `400px`，`scrollWidth === 1200`。
- 归档 1440：标题“全部笔记”48px，无 eyebrow / lead；`归档` 导航为白字 + 强调色 1px 下划线；`笔记` 在首页同样为激活态。
- 归档 390：标题 31.2px、无横向溢出，分类导航与列表正常。
- 文章 390：`scrollWidth === 390`；`wk-doc-mobile` 为 flex，左栏为 none；文章索引 `<details>` 展开为 320×295，3 个文章链接，可点击跳到 `/posts/ai-tiwen-fa/`。
- TOC 点击“响应式套路”：hash 写入，目标标题 top `40.2px`，当前项切换正确。
- 代码复制：4 个代码块按钮；点击后按钮“已复制”、状态“已复制到剪贴板”。
- 无 JS（1440 文章页）：正文 5 个 h2、TOC 5 个链接、复制按钮 0 个、无横向溢出；`wk-doc-mobile` 桌面为 none。
- 首访开屏（1440）：5.2s 后 `#splash` 已删除、`wk-splash-armed` 已移除、`.wk-brand__mark` 存在、Hero opacity 1。
- 早前已验证：`prefers-reduced-motion` 无开屏、跨页 `pageswap` / `pagereveal` 触发、200ms 纯 opacity 转场、旧 `/knowledge/frontend/css-grid-sucha/` 301 到 `/posts/css-grid-sucha/`。

## 14. 已知偏差与后续

1. 首页搜索是客户端过滤，不是服务端全文搜索；只覆盖 `title + description + category + tags`，不覆盖 `body_html`。
2. 归档 `/knowledge` 仍保留序号行与分类计数，没有按首页做减法；首页已不再引用 `PostIndex`。
3. 移动端没有 TOC，只有文章索引折叠；这是刻意的减法，不是遗漏。
4. `TagFilter.astro` 已在 v0.6.2 删除；`lib/covers.ts` 仍未被新页面引用，属于待清理代码。
5. `site.contract.json` 已改为 `footerColumns:null`、`themeMode:"dark"`、`entryMotion:"rise-400ms"`、三栏、无媒体主图；`perfBudget.measured` 仍是 2026-11-30 旧采样，本轮 UI 重做后未重新采样，不能当作新基线。
6. Astro 7 升级已完成本地验证，但尚未提交或部署；线上仍运行旧构建。本次 demo 化减法同样未提交。
7. 当前工作树还有 admin / web / wiki 的未提交改动；不要把 `dist/` 或 `.wrangler/` 当成交付物。

## 15. 复刻清单

- [ ] 背景 `#0a0a0c`、表面 `#0d0d12`、文字 `#f0f0f2`、强调 `#78a6ff`，全部走 `--mk-*`。
- [ ] 首页无侧栏、无目录表、无 About、无页脚；Hero 居中，标题 48px；搜索是 480 / 56 / pill 的圆角框，不是下划线。
- [ ] 最新列表：最多 6 行，按 `updated_at` 倒序；左标题、右日期 · 分类；1px 分隔线；无大图、摘要、序号、箭头。
- [ ] 导航当前项：`笔记` / `归档` 通过 `aria-current="page"` 变白并带 1px 强调色下划线；归档页标题 48px、无 eyebrow / lead。
- [ ] 文章页无全局 header / footer；三栏 280 / 680 / 240；左栏只有品牌返回 + 分类文章索引；正文只有面包屑、48px 标题、单行日期 / 阅读时长、正文；右栏 TOC。
- [ ] 文章页移动端：`← 首页` + `文章索引` `<details>`，面板复用 `PostRail`；无移动 TOC。
- [ ] 进度条 2px 贴文章页顶部、TOC `aria-current="location"`、代码复制 1500ms。
- [ ] 搜索 `data-wk-note` 过滤、空查询 Enter 不跳转、无结果空态文案。
- [ ] 首访首页开屏 7 笔、2.6s 飞行、4.5s 清理；`sessionStorage:v2` 跳过，不做主动重播。
- [ ] reduced-motion / 无 JS / 组件脚本失败都不黑屏。
- [ ] 旧 `/knowledge` 文章链接 301 到 `/posts/<slug>/`。
- [ ] 390 无横向滚动；代码块自身横向滚动。
