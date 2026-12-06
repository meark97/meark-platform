# 后台（meark-admin）

> 状态：现状 · 最后核对 2026-12-03
> 代码：`apps/admin`（React SPA）+ `apps/admin/worker`（API / 鉴权 / 媒体）。视觉令牌见 [design-system](design-system.md)。

## 1. 定位

- **内容控制台**：文章只从本地文档导入，后台负责预览、发布 / 下架、删除；资料、设置、媒体仍在这里改。积木目录不在这里维护，源文件是 `meark-blocks/effects/<slug>/meta.json + prompt.md`。
- **单管理员**：GitHub 白名单登录，没有角色、没有注册、没有找回密码。
- **控制台，不是落地页**：高密度表格、一档描边、少卡片套卡片；不做营销式大标题与装饰。

## 2. 路由

| 路径 | 页面 | 说明 |
|---|---|---|
| `/` | 概览 | 四个统计、最近文章、最近审计 |
| `/posts` | 文章列表 | 状态 / 标题筛选，预览、发布 / 下架、删除 |
| `/posts/import` | 导入文章 | 选择本地 Markdown / zip，预览后导入 |
| `/posts/:id` | 文章预览 | 只读正文与元数据，打开公开页 |
| `/media` | 媒体库 | 上传、搜索、筛选、复制、删除 |
| `/profile` | 个人资料 | 八个分区整页编辑 |
| `/settings` | 站点设置 | 三站键值编辑 |
| `/audit` | 审计 | 写操作日志，按动作 / 对象 / 日期筛选与分页（20 / 页） |
| `*` | 概览 | SPA 回退 |

## 3. 外壳与信息架构

```
┌────────────── 232px ──────────────┬──────────────────────────────────────────┐
│ MEARK 控制台                       │ 内容 / 概览      搜索 通知 主题 账号 52px │
│ 搜索 ⌘K                            ├──────────────────────────────────────────┤
│ 内容                               │ 页面标题 24px                            │
│   概览 / 文章 / 媒体               │ 说明 14px                               │
│ 站点                               │ 内容区 max 78rem                         │
│   资料 / 设置                      │                                          │
│ 系统                               │                                          │
│   审计（+ 8 个未启用实验项）        │                                          │
│ 身份 / 折叠                        │                                          │
│ ↗ 站群首页                         │                                          │
└────────────────────────────────────┴──────────────────────────────────────────┘
```

- 桌面（>64rem）：侧栏固定 232px（14.5rem），内边距 12px；品牌行 44px；导航项 32px 高、14px 字；分组标签 12px、弱色（`--mk-text-3`），用 Inter，不大写、不加字距。
- 折叠：侧栏收到 56px，只留图标；品牌、搜索文字、分组标签、导航文字、身份块隐藏；导航按钮带原生 `title`；状态写 `localStorage["meark.sidebar"]`（`collapsed` / `expanded`），刷新保持。
- 抽屉（≤64rem）：侧栏改为 240px 固定抽屉，默认 `translateX(-100%)`；菜单按钮打开后显示遮罩，主内容 `inert`，焦点移到首个导航项，锁 body 滚动；Esc、遮罩、点导航都关闭，关闭后焦点回到菜单按钮。抽屉里不显示“折叠侧栏”，避免改到桌面状态。
- 顶栏 52px（3.25rem）：左侧面包屑（`/posts/import` → 导入文章、`/posts/:id` → 文章预览），右侧依次是搜索、通知、主题、账号；搜索打开命令面板，通知接最近 20 条审计并显示本地未读，主题是三态弹层，账号菜单含个人资料 / 站群首页 / 退出。
- 主区宽 78rem（1248px），内边距 `1.5rem 2rem 4rem`；页面标题 24px / 600 / -0.02em；说明 14px / 次级色 / 最大 68ch；操作靠右。
- 命令面板：`⌘K` / `Ctrl+K` 全局开关；输入即筛页面与动作，输入后懒加载文章 / 媒体，按组显示；`↑↓` 选择、`Enter` 执行、`Esc` 关闭；动作含导入文章、上传媒体、切换明暗。
- 主题三态：默认跟随系统；可显式亮色 / 暗色。显式模式写 `<html data-theme="light|dark">` 与 `localStorage["meark.theme"]`；跟随系统时移除 `data-theme`。`apps/admin/index.html` 在 CSS 前内联读存储并写属性，避免首屏闪烁。四站共用同一套 `tokens.css`，只有 admin 暴露切换入口。解析后的主题还会同步 `<meta name="theme-color">` 与根节点 `color-scheme`，浏览器地址栏 / 原生控件跟随亮暗。
- `≤40rem`：工具栏换行、表格横向滚动、双栏改单列；页头主操作拉满一行。
- 阶段 1 实拍：`docs/screenshots/admin-stage1/`（01 暗色概览、02 亮色概览、03 折叠、04 命令面板、05 主题弹层、06–09 断点 / 抽屉、10 审计）。

## 4. 登录

- 未登录时整页登录卡：宽 `min(24rem, 100%)`，一档描边，卡片内边距 24px。
- 内容顺序：M 标记（32px，强调色底）→ `MEARK` → 标题“站群管理后台”（18px）→ 说明（14px，弱色）→ 主按钮“使用 GitHub 登录” → 本地开发身份（仅 `import.meta.env.DEV`）。
- 没有密码框、注册、第三方账号并列；线上只显示 GitHub 按钮。
- 登录后 7 天免登录；退出走 `/auth/logout`。
- 首屏 `data-auth` 只决定画登录卡还是骨架，真实身份由 `/api/me` 校验。

## 5. 概览

- 顶部 4 张 `KpiCard` 横排：**文章**（总数 / 已发布 / 草稿）、**积木**（目录总数）、**媒体**（图片与文档）、**站点**（`/api/sites` 返回的 3 个站）。桌面 4 列、`≤64rem` 2 列，间距 12px。
- 指标卡：一档描边、内边距 `16px 16px 12px`，数值 24px，标签 12px，脚注 12px；图标在标签左侧，强调色只用于图标与首卡左侧 2px 线。
- 下方 `.ad-dash-grid`：桌面 `1.65fr / 1fr`，`≤64rem` 单列。
- 左下“最近文章”：`Card` + `CardHead`（全部文章入口）+ `DataTable bare` 6 条，列标题 / 状态 / 更新；按 `updatedAt` 倒序。底部说明“最多显示 6 篇 / 总计 N 篇”。
- 右下“站点”：3 行站点，色点取 `site.accent`，右侧箭头新窗口打开；下方“操作记录”最近 5 条，动作中文名 + target + actor + 时间，底部“全部审计”。
- 加载：4 张 KPI 骨架 + 两张表骨架；错误：`Empty` + 重试；空文章：`Empty` + 导入文章入口。

## 6. 文章列表

- 页面结构：`PageHeader` + 单个 `Card`；`CardBody flush` 内依次是工具栏、`DataTable bare`，`CardFoot` 显示“共 N 篇 / 列表上限 200 条”。
- 工具栏：搜索框（标题，回车触发）、状态 `Select`（变化即请求）、刷新、右侧计数；页头「分类管理」打开分类维护弹窗。
- 表格列：标题（附摘要，标题是只读预览入口）、分类、状态（`Status`）、阅读分钟、更新时间、操作（预览 / 发布或下架 / 删除）；初始按更新时间倒序。
- `DataTable` 客户端排序：点表头切换升降序，`aria-sort` 同步；分页 20 条/页，页码按钮在表格脚部。
- `ad-col-actions` 在 `≤40rem` 隐藏操作列；下架把状态改成 `draft`，公开页在缓存刷新后 404，但 D1 正文与本地源都保留；删除走 `confirmAction`，不可恢复。
- 空态：一句话 + 主按钮“导入文章”；加载态用表格骨架行。

## 7. 文章导入与预览

文章只服务知识库（wiki），站点字段固定为 `wiki`，后台不再暴露站点选择，也不提供正文编辑器。唯一写入口是“导入本地文档”。

### 7.1 导入

- 入口：`/posts/import`；页头说明“只写入知识库”，主操作“返回文章”。
- 支持 `.md`、`.markdown`、`.txt`，以及包含 Markdown 与图片目录的 `.zip`；`docx`、`pdf` 先在本地转成 Markdown。只做这两种最方便的源格式，不引入服务端 Office 解析。
- zip 内优先取根目录 `index.md`；没有则取排序后的第一个 Markdown，并在警告里说明跳过了其他 Markdown。图片按 zip 内相对路径匹配，上传媒体后把 Markdown / HTML 里的相对路径替换成 `/media/...`。
- frontmatter 读取 `title`、`slug`、`category`、`description` / `summary`、`tags`、`status` / `draft` / `published`、`publishedAt` / `pubDate` / `date`、`cover` / `image`（封面字段当前只提示、不渲染）。
- 正文开头如果是与 frontmatter 标题重复的一级标题，会自动移除并提示；没有 frontmatter 标题时，一级标题作为标题。
- 解析后展示：标题、slug、分类可改；frontmatter 状态、日期、标签只读展示；正文预览调用 `/api/preview`，不在后台改正文。
- 两个动作：“导入为草稿”“导入并发布”。同一 slug 已存在时弹覆盖确认；覆盖保留原文章 id 与原 `publishedAt`，分类可以改。
- 导入期间图片先上传；图片上传成功但后续导入失败时，已上传媒体可能成为孤儿对象，目前不自动清理。
- slug 推导顺序：frontmatter `slug` → 文件名（去掉 `index` / `draft` / `untitled` 等占位名和短于 3 字的文件名）→ 标题 → `post-<短哈希>` 兜底；中文一律转拼音，再规范为 `a-z0-9-`，最长 80 字符。
- 分类主数据在 D1 `post_categories`（`key` 进 URL，`label` 是公开页显示名），内置 `frontend` 前端工程、`ai-tools` AI 工具、`general` 通用方法三类。
- 导入页分类行是「下拉 + 新建 + 改名 + 删除」：新建输入中文名，前端转拼音 key 后 `POST /api/categories`；同名（key 相同）直接选中已有分类。改名同时改显示名和 key（key 默认沿用当前值，可手动修正），改 key 会把该分类下所有 wiki 文章一起迁到新 key（同一个 D1 batch 内完成）。删除只在分类下 0 篇时可用，有文章时提示先改分类，API 也会 409。
- frontmatter 写中文分类名会映射到内置 key；写其它值会拼音化并提示“还没建，可以点新建”。
- 校验：标题非空；slug / category 只允许 `a-z0-9-`；正文非空；标签最多 12 个；API 端 `bodyMd` 上限 300000 字符。

### 7.2 列表与预览

- `/posts` 只按状态与标题筛选；表格列为标题 / 分类 / 状态 / 阅读分钟 / 更新时间 / 操作。
- 行操作：预览（`/posts/:id`）、发布或下架、删除；下架把状态改为 `draft`，公开页在缓存刷新后 404；删除同时删 D1 行。
- `/posts/:id` 是预览：状态、分类、路径、标题、摘要、阅读分钟、更新时间、发布时间、标签、正文；已发布时显示“打开公开页”。正文预览锁在后台 4 档内：正文 14、h3 18、h2 24。
- 预览页页头「编辑信息」可改标题与分类（`PATCH /api/posts/:id`，只动元数据，正文仍以本地导入源为准）；换分类会改变公开 URL，分类必须是已存在的 key。slug 不提供后台修改。
- 公开 URL 规则：`https://wiki.meark.cn/posts/<slug>/`。

### 7.3 分类管理

- 入口：文章列表页头「分类管理」，随时可维护已有分类，不依赖导入流程。
- 弹窗列出全部分类：显示名、key、文章数；支持新建（中文名转拼音 key）、改名（显示名 + key）、删除。
- 改名只动显示名时文章 URL 不变；改 key 会在一个 D1 batch 内把该分类下所有 wiki 文章一起迁移，弹窗与列表的分类显示名通过 `meark:categories-changed` 事件即时刷新。
- 有文章的分类不能删除（按钮直接拦，API 也 409）；导入页仍保留同一套「新建 / 改名 / 删除」快捷操作。

## 8. 积木库（后台已移除）

- 后台不再有 `/blocks` 页面、导航项、命令面板积木搜索和积木状态接口；不存在“已发布 / 草稿 / 已归档”三态管理。
- 积木唯一内容源是 `meark-blocks/effects/<slug>/meta.json` 与 `prompt.md`。`meta.hidden`、`meta.status=archived` 或 `draft` 统一映射为 `archived`，其余为 `published`；`sort_order` 按目录名排序，每项递增 10。
- 本地同步：`yarn workspace @meark/admin blocks:sync --local`；远程同步：`yarn sync:blocks:remote`（根脚本）。脚本生成 upsert + 缺失积木归档 SQL，再调用 `wrangler d1 execute meark --local|--remote --file`。
- 发布顺序：先 `yarn deploy:design` 上传 demo，再同步 D1，避免新卡片指向尚未上传的 demo。后台 `POST /api/blocks` 仅保留给 `seed-local`；同步脚本直接执行 D1 SQL。不再有 GET 列表与 PATCH 状态。

## 9. 媒体库

- 顶部上传区：虚线框，支持点击与拖拽；多文件顺序上传，逐个报错。
- 接收：`png / jpeg / webp / avif / gif / pdf`；单文件 ≤10 MB；不收 SVG。
- 工具栏：搜索文件名 / key，右侧计数；`Tabs` 全部 / 图片 / 文档。
- 网格：桌面 4 列、`≤64rem` 3 列、`≤40rem` 2 列；卡片 4:3 画框，图片 `object-fit: cover`；PDF 显示图标。
- 每卡：缩略图 / 文件名 / 大小 / 时间；悬停或键盘聚焦显示复制、删除；手机端操作常显。
- 点卡片打开详情 `Drawer`：大图或文档图标、路径、MIME、大小、上传时间；脚部复制链接 / 删除文件。
- 删除：危险确认；文案统一说“存储里的对象会一起删掉”。
- 复制：优先 `navigator.clipboard`，失败时提示手动复制完整 URL。

## 10. 个人资料

八个分区，桌面左侧分区导航（11.5rem）+ 右侧长表单；导航 sticky，点击平滑滚动并高亮；`≤64rem` 导航改为横向排列（可换行）。

| 分区 | 形态 | 字段 |
|---|---|---|
| 首屏 `hero` | 单条 | 标题第一行 / 标题第二行 / 强调词 / 正文 |
| 关于 `about` | 单条 | 介绍；留空时主站使用默认站点描述 |
| 技能 `skills` | 多条分组 | 组名 + 技能项名称列表；主站只展示名称与条目数 |
| 现在 `now` | 多条 | 组名 + 条目列表（名称、标签）；“当前状态”进入 About facts |
| 时间线 `timeline` | 多条 | 年份 / 区间 + 标题 + 描述 |
| 作品 `works` | 多条 | 作品名 + 描述 + 链接 + 显示域名 + 截图文件名 + 截图说明 + 技术栈 |
| 喜欢 `likes` | 多条 | 标签 / 照片两种类型；新版首页只渲染标签，照片保留数据 |
| 联系 `contact` | 单条 | 邮箱（label 可点 `mailto:`）+ 说明 |

- 单条分区只能有一条；多条分区可增删、显示 / 隐藏；保存顺序按当前数组顺序写入 `sortOrder`，页面暂未提供拖拽 / 上下移按钮。
- 每条有显示开关；关闭后主站整条不渲染。
- 保存是**整页覆盖**：删掉的条目会从 D1 删除；保存前前端校验 `section:key` 唯一、label 非空。
- 顶部“查看主站”新窗口打开 `https://meark.cn/`。

## 11. 站点设置

- 桌面左侧三站导航（web / wiki / blocks），显示域名；`≤64rem` 改为横向条。任意站有未保存改动时该站显示脏点。
- 右侧五个字段：站点名称、一句话简介、描述（≤120 字提示）、联系邮箱、页脚备注。
- 字段留空 = 删除该键；表单之外的设置键原样保留。
- 保存按钮在有改动时可用；保存后提示“CDN 缓存最多 5 分钟刷新”。
- 切换站点时按站点缓存未保存值（`draftsRef` + `drafts` 状态），切回可继续编辑；刷新或离开页面仍会丢。
- 保存成功同步更新该站缓存；保存失败保留输入与缓存。

## 12. 交互组件

| 组件 | 行为 |
|---|---|
| `Button` | 5 变体：默认 / primary / ghost / danger / danger-solid；2 尺寸 36 / 28；loading 时禁用并转圈 |
| `Select` | 自绘，弹层挂 body，避免被表格 overflow 裁切；支持 ↑↓ / Enter / Esc / 点击外部关闭 |
| `Switch` | 34×15 轨道，开启用强调色；`role="switch"` + `aria-checked` |
| `confirmAction` | 危险操作统一弹层；焦点默认在取消；Esc 关闭；确认后 Promise<boolean> |
| `ToastHost` | 右下角堆叠，成功 / 错误 / 信息；4 秒自动消失；可手动关 |
| `Field` | 标签 + 提示 + 错误；`full` 跨两列；错误时 `aria-invalid` |
| `Status` | 状态点 + 文案：已发布绿、草稿黄、已归档灰 |
| `Empty` | 图标 + 一句话 + 可选行动按钮 |
| `Spinner` | 行内加载，带 `aria-live` 文案 |
| `Pill` | 状态 / 标签小胶囊，6 种语气：ok / warn / danger / info / brand / muted |
| `Card` | `Card / CardHead / CardBody / CardFoot`；一档描边、8px 圆角、无阴影；`flush` 去掉内边距；页面内不套 Card |
| `DataTable` | 泛型列定义、客户端排序、分页、加载骨架、空态、行操作；`bare` 去掉自身描边 / 圆角 / 底色，用于 Card 内部；表头 36px、行 44px |
| `Modal` | 原生 `<dialog>`，标题 / 说明 / 脚部操作；Esc / backdrop 关闭 |
| `Drawer` | portal 到 body，右侧滑出，`sm` 24rem / `md` 28rem，焦点陷阱 + body 锁滚 + Esc 关闭；媒体详情与窄屏文章属性共用 |
| `Skeleton` | `line / card / table` 三种骨架，只在加载时出现 |
| `Tabs` | 分段控件；`← →` / `Home` / `End` 键盘切换，`aria-selected` |
| `KpiCard` | 指标卡：标签 / 数值 / 脚注 / 可选趋势；首卡可带 2px 强调线 |
| `Sparkline` | 纯 SVG polyline 迷你趋势，不引图表库 |
| `MiniBars` | CSS 柱状迷你图，用于分布 / 占比 |
| `Icon` | lucide-react 图标登记表；`IconName` 联合类型 + 默认 `strokeWidth 1.75`、`aria-hidden` |

## 13. 视觉规范（复刻口径）

| 项 | 值 |
|---|---|
| 侧栏 | 232px；背景 `--mk-bg-sunken`；右描边 `--mk-line` |
| 顶栏 | 52px；背景 `--mk-bg`；下描边 `--mk-line` |
| 主区 | max 1248px；`24px 32px 64px` 内边距 |
| 页面标题 | 24px / 600 / -0.02em |
| 字号阶梯 | 12 辅助 / 14 正文 / 18 小标题 / 24 展示，共 4 档 |
| 正文 | 14px / 1.5；次级 12px；弱化 12px |
| 控件 | 默认 36px，紧凑 28px；圆角 6px |
| 卡片 / 面板 | 圆角 8px（`--mk-radius-md`），1px 描边，无阴影；内部不再套卡片；表格放进 Card 时用 `DataTable bare` |
| 表格 | 表头 36px / 12px；行 44px / 14px；hover 仅换底色 |
| 分段控件 | 容器 28px，按钮 24px；选中用 surface + 描边 |
| 媒体网格 | 4 列，12px 间距，4:3 画框；`≤64rem` 3 列，`≤40rem` 2 列 |
| 导入 | 单列表单 Card（字段两列 → 窄屏单列）+ 正文预览 Card；按钮在 CardFoot 右侧 |
| 断点 | 1024px 进抽屉；640px 单列 / 工具栏换行 |
| 主题 | 三态：跟随系统（默认）/ 亮色 / 暗色；显式模式用 `data-theme`，两套都对比度达标 |
| 字体 | 只用 Inter；等宽只给 slug / URL / 代码 / 快捷键 |

**禁止**：营销式 hero、巨型标题、渐变光斑、玻璃卡片、彩色阴影、图标替文案、每个区块都套卡片。

## 14. 键盘与无障碍

- 跳转链接 `.ad-skip` 在聚焦时出现，直达 `#ad-main`。
- 命令面板 `⌘K / Ctrl+K`，`↑↓` 选择、`Enter` 执行、`Esc` 关闭；打开后焦点在搜索框。
- 抽屉打开后主内容 `inert`，焦点在首个导航项；Esc / 遮罩关闭，焦点回菜单按钮。
- 主题 / 账号弹层支持 Esc 与点击外部关闭。
- `Select` 支持键盘操作与 `aria-expanded`；`Switch` 支持 Space / Enter。
- 危险确认默认焦点在“取消”，Esc 关闭；`dialog` 有 `aria-labelledby`。
- 表格操作按钮有 `aria-label`（预览《标题》/ 下架或发布《标题》/ 删除《标题》），图标 `aria-hidden`。
- 表单错误与字段通过 `aria-describedby` 关联；toast 用 `role="status"` / `aria-live`。
- 焦点环统一 `--mk-accent` 2px，偏移 2px。

## 15. 状态与错误

- 加载：骨架 / 行内 spinner，不用全屏遮罩。
- 空：说清“为什么空 + 下一步”，不写“暂无数据”。
- 错误：API 原文优先（已是中文短句）；网络错误给“检查网络 / 重试”。
- 保存失败：保留输入，不关闭页面，不清空表单。
- 文章发布 / 下架与删除都不做乐观更新：API 成功后才改列表，失败 toast 并保留原状态。

## 16. 已知限制

1. 导入页不处理封面：`coverKey` 仅保留在 API schema，当前 wiki 文章页也不渲染封面。
2. 导入没有草稿暂存：刷新 / 关页后需重新选择文件；图片先上传、后续导入失败时可能留下孤儿媒体对象。
3. 没有版本历史 / 回滚；删除不可恢复。
4. 没有批量操作（批量发布、批量删媒体）。
5. 没有速率限制与登录设备列表。
6. 资料页保存是整页覆盖，误删条目无法撤销。
7. 设置页按站点缓存未保存值，但只存在内存；刷新 / 关页会丢。
8. 命令面板的内容搜索复用现有列表接口，每次打开首次输入时拉取文章 / 媒体；Post 列表上限 200，数据量再大要换成服务端搜索。
9. 通知未读按本地 `meark.notice.seen` 的最后审计 id 计算，只存在浏览器，不跨设备同步；只读最近 20 条。
10. 9 个未启用模块只提供占位页，不执行任何写操作；打开入口仍需改 `config/features.ts` 并接入真实页面。
11. 审计接口支持动作 / 关键词 / 日期范围 / limit / offset，但目前没有导出与保留策略。

## 17. 复刻验收

- [ ] 1920 / 1440 / 1024 / 390 四个宽度无横向滚动、无被裁切的操作列
- [ ] 暗 / 亮两套下正文、次级、弱化、强调都 ≥4.5:1
- [ ] 页面标题 24px，正文 14px，控件 36/28px，表格行 44px
- [ ] 侧栏 232px，顶栏 52px，主区最大 1248px
- [ ] >1024 固定侧栏；≤1024 抽屉；抽屉焦点 / inert / Esc 正确
- [ ] 主题三态都能切换并持久化，刷新不闪
- [ ] `⌘K` 命令面板可用键盘完成跳转、动作与内容结果选择
- [ ] 未启用模块直接访问显示占位页，侧栏不出现入口
- [ ] 通知显示未读数，全部已读后角标消失，刷新仍保持
- [ ] 显式亮 / 暗主题切换后 `meta[theme-color]` 与 `color-scheme` 跟随
- [ ] 登录卡只有 GitHub 按钮（线上）与开发身份（本地）
- [ ] 各页面都有加载 / 空 / 错误 / 成功四态
- [ ] 危险操作都有确认，确认文案说清后果
- [ ] 所有写操作能在审计里看到
- [ ] 审计可按动作 / 对象 / 日期筛选，20 条/页翻页，总数正确
- [ ] 文章导入页可选择 Markdown / zip，解析后能预览并导入；同 slug 覆盖保留发布时间
- [ ] 设置页切换站点后，未保存值按站点保留，脏点跟随
- [ ] 媒体卡片可打开详情抽屉，Esc / 焦点陷阱正确
- [ ] 积木后台入口与三态接口已移除，`blocks:sync --local` 能按本地 meta 更新 D1


## 18. 阶段 2 实现记录（2026-11-30）

### 18.1 页面

| 页面 | 结构 | 关键文件 |
|---|---|---|
| 概览 | KPI 4 卡 + 最近文章 `DataTable bare` + 站点 / 审计侧栏 | `pages/Dashboard.tsx` |
| 文章列表 | `Card` + 状态筛选 + `DataTable bare` 20/页 + 预览 / 上下架 / 删除 | `pages/Posts.tsx` |
| 积木 | 已移除；本地 `effects/<slug>` + `blocks:sync` 同步 D1 | `scripts/blocks-source.ts` / `sync-blocks-remote.ts` |
| 媒体 | 上传 + `Tabs` + 4/3/2 列网格 + 详情 `Drawer` | `pages/Media.tsx` |
| 文章导入 | 文件选择 + frontmatter 解析 + 只读预览 + 草稿 / 发布导入 | `pages/PostImport.tsx` / `lib/import-document.ts` |
| 审计 | 动作 / 关键词 / 日期筛选 + 服务端分页 + 总数 | `pages/Audit.tsx` |
| 设置 | 三站导航 + 五字段；按站点草稿缓存 | `pages/Settings.tsx` |
| 资料 | 八分区扁平表单 + 条目 / 列表编辑 | `pages/Profile.tsx` |

### 18.2 共享层变更

- `components/ui/index.tsx`：`DataTable` 增加 `bare`；行操作列 `ad-col-actions`；表格脚部 wrapper 改为 `ad-table__foot-main`，让服务端分页占满宽度。
- `App.tsx`：`BrowserRouter + Routes` 迁到 `createBrowserRouter + RouterProvider`，为 `useBlocker` 提供数据路由。
- `pages/Settings.tsx`：`SiteDraft` 缓存 + `draftsRef` 同步写入，切换站点不丢未保存值。
- `components/icons.tsx`：新增 `save` 登记；Settings / Profile 移除直接 `lucide-react` 引用，统一走 `<Icon>`。
- `site.contract.json`：`exclusiveComponents` 增加 `ad-inspector`（共 10 项）。

### 18.3 接口变更

`GET /api/audit`

| 参数 | 类型 | 说明 |
|---|---|---|
| `limit` | int | 1–100，默认 20；非法值回退 20 |
| `offset` | int | ≥0，最大 100000，默认 0 |
| `action` | string | 精确匹配，如 `post.create` |
| `q` | string | 模糊匹配 target / actor |
| `from` | ISO string | `createdAt >= from` |
| `to` | ISO string | `createdAt <= to` |

返回：

```json
{ "entries": [], "total": 0, "limit": 20, "offset": 0 }
```

数据库新增 `listAudit(db, params)`，`recentAudit` 保留给旧调用；Worker 负责参数 clamp，Drizzle 参数化查询。

### 18.4 验证证据

- `yarn typecheck`：通过。
- `yarn build:admin`：通过。
- `yarn design:check`：30 项 0 红；admin `exclusiveComponents` 10 项均带 `ad-`。
- Playwright 路由冒烟：`/`、`/posts`、`/posts/import`、`/posts/1`、`/media`、`/profile`、`/settings`、`/audit` 在 1440 暗 / 1440 亮 / 390 暗下无 console error、无横向滚动。
- 审计接口：`limit/offset`、`action`、`q`、`from/to`、空结果、非法参数回退均实测；临时插入 15 条测试数据验证第 2 页后已删除。
- 审计 UI：筛选、清除、日期范围、空态、上一页 / 下一页实测。
- 积木：`blocks:sync --local` 实测 20 个源写入 D1，状态与 `sort_order` 来自本地文件。
- 媒体：详情抽屉打开、焦点进入、Esc 关闭实测。
- 文章导入：Playwright 选择 Markdown → 正文预览 → 导入为草稿 → 跳转 `/posts/:id`，console 无页面异常（仅登录前 `/api/me` 401）。
- 设置：编辑 wiki 名称 → 切到 web（wiki 脏点保留）→ 切回 wiki，草稿值仍在。
- 截图：`docs/screenshots/admin-stage2/` 共 20 张（01–20）。


## 19. 阶段 3 实现记录（2026-12-01）

### 19.1 未启用模块占位

`config/feature-pages.ts` 是唯一元数据源：路径、分组、标题、图标、说明、计划范围。`FEATURES` 仍全为 `false`，所以 8 个入口不出现在侧栏；直接访问路径会渲染 `PlaceholderPage`，显示“未启用”或“待接入”，不执行任何写操作。

| 开关 | 路径 | 标题 |
|---|---|---|
| `fileManager` | `/files` | 文件 |
| `databaseGui` | `/database` | 数据库 |
| `deployHistory` | `/deploy` | 部署 |
| `sslManager` | `/ssl` | SSL |
| `cronJobs` | `/cron` | 定时任务 |
| `backupRestore` | `/backup` | 备份 |
| `monitoring` | `/monitor` | 监控 |
| `envVars` | `/env` | 环境变量 |
| `siteWizard` | `/sites/new` | 新建站点（不在侧栏） |

占位页复用 `PageHeader + Card + Pill`，主内容三块：状态说明、计划范围、返回概览 / 查看审计。`≤40rem` 取消横向头部，改为纵向。

### 19.2 命令面板内容搜索

- 搜索词非空时，首次并行请求 `/api/posts`、`/api/media`；结果分别取 6 条，分组“文章 / 媒体”。
- 文章结果跳 `/posts/:id`；媒体结果跳 `/media`（列表页再筛选，不伪造详情直达）。
- 部分接口失败时保留其余结果；三个都失败显示“内容搜索暂不可用”，页面与动作命令仍可用。
- 结果进入同一 `filtered` 数组，`↑↓ / Enter / Esc` 与 `<mark>` 高亮复用原逻辑；内容加载中显示状态行，不阻塞动作。
- 每次打开清空内容缓存；关闭再开重新拉取，避免看到已删除内容。

### 19.3 通知未读

`NotificationBell` 独立于 Shell 的 theme / user 菜单：

- 挂载时拉 `/api/audit?limit=20`；每 60 秒且页面可见时刷新，窗口重新聚焦也刷新。
- 首次没有 `localStorage["meark.notice.seen"]` 时，把最新审计 id 写为已读，避免新浏览器把历史 20 条全标未读。
- 未读数 = 审计 id 大于已读 id 的条数；角标最多显示 `9+`，`aria-label` 报真实数量。
- 弹层显示最近 6 条，动作名走 `auditActionLabel`，target 与相对时间；未读项带强调色点。
- “全部已读”写最新 id；刷新后角标仍为 0。点条目或“查看审计日志”到 `/audit`。
- 弹层支持 Esc、点击外部关闭；≤40rem 改为 fixed 左右 12px，避免从右侧溢出视口。

### 19.4 主题联动

- `useThemeEffect()` 在 Shell 中订阅 `useThemeMode + useSystemTheme`，把解析结果写到 `documentElement.style.colorScheme`，并从 `--mk-bg` 读取当前底色写 `meta[name="theme-color"]`。
- `index.html` 在 CSS 前内联脚本先按 localStorage + `prefers-color-scheme` 设置 `data-theme` 与初始 `theme-color`，减少首屏闪烁。
- 三态切换仍写 `meark.theme`；系统主题变化由 `matchMedia` 监听，解析色与 meta 同步更新。
- 新增 `theme-color` 后 `design:check` 仍 30 项 0 红。
- `site.contract.json` 增 `ad-notice`、`ad-placeholder`，`exclusiveComponents` 共 12 项；`V-08` 12/12 通过。

### 19.5 验证

- `yarn typecheck`：通过。
- 9 个占位路由全部打开，h1 / 面包屑正确；`/files` 侧栏无“文件”入口；1440 / 390 无横向滚动、无 console error。
- 命令面板输入 `AI` 显示“文章 · 用 AI 搜索知识的高效提问法（知识库 · 已发布）”，`aria-activedescendant=ad-cmd-post-1`，Enter 跳到 `/posts/1`；输入 `Toast` 显示积木结果。
- 通知：把 `meark.notice.seen` 设为 1 后刷新，角标 `9+`，aria “11 条未读”；点开 6 条，全部已读后角标消失，存储写入最新 id 27。
- 主题：亮色 `theme-color=#fbfbfc`、`colorScheme=light`；切暗色后 `#08080a`、`dark`。
- 截图：`docs/screenshots/admin-stage3/` 8 张；阶段 2 的 07 移动端积木图已用修复后版本覆盖。
