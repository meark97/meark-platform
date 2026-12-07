# MeArk Design v0.6.1：路由级代码分割

- 状态：已发布
- 发布日期：2026-12-07
- 版本：`0.6.1`
- 线上：<https://design.meark.cn>
- 范围：只拆 JS 加载边界，不改路由协议、页面结构、组件 API 与视觉 token

## 1. 目标与边界

v0.6.0 的构建把全部页面、组件 Demo 和可复制代码打进一个 JS chunk：

```text
JS 504.40 kB（gzip 140.55 kB），Vite 500 kB chunk 警告
```

v0.6.1 只做一件事：**让首页只加载入口，其余页面按路由按需加载**。

不包含：

- 不引入 React Router、TanStack Router 或其他路由依赖；
- 不改 `router.tsx` 的 `history.pushState` + `meark:navigate` 协议；
- 不改任何组件行为、API 表、Demo、颜色、字号、间距、图标；
- 不设置 `chunkSizeWarningLimit` 掩盖警告；
- 不做手动 vendor split。

## 2. 路由与拆包边界

`apps/design/src/v1/V1App.tsx` 保留首页 eager，其他路由全部 `React.lazy`：

| 路由 | 页面文件 | 加载方式 | 说明 |
|---|---|---|---|
| `/` | `HomePage.tsx` | eager | 首屏直接渲染，避免首屏二次等待 |
| `/colors` | `ColorsCatalogPage.tsx` | lazy | 颜色目录与对比度 |
| `/colors/editor` | `ColorsEditorPage.tsx` | lazy | 最重的工具页，含预设、导出、历史 |
| `/icons` | `IconsPage.tsx` | lazy | 图标目录 |
| `/tokens` | `TokensPage.tsx` | lazy | 字号、间距、manifest |
| `/components` | `ComponentsPage.tsx` | lazy | 组件总览 |
| `/components/:slug` | `ComponentDetailPage.tsx` | lazy | 组件详情、Demo、代码片段 |
| `/motion` | `MotionPage.tsx` | lazy | 动效文档 |
| 404 | `PlaceholderPage.tsx` | lazy | 只有命中不存在路径才加载 |

`componentBySlug()` 仍留在入口，用于在渲染前判断详情 slug 是否合法；它只包含组件元数据，不包含 Demo 与代码片段，体积很小。真正的重内容在 `ComponentDetailPage` chunk 内。

这样拆的原因：

1. `ComponentDetailPage` 依赖 `component-code.ts`（40 KB 源文件）和全部 `showcase` Demo，是详情路由专属；
2. `ColorsEditorPage` 依赖预设、导出、主题计算与历史，是工作台专属；
3. `HomePage` 只依赖统计数字和图标元数据，保持 eager 可以让首屏不出现加载态；
4. `PlaceholderPage` 很小，但只有 404 才用，顺手拆掉可让入口只保留一个 JS 文件。

## 3. 实现

### 3.1 懒加载包装

`V1App.tsx` 使用命名导出包装，避免改页面文件的导出方式：

```tsx
const ComponentDetailPage = lazy(() =>
  import("./pages/ComponentDetailPage").then((module) => ({
    default: module.ComponentDetailPage,
  })),
);
```

其余页面同理。`Suspense` 包住整个路由分支：

```tsx
<Shell>
  <Suspense fallback={<RouteFallback />}>
    {route === "home" && <HomePage />}
    {/* ... */}
  </Suspense>
</Shell>
```

### 3.2 加载态

`RouteFallback` 是一个不抢焦点、可播报的轻量占位：

```tsx
function RouteFallback() {
  return (
    <div className="bl-route-loading" role="status" aria-live="polite">
      <span className="bl-route-loading__bar" aria-hidden="true" />
      <span>正在加载页面…</span>
    </div>
  );
}
```

样式在 `apps/design/src/v1/components.css` 的 `@layer bl` 顶部：

| 属性 | 值 |
|---|---|
| 布局 | grid，内容居中 |
| 最小高度 | `60vh` |
| 间距 | `gap: var(--mk-space-3)` |
| 内边距 | `padding: var(--mk-space-8)` |
| 文字 | `var(--mk-text-3)` / `var(--bl-text-sm)` |
| 横条 | `8rem × 2px`，`var(--mk-radius-pill)`，`var(--mk-line)` |

加载态没有循环动画：路由 chunk 通常在一个 RTT 内返回，闪烁的 skeleton 比静态占位更吵，也会给 `prefers-reduced-motion` 增加无意义分支。

### 3.3 为什么没有 manualChunks

这次只加了动态 `import()`，`vite.config.ts` 保持原样：

- 没有 `manualChunks`；
- 没有 `chunkSizeWarningLimit`；
- 没有改 `outDir` / `emptyOutDir`。

Vite 已经按动态入口和共享依赖自动分组：`PageHeader`、`toast`、`color`、`presets` 被抽成共享 chunk，详情页、工作台、Tokens 各自独立。先让真实路由边界决定拆分，等有性能数据再考虑 vendor split；反过来先切 vendor 容易制造更多请求。

## 4. 构建结果

构建命令：

```bash
yarn build:design
```

### 4.1 前后对比

| 指标 | v0.6.0 | v0.6.1 | 变化 |
|---|---:|---:|---:|
| modules | 74 | 75 | +1 |
| 入口 JS | 504.40 kB | 296.73 kB | -207.67 kB（-41.2%） |
| 入口 JS gzip | 140.55 kB | 93.98 kB | -46.57 kB（-33.1%） |
| CSS | 100.27 kB | 100.60 kB | +0.33 kB（加载态） |
| CSS gzip | 14.96 kB | 15.03 kB | +0.07 kB |
| Vite 500 kB 警告 | 有 | 无 | 消除 |

首屏实际只请求 `index-*.js` 与 `index-*.css`；懒加载 chunk 不会在首页被预取。

### 4.2 产物分组

最终构建的 JS：

| chunk | 原始大小 | gzip |
|---|---:|---:|
| `index` | 296.73 kB | 93.98 kB |
| `ComponentDetailPage` | 72.90 kB | 16.94 kB |
| `TokensPage` | 46.45 kB | 7.72 kB |
| `presets` | 30.75 kB | 10.17 kB |
| `ColorsEditorPage` | 26.41 kB | 7.56 kB |
| `MotionPage` | 11.42 kB | 3.47 kB |
| `ColorsCatalogPage` | 8.12 kB | 2.73 kB |
| `IconsPage` | 7.31 kB | 2.40 kB |
| `ComponentsPage` | 4.42 kB | 1.65 kB |
| `color` | 3.38 kB | 1.58 kB |
| `toast` | 1.15 kB | 0.63 kB |
| `PlaceholderPage` | 0.74 kB | 0.47 kB |
| `PageHeader` | 0.42 kB | 0.23 kB |

全部 chunk 原始大小合计约 510.20 kB，比 v0.6.0 的单 chunk 多约 5.80 kB，这是拆分边界与共享模块包装的成本；收益是首屏少下载 207.67 kB，而不是让全站总字节数变小。

## 5. 验证

### 5.1 自动化门禁

本地 preview 为 `http://127.0.0.1:5181`：

| 命令 | 结果 |
|---|---|
| `yarn build:design` | 75 modules，入口 296.73 kB，无 500 kB 警告 |
| `yarn design:rules` | 43 项，红 0，黄 0 |
| `yarn design:check` | 30 项，红 0 |
| `yarn design:ui:check` | 615 项通过，0 失败 |
| `yarn design:visual:components:check` | 54 张组件基线一致 |
| `yarn design:check:seo` | 34 项，红 0 |
| `yarn smoke` | 7 项 PASS |
| `yarn visual:check` | 16 张全页基线一致 |

`design:ui:check` 从 600 项扩到 615 项，新增的 5 项 × 3 档视口：

1. 首页未预载 `ComponentDetailPage` chunk；
2. 首页点击「组件」可进入组件总览（1440），窄屏用客户端路由进入；
3. 组件总览加载完成后没有 `.bl-route-loading` 残留；
4. 客户端路由切到 `/components/alert` 后详情可渲染；
5. 详情代码确实以 `ComponentDetailPage` chunk 按路由加载。

### 5.2 手工与延迟验证

- 直接打开 `/colors`、`/colors/editor`、`/icons`、`/tokens`、`/components`、`/components/progress`、`/motion`、未知路径，均无 pageerror；
- 首页 → 组件总览 → Alert 详情，无整页刷新；
- 用 Playwright 把 `ColorsCatalogPage` chunk 延迟 900 ms：`.bl-route-loading` 可见，文本为「正在加载页面…」，`role="status"`、`aria-live="polite"`；chunk 返回后加载态从 DOM 移除，页面正常渲染；
- 1440 / 390 / 320 首页无 console error、无页面横向溢出。

### 5.3 线上验收

发布后执行：

```bash
DESIGN_URL=https://design.meark.cn yarn design:ui:check
DESIGN_URL=https://design.meark.cn yarn design:visual:components:check
yarn design:check:seo
yarn smoke
```

结果：

- 线上 UI 合同 615 项通过，0 失败；1440 / 390 / 320 console / pageerror 均为 0；
- 线上 54 张组件基线一致；
- SEO 34 项红 0；smoke 7 项 PASS；
- 首页只请求 `index-DwEbIm2h.js`，客户端导航后才加载 `ComponentsPage`、`ComponentDetailPage`，加载后无 `.bl-route-loading` 残留；
- 直接打开 `/colors`、`/colors/editor`、`/tokens`、`/motion` 与 `/components/not-real`，均正常渲染且无 pageerror。

## 6. 复刻步骤

1. 保留 `src/v1/router.tsx` 的自定义路由，不引入路由库；
2. 在 `V1App.tsx` 里用 `lazy()` 包装所有非首页页面，命名导出用 `.then((module) => ({ default: module.XxxPage }))`；
3. 用一层 `<Suspense fallback={<RouteFallback />}>` 包住路由分支，`RouteFallback` 保持 `role="status"`、`aria-live="polite"`，不要自动聚焦；
4. 在 `components.css` 加 `.bl-route-loading` 与 `.bl-route-loading__bar`，只用现有 token；
5. 构建后确认入口 chunk 不含 `ComponentDetailPage` / `ColorsEditorPage` 等路由代码；
6. 跑 `design:ui:check`，重点看新增的路由拆包 5 项与三档视口；
7. 不添加 `manualChunks` 或提高 `chunkSizeWarningLimit`，除非有新的测量数据证明必要。

## 7. 已知限制

- **没有预取**：hover 或 idle 预取可以把二次导航做得更快，但会增加首页网络占用；当前先保持按需加载。
- **chunk 加载失败没有重试边界**：网络中断或部署切换导致动态 chunk 404 时，React 会抛错，页面可能空白。后续可加 error boundary + reload 按钮；本版未做。
- **总 JS 略增**：全部 chunk 合计 510.20 kB，比单 chunk 多约 5.80 kB；优化目标是首屏，不是总字节数。
- **组件元数据仍在入口**：为了在渲染前判断详情 slug，`data/components` 留在入口；它只有元数据，不含 Demo 与代码。
- **部署资产共存**：动态 chunk 带 hash，发布时需确认静态资产保留策略；若旧 HTML 与新 chunk 不能共存，需要保留上一版资产或接受极短的缓存窗口。

## 8. 发布与回滚

- 功能提交：`0510777`
- Worker：`23049afd-df99-4d90-8124-f2be53228a91`
- 上一可回滚：`86e24fa4-7720-4cd0-a4ee-41e38039857e`（v0.6.0）
- Tag：`meark-design-v0.6.1`，annotated

回滚方式：把 `meark-design` Worker 回退到上一版本；静态入口与其引用的 chunk 会一起切换。回滚后仍需确认旧 chunk 在 CDN 缓存中的可用性。
