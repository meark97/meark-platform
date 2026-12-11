# 文档索引

本目录按 GitHub 仓库的常见组织方式拆分：根目录放入口与社区健康文件，`docs/` 放长期维护的技术文档；一篇文档只回答一类问题，避免 README 变成大杂烩。

## 怎么读

| 你是谁 / 要做什么 | 阅读顺序 |
|---|---|
| 第一次接触项目 | [README](../README.md) → [architecture](architecture.md) → [development](development.md) |
| 要改后台或写 API | [architecture](architecture.md) → [data-model](data-model.md) → [api](api.md) → [admin](admin.md) |
| 要接公开 API | [public-api](public-api.md) → [architecture](architecture.md) §4.5 |
| 要改视觉 | [AGENTS.md](../AGENTS.md) → [design-rules](design-rules.md) → [design-system](design-system.md) → [ui-spec](ui-spec.md) → [theme-boundary](theme-boundary.md) |
| 要改主站 / 知识库 / 设计语言库 | [web](web.md) / [wiki](wiki.md) / [design-v0.4-scope](design-v0.4-scope.md) / [design-v1-acceptance](design-v1-acceptance.md)；旧版积木见 [blocks](blocks.md) |
| 要部署或排障 | [deployment](deployment.md) → [auth](auth.md) → [development](development.md) |
| 要复刻某个页面 | 对应站点文档的“页面结构 + 视觉规格 + 验收清单”三节 |

## 状态图例

文档头部或表格里的状态只有三种，含义固定：

- **现状**：描述代码此刻的行为，允许被代码推翻；发现不一致先改文档或改代码。
- **规范**：约束以后必须怎么写，不保证现网已全部满足；未满足项列在“已知偏差”。
- **历史**：某次验收 / 决策的快照，不再随代码更新，只用于追溯。

## 文档清单

| 文档 | 状态 | 读者 | 回答什么 | 最后核对 |
|---|---|---|---|---|
| [architecture.md](architecture.md) | 现状 | 所有人 | 为什么是七个 Worker、共享 D1、写入时渲染；请求怎么流动 | 2026-12-06 |
| [data-model.md](data-model.md) | 现状 | 后端 / 数据 | 七张表长什么样、JSON 字段怎么约定、迁移怎么加 | 2026-12-06 |
| [api.md](api.md) | 现状 | 前后端 | 后台写 API 的入参、返回、错误码、鉴权头；设计站只保留 410 与 health | 2026-12-06 |
| [public-api.md](public-api.md) | 现状 | 前后端 / 外部消费者 | `api.meark.cn` 公开只读接口、CORS、缓存与扩展步骤 | 2026-12-06 |
| [lab.md](lab.md) | 现状 | 前端 / 设计 | `lab.meark.cn` 占位页的结构、视觉规格、响应式与正式化清单 | 2026-12-04 |
| [auth.md](auth.md) | 现状 | 运维 / 后端 | GitHub OAuth 怎么走、会话怎么签、Access 还留了什么 | 2026-11-30 |
| [deployment.md](deployment.md) | 现状 | 运维 | 资源 ID、变量、DNS 顺序、部署与回滚 | 2026-12-06 |
| [development.md](development.md) | 现状 | 开发者 | 本地怎么起、命令做什么、质量闸门怎么过 | 2026-12-06 |
| [admin.md](admin.md) | 现状 | 前端 / 设计 | 后台七个页面各有什么、交互与视觉规范 | 2026-12-01 |
| [web.md](web.md) | 现状 | 前端 / 设计 | 主站页面顺序、资料字段、视觉与验收 | 2026-12-01 |
| [wiki.md](wiki.md) | 现状 | 前端 / 设计 | 知识库路由、文章渲染、目录与相关阅读 | 2026-12-01 |
| [blocks.md](blocks.md) | 历史 | 前端 / 设计 | 旧版积木库数据、筛选、抽屉、组合与 demo 约定；v1 见 design-v1-acceptance | 2026-12-06 |
| [design-v1-acceptance.md](design-v1-acceptance.md) | 规范 | 前端 / 设计 | MeArk Design v1 的范围、20 条验收、manifest 与 CI | 2026-12-06 |
| [design-v1-implementation.md](design-v1-implementation.md) | 现状 | 前端 / 设计 | MeArk Design v1 的文件树、数据流、Colors/Icons 交互、导出与复刻步骤 | 2026-12-06 |
| [design-v0.2-scope.md](design-v0.2-scope.md) | 已执行 | 前端 / 运维 | v0.2 线上身份收口的目标、边界、验收、执行状态与回滚 | 2026-12-06 |
| [design-v0.2-implementation.md](design-v0.2-implementation.md) | 已执行 | 前端 / 运维 | v0.2 的 Worker、301、API 410、D1 迁移、发布顺序与执行结果 | 2026-12-06 |
| [design-v0.3-scope.md](design-v0.3-scope.md) | 规范 | 前端 / 设计 | v0.3 的 8 个组件、全站文档导航、右对齐导航、主题下拉、AntD 式首页、三栏组件壳、40 条验收与完成定义 | 2026-12-06 |
| [design-v0.3-implementation.md](design-v0.3-implementation.md) | 现状 | 前端 / 设计 | v0.3 的数据 schema、生成器、全站文档导航、右对齐导航、主题下拉、AntD 式首页、三栏组件壳、组件行为、新增组件步骤与验证记录 | 2026-12-06 |
| [design-v0.4-scope.md](design-v0.4-scope.md) | 已发布 | 前端 / 设计 | v0.4 Motion v0.1 的 token、三类场景、reduced-motion、响应式与 M-01–M-14 验收 | 2026-12-07 |
| [design-v0.4-implementation.md](design-v0.4-implementation.md) | 现状 | 前端 / 设计 | Motion 页面的文件地图、状态机、dialog / 顺序动画 / reduced-motion 实现、复刻步骤与验证记录 | 2026-12-07 |
| [design-v0.5-scope.md](design-v0.5-scope.md) | 已发布 | 前端 / 设计 | v0.5 Components v0.2 的 Switch / Slider / Dropdown / Pagination、12 组件统计与 C-01–C-22 验收 | 2026-12-07 |
| [design-v0.5-implementation.md](design-v0.5-implementation.md) | 已发布 | 前端 / 设计 | 四个新组件的数据、状态机、CSS、可复制代码、响应式修正、复刻步骤与本地验收记录 | 2026-12-07 |
| [design-v0.5.1-fixes.md](design-v0.5.1-fixes.md) | 已发布 | 前端 / 设计 | v0.5.0 线上发现的 Switch 白点偏移与 Dropdown 菜单位置错误的根因、修复、几何验收与发布记录 | 2026-12-07 |
| [design-v0.5.2-qa.md](design-v0.5.2-qa.md) | 已发布 | 前端 / 设计 | v0.5.2 的 UI 几何 / 动效门禁、组件级视觉基线、窄屏 Tooltip 修复与验证边界 | 2026-12-07 |
| [design-v0.6-components.md](design-v0.6-components.md) | 已发布 | 前端 / 设计 | v0.6 Components v0.3 的 Badge / Avatar / Alert / Progress、16 组件统计、窄屏 API 表与 600 项 UI / 54 张基线验收 | 2026-12-07 |
| [design-v0.6.1-code-splitting.md](design-v0.6.1-code-splitting.md) | 已发布 | 前端 / 设计 | v0.6.1 路由懒加载边界、加载态、首屏 296.73 kB、615 项 UI 与 54 张基线验收 | 2026-12-07 |
| [design-v0.6.2-safe-deletion.md](design-v0.6.2-safe-deletion.md) | 已发布 | 前端 / 设计 | v0.6.2 安全删码、可证明不可达文件、属性测试反例、发布与线上验收 | 2026-12-11 |
| [design-v0.6.3-legacy-assets.md](design-v0.6.3-legacy-assets.md) | 已发布 | 前端 / 设计 | v0.6.3 旧特效 demo / 预览图 / legacy token 退役，旧 URL 301 与线上验收 | 2026-12-11 |
| [design-rules.md](design-rules.md) | 规范 | 设计 / 前端 | 7 条规则的检查口径、基线策略、迁移顺序 | 2026-12-06 |
| [design-system.md](design-system.md) | 现状 | 设计 / 前端 | 令牌全集、组件配方、六站材质、复刻清单 | 2026-12-06 |
| [ui-spec.md](ui-spec.md) | 规范 | 设计 / 前端 | 语义层、间距、排版、组件六态、布局硬规则 | 2026-12-06 |
| [theme-boundary.md](theme-boundary.md) | 规范 | 设计 / 前端 | 共享层 / 特色层边界、合同口径、怎么判违规 | 2026-12-06 |
| [audit-2026-11-22.md](audit-2026-11-22.md) | 历史 | 设计 / 运维 | 2026-11-22 验收证据、11-30 后台重做与 12-01 公开站交互记录 | 2026-12-01 |

根目录的社区健康文件：

- [AI_CONTEXT.md](../AI_CONTEXT.md)：给外部 AI 的最小上下文包，先读这一份，再按任务读下面的文档。
- [CONTRIBUTING.md](../CONTRIBUTING.md)：环境、分支、提交、质量闸门、设计改动流程。
- [SECURITY.md](../SECURITY.md)：漏洞报告、密钥、部署侧安全清单、已知限制。
- [CHANGELOG.md](../CHANGELOG.md)：按 Keep a Changelog 记录的变更。

## 写作约定

1. **一篇文档一个主题**：架构不抄表结构，API 不抄鉴权流程；用链接串起来。
2. **先写现状，再写规范**：现状必须能被代码验证；规范另开文档或明确标注。
3. **命令可复制**：按文档给出的工作目录直接执行；Wrangler 命令进 `apps/admin`，其余默认在仓库根目录。
4. **数字带出处**：色值、字号、限额写具体值，并说明来自 `tokens.css`、`site.contract.json` 还是代码常量。
5. **改完代码同步文档**：至少改对应文档与本表的“最后核对”；涉及跨端行为时同时改 [architecture](architecture.md)。
6. **不把计划写成现状**：未上线的功能放进“未开始 / 已知限制”，不要用现在时描述。
