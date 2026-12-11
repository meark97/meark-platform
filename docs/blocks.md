# 旧版积木库（meark-blocks，历史记录）

> 状态：历史 · 最后核对 2026-12-06（v0.6.3 已删除 `public/effects` 与旧预览图，本文路径只保留为历史记录）
> 代码：`apps/design`（旧版：React 19 SPA + 只读 Worker API + 静态 demo）。数据字段见 [data-model](data-model.md) 的 `blocks`。
> 本文是旧版 20 块积木目录的现状记录；v1 目标、范围与验收见 [design-v1-acceptance](design-v1-acceptance.md)，实现细节与复刻步骤见 [design-v1-implementation](design-v1-implementation.md)。新 v1 不按本文实现。

## 1. 定位

### 1.1 旧版定位（legacy）

- 域名：`blocks.meark.cn`。
- **旧版前端积木目录**：20 块动效 / 交互 / 布局 / 组件，每块带实时 demo、可调参数、无障碍与边界说明、一份能直接交给 AI 的实现规格。
- 旧版不是组件库：没有 npm 包、没有安装命令；交付的是“规格文本 + 可运行 demo”，由使用者交给 AI 或自己实现。
- 旧版材质是“玻璃台面”：黑色 hero 区块、强调色演示台、无边框截图墙。

### 1.2 v1 重构定位（2026-12-06 起）

- `apps/design` 重构为个人设计语言站：组件库 / 动效库 / icon 库 / colors 库集中在一个站。
- v1 只上线 Colors / Icons；Components / Motion 显示“即将上线”；旧 20 个 effects 不迁移。
- 全局导航采用顶部 tab（总览 / Colors / Icons / Components / Motion / Tokens），不再使用跨页面侧栏；工作台左侧 token 面板属于任务面板。
- 首版在本地/预览验收，不替换线上 `blocks.meark.cn`，不改旧 blocks 代码，不发 npm 包。
- 完整验收见 [design-v1-acceptance](design-v1-acceptance.md)，实现细节见 [design-v1-implementation](design-v1-implementation.md)。

## 2. 旧版技术形态（legacy）

| 层 | 实现 |
|---|---|
| 前端 | React 19 + Vite 8 + Tailwind 4；单页，无路由 |
| 数据 | `GET /api/blocks` 读 D1（`site='blocks'` 且 `published`） |
| API | `apps/design/worker/index.ts`，只读，带 CORS 与 5 分钟缓存 |
| demo | `public/effects/<slug>/demo.html` + `public/effects/shared/base.css`，原生 HTML/CSS/JS |
| 首屏 | `index.html` 内联骨架（h1 + lead + 空演示台），JS 到达前先画 LCP |

### 2.1 内容源与发布

- 唯一内容源是 `meark-blocks/effects/<slug>/meta.json` 与同目录 `prompt.md`；积木名称、分类、场景、标签、demo、规格都从本地读取。
- 后台没有积木页面与三态管理；`meta.hidden`、`meta.status=archived` 或 `draft` 统一映射为 `archived`，其余为 `published`。
- `sort_order` 按目录名排序，每项递增 10；重复同步不会漂移。
- 代码 / demo：`yarn deploy:design`；目录数据：`yarn workspace @meark/admin blocks:sync --local` 或 `yarn sync:blocks:remote`。先部署 demo，再同步 D1。
- 后台 `POST /api/blocks` 只供 `seed-local` 使用；`blocks:sync` 直接执行 D1 SQL。已无 `GET /api/blocks` 与 `PATCH /api/blocks/:id`。

## 3. 页面结构

单页从上到下：

### 3.1 页头

- sticky，56px，背景页面底色，下描边。
- 左 `MEARK BLOCKS`（14px，`BLOCKS` 弱化）。
- 中：积木 / 说明 / 知识库（14px，次色）。
- 右：`组合` 按钮（40px 高，描边；有选中时显示 `组合 · N`）。
- 页头不放跨站全量导航；主站 / 知识库 / 后台 / GitHub 都在页脚。

### 3.2 Hero

12 列，左右留白 20–48px，上下 `clamp(3rem,7vw,5rem)` / `clamp(4rem,9vw,7rem)`。

- 左 1–6 列：h1“二十块积木，/ 拆开就能用。”（`clamp(2.5rem, 6.2vw, 5.5rem)`，即 40–88px，行高 0.98，字距 -0.04em）；lead 18px 最大 42ch；“浏览积木”按钮 + “打开组合 →”文本按钮；元信息“N 块 · N 个分类 · N 个参数”。
- 右 7–12 列：强调色底的演示台，内边距 12px；iframe 16:10 加载 `bento-grid/demo.html`，`sandbox="allow-scripts allow-forms"`，`aria-hidden`、`tabIndex=-1`；下方图注“正在演示：Bento 网格 / 16:10 · 真实画面”，文字用反色。
- 演示台入场有一次快门式动画（`bl-shutter` 1100ms）；减弱动效时取消。

### 3.3 积木墙

- 标题“积木墙”32–48px；说明“按分类和场景筛……”16px。
- 工具栏：
  - 搜索框 48px 高，占满剩余宽度；有内容时右侧出现“清空”。
  - 计数“可见 / 总数”；有筛选时出现“清除筛选”。
  - 分类行：7 类（动画 / 交互 / 布局 / 组件 / Canvas / 视觉 / 反馈），每项带计数；计数为 0 且未选中时禁用。点击已选中项取消。
  - 场景行：7 类（落地页 / 价格页 / 作品集 / 后台 / 表单页 / 营销页 / 移动端），同样带计数。
- 计数是**分面计数**：分类计数受搜索与场景影响，场景计数受搜索与分类影响。
- 结果网格：桌面 3 列，间距 `clamp(2rem,3.5vw,3.5rem)` / `clamp(1.5rem,2.6vw,2rem)`；`≤1024px` 2 列；`≤640px` 1 列。
- 搜索 / 分类 / 场景变化时，网格加 `.bl-grid--filtering`，180ms 淡入；状态保持 200ms 后移除，避免连续输入抖动。
- 加载：6 个 16:10 骨架；失败：一句说明 + “重新加载”；空：`SearchX` 图标 + “这个条件下一块都没命中。” + “清除筛选”。空态 / 错误态都用图标 + 文案 + 动作，不只靠一句灰字。
- 结果进入视口时逐块淡入上移 16px（520ms）；1.6 秒后强制全部显示。

### 3.4 积木块（tile）

- 预览：16:10 静态 JPG（`/images/preview/block-01.jpg` … `block-20.jpg`），`object-fit: cover`；hover 放大 1.025。
- 图片 `loading="lazy"`；未加载时覆盖 `.bl-tile__skeleton` 1.4s 扫光；`onLoad` / `onError` 都把 `loaded` 置 true，图片加 `.bl-tile__image--loaded`，骨架移除。
- 预览上覆盖一个整块透明按钮，点击打开抽屉。
- 右下“加入 / 已加入”按钮：44×44，默认低透明度，hover / focus / 已选中时显现；`aria-pressed`。
- 标题 20–24px；元信息 14px：分类 · 场景（最多 2 个）· 参数个数；别名最多 2 个，14px 弱色。
- 选中态：标题与“已加入”按钮变强调色，不改变预览尺寸。

### 3.5 说明区

- 黑底反色，上下 `clamp(4rem,8vw,7rem)`。
- 左 1–6 列：h2“存的是行为，/ 不是截图。”36–56px。
- 右 7–12 列：两段 16px 说明 + “打开组合”按钮；说明强调“规格文本驱动、演示只是可见部分”。

### 3.6 页脚

- `MEARK BLOCKS` 52–96px 大字，占满 12 列。
- 下一行：主站 / 知识库 / 后台 / GitHub / 回到积木（14px）；右侧邮箱（16px，下划线）与“MEARK · 2026 · 共 20 块，持续加”（14px）。

### 3.7 已选条

- 选中 ≥1 且组合面板未开时，底部固定整条（不是浮胶囊），反色底，含“已选 N 块 / 清空 / 组合需求”。
- 安全区内边距 `env(safe-area-inset-bottom)`。

## 4. 积木抽屉

- 原生 `<dialog>`，右侧全高，宽 `min(42rem, 100vw)`（672px）；遮罩点击关闭；Esc 关闭；打开时锁 body 滚动并稳定滚动条。
- 头部：分类 · 场景（13px）、关闭按钮 44×44、标题 28–40px、别名 13px、摘要 15.6px 最大 52ch。
- 滚动区：
  1. **实时演示**：iframe 高 `clamp(20rem, 46vh, 30rem)`，`sandbox="allow-scripts allow-forms"`；图注“名称 · 实时演示”+“全屏打开”。
  2. **参数**：三列表格（参数 / 说明 / 默认），参数名显示为 `{{key}}`；无参数时显示“这块没有可调参数”；手感标签（科技感 / 高级 / 克制 / 活泼 / 极简 / 强烈 / 复古）。
  3. **无障碍与边界**：无障碍说明；“不要用在这些场景”列表。
  4. **实现规格**：标题 + “复制规格”按钮；`pre` 最大高 22rem 可滚；底部“更新于 YYYY-MM-DD”。
- 底部固定 CTA：“加入组合 / 已加入组合，点击移出”，`aria-pressed`。
- 复制规格：按钮在“实现规格”标题右侧；复制成功按钮短暂变“已复制”，同时在 dialog 底部显示 `.bl-toast[role=status]` “规格已复制”，1600ms 后一起复位；失败时 Toast 显示“复制失败，请手动选择”。Toast 在按钮外，不依赖按钮自身状态播报。
- 重复点击会 `clearTimeout` 旧计时器再起新的，避免多次复制后提前消失；卸载时清理。

## 5. 组合面板

- 原生 `<dialog>`，居中，宽 `min(56rem, calc(100vw - 2rem))`（896px），高 `min(92dvh, 52rem)`；遮罩点击关闭；Esc 关闭。
- 头部：标题“组合一份需求”（25–34px）+ “N 块积木，生成一份可以直接交给 AI 的完整说明。”；右侧“清空”与关闭。
- 主体两栏：左 21rem（336px）配置栏，右自适应输出栏。
- 左栏字段：
  - 页面名（可选）。
  - 技术栈：React / Vue 3 / 原生，三选一。
  - 样式方案：原生 CSS / CSS Modules / Tailwind；依赖：零依赖 / 允许依赖；输出：单文件 / 多文件组件。三者一行三等分。
  - 已选积木列表：名称、移除按钮；空时提示先去积木墙选。
- 右栏：生成的完整 prompt（等宽、可滚动），顶部“复制”按钮；复制成功按钮变“已复制”，并在底部显示 `.bl-toast[role=status]` “组合文本已复制”，1600ms 后复位。
- 技术栈 / 依赖 / 样式 / 输出 / 已选积木变化时，`outputKey` 递增，textarea 重新挂载并触发 `.bl-composer__text` 180ms 淡入；避免只改文字没有过渡。
- 生成文本骨架（顺序固定）：
  1. `【任务】实现一个包含 N 个效果的页面：<页面名>。`
  2. `【页面结构】` 按选择顺序编号列出积木名。
  3. `【效果清单】` 每块去掉 `prompt.md` 的一级标题后原样拼入。
  4. `【技术栈适配】` 拼接对应 stack 的适配层。
  5. `【全局约束】` 共用设计变量、减弱动效降级、依赖/样式/输出策略、375px 不横向滚动、不实现需求外功能。
- 复制优先 `navigator.clipboard`，失败回退 `execCommand`（兼容非 https 本地预览）。

## 6. 数据与接口

- 公开 API：`GET /api/blocks` → `{ blocks: [{ slug, name, summary, demoKey, tags, meta, prompt, updatedAt }] }`，按 `sort_order, slug` 升序，`cache-control: max-age=300, s-maxage=300`，CORS 只允许 `https://blocks.meark.cn`。
- 前端把 `meta` 缺省补成 `{}`；`demoKey` 为空时回退 `${slug}/demo.html`。
- 预览图按 `PREVIEW_ORDER` 固定映射 20 个 slug → `block-01`…`block-20`；未知 slug 回退 `block-01`。
- 搜索匹配：名称、别名、分类中文名、场景中文名、手感中文名、完整 prompt，全部转小写。
- 分类 / 场景顺序由 `CATEGORY_ORDER` / `SCENE_ORDER` 固定，未知项按字母落到末尾，避免筛选条抖动。

## 7. demo 约定

- 路径（历史）：`apps/design/public/effects/<slug>/demo.html`；共享样式 `public/effects/shared/base.css`；参数由 HTML 内 `:root` 变量或控件值驱动。v0.6.3 已删除。
- 每个 demo 是独立单文件，不参与 Vite 构建、不 import 站点 JS；iframe 加载。
- 默认遵循 `prefers-reduced-motion`；加 `?motion=1` 时强制完整动效（`motion-force` 类 + 重写 `matchMedia`）。
- 颜色用 `light-dark()` / `var(--mk-*)`，必须两套主题都成立；旧 V-10 曾校验画布与 `--mk-accent-2`（均已随 v0.6.3 退役）。
- 不引外部 CDN、字体、图标库；零依赖。
- 演示里的交互要能用键盘完成；装饰性内容对辅助技术隐藏。

## 8. 视觉规格

| 项 | 值 |
|---|---|
| 容器 | 最大 1200px，左右 `clamp(20px,4vw,48px)` |
| 页头 | 56px；品牌 / 导航 14px；组合按钮 40px |
| Hero 标题 | 40–88px，行高 0.98，字距 -0.04em |
| Hero 演示台 | 强调色底，内边距 12px；iframe 16:10 |
| 区块标题 | 32–48px；说明区标题 36–56px |
| 积木网格 | 桌面 3 列；1024 两列；640 单列 |
| 预览比例 | 16:10 |
| 积木标题 | 20–24px；元信息 14px |
| 抽屉 | 672px 宽，全高；标题 28–40px；演示高 20–30rem |
| 组合面板 | 896×≤832px；左栏 336px；标题 25–34px |
| 页脚大字 | 52–96px |
| 材质 | 黑 hero + 强调色台面 + 无边框截图；无圆角卡片、无阴影 |
| 主题 | 跟随系统；两套都需过对比度 |
| 交互时长 | 过滤 180ms（状态 200ms）；骨架 1.4s；复制 Toast 1600ms；输出淡入 180ms |

## 9. 无障碍与交互

- 所有 tile 操作都有 `aria-label`（打开 / 加入 / 移出）；选中态用 `aria-pressed`，不只靠颜色。
- 抽屉与组合面板用原生 `dialog.showModal()`，焦点进入第一个可操作项；关闭后回到触发按钮（浏览器默认行为）。
- 关闭按钮 44×44；Esc、遮罩点击都能关。
- 页头前有 `.mk-skip` “跳到主内容”，`main#main` 为落点；三站一致。
- 所有 tile 操作、筛选、复制、抽屉与组合按钮有 `:active`；键盘 `:focus-visible` 走共享 2px 强调环。
- 减弱动效：取消快门、tile 淡入、图片缩放、过滤淡入、Toast 入场、输出淡入；demo 内也遵循。
- 375px 下无横向滚动；工具栏换行、网格单列。

## 10. 已知偏差

1. **Hero 字号**：实际 40–88px；合同 `heroScale: "compact"` 上限 60px。当前按 88px 上线，属于合同与实现漂移。
2. **网格列数**：合同 `gridColumns: 4`，实际 CSS 桌面 3 列（`repeat(3, minmax(0,1fr))`）。
3. **说明区“按空格加入组合”**：旧文案，代码没有空格快捷键；已改为“点『加入』”。
4. **预览是静态图**：不是实时 iframe；实时演示只在抽屉与 hero。预览图更新需要重新生成 20 张 JPG。
5. **demoKey 可配置但后台不暴露**：规格与 demo 随代码发布，后台只能改上下架。
6. **参数调节仍在 demo iframe 内**：阶段 4 brief 的“演示台参数即时反馈”由每个 demo 自己的控件承担；站点侧没有统一参数面板，避免与 demo 内部状态重复。要统一面板需给 20 个 demo 定义参数协议与 postMessage 接口，属于新契约。
7. **Toast 固定覆盖内容**：`.bl-toast` 固定在视口底部 80px，抽屉 / 组合面板打开时会短暂压住最后一行内容；这是瞬时反馈，1600ms 后消失，不阻塞操作。

## 11. 复刻验收

- [ ] 桌面 3 列、1024 两列、390 单列，16:10 预览不变形
- [ ] Hero 左右 6/6 分栏，演示台强调色底 + 16:10 iframe
- [ ] 分类 7 项、场景 7 项，计数随另一维筛选变化，0 项禁用
- [ ] 搜索能命中名称、别名、分类、场景、手感、规格正文
- [ ] 抽屉 672px，演示、参数、无障碍、规格四段齐全，CTA 可加入 / 移出
- [ ] 组合面板 896px，左 336px，生成的 prompt 五段顺序正确
- [ ] 复制成功提示 1.6 秒；非 https 本地也能复制
- [x] 20 个 demo 曾在 `/effects/<slug>/demo.html` 可直接打开；v0.6.3 已删除并 301 到 `/components`
- [ ] 页脚跨站入口 5 项，页头只有 3 项
- [ ] 减弱动效下无快门、无淡入、无缩放


## 12. 阶段 4 交互收口（2026-12-01）

阶段 4 只补交互、反馈与可达性，不改 `/api/blocks` 返回结构，不新增依赖。

### 12.1 实现清单

- 搜索 / 分类 / 场景变化加 `.bl-grid--filtering` 180ms 淡入；state 保持 200ms。
- 空态 / 错误态加 `SearchX` 图标、说明与动作；空态“清除筛选”恢复全部。
- 卡片图增加骨架层与 `onLoad` 状态；20 张预览图 lazy，加载后 `.bl-tile__image--loaded`。
- `BlockDrawer` 与 `ComposerPanel` 的复制反馈从按钮内部移到独立 `.bl-toast[role=status]`；按钮保留“已复制”短状态；计时器统一 `clearTimeout` + 卸载清理。
- 组合输出在技术栈 / 依赖 / 样式 / 输出 / 积木变化时用 `outputKey` 重挂载，`.bl-composer__text` 180ms 淡入。
- 补 `:active`、reduced-motion、页头 `.mk-skip` 与 `main#main`。

### 12.2 验证

- `yarn typecheck:all`：0 error。
- `yarn build:design`：通过。
- `yarn design:check`：30 项 0 红；blocks V-03 字面量 3 处均在基线、V-04 越档 0、V-10 20 个 demo 双主题通过。
- `yarn design:check:seo`：34 项 0 红；blocks V-06 9 字段齐，SPA h1 待运行时复核。
- `yarn visual:check`：线上 blocks 4 张基线变化 0.00%；只证明线上未漂移，不代表本地新界面。
- Playwright 1440 / 390：20 张卡片、20 张图 loaded；搜索“Toast”命中 1 块；空态可见、`SearchX` 图标存在、0 张卡片；点“清除筛选”后空态隐藏、20 张恢复、搜索词清空；抽屉复制 Toast“规格已复制”，模拟剪贴板拒绝时 Toast“复制失败，请手动选择”；组合面板 2 块输出 3566 字，复制 Toast“组合文本已复制”；首次 Tab 落在“跳到主内容”；390 无横向滚动；console error 0。

### 12.3 截图

- `09-blocks-empty-1440-dark.png`：空态与清除。
- `10-blocks-drawer-copy-1440-dark.png`：抽屉复制 Toast。
- `11-blocks-composer-1440-dark.png`：组合面板输出与复制 Toast。
- `12-blocks-390-dark.png`：390 积木墙。
