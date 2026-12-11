# MeArk Design v1 验收标准（个人设计语言站）

> 状态：规范 · 最后核对 2026-12-06
> 适用：`apps/design` 的 v1 重构。旧版 20 块积木目录见 [blocks](blocks.md)，v1 不按旧版实现。
> **v0.2 状态**：v1 的 20 条功能验收仍是基线；线上迁移已由 [design-v0.2-scope](design-v0.2-scope.md) 完成，本文中“不部署 / 不替换 blocks”只描述 v0.1 阶段。
>
> **v0.3 状态**：Components 已由占位页升级为 8 个基础组件与一套详情页模板，本文第 3 节的路由表与第 4 节“Components / Motion 占位”只描述 v1 阶段；当前范围见 [design-v0.3-scope](design-v0.3-scope.md)。
> **v0.6.1 状态**：Components 已扩到 16 个，非首页路由改为按需加载；本文第 2 节路由表与“Components / Motion 占位”只描述 v1 阶段。当前组件范围见 [design-v0.6-components](design-v0.6-components.md)，拆包边界见 [design-v0.6.1-code-splitting](design-v0.6.1-code-splitting.md)。
> **v0.6.2 状态**：旧版源码已删除，页面结构、路由协议与视觉不变；删码记录见 [design-v0.6.2-safe-deletion](design-v0.6.2-safe-deletion.md)。
> **v0.6.3 状态**：旧特效 demo 与预览图已退役，`/effects/*` 与 `/images/preview/*` 301 到 `/components`；记录见 [design-v0.6.3-legacy-assets](design-v0.6.3-legacy-assets.md)。
> 关联：[design-rules](design-rules.md)、[design-system](design-system.md)、[ui-spec](ui-spec.md)。

## 0. 一句话

MeArk Design v1 是个人设计语言站的第一版：只上线 Colors / Icons，Components / Motion 占位。v0.1 阶段只在本地或预览环境验收，不改旧版积木代码，不发 npm 包；线上部署与旧域名迁移在 v0.2 单独完成，见 [design-v0.2-implementation](design-v0.2-implementation.md)。

## 1. 目标与非目标

### 1.1 目标

- 把 `apps/design` 从“20 块动效目录”重构为个人设计语言站，集中组件库、动效库、icon 库、colors 库。
- 首版只把 Colors / Icons 做成可用产品；Components / Motion 先占位，标“即将上线”。
- 站点自身 UI 必须使用本库的 token 与 icon，不能出现“文档一套、站点另一套”。

### 1.2 非目标

- v0.1 阶段不替换线上 `blocks.meark.cn`，不改旧版积木代码，不部署；v0.2 的迁移不在本文重复验收。
- 不迁移旧 20 个 effects。
- 不做全局搜索、登录/后台、npm 包。
- 不做 Components / Motion 的组件实现、动效迁移、教程库。
- 不做 AI 生成、云分享、CSS 导入。

## 2. 路由与信息架构

| 路由 | 内容 | v1 状态 |
|---|---|---|
| `/` | 首页，四类库入口 | 可用 |
| `/colors` | Colors 目录，只读 | 可用 |
| `/colors/editor` | Colors 工作台 | 可用 |
| `/icons` | Icons 列表 | 可用 |
| `/tokens` | 字号、间距、色彩 token 表 | 可用 |
| `/components` | 组件库占位 | 占位 |
| `/motion` | 动效库占位 | 占位 |

- 主导航全部显示：总览 / Colors / Icons / Components / Motion / Tokens；不使用全局侧栏，工作台左侧 token 面板只作为任务面板。
- Components / Motion 只显示“即将上线”，不放假卡片、假数量、假示例。
- 无全局搜索；Colors / Icons 只保留模块内搜索与筛选。

## 3. Colors

### 3.1 两层结构

- `/colors` 是只读目录：按语义色、原始色阶、描边/透明层、自定义 token 四组展示。
- `/colors/editor` 是工作台：左 token 分组、中预览画布、右代码/对比度。
- 两层共用同一份 token 数据；目录不得出现第二套 token 定义。

目录每一项至少显示：

- token 名
- 暗色值
- 亮色推导值
- 用途/角色

目录只读，不提供编辑控件；需要编辑时跳到 `/colors/editor`，并保持当前激活预设。

### 3.2 工作台布局

- 三栏：左侧 token 分组，中间预览画布，右侧代码与对比度。
- 1280px 及以上三栏并排；低于 1280 折叠为 tabs 或 drawer，不能出现横向滚动。
- 只编辑暗色；亮色显示为“自动推导、只读”。
- 编辑只影响预览画布，不影响站点自身外壳。

### 3.3 Token 分组

- 语义色：Brand、Surface、Text、Status、Inverse。
- 原始色阶：按亮度递进的实色阶与 alpha 阶；级数与命名在实现前登记到 `/tokens`。
- 描边/透明层：描边、透明层、hover/selected 等。
- 自定义 token：用户新增，必须选分组。

语义色组内按用途排序；工作台用「全部 / 语义 / 色阶 / 透明层 / 自定义」筛选控制长列表，列表自身滚动。

### 3.4 亮色推导

- 语义色：保留暗色的 H / C / alpha，只翻转 L；L 夹取 0.08–0.97；自动调整亮色 L，直到对比度通过。
- 原始色阶与 alpha：v1 固定沿用暗色定义，不翻转 L，避免色阶方向反转；它们不出现在 37 组对比度检查里。
- 语义色暗色与亮色都检查；任一失败都阻止保存/导出。
- 目录页的「复制 CSS」与工作台的保存/代码复制/下载/四类导出使用同一个 `allPass` 门禁。

### 3.5 对比度

- 暗色、亮色各检查一遍。
- 前景至少包括：`text`、`text-2`、`text-3`、`accent`、`success`、`warning`、`danger`。
- 背景至少包括：`bg`、`bg-sunken`、`surface`、`surface-2`、`surface-3`。
- 另加：`inverse-ink`、`inverse-muted` 对 `inverse-bg`。
- 统一按 4.5:1 判定；至少覆盖 7 个前景 × 5 个背景 + 2 组 inverse，共 37 组/模式；语义色自定义 token 暂不进入这 37 组。
- 对比度按 WCAG 2.x 相对亮度公式计算；OKLCH 先转换到 sRGB 再算。
- 检查器提供 Issues 过滤、Aa 预览、通过/失败状态与两位小数比值。
- 失败时保存、导出均不可用；修复后恢复。

### 3.6 自定义 token

- 自定义 token 在目录里单独成组；命名时再选择它归属的 semantic / scale / alpha 子组。
- 命名固定为：`--mk-custom-{semantic|scale|alpha}-{kebab-name}`。
- `{semantic|scale|alpha}` 必须选一个，不能留空。
- `{kebab-name}` 使用 kebab-case，全局唯一。
- 自定义 token 不能覆盖内置 token；重名直接报错。
- 自定义 semantic token 做亮色镜像推导；自定义 scale / alpha 固定沿用暗色值。

### 3.7 预设

- 支持新建、重命名、复制、删除、重置、导入 JSON、导出 JSON。
- 数据存浏览器 `localStorage`；刷新后自动恢复上次激活预设。
- 切换预设时，如果当前有未保存修改，必须弹出确认；取消则保留当前编辑。
- 重置到当前预设后，编辑状态回到预设初始值。

### 3.8 Undo / Redo

- 仅作用于 `/colors/editor` 的编辑状态，不影响站点外壳。
- 历史上限 30 步；500ms 内连续修改合并为一步。
- 撤销 5 次可回到 5 步前；redo 可重放。
- 重置预设时清空历史。
- 切换预设时按 3.7 的未保存确认处理。

### 3.9 导出

- 导出 CSS 变量、Tailwind v4 `@theme`、JSON。
- CSS 同时包含暗色与自动推导亮色；两套键名一致。
- JSON 按 `cssVars.dark/light` 的形状组织，便于未来被 shadcn registry 消费。
- 导出内容必须与 editor 当前状态一致；对比度失败时导出不可用。

## 4. Icons

### 4.1 来源与规范

- 全部为自定义 SVG；v1 站点 UI 不引入 Lucide、第三方图标库、emoji。旧版 legacy 代码与 `lucide-react` 依赖已在 v0.6.2 移除。
- 站点自身 UI 图标也必须来自该库。
- 24×24 viewBox；仅线性；1.5px 描边；圆头端点；圆角连接；无填充；`currentColor`。
- 不引用外部图片、字体或 CDN。

### 4.2 元数据

每个图标必须有：

- 唯一 kebab-case slug
- 显示名称
- 分类
- 标签
- 说明

列表按分类/标签筛选，支持模块内搜索；重复 slug 构建失败。

### 4.3 列表

- 网格展示图标；显示分类、标签与数量。
- 支持分类/标签筛选与模块内搜索。
- 不做全局搜索。

### 4.4 详情 Drawer

- 点击图标卡打开右侧 drawer；网格滚动位置不变。
- Esc 关闭；焦点回到原卡片。
- 支持 16 / 20 / 24 / 32 四种尺寸。
- 支持颜色与 `currentColor`。
- 提供 SVG / React 两个代码 tab。
- 支持复制 SVG、复制 React、下载 SVG。
- React 产物为 React 19 + TypeScript 严格模式，无 `any`；组件 props 继承 `SVGProps<SVGSVGElement>`。

### 4.5 数量

- 首版不设图标数量下限。
- 站点实际出现的每个 UI 图标都必须已入库且符合规范。

## 5. Tokens 与站点外壳

- 字号不设档数上限，但必须全部 token 化；`/tokens` 列出名称、值、用途。
- 站点自身沿用 MeArk 现有色彩令牌与 4px 间距。
- 只保留一个品牌强调色；`success` / `warning` / `danger` 状态色保留。
- 无装饰渐变、无 emoji、无卡片套卡片/阴影、无假数字。
- 站点 UI 使用本库 token/icon，不能出现第二套设计语言。

## 6. 代码输出与 starter

四种输出全做：

1. 单文件片段
2. 多文件 zip
3. 设计系统 starter
4. tokens/config only

starter 要求：

- React 19 + Vite + TypeScript。
- 包含首页、Colors 目录、Icons 列表/详情、`/tokens`、Components/Motion 占位、主题切换。
- 不含搜索、工作台编辑/预设逻辑。
- `package.json` 标明 yarn。
- `yarn install`、`yarn dev`、`yarn build` 通过（2026-12-06 已在临时目录实测）。
- TypeScript 严格模式，无 `any`。

## 7. Manifest 与生成文档 CI

### 7.1 Manifest

Colors / Icons 每个条目都必须有统一 manifest：

```json
{
  "type": "color",
  "name": "kebab-case-slug",
  "title": "显示名称",
  "description": "说明",
  "categories": ["分类"],
  "tags": ["标签"],
  "files": ["文件路径"],
  "docs": "文档路径",
  "meta": {}
}
```

- `type` 只能是 `color`、`icon`、`component`、`motion`。
- `name` 在同类型内唯一，kebab-case。
- 缺字段、同类型重复 `name`，构建失败。
- `meta` 最小集合：color 为 `tokenName/group/role`；icon 为 `viewBox/strokeWidth/reactExportName`。
- v1 只要求 Colors / Icons 全量覆盖；Components / Motion 可以为空，但 schema 先定义。

### 7.2 生成文档与 CI

- `/tokens` 表、Colors 目录、图标目录、manifest 索引全部从源数据生成。
- 生成命令写入 `package.json` scripts：`design:content` / `design:content:check`；`apps/design` 的 `build` 先跑 `--check`，源数据非法或生成文件过期直接失败。
- CI 执行 `node scripts/design-content.mjs`，再跑 `git diff --exit-code` 与 `git status --porcelain`；生成结果与提交不一致（含未跟踪文件）就失败。
- 不允许手写第二份 token 表、图标目录或 manifest 索引。

## 8. 验收清单

| # | 验收项 | 通过标准 |
|---|---|---|
| 1 | 范围 | v0.1 只在本地/预览验收；线上迁移见 v0.2；不改旧版积木代码。 |
| 2 | 路由与导航 | `/`、`/colors`、`/colors/editor`、`/icons`、`/tokens`、`/components`、`/motion` 可访问；桌面为顶部主导航（总览 / Colors / Icons / Components / Motion / Tokens），移动端为全屏抽屉；Components/Motion 显示“即将上线”。 |
| 3 | 非目标 | 无全局搜索、登录/后台、npm 包；旧 20 个 effects 不迁移；只保留模块内筛选。 |
| 4 | Colors 目录 | `/colors` 按语义色、原始色阶、描边/透明层、自定义 token 四组；可折叠、可搜索/筛选；每项显示 token 名、暗色值、亮色推导值、用途；只读；与 editor 共用同一份数据。 |
| 5 | Colors 工作台 | `/colors/editor` 三栏；1280px 及以上并排，低于 1280 折叠为 tabs/drawer，无横向滚动；只编辑暗色，亮色只读；编辑只影响预览画布，不影响站点外壳。 |
| 6 | 亮色推导 | 语义色保留 H/C/alpha、L 夹取 0.08–0.97 并自动调到通过；原始色阶/alpha v1 固定不翻转；语义色暗/亮任一失败阻止保存、复制 CSS 与导出。 |
| 7 | 对比度 | 暗/亮都检查；前景 `text/text-2/text-3/accent/success/warning/danger` × 背景 `bg/bg-sunken/surface/surface-2/surface-3`；另加 `inverse-ink/inverse-muted` 对 `inverse-bg`；统一按 WCAG 2.x 4.5:1；有 Issues 过滤和 Aa 预览。 |
| 8 | 自定义 token | 命名 `--mk-custom-{分组}-{kebab-name}`，分组只能是 semantic / scale / alpha；必须选分组；不能覆盖内置 token。 |
| 9 | 预设 | 支持新建/重命名/复制/删除/重置/导入导出 JSON/自动恢复上次激活；存 `localStorage`；切换预设时未保存修改需确认。 |
| 10 | Undo/Redo | 仅作用于 editor 编辑状态；上限 30 步；500ms 内连续修改合并为一步；撤销 5 次可回到 5 步前；redo 可重放；重置预设清空历史；不影响站点外壳。 |
| 11 | 导出 | CSS 变量、Tailwind v4 `@theme`、JSON；CSS 同时含暗色和自动推导亮色；JSON 按 `cssVars.dark/light` 形状；导出内容与 editor 当前状态一致；目录复制 CSS 与工作台导出共用对比度门禁。 |
| 12 | Icons 来源 | 全部自定义 SVG；不引入 Lucide/第三方图标/emoji；站点自身 UI 图标也必须来自该库。 |
| 13 | Icon 规范 | 24×24 viewBox、仅线性、1.5px 描边、圆头端点、圆角连接、无填充、`currentColor`、不引用外部图片/字体。 |
| 14 | Icon 元数据 | 唯一 kebab-case slug、显示名称、分类、标签、说明；列表按分类/标签筛选；模块内搜索；重复 slug 构建失败。 |
| 15 | Icon Drawer | 点击卡片打开右侧 drawer，网格滚动位置不变；Esc 关闭，焦点回原卡片；支持 16/20/24/32、颜色/currentColor、SVG/React tabs、复制 SVG、复制 React、下载 SVG；React 产物 React 19 + TS 严格模式，无 `any`。 |
| 16 | Icon 数量 | 首版不设下限；站点实际出现的每个 UI 图标都必须已入库且合规。 |
| 17 | Tokens | 字号不设档数上限，但全部 token 化；`/tokens` 列出名称、值、用途。 |
| 18 | 站点外壳 | 沿用 MeArk 现有色彩令牌与 4px 间距；只保留一个品牌强调色；success/warning/danger 保留；无装饰渐变、无 emoji、无卡片套卡片/阴影、无假数字；UI 使用本库 token/icon。 |
| 19 | 代码输出 | 四种全做：单文件片段、多文件 zip、设计系统 starter、tokens/config only；starter 为 React 19 + Vite + TS，含首页、Colors 目录、Icons 列表/详情、`/tokens`、Components/Motion 占位、主题切换；不含搜索、工作台编辑/预设逻辑；`package.json` 标明 yarn；`yarn install`、`yarn dev`、`yarn build` 通过；TS 严格模式，无 `any`。 |
| 20 | Manifest + CI | Colors/Icons 每个条目有统一 manifest；`type` 为 `color/icon/component/motion`；`name` 唯一 kebab-case；缺字段/同类型重复 name 构建失败；v1 只要求 Colors/Icons 全量覆盖；`/tokens`、Colors 目录、图标目录、manifest 索引从源数据生成；CI 跑生成 + `git diff --exit-code`，不一致失败。 |

## 9. 关键验收动作

1. Colors：连续改 5 次（每次间隔 >500ms）→ 撤销 5 次回到初始；500ms 内连续改 5 次合并为 1 步；redo 能重放；切换预设时出现未保存确认。
2. 对比度：故意制造一个失败 pair → 保存、导出预设、代码复制/下载、四类导出、目录复制 CSS 全部不可用；修好后恢复可用。
3. Icons：打开 drawer → Esc 关闭 → 焦点回原卡片；复制 SVG、复制 React、下载 SVG 都能用。
4. CI：重复 slug、缺字段、改了源数据但没重新生成文档，三种情况都必须构建失败。
5. Starter：`yarn install && yarn dev && yarn build` 全部通过。

## 10. 文档与脚本缺口

- 本文是 v1 的验收源；旧版 `docs/blocks.md` 只作为 legacy 参考；本地应用目录为 `apps/design`。
- 实现细节、文件树、数据流与复刻步骤见 [design-v1-implementation](design-v1-implementation.md)。
- 旧版积木的源码与设计规则基线已在 v0.6.2 删除；`scripts/design-rules-check.mjs` 对 `apps/design` 只扫描 `src/v1`。
- `AGENTS.md`、[design-rules](design-rules.md)、[design-system](design-system.md)、[development](development.md)、[ui-spec](ui-spec.md) 已补设计语言站例外。
- `scripts/design-rules-check.mjs` 与 `docs/design-rules-baseline.json` 已按 `design` 口径更新：R-01 字号不设上限但必须 token 化，R-05 使用自有 SVG 图标库。
- 旧版积木的 20 个 effects、旧预览图与 Lucide 图标不在 v1 迁移范围；effects 与预览图已在 v0.6.3 删除。
