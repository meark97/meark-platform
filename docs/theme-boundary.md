# 主题边界：共享层 / 特色层（验收基准）

> 版本 v1 · 生效 2026-11-22 · 裁决人：设计系统负责人
> 适用：`meark.cn`、`wiki.meark.cn`、`design.meark.cn`、`admin.meark.cn`（同域名下全部站点）；`blocks.meark.cn` 只做 301，不再作为设计站。
>
> **线上命名口径（2026-12-06 起）**：设计语言站是 `apps/design` / Worker `meark-design` / 域名 `design.meark.cn` / D1 `site='design'`。后文出现 `blocks` 的段落是旧站历史或迁移回溯，不代表当前线上站点；当前合同以 `apps/design/site.contract.json` 为准。
> 上游：`docs/ui-spec.md`（执行细则）、`docs/design-system.md`（现状描述）、`packages/design/src/tokens.css`
> 本文档只定义边界，不定义新值。任何值都必须能在 `tokens.css` 或本文档的封闭集合里找到出处。

> **2026-11-30 核对说明（先读）**
> - **2026-12-06 追加**：7 条前端设计硬约束见仓库根 `AGENTS.md`；与本文档冲突时以 `AGENTS.md` 为准。执行口径与基线见 `docs/design-rules.md`。
> - `apps/design` v1 重构为个人设计语言站，不套用四份旧合同的字号 / 图标口径；范围与例外见 [design-v1-acceptance](design-v1-acceptance.md)。
> - 本文档是**规范**；`ui-spec` 里的角色 token 层尚未落地，代码仍直接用原子 token。S-01 的“全部角色 token”应按“全部原子 token + 未来角色层”理解。
> - 四份合同的**实际值**以 §3.1 的差异表为准；该表是 v1 旧快照，当前设计站合同已改为 design（contentAccent 为 null、6 个页头导航项、SPA）。
> - S-09 材质只部分落地：blocks 抽屉有 2px 玻璃模糊；web 未使用 glow，wiki 未加网点，admin 登录卡无点阵。材质表是方案，不是现状。
> - S-06 性能预算已于 2026-11-30 写入四份合同（`target` + `measured`），不再是缺口。
> - §6 现状盘点是 2026-11-27 快照，站点骨架已变（主站改联系表、wiki 改纸、blocks 改玻璃台面），只用于追溯，不作为当前验收依据。

---

## 0. 三条裁决原则

争论"这算不算破坏统一"时，按顺序套用，套中即结束：

**原则 1（默认归共享）** 未在 §2 特色清单登记的项，一律视为共享锁定。改动即违规，不论动机多合理。

**原则 2（值 / 用法二分）**
动的是**值**（色值、px、字号、圆角、字重、时长、阴影参数）→ 共享层，值必须出自封闭集合，集合外即违规。
动的是**用法**（选哪一档、用在哪、密度、组合、结构、文案）→ 特色层，在白名单内选择并声明即可。

> 这条是全文的切分核心：特色不是"换一套值"，而是"在共享值里选一档 + 换用法"。所以 `blocks` 的 680px 抽屉合法（宽度出自己定义档位），而"改成 16px 圆角"违规（12px 是唯一卡片圆角）。

**原则 3（例外有额度与期限）** 每站例外 ≤3 条，最长 90 天复评；到期未复评自动失效。例外不能用来绕过原则 2——能绕过就说明该进 §2 的封闭集合，而不是长期挂例外。

**判定算法（30 秒）**
1. 改的是值？→ 查 §1 封闭集合 → 不在集合内 = 违规。
2. 改的是用法？→ 查 §2 有没有对应 F 项 → 有 = 按范围声明；没有 = 共享锁定。
3. 都套不上？→ 默认共享，同时提 ADR，48 小时内裁决；未裁决前按共享执行。

---

## 1. 共享层清单（不可改）

### 1.1 S-01 语义 token 全集

| 锁什么 | 内容 |
|---|---|
| 名称 | `ui-spec.md` 附录 A 的全部角色 token（颜色 / 字号 / 间距 / 圆角 / 阴影 / 动效 / 层级），以及 `tokens.css` 的全部原子变量 |
| 引用关系 | 角色 token 必须 `var()` 指向原子，不得内联值；原子不得被站点覆盖 |
| 双主题 | 每个颜色 token 必须同时有 `:root` 与 `@media (prefers-color-scheme: light)` 两个值；V-05 比对键集合，缺一侧即红（见 §7 已决事项） |

- **校验**：`rg -n -- '--mk-[a-z0-9-]+:' apps/*/src` → 站点内不得出现 `--mk-*` 声明（除 `site:` 前缀的自定义，见 F-05）。
- **变更流程**：ADR（说明动机 + 对比度数值 + 四站影响面 grep 计数 + 双主题新值）→ 合入 `tokens.css` → 同步 `ui-spec.md` §1。缺一项不予合入。

### 1.2 S-02 基础组件

锁定的组件：`.mk-card` `.mk-btn` `.mk-input` `.mk-textarea` `.mk-select` `.mk-label` `.mk-hint` `.mk-error` `.mk-badge` `.mk-table` `.mk-kbd` `.mk-empty` `.mk-skeleton` `.mk-divider` `.mk-toolbar` `.mk-prose`。

| 锁什么 | 值 |
|---|---|
| 控件高度 | 28 / 36 / 44（禁 32、40） |
| 水平内距 | 12 / 16 / 24（与高度成对） |
| 圆角 | 控件 6 / 卡片 12 / 面板 16 / 行内 4 / chip 999 |
| 内距 | `ui-spec.md` §4.3 标准 24、紧凑 16 |
| 六态 | default / hover / focus-visible / active / disabled / loading，缺一即未完成 |
| 变体集合 | 按钮 6 种（默认/primary/accent/danger/ghost/icon）；Badge 4 种（accent/success/warning/danger） |

- **校验**：`rg -n 'height:\s*(2[0-9]|3[0-9]|4[0-9])px' apps/*/src` 对照白名单；`rg -n 'border-radius' apps/*/src` 对照档位。
- **禁止**：站点内新建同名变体（如 `.mk-btn--brand`）；改写基础件的默认值后靠"站点里再覆盖回来"。

### 1.3 S-03 排版阶梯

| 锁什么 | 值 |
|---|---|
| 字号 | 11（仅等宽大写）/ 12 / 13 / 15 / 16 / 18 / 22 / 28 / 36 / display `clamp(40px,6vw,72px)`，共 9 档 + micro |
| 字重 | 400 / 500 / 600（禁 700、800、`bold`） |
| 行高 | 1.1（display/h1）/ 1.35（h2–h4）/ 1.5（控件、caption）/ 1.65（正文） |
| 字距 | -0.035em / -0.02em / 0 / 0.14em 四档 |
| 层级比 | 相邻层级字号比 ≥1.25；同屏 ≤4 档字号 |

- **禁止**：裸 `clamp()` 自定字号上下限（端点必须取自阶梯）；`em` 相对字号叠加超过 2 层。站级插值 token（`--<prefix>-type-*`）见 `ui-spec.md` §9.3 的 F-03b：端点走 token、vw 系数可自定、只用于已声明特色位置。

### 1.4 S-04 间距

| 锁什么 | 值 |
|---|---|
| 白名单 | 4 / 8 / 12 / 16 / 20 / 24 / 32 / 40 / 48 / 64 / 96 |
| 四语义档 | 组件内 12–24 / 组件间 8–16 / 区块间 48–64–96 / 页面边距 `clamp(20px,4vw,48px)` |
| 密度上限 | 单页 ≤5 个间距值，同一区块 ≤3 个 |

- **校验**：`rg -o '\b\d+(\.\d+)?px' apps/*/src | sort -u`，白名单外即违规（`1px`、`2px` 描边/偏移、`0` 除外）。

### 1.5 S-05 可访问性底线（改不动，AA）

| 项 | 阈值 | 判定方法 |
|---|---|---|
| 正文对比 | ≥4.5:1 | 取 `computedStyle` 前景 + 实际背景，按 WCAG 相对亮度算，**不四舍五入** |
| 大字对比 | ≥3:1（≥24px，或 ≥18.5px 且 600） | 同上 |
| 控件/图形边 | ≥3:1 | 输入框描边对自身底 |
| 焦点环 | 2px + 2px offset，键盘可见 | Tab 一遍，截图 |
| 点按目标 | ≥24×24（AA）；主操作建议 ≥36 | DevTools 量盒 |
| 表单 | label 常驻 + `for` 关联 + 错误 `aria-invalid` + 错误文案说"怎么改" | 读 DOM |
| 图片 | 有 `alt`；装饰图 `alt=""`；图标按钮有 `aria-label` | 读 DOM |
| 动效 | `prefers-reduced-motion: reduce` 下关闭 | 切换系统设置实测 |
| 键盘 | Tab 顺序 = 视觉顺序；无 `outline:none` 裸奔 | Tab 一遍 |
| 颜色语义 | 状态不能只用颜色表达 | 目视 + 灰度截图 |

- 任一项不达标 = 阻断发布，不接受"下个版本修"。
- 新增语义色时必须附对比度数值（对 page 与 surface 两个底）。

### 1.6 S-06 性能基线

| 项 | 阈值 | 性质 |
|---|---|---|
| LCP | ≤2.5s（移动 4G，p75） | 标准（Core Web Vitals） |
| CLS | ≤0.1 | 标准 |
| INP | ≤200ms | 标准 |
| 首屏 iframe | ≤6 个同步，其余 `loading="lazy"` | 团队约定〔未实测〕 |
| 体积预算 | 首次实测后 2 周内写入各站 contract；未写入前以"不得比上次大 10%"为界 | 团队约定〔未实测〕 |

- 性能预算一旦写入 contract，就升格为共享锁定项。
- 四站已于 2026-11-30 写入 `target` 与 `measured`；`measured` 只作记录，超预算输出 `WARN`，不阻断。

### 1.7 S-07 SEO 字段集

必填 9 项，缺一即违规：`title`、`description`、`canonical`、`og:title`、`og:description`、`og:image`、`og:type`、`robots`、`<html lang>`。

| 锁什么 | 内容 |
|---|---|
| 字段集合 | 上表 9 项固定，不得删减 |
| h1 | 每页恰好 1 个 `<h1>`；0 个或 ≥2 个 = 违规 |
| canonical | 每页必填绝对 URL，必须指向本站自定义域（不得出现 `*.workers.dev`） |
| robots | 公开站 `index,follow`；后台一律 `noindex,nofollow` |
| 图片 | `og:image` 必须可公开访问、≥1200×630 |

- **可改**：模板（分隔符、描述截取来源、og 图来源）= F-08。

### 1.8 S-08 页头页脚结构

| 部位 | 锁定内容 |
|---|---|
| 页头 | 高 56px（`--mk-shell-header`，含下沿 1px 线）；背景为页面底色（不强制玻璃；blur 只允许出现在 blocks 抽屉遮罩）；左 logo、右导航；桌面导航 ≤5 项；**允许 0 项**——工具型站点把跨站入口整体交给页脚，须在合同写 `headerNavItems: 0`；移动端折叠为一个入口 |
| 页脚 | 上沿 1px subtle；上内距 96、下内距 48；三段结构固定：品牌行（站名 + 一句定位）→ 导航列（2–3 列）→ 法务行（版权年 + 备案信息，若有） |
| 必含 | 联系邮箱 `hi@meark.cn` 必须作为可点 `mailto:` 出现在页脚；不得删除 |
| 顺序 | 品牌 → 导航 → 法务，不得调换 |

- **可改**：导航项内容、导航项数量（0–5，须声明 `headerNavItems`）、页脚列数（2–3）、页脚文案、是否吸顶 = §2 未列则默认共享（导航项属 F-09 文案类，页脚列数属 F-10）。

---

### 1.9 S-09 材质层（2026-11-27 新增，四站各一种）

材质是"同一套骨架下能一眼区分站点"的最低成本手段，因此定为共享层规则：

| 站点 | 材质 | 唯一落点 | 允许的手法 | 不允许 |
| --- | --- | --- | --- | --- |
| web | 纯色块 + 大字 + 截图 | 全页 | 12 列 + 24px gutter；截图是唯一图像层；无圆角、无玻璃 | 光晕、玻璃、装饰性渐变 |
| wiki | 深色编辑室 | 全局 `--mk-bg` + 发丝线 + 大留白 | 纯色、1px 线、等宽元信息、手写 SVG；无卡片 | 纸纹、网点、玻璃、彩色渐变 |
| blocks | 玻璃 | `.bl-stage::after` | 内描边 + 底部内阴影，hover 换 `--mk-line-accent` | `backdrop-filter`（iframe 上代价过高） |
| admin | 终端 | `.ad-login::before` | 点阵底（`--mk-space-6` 间距，opacity 0.55）+ mono 小标 | 扫描线动画、CRT 滤镜 |

判定口径：材质只能由现有 token 或 `color-mix()` 组合得出；新增 hex 一律按 V-03 拦截；材质不得改变对比度（V-05 已覆盖文字与底色组合）。

未使用光效的站点不需要在合同里填 `decoration`；web 当前不使用 glow，因此不填该字段。只有实际启用 F-07 的站点才需要声明。

## 2. 特色层清单（可改但需声明）

每项给出**封闭集合**，超出集合即违规，不是"自由发挥"。

| ID | 项 | 允许范围（封闭集合） | 禁止做法 | 声明字段 |
|---|---|---|---|---|
| F-01 | UI 强调色 | 蓝族两个值：`--mk-accent` `#78a6ff`（默认）／`--mk-accent-strong` `#5b8dff` | 换成绿/金/红（与 success/warning/error 语义冲突）；同时出现两个强调色 | `uiAccent` |
| F-02 | 内容主色（非交互） | 从 4 个已存在色相选 1：`#78a6ff` / `#59d99a` / `#e8c069` / `#f2777a` | 进入按钮、链接、焦点环、Badge 语义位；用作页面底色 | `contentAccent` |
| F-03 | hero 档位 | 字号上限 ∈ {72, 60}：`full` → `--mk-text-hero-full`（28–72）、`compact` → `--mk-text-hero`（28–60）；上内距 ∈ {128, 96, 64}；下内距 ∈ {64, 48}；主标题 ≤2 行 | 自定字号上下限（裸 `clamp(34px,…,64px)`）；hero 出现第二个 display 字号 | `heroScale`（`full` / `compact`） |
| F-04 | 网格与密度 | 列数 ∈ {1, 2, 3, 4}（桌面）；断点 ∈ {640, 1024}；卡片密度 ∈ {`compact` 16, `standard` 24} | 改 gutter（固定 24）；用 `auto-fill + minmax` 让列数随窗宽漂移 | `gridColumns`、`cardDensity` |
| F-05 | 站点专属组件 | 前缀固定：`wb-`(web) / `wk-`(wiki) / `bl-`(blocks) / `ad-`(admin)；组件内必须复用基础件形状与六态；只吃角色 token；抽屉 ≤680、弹窗 ≤720 | 新建基础件的同名变体；自带一套色值；破坏六态；宽度超上限 | `exclusiveComponents[]` |
| F-06 | 媒体比例 | 主用 ∈ {16:10, 4:5, 1:1, 16:9, 4:3}，次用 ≤1 个；图片圆角固定（卡内 6、独立 12） | 同页 3 种以上比例混排；非集合内比例 | `mediaPrimary`、`mediaSecondary` |
| F-07 | 装饰与光效 | `--mk-glow` 每页 ≤1 处，覆盖面积 ≤ 首屏 40%；允许 1px 渐变描边（`--mk-highlight-line` 级） | 大面积彩色渐变；第二处 glow；给卡片加彩色投影 | `decoration` |
| F-08 | SEO 模板 | title 分隔符 ∈ {`—`, `·`, `|`}；描述来源 ∈ {摘要, 首段, 手填}；og:image 来源 ∈ {封面, 首图, 默认图} | 删减字段；模板里出现站点内链 | `seoTitlePattern` 等 |
| F-09 | 文案语汇 | 领域名词自由（"积木/文章/资料/条目"）；语气 ∈ {克制陈述, 第一人称} | 改句式骨架：按钮必须"动词+宾语"、错误必须"发生了什么+为什么+怎么改"、空态必须"结论+出口" | `vocabulary` |
| F-10 | 表格 / 列表密度 | 行高 ∈ {44, 48}；行操作 ∈ {图标按钮, 文字链}（同一页只用一种）；页脚列数 ∈ {2, 3} | 行高 <44；同页混用两种行操作 | `tableRowHeight`、`rowAction`、`footerColumns` |
| F-11 | 入场动效 | 每站 ≤1 个专属入场动画；时长 ≤400ms；easing 固定 `--mk-motion-ease` | 新增 easing；hover 上挂入场动画；超过 400ms | `entryMotion` |
| F-12 | display 字体用途 | 标题族 ∈ {`--mk-font-sans`, `--mk-font-mono`} | 引入第三方字体文件；正文改用 mono（降低可读性） | `displayFont` |

**特色项的通用禁令（四条，全部适用）**
1. 不得改变共享值本身（只能选档）。
2. 不得新增 token 名称（除 F-05 的 `site:` 前缀自定义变量，且不得与 `--mk-` 同名）。
3. 不得让特色项影响另一站（跨站 import 站点样式即违规）。
4. 不得口头豁免：没写进 contract 的"临时改一下"等于违规。

---

## 3. 声明机制

### 3.1 载体

每站一个 `apps/<site>/site.contract.json`，随代码提交；CI 读它做校验。

```json
{
  "site": "design.meark.cn",
  "role": "设计语言库",
  "owner": "meark97",
  "reviewDate": "2027-02-28",

  "uiAccent": "accent",
  "contentAccent": null,

  "heroScale": "compact",
  "gridColumns": 4,
  "pageGrid": 12,
  "cardDensity": "compact",
  "mediaPrimary": "16:10",
  "mediaSecondary": null,

  "displayFont": "sans",
  "themeMode": "system",
  "entryMotion": "rise-400ms",
  "tableRowHeight": 44,
  "rowAction": "icon",
  "footerColumns": 3,
  "vocabulary": ["Colors", "Icons", "Tokens", "Components", "Motion"],

  "exclusiveComponents": ["bl-preview-frame", "bl-composer-bar", "bl-param-table"],
  "seoTitlePattern": "{name} · MeArk Design",
  "spa": true,

  "exceptions": [],
  "perfBudget": {
    "target": { "lcp": 2500, "cls": 0.1, "inp": 200 },
    "measured": {
      "sampledAt": "2026-11-22",
      "method": "playwright-local · 未降速 · 每档 3 次取中位数",
      "note": "首访实验室口径，非字段数据；跨境 TTFB 抖动，measured 只作记录、不作门槛",
      "viewports": {
        "1440": { "lcp": 1795, "min": 945, "max": 2165, "cls": 0.002 },
        "375": { "lcp": 2262, "min": 2220, "max": 2338, "cls": 0.004 }
      }
    }
  }
}
```

四站差异一览（**2026-11-30 合同实际值**；括号内为实现偏差）：

| 字段 | web | wiki | blocks | admin |
|---|---|---|---|---|
| `role` | 个人站 | 知识库 | 积木库 | 后台 |
| `uiAccent` | accent | accent | accent | accent |
| `contentAccent` | `null` | `null` | `null` | `null` |
| `heroScale` | full（72） | full（72；**实现 clamp 48–72**） | compact（声明 60；**实现 88**） | compact（无 hero） |
| `gridColumns`（内容列数） | 4 | 3 | 4（**实现 3**） | 1 |
| `pageGrid`（页面栅格） | 12 | 12 | 12 | 24 |
| `cardDensity` | compact（16） | compact（16；列表非卡片） | compact（16） | compact（16） |
| `mediaPrimary` | 16:10 | — | 16:10 | — |
| `displayFont` | sans | sans | sans | sans |
| `themeMode` | system | dark（强制） | system | system（UI 可覆盖） |
| `entryMotion` | rise-400ms | rise-400ms | rise-400ms | none |
| `headerNavItems` | 4 | 3 | 3 | — |
| `exclusiveComponents` | `wb-sheet`、`wb-frame`、`wb-run`、`wb-statement`、`wb-contact` | `wk-splash`、`wk-brand`、`wk-row`、`wk-post-layout`、`wk-toc`、`wk-progress`、`wk-code`、`wk-catnav`、`wk-about`、`wk-footer` | `bl-preview-frame`、`bl-composer-bar`、`bl-param-table` | `ad-sidebar`、`ad-editor-split`、`ad-status-table`、`ad-shell`、`ad-command`、`ad-drawer`、`ad-datatable`、`ad-kpi`、`ad-icon`、`ad-inspector`、`ad-notice`、`ad-placeholder` |

> 早期版本（2026-11-22）此表写的是 web 2 列 / wiki 1 列 / blocks 3 列、contentAccent 四站 `#78a6ff`、wiki 与 blocks 页头 0 项，均已过时。以本表为准；实现偏差见 [architecture](architecture.md) §9。

`exceptions` 四站均为 `[]`：原先挂在例外额度的三条（hero 60 / 抽屉 680 / 卡内距 16）经复核都落在封闭集合内的合法档位（`heroScale: compact`、F-05 抽屉 ≤680 恰好等于上限、`cardDensity: compact` 即 16），不需要例外。blocks 曾为特效预览画布登记过 1 条例外（`bl-preview-frame`），2026-11-23 把 20 个 demo 全部改成双主题后已撤销——**画布是站点 UI，不是内容，不占例外额度**。四站额度 0/3。

`perfBudget` 分成两栏：`target` 是预算（引用 S-06 阈值，四站统一 `lcp 2500 / cls 0.1 / inp 200`），`measured` 是实测记录（`sampledAt` + `method` + 两档的 `lcp` 中位与 `min/max` + `cls`）。**两者语义不同、不能合并**：旧写法把 2500 写成一个字段，读的人无法分辨那是目标还是现状，而实测常常与它不一致。`measured` 只作记录、不作门槛——跨境 TTFB 不在设计侧可控，拿它当红线只会让人反复重跑到绿（挑数据）。V-09 校验的是结构完整，超预算会在每次输出里打 `WARN` 点名哪一档、差多少。

`headerNavItems` 现已四站全写：web 4 / wiki 3 / blocks 3（admin 为登录壳，不声明）。口径是**页头只放本站内部入口，跨站入口一律交给页脚；页头的功能入口也必须有页脚或正文的等价路径**：web 保留 4 个站内锚点（作品/关于/联系/GitHub），wiki 保留全部笔记 / RSS / 主站，blocks 保留积木 / 说明 / 知识库；主站与积木库 / 后台 / GitHub 的完整入口在页脚。2026-11-22 曾把 wiki 与 blocks 页头清空、入口全部下移，11-30 视觉重构后恢复为 3 项，以合同实际值为准。V-02 会拦 `>5` 或非整数。

`spa: true` 只给 blocks 与 admin：V-06 对 SPA 静态 HTML 的 h1 不做硬判，记"待运行时复核"；admin 另加 `seoExempt: true`，因其为登录壳页且 `noindex`（A-19）。

**`gridColumns` 与 `pageGrid` 的分工**：F-04 的「列数 ∈ {1,2,3,4}」约束的是**内容列数**，即同一屏内并列排布的内容块数量（博客正文 1 列、文章列表 3 列）；`pageGrid` 是**布局底栅格**的列数（12 / 24），只描述 CSS Grid 的分栏精度，用于承载非等宽跨度。web 的 12 列与 admin 的 24 列因此不是 F-04 的越档，而属于 `pageGrid` 的合法取值。两个字段分开声明后，"是不是越档"不再有歧义。

### 3.2 CI 校验项（缺一即 red）

| # | 校验 | 命令 / 方法 | 阻断 |
|---|---|---|---|
| V-01 | contract 齐全 | 读 JSON，必填字段非空 | 是 |
| V-02 | 值域枚举 | `uiAccent`/`heroScale`/`cardDensity`/`mediaPrimary`/`displayFont` 对照 §2 集合 | 是 |
| V-03 | 字面量 ratchet | `docs/design-baseline.json` 记录现存 `file:line:value`，新增即红、缩减只提示（白名单 `0`/`1px`/`2px`） | 是 |
| V-04 | 组件尺寸 | 对照 §1.2 白名单（28/36/44、6/12/16），越档记入基线 ratchet | 是 |
| V-05 | 对比度 | 脚本取 tokens 计算，`ui-spec.md` §1 全部文字色 × page/surface 两底 | 是 |
| V-06 | SEO 字段 | 线上取页，宽松解析 meta（允许属性跨行），检查 9 字段 + h1 计数 + canonical 域名；`spa` 站点 h1 记"待运行时复核"，`seoExempt` 站点（admin）整体豁免 | 是 |
| V-07 | 例外额度 | `exceptions` ≤3 且 `until` 未过期 | 是 |
| V-08 | 组件前缀 | `exclusiveComponents` 均在 `wb-/wk-/bl-/ad-` 前缀内 | 是 |
| V-10 | 特效画布双主题 | blocks 的 `public/effects/*` 每个 demo 引 `shared/base.css`；`<style>` 里除 `light-dark()` / `var()` / 遮罩黑 / 阴影黑 / 全透明外不得有裸色值；`base.css` 亮色键集合与暗色同步；`text`/`muted`/`accent` × `bg`/`panel`/`card` 两主题均 ≥4.5 | 是 |
| V-09 | 性能记账 | `perfBudget.target` 含数值 `lcp/cls/inp`；`measured` 有 `sampledAt`（YYYY-MM-DD）、`method`、`1440`/`375` 两档 `lcp`+`cls`。结构缺项即红；实测中位超 `target.lcp` 打 `WARN` 不阻断 | 结构：是 / 超标：否 |

---

## 4. 合规判定表

### 4.1 一眼可判（改动的归类）

| # | 改动 | 判定 | 处理 | 依据 |
|---|---|---|---|---|
| 1 | 改任意色值 / 新增 hex | 共享锁 | 拒绝；先提 ADR | S-01 |
| 2 | 新增语义 token | 共享锁 | ADR + 双主题值 + 对比度 | S-01 |
| 3 | 把角色 token 内联成值 | 共享锁 | 拒绝 | S-01 |
| 4 | 改按钮高度（如加 40） | 违规 | 拒绝（白名单 28/36/44） | S-02 |
| 5 | 改卡片圆角 12→16 | 违规 | 拒绝 | S-02 |
| 6 | 新建 `.mk-btn--brand` | 违规 | 拒绝 | S-02 |
| 7 | 给基础件加一个变体 | 共享锁 | ADR（影响四站） | S-02 |
| 8 | 站点 hero 用 60px 上限 | 特色 | 按 F-03 声明 | F-03 |
| 9 | 自定义 `clamp(32px,4.6vw,60px)` | 违规 | 拒绝（vw 系数不可自定） | F-03 |
| 10 | 改 h2 为 38px | 违规 | 拒绝（越档） | S-03 |
| 11 | 同页出现 5 档字号 | 违规 | 拒绝 | S-03 |
| 12 | 页面用 26px / 30px 间距 | 违规 | 拒绝 | S-04 |
| 13 | 单页用 6 档间距 | 违规 | 拒绝 | S-04 |
| 14 | 改 gutter | 违规 | 拒绝（固定 24） | F-04 |
| 15 | 桌面 3 列 → 4 列 | 特色 | 声明 `gridColumns` | F-04 |
| 16 | 卡片内距 24→16 | 特色 | 声明 `cardDensity` | F-04 |
| 17 | 用 `auto-fill + minmax` 排卡片 | 违规 | 拒绝 | F-04 |
| 18 | 新增站点专属组件 | 特色 | 走 F-05 四条 + 登记前缀 | F-05 |
| 19 | 站点专属组件自带色值 | 违规 | 拒绝 | F-05 |
| 20 | 抽屉宽 700 / 弹窗 800 | 违规 | 拒绝（≤680 / ≤720） | F-05 |
| 21 | 图片主比例 4:5 → 16:10 | 特色 | 声明 `mediaPrimary` | F-06 |
| 22 | 同页 3 种媒体比例 | 违规 | 拒绝 | F-06 |
| 23 | 加第二处 glow | 违规 | 拒绝 | F-07 |
| 24 | 改 title 分隔符 | 特色 | 声明 `seoTitlePattern` | F-08 |
| 25 | 删 `og:image` | 违规 | 拒绝 | S-07 |
| 26 | 按钮文案"确定" | 违规 | 拒绝 | F-09 |
| 27 | 领域词改叫"模块" | 特色 | 声明 `vocabulary` | F-09 |
| 28 | 表格行高 44→48 | 特色 | 声明 `tableRowHeight` | F-10 |
| 29 | 页脚加第 4 列 | 违规 | 拒绝（≤3） | F-10 / S-08 |
| 30 | 引入第三方字体文件 | 违规 | 拒绝 | F-12 |
| 31 | 标题族改 mono | 特色 | 声明 `displayFont` | F-12 |
| 32 | 新增 easing | 违规 | 拒绝 | S-01 / F-11 |
| 33 | 加一个入场动画（≤400ms） | 特色 | 声明 `entryMotion` | F-11 |
| 34 | 改 header 高度 | 违规 | 拒绝 | S-08 |
| 35 | 页脚删掉 `hi@meark.cn` | 违规 | 拒绝 | S-08 |
| 36 | 加新页面 / 新路由 | 特色（隐含） | 必须复用骨架 + 声明所属组件前缀 | S-08 / F-05 |
| 37 | 新增 npm 依赖 | 共享锁 | ADR（体积 + 许可证 + 替代方案） | S-06 |
| 38 | 首屏同步 iframe 从 6 加到 10 | 违规 | 拒绝 | S-06 |
| 39 | 亮色主题改值 | 共享锁 | ADR + 双主题 + 对比度 | S-01 / §7 |
| 40 | 改可访问性阈值 | 违规 | 拒绝（AA 不改） | S-05 |

### 4.2 栏位速查

- **共享锁**（1,2,3,7,37,39）→ 走 ADR，不许在 PR 里改。
- **特色**（8,15,16,18,21,24,27,28,33,36）→ 改 `site.contract.json` + 复跑 V-01–V-10。
- **违规**（其余）→ 直接拒绝，不需要讨论。

---

## 5. 验收流程

**自动（CI，10 项）**：V-01–V-10 全绿才允许合并（V-09 的 `WARN` 不算红）。

**人工（5 项，每次发版前）**
1. 六态截图：每个组件的 default / hover / focus / active / disabled / loading（一屏一张图拼板）。
2. 灰度截图：任意页面转灰度，状态仍可辨（不能只靠颜色）。
3. Tab 一遍：焦点环全程可见、顺序等于视觉顺序。
4. 对比度抽检：三级文字 × page/surface、控件边 × 自身底、focus 环 × 相邻底。
5. 1440 / 390 两视口无横向滚动，页脚三段齐全、邮箱可点。

**争议裁决**：设计系统负责人 48 小时内给结论，结论必须落成 §2 的封闭集合条目或 §4 的判定行——**不接受"这次特例"**。

---

## 6. 现状盘点（四站特色与归属）

> **2026-11-27 快照，已过时。** 主站已改联系表、wiki 已改纸材质、旧 blocks 已退役为 301、admin 已重做控制台；下表只保留当时的判断逻辑，当前实现见 [web](web.md) / [wiki](wiki.md) / [design-v1-implementation](design-v1-implementation.md) / [admin](admin.md)。

| 站点 | 定位 | 已知特色 | 归属 | 当时判定 |
|---|---|---|---|---|
| `meark.cn` | 个人站（Astro） | 超大 hero、4:5 图墙、统计行、技能条、时间线、大邮箱区、顶部 glow（已撤销） | F-03 / F-06 / F-05 / F-07 | 已被 11-30 改版替代 |
| `wiki.meark.cn` | 知识库（长文） | 文章页 display 标题、TOC、正文 1.65 行高、锚点跳转 | F-03 / F-05 | 已被 11-30 改版替代 |
| `blocks.meark.cn` | 旧积木库（已退役） | 16:10 实时预览 iframe、680 抽屉、组合浮条、紧凑卡网格、hero 60 | F-05 / F-06 / F-03 / F-04 | 旧站已 301 到 design；当前设计站合同见 `apps/design/site.contract.json` |
| `admin.meark.cn` | 后台 | 244 侧栏、表格密集型、编辑页 340 侧栏、状态 Badge 映射 | F-10 / F-05 | 已重做：232 侧栏、控制台语言 |

---

## 7. 本轮已决事项（2026-11-22）

| # | 决定 | 落实位置 | 状态 |
|---|---|---|---|
| 1 | `--mk-text-3` 改值：暗色 `#74747f → #8a8a95`（5.60:1），亮色 `#85858f → #6f6f7a`（4.80:1） | `tokens.css` 第 26、140 行 | 已落地 |
| 2 | 三条例外留痕（hero 60 / 抽屉 680 / 卡内距 16） | `ui-spec.md` §9.2 + 本文档 F-03 / F-05 / F-04 | 已复核归位为合法档位（compact / F-05 上限 / compact 16），四站 `exceptions: []`，额度 0/3 |
| 3 | 亮色主题**已开放**，跟随系统（`prefers-color-scheme`） | 三条硬条件已逐条结清，见下表 | 已落地并部署四站 |
| 4 | 特效 demo 画布**不再做例外**，与站点一起跟随主题 | `apps/design/public/effects/**` + V-10 | 20 个 demo 已转双主题（样式段 386 处：350 转 `light-dark()`、12 回落 `var()`、24 为阴影/纯黑/全透明保留），`exceptions: []` |

**三条硬条件的结清情况**

| # | 条件 | 结论 | 证据 |
|---|---|---|---|
| 1 | 双主题同步 | **达成且已升级为机器卡点**：V-05 现在比对两栏颜色键集合，任一侧缺值即红 | 探针删掉亮色 `--mk-track` → `FAIL 双主题不同步：track 缺亮色值` |
| 2 | 硬编码清零 | **达成**：`recipes.css` 已无彩色字面量，只剩 `mask` 用的 `linear-gradient(#000 0 0)`（不是颜色，是遮罩通道） | `grep -n '#[0-9a-f]' recipes.css` → 仅第 53–54 行遮罩 |
| 3 | 亮色对比达标 | **达成**：三级文字 × 五底全部 ≥4.5，且 `accent / accent-strong / success / warning / danger` 在五底上最低 4.88 | V-05 全绿；逐值见 audit §9 |

2026-11-30 起，admin 开放显式三态主题（跟随系统 / 亮 / 暗）：显式值写 `:root[data-theme="light"]` / `:root[data-theme="dark"]`，系统块与显式亮色块由 V-05 逐键比对；web / wiki / blocks 仍只跟随系统，不写 `data-theme`，也不暴露切换入口。

admin 的解析结果还会同步根节点内联 `color-scheme` 与 `meta[name="theme-color"]`（`--mk-bg` 当前值）；`index.html` 在 CSS 前用 localStorage + `prefers-color-scheme` 先写一次，减少浏览器 UI 的亮暗闪烁。

---

### 7.1 B 档升级（2026-11-27 已决）

- **B1 一站点一材质**：按 §1.9 执行；web 纯色块（不使用光晕），wiki 深色编辑室，blocks 玻璃，admin 终端。
- **B2 主站滚动叙事**：经历 + 作品合并为 `wb-journey`，左侧章节轨 sticky，激活项按“滚动读数线”（视口 16%）判定，锚点跳转时先亮目标章节首条；窄屏（≤960）轨隐藏、年份列恢复。
- **B3 金色升为正式第二强调色**：`--mk-accent-2` 只服务 blocks 特效画布（`--accent` 必须与之逐主题相等，V-10 已加机器校验）；web/wiki/admin 不得使用。

## 8. 一句话总结

**共享层锁"值"，特色层锁"档位与用法"，例外有额度和期限。** 任何改动先在 §4 表里找到对应行，找不到就是共享锁定——这比任何一句"保持统一风格"都好判。

---

## 9. 落地状态（2026-11-22，2026-11-30 更新）

> 2026-11-30：`node scripts/design-check.mjs` 30 项 0 红（含 V-10 accent-2 同步）；`--seo` 34 项 0 红；16 张视觉基线已按 11-30 线上重写。

| 环节 | 载体 | 状态 |
|---|---|---|
| 声明 | `apps/{web,wiki,blocks,admin}/site.contract.json` | 四份已入仓，16 必填字段齐全 |
| 校验 | `scripts/design-check.mjs`（V-01–V-10） | 30 项全绿（其中 3 项 `WARN`：web/wiki 1440、admin 375 实测中位超预算，记录在案不阻断） |
| 校验（线上） | `scripts/design-check.mjs --seo`（V-06） | 33 项全绿：web/wiki 9 字段齐、blocks 记 SPA h1 待运行时复核、admin 豁免 |
| 基线 | `docs/design-baseline.json` | 键为「文件 + 字面量值 + 出现次数」：web 28 / wiki 11 / blocks 16 / admin 29 + 四份控件越档。与行号无关，插行/删行不会误报；同值多写一处仍会被拦 |
| 主题 | `packages/design/src/tokens.css` | 亮色默认跟随系统（`@media (prefers-color-scheme: light)`）；admin 额外支持显式 `data-theme="light|dark"` 三态；`color-scheme` 由根层与显式块接管，`theme-color` 双档（blocks / admin） |
| 入口 | `package.json` | `design:check` / `design:check:seo` / `design:rebaseline` / `hooks:install` |
| 卡点 | `.git/hooks/pre-commit`（`yarn hooks:install` 安装） | 提交前跑 `design:check`，红则中止提交 |
| 卡点（远端） | `.github/workflows/design-check.yml` | PR / push main 触发；V-06 因依赖线上部署状态，设为提示不阻断 |
| 视觉回归 | `scripts/visual-snapshot.mjs` + `docs/visual-baseline/`（16 张：四站 × 两断点 × 暗/亮） | `visual:check` 逐张比对、超阈值退出码 1；实测两轮差异 0 px，阈值收到 0.02%（1440 约 259 px、375 约 61 px）；探针实测注入 120×80 色块即 `FAIL 0.74%` 并落 `heatmap`。基线绑定 macOS + Chromium 131，换平台需重写而非放宽 |

ratchet 有效性经两组探针验证：① 往 `apps/design/src/styles.css` 追加 `#ff00ff` 与 `13px` → V-03 报 `styles.css|#ff00ff（+1）`、`styles.css|13px（+1）`，退出码 1；② 仅在文件顶部加一行注释（后续全行号后移）→ 仍全绿，证明基线不依赖行号。撤回后均恢复全绿。
