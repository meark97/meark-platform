# MeArk Design 目录

> 自动生成，不要手改。由 `scripts/design-content.mjs` 从 `apps/design/content/tokens.json`、`icons.json` 与 `components.json` 生成。

- 颜色 token：78
- 图标：42
- 组件：16

## Colors

| Token | 名称 | 分组 | 暗色值 | 说明 |
| --- | --- | --- | --- | --- |
| `--mk-accent` | 品牌强调 | semantic / brand | `#78a6ff` | 唯一品牌色，只用动作、选中与链接。 |
| `--mk-accent-strong` | 强调按压 | semantic / brand | `#5b8dff` | 强调色的按压与高优先级状态。 |
| `--mk-alpha-accent` | 强调透明层 | alpha / alpha | `rgba(120,166,255,0.28)` | 品牌色软背景与选中态。 |
| `--mk-alpha-ink` | 墨色透明层 | alpha / alpha | `rgba(242,242,244,0.14)` | 文字或图标周围的轻量遮罩。 |
| `--mk-alpha-soft` | 柔光层 | alpha / alpha | `rgba(255,255,255,0.08)` | hover、选中与轻微分层的透明层。 |
| `--mk-alpha-strong` | 强透明层 | alpha / alpha | `rgba(255,255,255,0.16)` | 需要更明确存在感的透明层。 |
| `--mk-amber-100` | Amber 100 | scale / amber | `#fef3c7` | 警告状态的原始色阶。 |
| `--mk-amber-200` | Amber 200 | scale / amber | `#fde68a` | 警告状态的原始色阶。 |
| `--mk-amber-300` | Amber 300 | scale / amber | `#fcd34d` | 警告状态的原始色阶。 |
| `--mk-amber-400` | Amber 400 | scale / amber | `#fbbf24` | 警告状态的原始色阶。 |
| `--mk-amber-50` | Amber 50 | scale / amber | `#fffbeb` | 警告状态的原始色阶。 |
| `--mk-amber-500` | Amber 500 | scale / amber | `#f59e0b` | 警告状态的原始色阶。 |
| `--mk-amber-600` | Amber 600 | scale / amber | `#d97706` | 警告状态的原始色阶。 |
| `--mk-amber-700` | Amber 700 | scale / amber | `#b45309` | 警告状态的原始色阶。 |
| `--mk-amber-800` | Amber 800 | scale / amber | `#92400e` | 警告状态的原始色阶。 |
| `--mk-amber-900` | Amber 900 | scale / amber | `#78350f` | 警告状态的原始色阶。 |
| `--mk-amber-950` | Amber 950 | scale / amber | `#451a03` | 警告状态的原始色阶。 |
| `--mk-bg` | 页面底 | semantic / surface | `#08080a` | 页面最底层，工作台与目录共用。 |
| `--mk-bg-sunken` | 下沉底 | semantic / surface | `#050506` | 代码块、空状态和画布外的下沉区域。 |
| `--mk-blue-100` | Blue 100 | scale / blue | `#dbeafe` | 品牌蓝的原始色阶，用于建立强调色。 |
| `--mk-blue-200` | Blue 200 | scale / blue | `#bfdbfe` | 品牌蓝的原始色阶，用于建立强调色。 |
| `--mk-blue-300` | Blue 300 | scale / blue | `#93c5fd` | 品牌蓝的原始色阶，用于建立强调色。 |
| `--mk-blue-400` | Blue 400 | scale / blue | `#60a5fa` | 品牌蓝的原始色阶，用于建立强调色。 |
| `--mk-blue-50` | Blue 50 | scale / blue | `#eff6ff` | 品牌蓝的原始色阶，用于建立强调色。 |
| `--mk-blue-500` | Blue 500 | scale / blue | `#3b82f6` | 品牌蓝的原始色阶，用于建立强调色。 |
| `--mk-blue-600` | Blue 600 | scale / blue | `#2563eb` | 品牌蓝的原始色阶，用于建立强调色。 |
| `--mk-blue-700` | Blue 700 | scale / blue | `#1d4ed8` | 品牌蓝的原始色阶，用于建立强调色。 |
| `--mk-blue-800` | Blue 800 | scale / blue | `#1e40af` | 品牌蓝的原始色阶，用于建立强调色。 |
| `--mk-blue-900` | Blue 900 | scale / blue | `#1e3a8a` | 品牌蓝的原始色阶，用于建立强调色。 |
| `--mk-blue-950` | Blue 950 | scale / blue | `#172554` | 品牌蓝的原始色阶，用于建立强调色。 |
| `--mk-danger` | 危险 | semantic / status | `#f2777a` | 错误、破坏性操作与对比度失败。 |
| `--mk-green-100` | Green 100 | scale / green | `#d1fae5` | 成功状态的原始色阶。 |
| `--mk-green-200` | Green 200 | scale / green | `#a7f3d0` | 成功状态的原始色阶。 |
| `--mk-green-300` | Green 300 | scale / green | `#6ee7b7` | 成功状态的原始色阶。 |
| `--mk-green-400` | Green 400 | scale / green | `#34d399` | 成功状态的原始色阶。 |
| `--mk-green-50` | Green 50 | scale / green | `#ecfdf5` | 成功状态的原始色阶。 |
| `--mk-green-500` | Green 500 | scale / green | `#10b981` | 成功状态的原始色阶。 |
| `--mk-green-600` | Green 600 | scale / green | `#059669` | 成功状态的原始色阶。 |
| `--mk-green-700` | Green 700 | scale / green | `#047857` | 成功状态的原始色阶。 |
| `--mk-green-800` | Green 800 | scale / green | `#065f46` | 成功状态的原始色阶。 |
| `--mk-green-900` | Green 900 | scale / green | `#064e3b` | 成功状态的原始色阶。 |
| `--mk-green-950` | Green 950 | scale / green | `#022c22` | 成功状态的原始色阶。 |
| `--mk-inverse-bg` | 反色底 | semantic / inverse | `#111114` | 固定在两套主题下都保持墨色的块。 |
| `--mk-inverse-ink` | 反色主文字 | semantic / inverse | `#f6f6f8` | 反色块上的主文字。 |
| `--mk-inverse-muted` | 反色次级文字 | semantic / inverse | `#a6a6b0` | 反色块上的说明文字。 |
| `--mk-line` | 描边 | semantic / line | `rgba(255,255,255,0.08)` | 默认发丝线与分区边界。 |
| `--mk-line-accent` | 强调描边 | semantic / line | `rgba(120,166,255,0.32)` | 选中项、强调控件与品牌色边界。 |
| `--mk-line-strong` | 强描边 | semantic / line | `rgba(255,255,255,0.16)` | hover、聚焦与需要更明确边界的位置。 |
| `--mk-neutral-100` | Neutral 100 | scale / neutral | `#f5f5f5` | 从纸白到近黑的通用灰阶。 |
| `--mk-neutral-200` | Neutral 200 | scale / neutral | `#e5e5e5` | 从纸白到近黑的通用灰阶。 |
| `--mk-neutral-300` | Neutral 300 | scale / neutral | `#d4d4d4` | 从纸白到近黑的通用灰阶。 |
| `--mk-neutral-400` | Neutral 400 | scale / neutral | `#a3a3a3` | 从纸白到近黑的通用灰阶。 |
| `--mk-neutral-50` | Neutral 50 | scale / neutral | `#fafafa` | 从纸白到近黑的通用灰阶。 |
| `--mk-neutral-500` | Neutral 500 | scale / neutral | `#737373` | 从纸白到近黑的通用灰阶。 |
| `--mk-neutral-600` | Neutral 600 | scale / neutral | `#525252` | 从纸白到近黑的通用灰阶。 |
| `--mk-neutral-700` | Neutral 700 | scale / neutral | `#404040` | 从纸白到近黑的通用灰阶。 |
| `--mk-neutral-800` | Neutral 800 | scale / neutral | `#262626` | 从纸白到近黑的通用灰阶。 |
| `--mk-neutral-900` | Neutral 900 | scale / neutral | `#171717` | 从纸白到近黑的通用灰阶。 |
| `--mk-neutral-950` | Neutral 950 | scale / neutral | `#0a0a0a` | 从纸白到近黑的通用灰阶。 |
| `--mk-red-100` | Red 100 | scale / red | `#fee2e2` | 危险状态的原始色阶。 |
| `--mk-red-200` | Red 200 | scale / red | `#fecaca` | 危险状态的原始色阶。 |
| `--mk-red-300` | Red 300 | scale / red | `#fca5a5` | 危险状态的原始色阶。 |
| `--mk-red-400` | Red 400 | scale / red | `#f87171` | 危险状态的原始色阶。 |
| `--mk-red-50` | Red 50 | scale / red | `#fef2f2` | 危险状态的原始色阶。 |
| `--mk-red-500` | Red 500 | scale / red | `#ef4444` | 危险状态的原始色阶。 |
| `--mk-red-600` | Red 600 | scale / red | `#dc2626` | 危险状态的原始色阶。 |
| `--mk-red-700` | Red 700 | scale / red | `#b91c1c` | 危险状态的原始色阶。 |
| `--mk-red-800` | Red 800 | scale / red | `#991b1b` | 危险状态的原始色阶。 |
| `--mk-red-900` | Red 900 | scale / red | `#7f1d1d` | 危险状态的原始色阶。 |
| `--mk-red-950` | Red 950 | scale / red | `#450a0a` | 危险状态的原始色阶。 |
| `--mk-success` | 成功 | semantic / status | `#59d99a` | 保存成功、通过校验等状态。 |
| `--mk-surface` | 一级表面 | semantic / surface | `#0f0f12` | 面板、卡片与目录项的默认底色。 |
| `--mk-surface-2` | 二级表面 | semantic / surface | `#15151a` | hover、选中行与输入框底色。 |
| `--mk-surface-3` | 三级表面 | semantic / surface | `#1c1c22` | 轨道、标签与更靠近前景的表面。 |
| `--mk-text` | 主文字 | semantic / text | `#f2f2f4` | 标题、正文与主要操作文字。 |
| `--mk-text-2` | 次级文字 | semantic / text | `#a6a6b0` | 说明、辅助信息与表单标签。 |
| `--mk-text-3` | 弱化文字 | semantic / text | `#8a8a95` | 占位、meta 与不抢注意力的注释。 |
| `--mk-warning` | 警告 | semantic / status | `#e8c069` | 需要留意但不阻止操作的状态。 |

## Icons

| Slug | 名称 | 分类 | 标签 |
| --- | --- | --- | --- |
| `alpha` | 透明层 | 文件 | alpha, color |
| `arrow-left` | 返回 | 导航 | arrow, back |
| `arrow-up-right` | 外链 | 导航 | arrow, external |
| `bolt` | 快速 | 状态 | fast, motion |
| `book` | 文档 | 文件 | docs, read |
| `braces` | 配置 | 文件 | code, config |
| `check` | 通过 | 状态 | check, success |
| `chevron-down` | 展开 | 导航 | chevron, expand |
| `chevron-right` | 前进 | 导航 | chevron, next |
| `close` | 关闭 | 导航 | close, dismiss |
| `code` | 代码 | 文件 | code, developer |
| `component` | 组件 | 导航 | nav, component |
| `copy` | 复制 | 编辑 | copy, code |
| `dot` | 状态点 | 状态 | status, dot |
| `download` | 下载 | 文件 | download, file |
| `external` | 外部 | 导航 | external, link |
| `eye` | 预览 | 编辑 | preview, view |
| `filter` | 筛选 | 编辑 | filter |
| `home` | 首页 | 导航 | nav, home |
| `info` | 说明 | 状态 | info, help |
| `layers` | 层级 | 文件 | layers, token |
| `lock` | 只读 | 状态 | lock, readonly |
| `menu` | 菜单 | 导航 | nav, mobile |
| `monitor` | 跟随系统 | 主题 | theme, system |
| `moon` | 暗色 | 主题 | theme, dark |
| `motion` | 动效 | 导航 | nav, motion |
| `palette` | 色板 | 导航 | nav, color |
| `pencil` | 重命名 | 编辑 | edit, rename |
| `plus` | 新增 | 编辑 | add, create |
| `redo` | 重做 | 编辑 | history, redo |
| `reset` | 重置 | 编辑 | history, reset |
| `save` | 保存 | 编辑 | save, preset |
| `scale` | 色阶 | 文件 | scale, color |
| `search` | 搜索 | 编辑 | search, filter |
| `shapes` | 图标 | 导航 | nav, icon |
| `sliders` | 调节 | 编辑 | settings, filter |
| `sun` | 亮色 | 主题 | theme, light |
| `trash` | 删除 | 编辑 | delete, danger |
| `type` | 字体 | 导航 | nav, type, token |
| `undo` | 撤销 | 编辑 | history, undo |
| `upload` | 导入 | 文件 | upload, import |
| `warning-triangle` | 警告 | 状态 | alert, warning |

## Components

| Slug | 名称 | 分类 | 状态 | Token |
| --- | --- | --- | --- | --- |
| `alert` | Alert · 警告提示 | Feedback | stable | `--mk-accent`, `--mk-accent-soft`, `--mk-success`, `--mk-success-soft`, `--mk-warning`, `--mk-warning-soft`, `--mk-danger`, `--mk-danger-soft`, `--mk-line`, `--mk-surface`, `--mk-text`, `--mk-text-2`, `--mk-radius-sm`, `--mk-shadow-1` |
| `avatar` | Avatar · 头像 | Data Display | stable | `--mk-accent`, `--mk-accent-soft`, `--mk-surface-2`, `--mk-surface-3`, `--mk-line`, `--mk-text`, `--mk-text-2`, `--mk-radius-pill`, `--mk-control-sm`, `--mk-control-md`, `--mk-control-lg` |
| `badge` | Badge · 徽标 | Data Display | stable | `--mk-accent`, `--mk-accent-soft`, `--mk-success`, `--mk-warning`, `--mk-danger`, `--mk-surface-3`, `--mk-text-2`, `--mk-radius-pill`, `--mk-font-mono` |
| `button` | Button · 按钮 | Actions | stable | `--mk-accent`, `--mk-accent-strong`, `--mk-bg`, `--mk-text`, `--mk-surface-2`, `--mk-line`, `--mk-line-strong`, `--mk-radius-sm`, `--mk-control-md`, `--mk-dur-fast` |
| `checkbox-radio` | Checkbox / Radio · 勾选与单选 | Forms | stable | `--mk-accent`, `--mk-bg`, `--mk-surface`, `--mk-text`, `--mk-text-2`, `--mk-text-3`, `--mk-line-strong`, `--mk-danger`, `--mk-radius-xs`, `--mk-control-md` |
| `dialog` | Dialog · 对话框 | Overlays | stable | `--mk-surface`, `--mk-text`, `--mk-text-2`, `--mk-line-strong`, `--mk-bg`, `--mk-shadow-3`, `--mk-radius-md`, `--mk-space-6` |
| `dropdown` | Dropdown · 下拉菜单 | Overlays | stable | `--mk-surface`, `--mk-surface-2`, `--mk-text`, `--mk-text-2`, `--mk-text-3`, `--mk-line`, `--mk-line-strong`, `--mk-accent`, `--mk-danger`, `--mk-radius-sm`, `--mk-shadow-2`, `--mk-space-2`, `--mk-z-overlay` |
| `input` | Input · 输入框 | Forms | stable | `--mk-surface`, `--mk-surface-2`, `--mk-text`, `--mk-text-2`, `--mk-text-3`, `--mk-line-strong`, `--mk-accent`, `--mk-danger`, `--mk-radius-sm`, `--mk-control-md` |
| `pagination` | Pagination · 分页 | Navigation | stable | `--mk-accent`, `--mk-accent-soft`, `--mk-text`, `--mk-text-2`, `--mk-text-3`, `--mk-line`, `--mk-line-strong`, `--mk-surface`, `--mk-radius-sm`, `--mk-control-sm`, `--mk-dur-fast` |
| `progress` | Progress · 进度条 | Feedback | stable | `--mk-accent`, `--mk-surface-3`, `--mk-text-3`, `--mk-text`, `--mk-font-mono`, `--mk-radius-pill`, `--mk-dur-base`, `--mk-ease` |
| `select` | Select · 选择器 | Forms | stable | `--mk-surface`, `--mk-surface-2`, `--mk-text`, `--mk-text-3`, `--mk-line-strong`, `--mk-accent`, `--mk-radius-sm`, `--mk-control-md` |
| `slider` | Slider · 滑块 | Forms | stable | `--mk-accent`, `--mk-accent-strong`, `--mk-bg`, `--mk-surface`, `--mk-text`, `--mk-text-2`, `--mk-text-3`, `--mk-line`, `--mk-line-strong`, `--mk-radius-pill`, `--mk-control-md`, `--mk-dur-fast` |
| `switch` | Switch · 开关 | Forms | stable | `--mk-accent`, `--mk-accent-soft`, `--mk-surface-2`, `--mk-text`, `--mk-text-2`, `--mk-text-3`, `--mk-line-strong`, `--mk-radius-pill`, `--mk-control-md`, `--mk-dur-fast` |
| `tabs` | Tabs · 标签页 | Navigation | stable | `--mk-accent`, `--mk-text`, `--mk-text-2`, `--mk-text-3`, `--mk-line`, `--mk-surface-2`, `--mk-radius-xs` |
| `toast` | Toast · 轻提示 | Feedback | stable | `--mk-inverse-bg`, `--mk-inverse-ink`, `--mk-inverse-muted`, `--mk-success`, `--mk-danger`, `--mk-shadow-2`, `--mk-radius-sm`, `--mk-z-toast` |
| `tooltip` | Tooltip · 工具提示 | Overlays | stable | `--mk-inverse-bg`, `--mk-inverse-ink`, `--mk-inverse-muted`, `--mk-shadow-2`, `--mk-radius-sm`, `--mk-font-sans`, `--mk-dur-fast` |
