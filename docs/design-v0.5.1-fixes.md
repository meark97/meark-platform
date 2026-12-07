# MeArk Design v0.5.1 修复记录（Switch / Dropdown）

> 状态：已发布 v0.5.1（2026-12-07）· Worker `b8f80fff-a762-4a28-9cdf-10a02cdbacaa`
>
> 本文只记录 v0.5.0 上线后发现的两个视觉缺陷、根因、修复方式与验收证据。功能范围仍见 [design-v0.5-scope](design-v0.5-scope.md)，整体实现见 [design-v0.5-implementation](design-v0.5-implementation.md)。

## 1. 用户反馈

用户提供两张线上截图：

1. `/components/switch`：开启态白点与轨道右边缘、上下边缘的距离不一致，视觉上略偏。
2. `/components/dropdown`：点开“更多操作”后，菜单出现在触发器右侧较远的位置，未附着在触发器下方。

复现地址：`https://design.meark.cn/components/switch`、`https://design.meark.cn/components/dropdown`。

## 2. 根因

### 2.1 Switch 白点偏移

修复前轨道使用 `border: 1px solid`，白点绝对定位的包含块是轨道的 padding box，而 inset 值又是固定的 `4px`：

- 轨道实际渲染尺寸 `35 × 21px`（根字号 14px 时 `2.5rem × 1.5rem`），边框 1px。
- 开启态白点距左 19px、距右 2px、距上 5px、距下 2px。
- 关闭态距左 4px、距上 5px、距下 2px。

因此不是设计稿的“四周 4px”，而是边框把右侧和底部吃掉了 2px。修复前实测值：

| 状态 | left | right | top | bottom |
| --- | ---: | ---: | ---: | ---: |
| 开启 | 19px | 2px | 5px | 2px |

### 2.2 Dropdown 菜单位置错误

`.ui-demo-stack` 是 grid 容器；作为 grid 子项的 `.ui-dropdown` 默认 `justify-self: stretch`，被拉成整行宽度：

- 触发器实际宽度 132.5px，但 `.ui-dropdown` 根节点宽度 476px。
- 菜单使用 `inset-inline-end: 0`，右边缘对齐到被拉伸的根节点，而不是触发器。
- 修复前实测：触发器 `x=482`、右边缘 `614.5`；菜单 `x=738.3`、右边缘 `958`，与触发器完全脱节。

## 3. 修复

### 3.1 Switch

`apps/design/src/v1/components.css`：

- 轨道 `border: 0`，改用 `box-shadow: inset 0 0 0 1px` 画描边，不参与盒模型。
- 白点 `inset-block-start: 50%` + `translateY(-50%)`，垂直精确居中。
- 新增 `--ui-switch-travel: calc(2.5rem - 1rem - var(--mk-space-2))`，按轨道宽、白点宽和两侧 4px 空隙计算水平位移。
- 开启态使用 `translate(var(--ui-switch-travel), -50%)`；关闭态保持 `inset-inline-start: 4px`。
- 过渡从 `border-color` 改为 `box-shadow`，保留 `--mk-dur-fast` 与 `--mk-ease`。

### 3.2 Dropdown

- `.ui-dropdown` 增加 `width: fit-content`，防止作为 grid / flex 子项被拉满。
- 菜单从 `inset-inline-end: 0` 改为 `inset-inline-start: 0`，左边缘与触发器左边缘对齐。
- `min-width` 从 `13rem` 提高到 `16rem`。在 14px 根字号下，13rem 会让动作说明换行、菜单高度增至 244px 并越过画布；16rem 下菜单高度回到 192px。
- `<=30rem` 的覆盖只保留 `min-width: 100%` 与 `width: max-content`，不再重复定位。

## 4. 验收

### 4.1 几何尺寸

修复后 Playwright 实测（1440 / 390 / 320 三档一致）：

| 状态 | left | right | top | bottom |
| --- | ---: | ---: | ---: | ---: |
| 开启 | 17px | 4px | 3.5px | 3.5px |
| 关闭 | 4px | 17px | 3.5px | 3.5px |

Dropdown 修复后：

| 视口 | 菜单 x | 触发器 x | 左边缘差 | 菜单底部 | 画布底部 | 余量 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 1440 | 482 | 482 | 0 | 734.5 | 744.2 | 9.8px |
| 390 | 37 | 37 | 0 | 752.0 | 803.7 | 51.8px |
| 320 | 37 | 37 | 0 | 803.3 | 855.0 | 51.8px |

### 4.2 行为

- Switch：初始 `true` → 点击 `false` → Space `true`；关闭/开启态白点边距对称。
- Dropdown：`aria-expanded` 正确；3 个菜单项；首项聚焦；ArrowDown / End 正常；Esc 关闭并回焦；复制链接显示“已执行：复制链接”；Tab 关闭；点击外部关闭。
- 四个组件详情页在 1440 / 1024 / 768 / 390 / 320 横向溢出 0；console / page error 0。
- 1440 / 390 / 320 菜单完整落在 Dropdown 预览画布内，不覆盖底部状态 chips。

## 5. 涉及文件

- `apps/design/src/v1/components.css`：Switch 轨道/白点；Dropdown 根节点、菜单定位与最小宽度。
- `apps/design/src/v1/data/component-code.ts`：同步 Switch / Dropdown 可复制 CSS。
- `apps/design/src/v1/components/Shell.tsx`、`DocsShell.tsx`、`pages/MotionPage.tsx`、`pages/HomePage.tsx`、`apps/design/package.json`：站点版本 `0.5.1`。
- `CHANGELOG.md`、`README.md`、`AI_CONTEXT.md`、`docs/README.md`、`docs/architecture.md`：发布状态与版本记录。

## 6. 复刻要点

1. 开关轨道不要用真实 border 控制描边；用 inset box-shadow，避免 padding box 被压缩。
2. 开关白点的水平位移必须按 `轨道宽 - 白点宽 - 2 × 水平空隙` 计算，不能直接把 1rem 当位移。
3. 作为 grid / flex 子项的下拉根节点必须 `width: fit-content`；菜单定位以触发器为参照，不要依赖被拉伸的父盒。
4. 菜单最小宽度要覆盖最长的“标题 + 描述”，否则高度增加会把菜单推出预览画布。
5. 修复 CSS 后必须同步 `component-code.ts`，保证页面右侧“复制 React / CSS”拿到的是修复后代码。

## 7. 发布记录

已发布 `design.meark.cn`（2026-12-07）：

- 修复提交：`6b54bad` `fix(design): 修正 Switch 滑块偏移与 Dropdown 菜单定位`。
- Worker：`meark-design`，当前版本 `b8f80fff-a762-4a28-9cdf-10a02cdbacaa`；上一可回滚 `f1d01154-efa9-4e31-8f8e-85e8096d8788`（v0.5.0）。
- 构建：70 modules；CSS 94.67 kB（gzip 14.18 kB）；JS 478.96 kB（gzip 133.93 kB）；上传 3 个新静态资产。
- `yarn smoke`：7 项全部 PASS。
- `yarn design:check:seo`：34 项，红 0。
- `yarn visual:check`：16 张全部通过；design 1440 仅 38px 差异（0.00%，低于阈值），不重写基线。
- 线上 Playwright 复验：三档视口 Switch 边距一致；Dropdown 菜单左边缘与触发器差 0；1440 余量 9.8px，390 / 320 余量 51.8px；交互与 console / page error 均通过。
- Tag：`meark-design-v0.5.1`，annotated，指向本次发布提交（tag 推送后以远端为准）。
