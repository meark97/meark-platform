# MeArk 前端设计规则

本文件是 `meark-platform` 的设计硬约束。与 `docs/design-system.md`、`docs/ui-spec.md` 冲突时，以本文件为准。

适用范围：`apps/admin`、`apps/web`、`apps/wiki`、`apps/design`、`apps/lab`、`apps/api` 的站点自身 UI。

不适用范围：`apps/design/public/effects/**` 的 demo 画布（演示内容，单独治理）；品牌 Logo / 图形标识（不是图标，也不参与正文字号统计）。

## 7 条规则

1. **避免不必要的辅助标签和说明。** 布局、层级、空状态本身能说明的，不再加一行字解释；功能性提示（slug 规则、错误原因、操作后果）保留。
2. **不用装饰性渐变，只保留一个品牌色。** 品牌色为 `--mk-accent`；`success` / `warning` / `danger` 只用于状态语义，不做装饰。`--mk-accent-2` / `--mk-glow*` 已随旧版 blocks demo 退役，不要再引入；站点 UI 只使用 `--mk-accent`。骨架屏 shimmer 属于加载状态，保留；不得用于静态装饰。
3. **不用 emoji 当图标。** 除 `apps/design` 设计语言站使用自有 SVG 图标库外，其余站点统一 Lucide 线性图标（React 用 `lucide-react`，Astro 用 `@lucide/astro`）。品牌标志可以自绘 SVG，不算图标。blocks 自有图标库的规范见 `docs/design-v1-acceptance.md`。
4. **内容站每个站点最多 4 种字号。** 按站点 `apps/<site>/src` 的 `font-size` 去重计；`packages/design` 共享组件的字号单独治理，不重复计入各站。例外：`apps/design` 作为设计语言站，字号不设上限，但必须全部 token 化并在 `/tokens` 登记。间距用 4px 网格；1px 只用于描边 / 发丝线，不作为布局间距。
5. **不要卡片套卡片。** 分组靠留白；阴影只给菜单、popover、dialog、toast、drawer 等浮层，卡片本身不加阴影。
6. **没有真实数据就留空。** 加载 / 错误用 `—` 或骨架，不写死数字；demo 的示意数据必须标注“示例数据”；不编造用户评价。
7. **风格学 Linear 的气质。** 暗色、低对比、克制、密度、单一强调色；不照搬 Linear 的色值、圆角、组件和具体布局。

## 执行

- 卡点：`yarn design:rules`；CI 在 `.github/workflows/ci.yml` 执行同一命令。
- 存量债务：`docs/design-rules-baseline.json`，只减不增；修复后用 `yarn design:rules:update` 收紧。
- design 旧版冻结，等 v1 重构时按 `docs/design-v1-acceptance.md` 执行；其余站点按“文案 → 字号 / 间距 → 图标”的顺序推进。
- 详细口径、检查范围和迁移方法见 `docs/design-rules.md`。
