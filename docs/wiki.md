# 知识库（meark-wiki）

> 状态：现状 · 最后核对 2026-12-01
> 代码：`apps/wiki`（Astro 5 SSR + Cloudflare adapter）。文章字段见 [data-model](data-model.md) 的 `posts`。

## 1. 定位

- 域名：`wiki.meark.cn`。
- 长文笔记：前端工程、AI 工具、通用方法；不追热点，写完就发。
- **写入时渲染**：后台保存时生成 `body_html` 与 `toc_json`，请求路径只读 D1，不解析 Markdown。
- 视觉材质是“纸”：米白底、黑字、打字机与书的照片、大标题压住版面；没有玻璃、没有彩色渐变。

## 2. 路由

| 路由 | 说明 |
|---|---|
| `/` | 知识库首页：题图 mast、导语、最近 6 篇、分类、关于、联系 |
| `/knowledge/` | 全部笔记，按更新时间降序 |
| `/knowledge/[category]/` | 分类列表；分类无文章时按 slug 反查旧链接并 301 |
| `/knowledge/[category]/[slug]/` | 文章详情；未发布 / 不存在 `rewrite("/404")` |
| `/rss.xml` | RSS 2.0，最近 100 篇 |
| `/404` | 404 页 |

旧链接 `/knowledge/<slug>/`（没有分类段）会命中 `[category]` 路由，按 slug 反查后 301 到 `/knowledge/<category>/<slug>/`。

## 3. 外壳

- 页头：sticky，56px；左 `MEARK WIKI`；右 3 项：全部笔记 / RSS / 主站。
- 页脚：`MEARK WIKI` 大字 + 6 项导航（全部笔记 / RSS / 主站 / 积木库 / GitHub / 回到顶部）+ 邮箱 + 一行“MEARK · 2026 · 写在唐山与海边”。
- 跨站入口在页脚；页头只保留知识库自身的三个入口，避免与页脚重复。
- 跳转链接 `.mk-skip` 直达主内容。

## 4. 页面结构

### 4.1 首页

1. **mast**：12 列，两行 `40svh / 18svh`，最大宽 1200。
   - 第一行：打字机照片铺满 12 列，`object-position: center 58%`。
   - 第二行：左侧 1–3 列书照片；4–6 列强调色块（篇数 `2.5rem` + “篇长笔记”）；7–12 列黑底最新文章卡（标题 24px、日期与阅读时长 13px，底部对齐）。
2. **intro**：导语 30ch（18–20px）在上；大标题分两行“把学到的，/ 写成能查的笔记。”64px；按钮“翻开笔记”+ 文本链接“随便翻一篇 →”（从全部文章随机跳）。
3. **notes**：标题“最近写的”40px + 说明 + “全部笔记 →”；3 列卡片，最多 6 篇。卡片：4:5 封面、24px 标题、13px 元信息（分类 / 日期 / 分钟）、16px 摘要、“读这篇 →”。
4. **cats**：标题“按分类读”40px；3 列分类块，每块大号分类名（40px）+ 篇数 + “这一类的笔记 →”；hover 下划线。
5. **about**：一句 24px 主张 + 4 项事实（内容 / 更新 / 体量 / 编辑）两列布局。
6. **contact**：24–40px 一句“有想让我写清楚的，发邮件。通常两天内回。”+ 24px 邮箱链接；整块浅底。

### 4.2 全部笔记 `/knowledge/`

- 3.5:1 书照片题图（最大宽 1200，左右留白）。
- 标题“全部笔记”64px；说明“共 N 篇，按时间排……”13–16px。
- 单列列表：每条 12 列网格——封面 4:5（约 1/3）+ 正文；标题 40px、元信息 13px、摘要 16px、“读这篇 →”。
- 列表上方同样有标签栏与筛选；空态 `[data-wk-empty]` 默认 `hidden`，筛选后 `hidden = visible > 0`；重置按钮 `.wk-empty button` 把 `aria-pressed` 与列表恢复为“全部”。
- 只有一篇时切双栏大卡（`--single`），封面最大 34rem。
- 标题下方渲染 `TagFilter`：从当前页 `PostSummary.tags` 聚合，按篇数降序、同数按中文排序；“全部”永远在最前，后面带篇数。
- 标签按钮 13px、最小高 `--mk-control-sm`；选中用 `aria-pressed="true"` + 底部 1px 强调线，不只用颜色。标签栏上下 1px 细线，容器与列表同宽（`--mk-page-max` + `--mk-page-pad`），上下间距 20 / 32px。
- 点击标签即时筛选：`.wk-note[data-wk-tags]` 用 `|` 拼接标签；只切 `hidden`，不销毁 DOM。重新显示加 `.wk-filter-in` 200ms 淡入；右侧计数更新为“N 篇”；无结果时显示 `.wk-empty` + “看全部”。
- 标签栏只在有标签时渲染；当前 3 篇文章共 8 个标签（含“全部”）。标签状态不写入 URL，刷新后回到“全部”。

### 4.3 分类 `/knowledge/[category]/`

- 顶部 3.5:1 书照片；标题为分类中文名（64px）+ “N 篇笔记。返回 全部笔记。”
- 列表同全部笔记；底部“读别的”两列，展示其他分类最近 2 篇。
- 分类中文映射：`frontend → 前端工程`、`ai-tools → AI 工具`、`general → 通用方法`；未知 key 原样显示。

### 4.4 文章 `/knowledge/[category]/[slug]/`

1. **整幅题图**：3.5:1 打字机照片，最大宽 1200，左右留白。
2. **阅读进度**：页头下方固定 2px 轨道（`--mk-track`），内层 2px 强调线，`transform: scaleX(0..1)`，120ms linear；按文章顶部到“文章底部 - 视口高”的比例计算，文章不足一屏时保持 0。
3. **三栏 grid**：`12rem / 1fr / 12rem`，间距 32–64px。
   - 左栏 sticky：4:5 书封面、分类链接、发布日期、阅读时长、更新时间、“全部笔记 →”；13px 次色。
   - 中栏：标题 64px、导语 18px 最大 62ch；正文 `.mk-prose` 18px、最大 68ch；表格加 `data-ui` 走横向滚动样式。
   - 右栏：目录 sticky；标题“本文目录”13px；链接 14px，h3 缩进 12px 且更弱；`toc.length > 1` 才渲染。
4. **目录高亮**：滚动时取最后一个“标题顶部 ≤ 页头高 + 24px”的 h2/h3，给它对应 TOC 链接加 `aria-current="location"`；左侧 2px 强调线 + 主色 + 600。滚动到底部时强制最后一项。标题自动补 `tabindex="-1"`，便于锚点聚焦。
5. **代码复制**：正文 `pre` 自动包一层 `.wk-code`，右上角插入“复制代码”按钮和视觉隐藏的 `role="status"` 状态；点击复制成功“已复制 / 已复制到剪贴板”，1500ms 后恢复。clipboard 失败回退 `execCommand`。
6. **接着读**：其他文章前 2 篇，两列卡片；标题“接着读”40px + “全部笔记 →”。

### 4.5 404

标题“这篇笔记不在这里。”64px + 一句说明 + 回全部笔记链接；状态码 404。

## 5. 数据与渲染

- 查询：`listPosts({ site:'wiki', status:'published', limit })`，按 `updated_at` 降序；详情 `getPostBySlug(site, category, slug)`。
- 首页取 100 篇，列表取 200 篇；分类页先取 200 再前端过滤。
- 阅读时长：中文 400 字/分 + 西文 200 词/分，最小 1。
- 目录：`toc_json` 的 `{ id, text, level }`；锚点 id 与正文标题一致（`github-slugger`，`clobberPrefix` 置空）。
- 封面：`noteCover(slug)` 映射三篇固定图（`css-grid-sucha`、`ai-tiwen-fa`、`kapian-bijifa`），其余回退 `/images/book.jpg`。
- 文章正文用 `set:html` 注入已 sanitize 的 `body_html`；表格统一替换为 `<table data-ui>`。

## 6. 交互

- 滚动 reveal：`IntersectionObserver`，`rootMargin -8%`，进入加 `wk-in`；1.6 秒后强制显示；`prefers-reduced-motion` 时直接显示。
- 标签筛选：客户端即时过滤；更新 `aria-pressed`、篇数与空态；不请求接口，不改变 URL。
- 阅读进度：滚动 / resize 用 `requestAnimationFrame` 合并；`scaleX` 线性 120ms。
- 目录高亮：`aria-current="location"`；只高亮一个；不做平滑滚动，交给系统。
- 代码复制：按钮常显；状态文本在按钮外，`role=status` 不打断焦点。
- 图片：`Base` 给所有 `img` 加 `load` 监听，ready 后加 `mk-img-ready`；未 ready 时 shimmer 骨架，避免暗色页面闪白。
- 页面过渡：`prefers-reduced-motion: no-preference` 下 `@view-transition { navigation: auto; }`，根交叉 200ms。
- 减弱动效：进度线、标签淡入、图片骨架动画、页面过渡全部关闭；TOC 高亮仍保留。
- “随便翻一篇”：点击时从 `data-wk-hrefs` 里随机选一个再跳转；少于 2 篇不拦截。
- 目录锚点原生跳转，无平滑滚动 JS（尊重系统设置）。
- 无 JS 时所有内容可见，随机链接退化为第一篇文章的固定链接。

## 7. 视觉规格

| 项 | 值 |
|---|---|
| 容器 | 最大 1200px；左右 `clamp(20px, 4vw, 48px)` |
| 页头 | 56px；品牌 14px；导航 14px |
| mast | 两行 `40svh + 18svh`；篇数 40px；最新标题 24px |
| 首页大标题 | 64px，行高 1.05，字距 -0.03em |
| 区块标题 | 40px |
| 卡片标题 | 24px；摘要 16px；元信息 13px |
| 文章标题 | 64px；导语 18px；正文 18px / 行高 1.75 |
| 正文 h2 / h3 | 28px / 20px |
| 文章栏宽 | 左 192px / 中自适应 / 右 192px |
| 题图比例 | 3.5:1，`object-position: center 58%` |
| 封面比例 | 4:5 |
| 材质 | 纸：米白底、黑字、细描边；强调色只用于篇数块、链接与 hover |
| 圆角 | 0（卡片与图片都不圆角） |
| 阅读进度 | 轨道 / 进度均 2px；`scaleX` 120ms linear |
| 标签栏 | 13px；最小高 28px；上下 12px；容器同列表 |
| 代码复制 | 按钮最小高 28px；状态 1500ms |

断点：

- `≤1024px`：文章三栏改单栏，左右栏变成正文上方信息；mast 保持两行。
- `≤640px`：mast 改单列堆叠；首页大标题 40px；卡片单列；分类与关于单列；文章标题 40px。

## 8. SEO / RSS / 缓存

- `title`：首页 `MeArk 知识库`；其他页 `标题 · MeArk 知识库`。
- `description`：文章用 `description`，回退标题；canonical 用 `Astro.site`。
- OG：`website`、1200×630 `https://wiki.meark.cn/og.png`。
- `<link rel="alternate" type="application/rss+xml" href="/rss.xml">`。
- RSS：标题、描述、站点、每篇 `title / description / pubDate / link / categories`，`language zh-cn`。
- 首页 / 列表 / 分类 / 文章都 `s-maxage=300`。

## 9. 已知偏差

1. 文章页题图固定用 `typewriter.jpg`，不读 `cover_key`；封面字段目前只影响后台预览与将来改版。
2. 分类页在无文章但分类存在时仍返回 200 空列表；只有分类完全不存在才 404。
3. “最近写的”文案写“三篇都写完了”，当前确实是 3 篇；篇数变化时要同步文案，否则会撒谎。
4. 文章目录只在 `toc.length > 1` 时显示；只有 1 个标题的文章没有目录。
5. 相关阅读只按时间取前 2 篇，不按分类或标签相似度。
6. 标签筛选状态不写入 URL，刷新或从文章返回列表会回到“全部”；要可分享筛选结果需加 query 参数与 SSR 初始态。
7. 当前 3 篇文章的标签都有命中，`data-wk-empty` 空态只做了代码路径与 Playwright 注入验证，没有真实数据截图。
8. 正文代码块沿用既有“纸面反色”样式（暗色主题下为浅底深字），复制按钮浮在其上；这是文章排版决定，不是阶段 4 新增。

## 10. 复刻验收

- [ ] 首页 mast 两行比例 40svh / 18svh，第二行三块宽度 3/3/6 列
- [ ] 首页大标题 64px，文章标题 64px，区块标题 40px
- [ ] 卡片 4:5 封面、3 列，移动单列
- [ ] 文章三栏 192 / 自适应 / 192，左右 sticky
- [ ] 目录只在 ≥2 项时出现，锚点能跳到对应标题
- [ ] 旧 `/knowledge/<slug>/` 301 到带分类的地址
- [ ] 未发布文章返回 404，不泄露正文
- [ ] RSS 能被阅读器解析，链接带分类
- [ ] 暗 / 亮两套下正文对比度 ≥4.5:1，强调色块文字可读


## 11. 阶段 4 交互收口（2026-12-01）

阶段 4 只补交互与可达性，不改 `posts` / `PostSummary` 契约，不新增接口。

### 11.1 实现清单

- 新增 `components/TagFilter.astro`，在 `/knowledge/` 与分类页渲染；标签来自当前页文章，客户端即时筛选。
- 列表项带 `data-wk-tags`（`|` 分隔）；筛选只切 `hidden`，加 `wk-filter-in` 200ms；更新计数、`aria-pressed` 与空态。
- 文章页增加顶部阅读进度（2px，`scaleX`，120ms linear）、TOC 滚动高亮（`aria-current="location"`）、标题 `tabindex="-1"`。
- 正文 `pre` 自动包 `.wk-code`，插入“复制代码”按钮与 `role=status` 状态；成功 1500ms 后恢复。
- `Base` 统一监听图片 `load`，加 `mk-img-ready`；`wiki.css` 增加 shimmer 骨架、标签栏同宽容器、空态、`:active`、`@view-transition`、reduced-motion。

### 11.2 验证

- `yarn typecheck:all`：0 error；`execCommand` 只有 deprecation hint。
- `yarn build:wiki`：通过。
- `yarn design:check`：30 项 0 红；wiki V-03 字面量 0、V-04 越档 0。
- `yarn design:check:seo`：34 项 0 红；wiki V-06 9 字段齐。
- `yarn visual:check`：线上 wiki 4 张基线变化 0.00%；只证明线上未漂移，不代表本地新界面。
- Playwright 1440 / 390：标签 8 个；点“学习方法”后 3 → 2 篇、`aria-pressed` 与计数更新；TOC 初始 1 个 `aria-current`，滚动中段命中“#高效提问四步法”；进度 `scaleX(0)` → `scaleX(0.613689)`；1 个代码块复制成功，按钮“已复制”、状态“已复制到剪贴板”；文章 390 无横向滚动；console error 0。
- 空态分支：`data-wk-empty` 默认 `hidden`，筛选后按 `visible > 0` 取反；“看全部”恢复。当前数据没有无结果标签，用脚本把首个标签改成“不存在的标签”验证：空态可见、计数 `0 篇`；点“看全部”后空态隐藏、3 篇恢复。

### 11.3 截图

- `05-wiki-tag-filter-1440-dark.png`：标签筛选与计数。
- `06-wiki-list-1440-dark.png`：全部笔记列表。
- `07-wiki-article-progress-1440-dark.png`：阅读进度与 TOC 高亮。
- `08-wiki-list-390-dark.png`：390 列表。
- `13-wiki-code-copy-1440-dark.png`：代码复制成功。
- `14-wiki-article-390-dark.png`：390 文章与顶部进度。
