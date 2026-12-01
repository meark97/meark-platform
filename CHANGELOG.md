# 变更记录

格式参考 [Keep a Changelog](https://keepachangelog.com/zh-CN/1.1.0/)。仓库尚未打 semver tag，**用发布日期作为版本标识**；同一日期内按改动类型分组。

## [Unreleased]

_暂无。_

## 2026-12-01

### Added

- 文档体系重构：`README`、`CONTRIBUTING`、`SECURITY`、`CHANGELOG` 与 `docs/` 索引；新增数据模型、API、鉴权、部署、开发、后台、主站、知识库八篇文档。
- 新增 `AI_CONTEXT.md`：给外部 AI 的最小上下文包，含技术动机、边界、数据与 API 摘要、鉴权、视觉口径和工作规则。
- 根脚本 `typecheck:all` 与 `db:migrate:remote`，补齐四端类型检查与线上迁移入口。
- 公开三站阶段 4 交互：web 首屏 reveal、作品浮层、筛选空态、复制邮箱 Toast；wiki 标签筛选、阅读进度、TOC 高亮、代码复制；blocks 过滤过渡、图片骨架、空态图标、复制 Toast、组合输出淡入。
- blocks 页头补“跳到主内容”；三站统一 skip link、`:active`、reduced-motion，web / wiki 增加 `@view-transition` 页面过渡。

### Fixed

- 后台身份卡把 GitHub 会话显示成“Cloudflare Access”，现在区分 `github / access / dev`。
- 后台概览媒体统计脚注从“存于 R2 的对象”改为“KV / R2 里的对象”，与当前 KV 落地一致。
- 后台封面字段标签、媒体删除确认与积木库说明文案不再写死 R2 / 空格键，与实际行为一致。
- web 首页 `hero` 收窄为非空类型，`wb-run` 过滤改用 `HTMLElement`，`yarn typecheck:all` 恢复全绿。

### Docs

- 修正 README 的媒体上限（10 MB，不是 25 MB）、命令表、部署现状与已知限制。
- 修正架构文档的鉴权、缓存失效、`run_worker_first` 与迁移命令。
- 修正积木库文档：静态预览图、桌面 3 列网格、42rem 抽屉、56rem 组合面板、页头 3 项。
- 补阶段 4 记录：`docs/web.md` §10、`docs/wiki.md` §11、`docs/blocks.md` §12、`docs/audit-2026-11-22.md` §14.11；截图 14 张。

### Deployed

- admin `99ef093c`、web `ddaeae80`、wiki `0b9c430f`、blocks `55e65626`；四站首屏 200，admin `/api/health` 200，blocks API 20 条。
- 回滚基线：admin `840f29c2`、web `0bd59793`、wiki `95496b1b`、blocks `5ec61d79`。

## 2026-11-30

### Added

- 后台控制台整体重做：14.5rem 侧栏 + 面包屑顶栏；自绘 `Select`、`Switch`、`confirmAction`、`ToastHost`；表单页改为“分区导航 + 扁平表单”，去掉卡片套卡片。
- 视觉基线扩到 16 张（四站 × 1440/375 × 暗/亮），`visual:check` 阈值 0.02%。
- 线上性能实测写回四份 `site.contract.json` 的 `perfBudget.measured`。

### Changed

- 站群视觉统一：主站改为联系表结构；wiki 改为“纸”材质；blocks 改为玻璃台面；四站页脚与导航收口。
- 后台表格、按钮、状态点、危险确认、空态、加载态按控制台语言重写，不再套营销页配方。

### Fixed

- 后台 dev proxy 的 `"/media"` 前缀误伤 SPA 路由 `/media`，改为 `"/media/"`。
- 移动端设置页两栏未塌缩、表格操作列被切掉、toast 出现不可点的关闭图标等 18 项。

### Deployed

- web `0bd59793`、wiki `95496b1b`、blocks `5ec61d79`、admin `840f29c2`；四站首屏 200。

## 2026-11-27

### Added

- B 档视觉：一站点一材质（web 光晕 / wiki 纸 / blocks 玻璃 / admin 终端）、主站滚动叙事、`--mk-accent-2` 第二强调色。
- 自托管 Inter / JetBrains Mono 拉丁子集；web / wiki 静态资源加 `immutable` 缓存头。

### Changed

- 20 个积木 demo 全部跟随双主题；撤销 `bl-preview-frame` 例外，新增 V-10 校验。

## 2026-11-23

### Added

- blocks 的 20 个 demo 改为 `light-dark()` / `var()` 双主题；V-10 检查画布与 `--mk-accent-2` 逐主题一致。

## 2026-11-22

### Added

- monorepo 初始化：`apps/{admin,web,wiki,blocks}`、`packages/{design,db,content}`。
- D1 六表 + Drizzle schema + SQL 迁移；GitHub OAuth 会话与 KV 媒体兜底。
- 后台 MVP：文章 CRUD、分屏预览、媒体上传删除、资料整页编辑、站点设置、积木上下架、审计日志。
- 主站、知识库、积木库迁入本仓库并上线四个自定义域。
- 设计系统卡点：四份 `site.contract.json`、V-01–V-10、字面量基线、pre-commit、CI。
- 亮色主题跟随系统；视觉回归基线 8 张起步。

### Changed

- 后台鉴权从 Cloudflare Access 改为 GitHub OAuth（Access 免费版要求绑卡），Access 校验代码保留但未启用。
- 媒体存储从 R2 降级到 KV（R2 未开通），接口行为保持一致。

### Fixed

- `--mk-text-3` 提亮到满足 AA；页脚统一三段式；blocks 卡片圆角与半透明底回档。
