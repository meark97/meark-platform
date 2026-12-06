# 设计规则执行手册

> 规则原文与优先级见仓库根 `AGENTS.md`。本文只写口径、检查方式和迁移顺序。

## 1. 检查范围

| 范围 | 计入 | 不计入 |
|---|---|---|
| 站点 UI | `apps/<site>/src/**` 的 `.css` / `.astro` / `.tsx` / `.ts`；design 只扫描 `apps/design/src/v1/**` | `apps/design/public/effects/**` 的 demo 画布；design 旧版 `src/App.tsx`、`src/styles.css` 等 legacy 文件 |
| 字号 | 站点自身 `font-size` 声明去重 | `packages/design` 共享组件（单独统计） |
| 间距 | `margin` / `padding` / `gap` 的 px / rem 值（含 `inline` / `block` 逻辑属性） | 描边、发丝线、定位偏移、±1px 发丝线补偿 |
| 品牌色 | 站点 UI 对 `--mk-accent-2` / `--mk-glow*` 的引用 | 品牌 Logo、blocks demo 画布 |
| 图标 | 依赖里的图标库、内联 SVG 数量（`apps/design` 自有图标库例外） | 品牌标志 |

`apps/design` 旧版当前冻结；v1 扫描根目录改为 `src/v1`，旧版文件与旧基线不再参与 v1 判定。v1 按 [design-v1-acceptance](design-v1-acceptance.md) 执行，字号与图标例外见 §2.3 / §2.4。

## 2. 7 条口径

### 2.1 辅助说明

保留：slug 规则、字段含义、错误原因、操作后果、空状态出口。

删除：同一件事的第二次解释、内部实现来源、占位状态的多层复述、页面标题下再写一遍标题。

### 2.2 品牌色与渐变

- 品牌色只有 `--mk-accent`。
- `success` / `warning` / `danger` 只出现在状态语义位置。
- `--mk-accent-2` 是旧版 blocks demo 画布的专用色，站点 UI 不得引用。
- 装饰性渐变禁用；骨架屏 shimmer 是加载状态，保留。
- `--mk-glow` / `--mk-glow-warm` 目前无站点使用，视为遗留令牌；新代码不得引用。

### 2.3 图标

- 统一 Lucide；React 用 `lucide-react`，Astro 用 `@lucide/astro`。
- 例外：`apps/design` 设计语言站使用自有 SVG 图标库；站点自身 UI 图标必须来自该库，不得混用 Lucide。图标规范见 [design-v1-acceptance](design-v1-acceptance.md)。
- 品牌标志可以自绘 SVG。
- 不引入第二套图标库；不用 emoji、字符箭头代替图标。

### 2.4 字号与间距

- 内容站每个站点最多 4 种字号。推荐角色：辅助 / 正文 / 小标题 / 展示。
- 例外：`apps/design` 作为设计语言站，字号不设上限，但必须全部 token 化并在 `/tokens` 登记；共享组件 `packages/design` 仍按 4 档治理。
- 展示字可以用一个 `clamp()` 承担，不再为桌面和移动各写一个字号。
- 间距用 4px 网格；1px 只用于描边 / 发丝线。
- 共享组件 `packages/design` 已压到 4 档（12 / 15 / 16 / 24）；站点仍需用 Playwright 统计 computed `font-size`，避免 Tailwind class 或共享组件把实际字号推过 4 档。

### 2.5 卡片与阴影

- 卡片不套卡片。
- 卡片本身无阴影；阴影只给菜单、popover、dialog、toast、drawer 等浮层。
- 悬浮按钮如果浮在媒体上，允许使用 `--mk-shadow-1`，但不得扩散到普通卡片。

### 2.6 真实数据

- 加载 / 错误用 `—` 或骨架，不写死数字。
- demo 的示意数据必须标注“示例数据”。
- 不编造用户评价、客户名、转化率。

### 2.7 Linear 气质

学：暗色底、低对比描边、单一强调色、克制留白、信息密度。

不学：紫蓝色值、8px 圆角、Linear 的具体组件和营销页布局。

## 3. 卡点

```bash
yarn design:rules          # 规则检查
yarn design:rules:update   # 修复后收紧基线
yarn design:check          # 现有设计系统检查
yarn design:check:seo      # 线上 SEO 检查
```

CI 在 `.github/workflows/ci.yml` 的 `Design gate` 之后执行 `node scripts/design-rules-check.mjs`。

脚本覆盖可机检部分：字号、间距、渐变、emoji、图标库、数字兜底、品牌色引用。**规则 1（辅助说明）、规则 5（卡片嵌套 / 阴影）、规则 7（Linear 气质）仍靠 code review**，脚本不假装能判断语义。

R-01 只解析 CSS `font-size` 与 `var(--mk-text-*)`，不解析 Tailwind `text-sm` 这类 class；上线前仍需用 Playwright 统计页面 computed `font-size`，确认实际只有 4 档。

R-01 / R-05 已按 design v1 口径落地：R-01 对 design 不设字号档数上限，但每个 `font-size` 必须含 CSS token（`var(--…)`，且去掉变量后不得残留 px/rem 字面量）；R-01 只统计 `src/v1/**/*.css`，导出模板里的 CSS 字符串由 V-03 检查字面量，不计入站点字号档数；R-05 对 design 直接判定自有 SVG 图标库，不把 legacy 依赖里的 `lucide-react` 当 v1 使用。

基线文件 `docs/design-rules-baseline.json` 按“站点 + 规则 + 签名”记录存量债务。新增违规会红；修复后运行 `design:rules:update` 收紧。不要手工删除基线项来“变绿”。旧版积木条目仅作历史保留，`scanRoot` 已切到 `src/v1`，不会命中。

## 4. 当前迁移状态

规则接入不等于存量清零。下表是 2026-12-06 的真实状态：`红 0` 表示没有新增违规，黄项是已冻结的存量债。

| 站点 | 自身字号 | 非 4px 间距 | 状态 |
|---|---:|---:|---|
| admin | 4 | 0 | 本轮清零，全部通过 |
| web | 4 | 0 | 本轮清零，全部通过 |
| wiki | 4 | 0 | 本轮清零，全部通过 |
| design | 19（全部 token 化） | 0 | v1 通过；旧版 22 / 41 基线保留但不再扫描 |
| lab | 4 | 0 | 本轮清理 |
| api | 4 | 0 | 本轮清理 |

共享组件 `packages/design` 已压到 4 种字号（12 / 15 / 16 / 24），R-01 通过；仍单独统计，不并入上表。

2026-12-06 的 Playwright computed 审计（排除 Astro dev toolbar）：

| 站点 | 桌面实际字号 | 移动实际字号 |
|---|---|---|
| admin | 12 / 14 / 18 / 24 | 12 / 14 / 18 / 24 |
| web | 12 / 16 / 24 / 84.8 | 12 / 16 / 24 / 30 |
| wiki | 12 / 16 / 24 / 48 | 12 / 16 / 24 / 48 |
| lab | 13 / 18 / 28 / 128 | 13 / 18 / 28 / 48 |
| api | 12 / 14 / 16 / 112 | 12 / 14 / 16 / 44 |
| design | v1 字号全部 token 化，档数不设上限；实际值见 `/tokens` | 同桌面，按 token 响应式 clamp |

web / lab / api 的最后一档是同一个 `clamp()` 在不同视口的计算值，不是两档。

## 5. 推荐迁移顺序

1. **文案**：先删重复说明，不动布局。
2. **间距**：把非 4px 值收敛到最近网格；1px 发丝线保留。
3. **字号**：每站先定 4 个角色，再逐条替换；替换后用 `yarn visual:check` 对比桌面和移动截图。
4. **图标**：web / wiki 已引入 `@lucide/astro`，替换内联搜索 / 信息图标；品牌标志保留。后续新增图标只从 Lucide 取；例外：`apps/design` v1 使用自有 SVG 图标库，不混用 Lucide。
5. **共享组件**：把 `packages/design` 压到 4 档后，再把共享字号并入站点运行时检查。
6. **design**：旧版冻结；v1 按 [design-v1-acceptance](design-v1-acceptance.md) 执行，不再按 4 档字号做局部修补。

## 6. 验收

- `yarn design:rules` 无新增红项。
- `yarn design:check` 无红项。
- `yarn typecheck:all` 通过。
- 改动站点 `yarn build:<site>` 通过。
- design v1 按 [design-v1-acceptance](design-v1-acceptance.md) 的 20 条验收执行。
- 视觉改动跑 `yarn visual:check`；基线变化必须人工确认。
