# MeArk Design v0.5.2：UI 几何与动效验收门

> 状态：已发布 v0.5.2（2026-12-07）· Worker `2282123a-2fd3-4fc8-915e-82688f77203f`

## 1. 背景

v0.5.1 修复的 Switch 白点偏移与 Dropdown 菜单错位，都是用户先用肉眼发现的。原有质量闸门只能证明构建、静态合同、交互逻辑和整页像素没有大改，不能证明组件视觉正确：

- 整页视觉基线把 14px 白点的偏移稀释到 0.00%，38px 变化低于阈值。
- v0.5.0 的视觉基线是在带缺陷的页面上生成的；基线只能发现“和上次不同”，不能发现“上次本身错了”。
- `design:check` / `design:rules` 检查合同、令牌和规则，不检查真实 DOM 几何。
- smoke 检查页面可访问、交互可用，不检查控件之间的对齐和间距。

v0.5.2 增加两层验收：可测量的几何/动效合同，以及组件级视觉基线。

## 2. 新增门禁

### 2.1 `design:ui:check`

脚本：`scripts/design-ui-check.mjs`。

覆盖：

- **Switch 几何**：1440 / 390 / 320 三档视口，开关两态；白点上下边距差 ≤0.5px；开启态右侧边距等于关闭态左侧边距；开启/关闭左右边距互换；行程等于轨道内宽减白点宽度；白点不越出轨道；切换不移动文案。
- **Dropdown 几何**：菜单左边缘与触发器差 ≤1px；菜单宽度不小于触发器；根盒不被 grid 拉伸；菜单在触发器下方且间距 ≤8px；菜单不超出视口右侧、不超出预览画布；打开菜单不移动触发器。
- **Dropdown 交互**：点击打开、首项聚焦、ArrowDown 移动、Esc 关闭并回焦、键盘 Enter 打开。
- **Tooltip 边界**：两个触发器分别悬停，气泡必须完整落在视口内；关闭后气泡消失。v0.5.2 的 Tooltip 窄屏修复就是被这条检查抓到的。
- **全部 12 个组件页**：标题存在；预览画布宽度 ≥200px、高度 ≥80px；页面横向溢出 ≤1px；可见按钮/选择器/页签/开关的点击区域不小于 20×20px；控件不被预览画布裁切。
- **动效合同**：
  - 读取 `--mk-dur-fast/base/slow` 与 `--mk-ease`，断言 120 / 200 / 400ms 和 cubic-bezier。
  - Switch 切换必须产生 `transform` 过渡，时长 120ms，不包含宽高/位置/margin/padding 等布局属性。
  - Motion 顺序项使用 `bl-motion-row-in`，400ms，相邻延迟差 60ms，最终 opacity 1 且 transform 回到单位矩阵。
  - Motion 反馈按钮按下缩放到 0.97，使用 120ms 过渡。
  - Motion 对话框进入实际运行 opacity/transform 过渡，时长不超过 200ms，最终可见；不出现无限循环动画。
  - `prefers-reduced-motion: reduce` 下：Motion 页面进入 reduced 状态；顺序项不播放动画并保留最终状态；Switch 过渡被压缩到 ≤20ms；对话框打开后仍保留最终可见状态。
- **控制台**：每个视口检查 `console.error` 与 `pageerror` 为 0。

执行：

```bash
yarn build:design
yarn workspace @meark/design-app preview --host 127.0.0.1 --port 5181
yarn design:ui:check
```

默认目标为本地 `http://127.0.0.1:5181`，避免拿旧线上版本自证。发布后验证线上：

```bash
DESIGN_URL=https://design.meark.cn yarn design:ui:check
```

### 2.2 组件级视觉基线

脚本：`scripts/design-component-visual.mjs`。

只截 `.bl-demo-frame__canvas`，不截整页。基线目录 `docs/ui-baseline/components/`，共 42 张：

- 12 个组件的默认状态 × 3 档视口；
- Dropdown 关闭 / 打开各一组；
- Tooltip 关闭 / 打开各一组；
- Toast 在截图前点击“信息”，确保提示可见，不受 5 秒自动关闭影响。

检查使用字节级比较，任何像素变化都会失败，并写入 `.ui-diff/<file>.png`。这比整页 0.02% 阈值严格，适合组件这种小面积画面。

基线必须从“已确认视觉正确”的版本生成，不能把当前版本自动接受为标准：

```bash
# 仅在人工确认当前视觉正确后执行
yarn design:visual:components:update
yarn design:visual:components:check
```

### 2.3 汇总命令

```bash
yarn design:qa
```

等价于 `design:rules` + `design:check` + `design:ui:check` + `design:visual:components:check`。所有 UI 命令默认指向本地 preview，因此发布前应先构建并启动 preview。

## 3. 本轮门禁实际发现并修复的问题

### 3.1 Tooltip 窄屏被视口裁切

在 390 / 320 宽度下，第二个 Tooltip 气泡右对齐触发器，宽度 192px，左边缘到 `-15px`，文字被视口裁掉。用户反馈中没有提到这个问题，是 `design:ui:check` 的 Tooltip 边界断言发现的。

修复位置：`apps/design/src/v1/components.css` 的 `@media (max-width: 30rem)`。

- `.ui-demo-tooltip-row` 设为相对定位；
- 行内 `.ui-tooltip` 改为 `position: static`，让气泡的包含块变成整行；
- 气泡在整行内 `left: 50%` + `translateX(-50%)`，最大宽度受视口限制，允许换行。

修复后 390 / 320 两个气泡完整落在视口内：390 为 `109.6 ~ 280.4` / `99.0 ~ 291.0`，320 为 `74.6 ~ 245.4` / `64.0 ~ 256.0`。

### 3.2 动效检查没有发现新的代码缺陷

本轮动效合同全部通过：Switch 120ms transform、Motion token、顺序 400ms + 60ms stagger、反馈 scale 0.97、对话框 200ms opacity/transform、reduced-motion 最终状态。没有为了让测试通过而修改动效实现。

## 4. 验证结果

- `yarn build:design`：70 modules；CSS 94.94 kB（gzip 14.23 kB）；JS 478.96 kB（gzip 133.93 kB）。
- `yarn design:rules`：43 项红 0、黄 0。
- `yarn design:ui:check`：444 项全部通过，0 失败。
- `yarn design:visual:components:check`：42 张组件基线全部一致。
- 三档视口均检查 console / pageerror 为 0。

## 5. 边界与人工评审

自动化能保证：

- 几何关系、边界、点击区域、溢出；
- 动效时长、属性、最终状态、减少动效；
- 与已确认基线的像素一致性。

自动化不能保证：

- 视觉气质、层级、留白是否“好看”；
- 动效节奏是否自然、是否符合品牌语气；
- 新组件第一次出现的基线是否正确。

因此 `design:visual:components:update` 后必须人工看一遍 `docs/ui-baseline/components/`。这一层不是替代设计评审，而是把“靠用户碰巧看见”变成“机器先拦截可测量问题，人只做审美判断”。

## 6. 涉及文件

- `scripts/design-ui-check.mjs`：几何、交互、动效合同。
- `scripts/design-component-visual.mjs`：组件级视觉基线。
- `docs/ui-baseline/components/`：42 张基线 + `meta.json`。
- `package.json`：新增 `design:ui:check`、`design:visual:components:check`、`design:visual:components:update`、`design:qa`。
- `apps/design/src/v1/components.css`：Tooltip 窄屏定位修复。
- `apps/design/package.json`、`Shell.tsx`、`DocsShell.tsx`、`MotionPage.tsx`、`HomePage.tsx`：站点版本 `0.5.2`。

## 7. 发布记录

已发布 `design.meark.cn`（2026-12-07）：

- 功能提交：`c5226b6` `fix(design): 修复窄屏 Tooltip 并增加 UI 验收门`。
- Worker：`meark-design`，当前版本 `2282123a-2fd3-4fc8-915e-82688f77203f`；上一可回滚 `b8f80fff-a762-4a28-9cdf-10a02cdbacaa`（v0.5.1）。
- 构建：70 modules；CSS 94.94 kB（gzip 14.23 kB）；JS 478.96 kB（gzip 133.93 kB）；上传 3 个新静态资产。
- 本地 `yarn design:qa`：444 项 UI 合同检查全部通过；42 张组件基线一致。
- 线上 `yarn design:ui:check`：444 项通过，0 失败；`yarn design:visual:components:check`：42 张一致。
- 线上 `yarn smoke`：7 项 PASS；`yarn design:check:seo`：34 项红 0；`yarn visual:check`：16 张通过（design 1440 27px 差异，0.00%，低于阈值，不重写全页基线）。
- Tag：`meark-design-v0.5.2`，annotated，指向本次发布提交（tag 推送后以远端为准）。
