# 实验场（lab.meark.cn）

> 状态：现状 · 最后核对 2026-12-04
> 代码：`apps/lab`；部署名 `meark-lab`；Astro 7 + `@astrojs/cloudflare` SSR。
> 相关：[architecture](architecture.md) §4.6、[deployment](deployment.md) §1。

## 1. 定位

`lab.meark.cn` 是**实验性项目的占位入口**，不是正式产品页，也不是第二个主站。

当前只做三件事：

1. 占住域名，告诉访问者这里以后会有实验项目。
2. 用一套极简页面验证新站点的 Cloudflare + Astro 部署链路。
3. 给后续实验留三个方向：交互实验、视觉原型、小工具。

**当前不绑定 D1、不调用 `api.meark.cn`、不写入任何数据。** 页面没有 JS 依赖；除设计系统自带的字体文件外，只有一张 HTML + 一份 CSS + favicon。

## 2. 页面结构

路由只有 `/`：

```
lb-shell
├── header.lb-top
│   ├── a.lb-brand        Meark + Lab（Lab 用强调色）
│   └── nav.lb-nav        主站 / Wiki / API
├── main
│   ├── section.lb-hero
│   │   ├── h1             实验场
│   │   ├── .lb-lead       一句说明
│   │   └── .lb-actions    回主站 / 看 API 状态
│   └── section.lb-directions
│       ├── h2             准备中的方向
│       └── ul.lb-list     交互实验 / 视觉原型 / 小工具
└── footer.lb-foot         © 2026 Meark Lab
```

页面上没有内容图片、没有图标库、没有动画。链接只有主站、Wiki、API、回主站、API 健康检查。

## 3. 视觉规格

### 令牌来源

引入顺序：

```astro
import "@meark/design/tokens.css";
import "@meark/design/base.css";
import "@meark/design/recipes.css";
import "../styles/lab.css";
```

页面只用 `packages/design` 的暗色令牌：

| 用途 | Token | 值 |
|---|---|---|
| 底 | `--mk-bg` | `#08080a` |
| 面 | `--mk-surface` | `#0f0f12` |
| 主文字 | `--mk-text` | `#f2f2f4` |
| 次文字 | `--mk-text-2` | `#a6a6b0` |
| 弱文字 | `--mk-text-3` | `#8a8a95` |
| 强调 | `--mk-accent` | `#78a6ff` |

不引入亮色主题；根节点固定 `data-theme="dark"`，`color-scheme: dark`。这是占位页的临时选择，后续正式实验若需要亮色再按设计合同处理。

### 布局

- `.lb-shell`：`width: 100%`、`max-width: var(--mk-page-max)`（1200px）、`min-height: 100dvh`、`margin-inline: auto`、`padding: clamp(20px, 4vw, 48px)`；`display:flex; flex-direction:column`，页脚靠底。
- 页头：品牌 + 右侧 3 个入口，`flex-wrap: wrap`，`justify-content: space-between`，字号 `--mk-text-sm`。
- Hero：单列 flex，`max-width: 56rem`，`gap: var(--mk-space-6)`，上 `clamp(80px, 14dvh, 160px)`、下 `clamp(64px, 10dvh, 120px)`。
- 方向列表：每行 `padding-block: var(--mk-space-6)`；没有分割线、没有卡片包裹、没有状态标签。
- 页脚：`margin-top:auto`，`padding-top: var(--mk-space-16)`，两端对齐。

### 字体

全站只有 4 种字号：

- 标题：`clamp(3rem, 9vw, 8rem)`，行高 0.94，字距 `--mk-tracking-display`，`text-wrap: balance`；不再为移动端单独写第二档 `font-size`。
- 正文 / 方向标题 / 品牌：`--mk-text-lg`（18px），行高 1.75，最大 38ch，`text-wrap: pretty`。
- 方向区标题：`--mk-text-2xl`（28px）。
- 辅助文字：`--mk-text-sm`（13px），用于页头、方向说明、页脚。

> 已知偏差：标题最大 8rem（128px）超出 `--mk-text-display` 的 72px 上限，属于占位页图形字；正式化时收进 token 或按流程登记例外。

## 4. 响应式与可访问性

- 断点 `760px`：Hero 收紧上下留白；方向列表减少行内留白；页脚保持两端对齐。Hero 本身已是单列，不需要切列。
- 页面在 390px 下 `document.documentElement.scrollWidth === 390`，无横向溢出。
- 所有正文对比度基于 tokens 的 `text-2` / `text-3`；没有把弱文字用在长段落。
- 页面有 skip link（来自 `base.css` 的 `.mk-skip`）；导航是普通 `<nav aria-label="站群入口">`。
- 没有动画；`prefers-reduced-motion` 不影响页面。
- 标题用 `<h1>`，方向用 `<h2>` / `<h3>`；没有跳级。

## 5. SEO

- `title`：`Meark Lab`；`description`：实验场占位说明。
- `canonical`：`https://lab.meark.cn/`（由 Astro `site` 与当前 path 拼）。
- `robots`：`noindex, nofollow`；占位期不收录，正式实验上线时改成 `index, follow`。
- `og:title` / `og:description` / `og:type` / `og:url` / `og:image`（复用 `https://meark.cn/og.png`）。
- favicon：`public/favicon.svg`，与 API 状态页共用同一套近黑底 + 强调色。

## 6. 构建与部署

```bash
yarn dev:lab       # 4324
yarn build:lab     # astro build；类型检查另跑 yarn workspace @meark/lab typecheck
yarn deploy:lab    # build + wrangler deploy
```

`wrangler.toml`：

```toml
name = "meark-lab"
main = "@astrojs/cloudflare/entrypoints/server"
compatibility_date = "2026-11-01"
compatibility_flags = ["nodejs_compat"]

[assets]
directory = "./dist"
binding = "ASSETS"

[[routes]]
pattern = "lab.meark.cn"
custom_domain = true
```

没有 `[[d1_databases]]`；没有 secret。部署前 `wrangler deploy --dry-run` 应显示 `env.ASSETS`，不应出现 `env.DB`。

## 7. 正式化前要做的事

- [ ] 明确第一个实验项目，决定是否需要数据；需要读数据优先接 `api.meark.cn`，需要写仍然回 admin。
- [ ] 给 lab 建 `site.contract.json`，把 `themeMode` / `entryMotion` / `colMax` / `headerNavItems` 等登记进 V-01–V-10。
- [ ] 把 `scripts/design-check.mjs` 与 `scripts/visual-snapshot.mjs` 的 `SITES` 扩到 lab，补视觉基线。
- [ ] 去掉 `noindex, nofollow`，补 OG 图与 RSS（如果实验有内容）。
- [ ] 把临时图形字号收进 token 档位，或按流程登记例外；不要长期保留“合同外字号”。
- [ ] 设计规则卡点已覆盖 lab：`yarn design:rules` 当前 7 项全 PASS；改版时保持 4 种字号和 4px 间距。
