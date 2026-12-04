# 主站（meark-web）

> 状态：**旧版联系表文档**（最后核对 2026-12-01）。2026-12 的沉浸式首页尚未回写本文档；当前页面以 `apps/web/src/pages/index.astro` 与 [data-model](data-model.md) 的 `profile_entries` 为准。

## 1. 定位

- 域名：`meark.cn`、`www.meark.cn`；同一 Worker，不做跳转。
- **个人主页 + 作品联系表**：首屏说清“是谁、在做什么”，中间用截图墙列作品，结尾是超大邮箱。
- 内容来自 D1 `profile_entries`（`site='web'`），不是 Markdown；改文字走后台“资料”。
- 主站只读，没有评论、搜索、分页；所有交互是筛作品与滚动 reveal。

## 2. 页面

| 路由 | 状态 | 内容 |
|---|---|---|
| `/` | 200 | 首屏 + 作品联系表 + 宣言 + 关于 + 联系 |
| `/404` | 404 | 一句“这个页面不在这里”，回首页 / 知识库 |

`Astro.response.headers` 对首页设 `public, max-age=0, s-maxage=300`。

## 3. 页面顺序（从上到下）

### 3.1 页头

- sticky，56px（3.5rem），背景等于页面底色，无模糊、无阴影。
- 左：`MEARK`（16px / 600）。
- 右：作品 / 关于 / 联系 / GitHub，间距 20px，13px 字，次色；hover 变主色；四个入口在桌面与移动端都保留。
- 页头不放下拉、不放下划线指示器；锚点跳转即可。

### 3.2 首屏 band

12 列网格，`padding-inline: 24px`，列间距 24px，下边距 96px；容器最大宽 1440px（含左右内边距，有效内容 1392px）并居中。

- **标题**：占 1–9 列；`--mk-text-hero-full`（`clamp(1.75rem, 6vw, 4.5rem)`，28–72px），行高 1.1，字距 -0.035em，600。两行：`display` + `<br>` + `displayTail`（第二行不弱化，整块同色）。
- **元信息**：坐标 · 前端开发 · 设计系统，13px 次色。
- **正文**：`hero.body`，最大 46ch，16px。
- **右侧清单**：两组织向排列（在做 / 工具），标签 13px 次色，条目 16px；各取前 3 条。
- **联系**：GitHub / 写邮件，13px 次色，底部对齐。

首屏没有头像、没有大按钮、没有渐变光斑；照片放在后面的宣言区。

### 3.3 作品联系表（sheet）

标题“做过的东西”，副标题“按项目排，不按时间。点开是线上站点。”右侧四个筛选：全部 / 站点 / 积木 / 喜欢。

- 筛选按钮 13px，未选中次色，选中强调色 + 600；用 `aria-pressed`，不是单选组。
- 三组 `wb-run`，每组：小标题（16px）+ 一句说明（13px） + 截图行。
- **站点矩阵**：4 列（3 张 16:10 截图：主站 / blocks / wiki，+ 1 张黑底 GitHub 文字卡），间距 24px；取消固定 320px 宽。
- **积木库**：20 张 16:10 截图，桌面 4 列，间距 24px；前 6 张 eager，其余 lazy。
- **喜欢**：照片按 4:5 排列，桌面 4 列、间距 24px；高度由列宽 ×1.25 决定，`object-fit: cover`；有图才渲染整组。
- 截图 hover 放大 1.02；`hover` 设备上，悬停某一组时其余组透明度降到 0.4。
- 筛选只控制 `hidden`，不销毁 DOM；选“全部”恢复三组。重新显示时加 `wb-run--enter`，200ms 淡入上移 4px。
- 截图外层 `.wb-frame__media`，悬停 / `:focus-visible` / `:focus-within` / `:active` 显示 `.wb-frame__overlay`；浮层为底部深色渐变遮罩 + 反色文字，主标题 13px，副标题 12px。站点卡副标题为“站点 · host”，积木卡为“积木”。触屏 `@media (hover:none)` 下常显。
- 浮层只显示“作品名 + 站点/类型”，不显示年份；原因是 `profile_entries.works` 当前只有 `label / desc / url / host`，加年份会改 D1 契约与后台表单。
- 站点图 `loading="lazy"`；积木图前 6 张 eager、其余 lazy。图片 `load` 后加 `mk-img-ready`，未加载时显示 1.4s 扫光的 shimmer 骨架。
- 筛选空态 `[data-filter-empty]`：图标 + “这一类还没有收进来。” + “看全部”按钮；只对“站点 / 积木 / 喜欢”生效，选“全部”隐藏。

### 3.4 宣言（statement）

12 列，三行：`38svh 38svh auto`，间距 24px，左右 24px。

- **黑块**：占 1–8 列、跨前两行，背景主文字色，文字页面底色；两行大字“一套变量，三个站。”`--mk-text-poster`（132px），行高 0.9，字距 -0.05em，底部对齐，内边距 24px。
- **数字块**：9–12 列第一行，背景 surface-2；“1”同字号（132px，行高 0.8），下面 13px 两行“个 monorepo / 共用一个后台”。
- **照片**：9–12 列第二行，铺满，`object-fit: cover`，22 秒缓慢漂移；`prefers-reduced-motion` 时停。
- **文字**：第三行，7–12 列，16px，最大 34ch。

### 3.5 关于（about）

两栏：左 34% 事实，右自适应；间距 64px。

- 左三条：在 / 做 / 现在；标签 13px 次色占 44px 列，值 16px。
- 右：一句 28px 主张（最大 30ch）→ 三列清单（做过 / 现在 / 工具，13px，行间 8px）→ 一行 GitHub 链接（13px，强调色下划线）。

### 3.6 联系（contact）

- 全宽强调色底，文字用 `--mk-text-inverse`；最小高 56svh，上内边距 96px，下 40px。
- 标题“写封邮件。”28px，最大 10ch；说明 16px，最大 40ch。
- 邮箱：28px，600，下划线；`mailto:`。邮箱来自 `contact.label`，默认 `hi@meark.cn`。
- 没有表单；点击直接唤起邮件客户端。
- 邮箱右侧“复制邮箱”按钮：优先 `navigator.clipboard.writeText`，失败回退隐藏 textarea + `execCommand("copy")`；成功 Toast“邮箱已复制”，失败“复制失败，请手动选择邮箱”。
- Toast 固定在视口底部（`inset-block-end: calc(var(--mk-space-16) + var(--mk-space-4))`，即 80px），`role="status"`、`aria-live="polite"`、`pointer-events: none`，2200ms 后清空并隐藏；`[hidden]` 显式 `display:none`。

### 3.7 页脚

- 大号 `MEARK`：`--mk-text-wordmark`（180px），占满宽度，作为收尾图形。
- 底部一行：前端开发 · 河北唐山 · 2026；右侧导航：知识库 / 积木库 / GitHub / 邮件 / 回到顶部，13px。
- 页脚是跨站入口的唯一位置（页头不放 wiki / blocks，避免重复）。

## 4. 数据与兜底

`loadHome` 同时查 `profile_entries`（`site='web'`，只取 `visible=1`）与 wiki 已发布文章数。

| 数据 | 缺失时 |
|---|---|
| `hero` | 整套 fallback：`做前端 / 把喜欢的东西攒成站点。`、河北·唐山、站点 description |
| `hero.photo` | `/images/img-338.webp`，alt“海边，想看一次海” |
| `skills` / `now` / `timeline` / `works` / `likes` | 对应区块不渲染或列表为空；首屏“在做 / 工具”取前 3，空则空列表 |
| `contact` | 邮箱 `hi@meark.cn`，说明“想聊聊工作，或推荐一首歌。” |
| `likeTags` | 宣言文字回退为“咖啡、海、书和打字机” |

- `value_json` 解析失败回退空对象，不让一条坏数据打挂整页。
- `stats` 目前在 `HomeData` 里计算（技能数、时间线数、作品数、笔记数），但页面没有展示；改版时可直接用。

## 5. 交互

- **筛选**：原生 JS，`data-filter` 为 `all / site / blocks / like`，与 `data-kind` 对应；只切 `hidden`。筛选后 `.wb-run--enter` 200ms 淡入；可见组数为 0 时显示空态，否则隐藏。
- **首屏 reveal**：`h1` 与各区块用 `.wb-reveal`；`wb-js` 下初始 `opacity:0 + translateY(1.5rem)`，进入视口加 `wb-in`，400ms 完成；1.6 秒后强制全部显示，避免 JS 异常时内容不可见。
- **作品浮层**：桌面 hover / 键盘 focus 显示，触屏常显；`aria-hidden="true"`，不进入可访问名，链接本身有完整 `aria-label`。
- **复制邮箱**：按钮点击后 2200ms Toast；复制失败不静默，提示手动选择。Toast 不抢焦点，`pointer-events:none`。
- **图片**：监听全部 `img` 的 `load`；已有 `complete` 的图片立即 ready；未 ready 时骨架扫光。
- **页面过渡**：`@media (prefers-reduced-motion: no-preference)` 下启用 `@view-transition { navigation: auto; }`，旧/新根 200ms；站内锚点不触发。
- **无 JS**：`html` 默认没有 `wb-js`，reveal 元素保持可见；筛选按钮无效但三组都显示。
- **减弱动效**：停止照片漂移、缩放、位移、浮层淡入、Toast 入场与 `view-transition`；h1 直接可见。

## 6. 视觉规格

| 项 | 值 |
|---|---|
| 页面左右留白 | 24px（`--wb-pad`）；宣言区 24px；移动端 16px |
| 最大宽度 | 容器 1440px（含 24px 内边距；有效内容 1392px），居中；1440 以下用视口宽 |
| 首屏标题 | 28–72px（`--mk-text-hero-full`） |
| 区块标题 | 28px（`--mk-text-2xl`）；组标题 16px；正文 16px；辅助 13px |
| 宣言大字 | 132px（`--mk-text-poster`，图形字档） |
| 页脚字 | 180px（`--mk-text-wordmark`，图形字档） |
| 主页脚高度 | 56px；联系区最小 56svh |
| 图片比例 | 站点 / 积木 16:10；喜欢 4:5；取消固定 320px 宽 |
| 圆角 | 主站不用圆角（0）；只有焦点环与按钮按全局 |
| 材质 | 纯色块 + 大字号 + 截图，无玻璃、无装饰性渐变、无阴影；图片可读性遮罩与加载态允许功能性渐变 |
| 交互时长 | reveal 400ms；筛选 200ms；浮层 120ms；Toast 2200ms；页面过渡 200ms |

断点：

- `≤1024px`：首屏 6 列，标题占满；about facts 改为堆叠，不隐藏；三列清单变单列；页头 4 项保留。
- `≤640px`：页头 4 项保留并换行；首屏标题 28px；首屏 GitHub / 写邮件下移为独立一行，不隐藏；积木 2 列；宣言两列；联系标题 28px；页脚导航换行。

内容响应式只允许堆叠或下移，不允许用 `display:none` 删除 about facts、首屏联系入口或页头 GitHub；`[hidden]` 只用于筛选与 Toast 这类显式状态。

### 6.1 2026-12-01 视觉口径收束

- 横向基线：页边 24px、12 列沟槽 24px、宣言区 24px；移动端页边 16px；容器页宽上限 1440px（含左右内边距）。
- 字阶：11 / 13 / 16 / 28 / 72 五档；区块标题统一 28px，不再保留 24–28px 裸 clamp。
- 图形字：宣言 132px、页脚 180px；两者不进入正文阶梯，分别登记为 `--mk-text-poster` / `--mk-text-wordmark`。
- 网格：4 列、24px 沟槽，取消固定 320px 站点卡；内容宽度由列宽决定。
- 媒体：喜欢照片按 4:5；站点与积木保持 16:10。
- 间距：区块间隔只用 48 / 96 两级；组内用 8 / 16 / 24。
- 材质：web 不使用 glow；材质层不允许装饰性渐变，图片可读性遮罩与加载态的功能性渐变不受此限。
- 本轮只改口径与 token，`web.css` 的实际落地在第二阶段。

## 7. SEO 与缓存

- `title`：首页 `MeArk · 前端开发 · 个人站点`；其他页 `标题 · MeArk`。
- `description`：`hero.body` 或站点默认；canonical 用 `Astro.site` + pathname。
- OG：`website`、1200×630 `https://meark.cn/og.png`；Twitter `summary_large_image`。
- `robots: index, follow`；404 页 `status 404`。
- 首页 `s-maxage=300`；图片 7 天；字体 1 年 immutable。

## 8. 已知偏差

1. 宣言文案写“三个站”，实际仓库有四个应用（含后台）；这里“站”指公开三站，后台不算。若改成“四个站”会把后台也算进去，需先定口径。
2. 作品“站点矩阵”说明写“三个入口”，实际渲染 3 张站点截图 + 1 张 GitHub 文字卡；文案与视觉数量不一致。
3. `stats` 计算了但未使用，属于预留字段。
4. 联系邮箱来自资料条目；若后台把 `contact.label` 改成非邮箱文本，`mailto:` 会失效。
5. 阶段 4 brief 的“联系表即时校验 / 提交 loading”未实现：主站按既定边界没有表单，点击邮箱直接唤起邮件客户端；替代为“复制邮箱 + 状态 Toast”。要真提交必须新增 API 与邮件服务绑定，属于数据契约和架构变更。
6. 作品浮层没有年份：`profile_entries.works` 没有年份字段；当前显示“作品名 + 站点/类型”。补年份需要改 D1 表、后台资料表单与公开接口。

## 9. 复刻验收

- [ ] 1440 / 1024 / 390 三个宽度无横向滚动
- [ ] 页边 24 / 12 列沟槽 24 / 页宽 ≤1440；390 页边 16
- [ ] 区块标题 28；宣言 132；页脚 180；没有 24–28 裸 clamp
- [ ] 喜欢照片 4:5；站点与积木 16:10
- [ ] ≤1024 / ≤640 不用 `display:none` 删除 about facts、首屏联系入口或页头 GitHub
- [ ] 首屏标题两行、最大 72px；第二行不弱化
- [ ] 作品三组顺序为站点 / 积木 / 喜欢；筛选只显示对应组
- [ ] 积木截图桌面 4 列、移动 2 列
- [ ] 宣言黑块跨两行，数字块与照片在右侧上下排列
- [ ] 联系区整块强调色，邮箱可点
- [ ] 页脚大字不溢出，跨站入口只在页脚
- [ ] 无 JS 时所有内容可见
- [ ] 暗 / 亮两套下强调色块文字对比度 ≥4.5:1


## 10. 阶段 4 交互收口（2026-12-01）

阶段 4 只在现有路由、数据契约和 token 内补交互，没有新增 API、依赖或字段。

### 10.1 实现清单

- 首屏 h1 与区块 reveal：400ms，`wb-in` 后 unobserve；1.6s 兜底全部显示；reduced-motion 直接显示。
- 站点 / 积木截图外层增加 `.wb-frame__media`，浮层标题 + 类型；hover / focus / active 显示，触屏常显；遮罩只在底部 32% 形成，避免整图压黑。
- 筛选增加 200ms 入场与空态；空态按钮“看全部”恢复 `all`。
- 图片 lazy + `mk-img-ready` + shimmer 骨架；站点图全部 lazy，积木图前 6 eager。
- 联系区“复制邮箱”按钮 + 2200ms Toast；clipboard 失败回退 `execCommand`。
- 全站补 `:active`、`focus-within` 浮层、`@view-transition`、reduced-motion 关闭。

### 10.2 验证

- `yarn typecheck:all`：0 error；只有 `execCommand` 的 deprecation hint。
- `yarn build:web`：通过。
- `yarn design:check`：30 项 0 红；web V-03 字面量 0、V-04 越档 0。
- `yarn design:check:seo`：34 项 0 红；web V-06 9 字段齐。
- `yarn visual:check`：线上四站 16 张基线变化 0.00%；该脚本对比线上，不能证明本地新界面，只用于确认未部署前线上未漂移。
- Playwright 本地 1440 / 390：h1 `opacity=1`；浮层 `opacity=1`；筛选“站点 / 喜欢”各 1 组、空态 `hidden`；复制邮箱 Toast“邮箱已复制”；首屏 26/27 张图 ready（最后一张懒加载未进视口）；390 无横向滚动；console error 0。
- reduced-motion：h1 `opacity=1`、`transform` 无位移、过渡 `1e-05s`。

### 10.3 截图

- `01-web-sheet-hover-1440-dark.png`：作品联系表浮层。
- `02-web-contact-copy-1440-dark.png`：复制邮箱 Toast。
- `03-web-top-1440-light.png`：亮色首屏。
- `04-web-sheet-390-dark.png`：390 作品表。
