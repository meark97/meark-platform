# 贡献指南

这是个人站群仓库，默认只有维护者 `meark97` 直接提交。外部贡献先开 Issue 说明动机与范围，得到确认后再提 PR；未确认的大改动可能被直接关闭。

## 环境

| 项 | 要求 |
|---|---|
| Node | ≥ 22（当前验证 22.23.2） |
| 包管理器 | Yarn 1.22.22，根 `package.json` 已写 `packageManager`；不要混用 npm / pnpm |
| Cloudflare | 部署需要 `wrangler login`；本地开发不需要账号 |
| 浏览器 | 视觉回归需要 Chromium（`npx playwright install chromium` 或本机 Chrome） |

```bash
yarn install
yarn db:migrate:local
yarn dev:api        # 终端 A：8787
yarn dev:admin      # 终端 B：5174
yarn db:seed:local  # 可选：导入现有 wiki / blocks / settings
```

完整命令与端口见 [docs/development.md](docs/development.md)。

## 分支与提交

- 从 `main` 切短分支：`feat/...`、`fix/...`、`docs/...`、`chore/...`。
- 提交信息用中文，建议 `类型(范围): 结果`，例如 `fix(admin): 身份卡显示 GitHub 登录`。
- 一个提交只做一件事；格式化、重命名、功能改动不要混在一起。
- 不提交 `dist/`、`.wrangler/`、`.dev.vars`、`.env*`、`.visual-diff/`；这些已在 `.gitignore`。
- 不提交密钥。`GITHUB_CLIENT_SECRET`、`SESSION_SECRET` 只走 `wrangler secret put`。

## 改动流程

1. **先说清范围**：改哪个端、影响哪些页面 / 接口 / 表。
2. **读约束**：视觉改动读 [theme-boundary](docs/theme-boundary.md)；接口改动读 [api](docs/api.md)；表结构读 [data-model](docs/data-model.md)。
3. **实现**：保持类型完整，不写 `any`；业务逻辑与 UI 分离；不复制粘贴跨站样式。
4. **自检**：至少跑与该端相关的类型检查与构建；视觉改动跑 `design:check` 与 `visual:check`。
5. **同步文档**：改 API / 表 / 命令 / 视觉规则时，更新对应文档与 [docs/README](docs/README.md) 的“最后核对”。
6. **提 PR**：填 `.github/pull_request_template.md`，写清“改了什么、为什么、怎么验、有什么风险”。

## 质量闸门

| 闸门 | 命令 | 何时必须过 |
|---|---|---|
| 类型 | `yarn typecheck:all` | 每次提交前 |
| 构建 | `yarn build:admin` / `build:web` / `build:wiki` / `build:blocks` | 改到对应端时 |
| 设计边界 | `yarn design:check` | 改任何 CSS / 页面 / contract 时 |
| 线上 SEO | `yarn design:check:seo` | 部署后、改 meta 时 |
| 视觉回归 | `yarn visual:check` | 改首屏或共享令牌时 |
| 数据库 | `yarn db:migrate:local` | 新增迁移后 |
| 提交钩子 | `yarn hooks:install` | 首次 clone 后装一次 |

`design:check` 的红项是阻断项；`WARN` 只记录不阻断（例如跨境 TTFB 导致的性能超标）。不要为了变绿去改阈值或挑数据。

## 代码约定

- **TypeScript 严格模式**：`strict`、`noUncheckedIndexedAccess`、`verbatimModuleSyntax` 已开；类型收窄优先于断言。
- **禁止 `any`**：确实无法表达时用 `unknown` + 类型守卫，并在 PR 里说明。
- **不写无意义注释**：注释解释“为什么”，不解释“这行在做什么”。
- **分层**：Worker 路由只做校验与编排；SQL 进 `packages/db`；Markdown 渲染进 `packages/content`；设计令牌进 `packages/design`。
- **错误文案**：说清“发生了什么 + 为什么 + 怎么改”，不写“操作失败”。
- **时间**：统一存 ISO 8601 UTC 字符串，展示层再按本地时区格式化。
- **依赖**：能不加就不加；新增依赖要说明体积、许可证与替代方案。

## 视觉改动

1. 先判断动的是**值**还是**用法**：
   - 值（色值、px、字号、圆角、时长）→ 共享层，必须改 `packages/design/src/tokens.css`，亮暗两套都写。
   - 用法（选档、密度、组合、文案）→ 特色层，改 `apps/<site>/site.contract.json` 并说明。
2. 不允许在页面里写死颜色 / 字号 / 间距；已有字面量由 `docs/design-baseline.json` ratchet，只能减不能增。
3. 新组件先看 `packages/design/src/recipes.css` 有没有基础件；站点专属组件用固定前缀：`wb-` / `wk-` / `bl-` / `ad-`。
4. 改完跑 `yarn design:check`；首屏变化再跑 `yarn visual:check`，确认差异是预期的再 `visual:update`。
5. 对比度、焦点环、减弱动效是底线，不接受“下个版本修”。

## 数据库与 API 改动

- 表结构：先改 `packages/db/migrations/*.sql`，再同步 `packages/db/src/schema.ts`，两者字段必须一致；迁移只增不删，破坏性变更单独写并先导出。
- 查询：统一放 `packages/db/src/queries.ts`，返回面向前端的普通对象，不把 Drizzle 行类型漏到路由层。
- 接口：在 `apps/admin/worker/routes/*` 里加 zod 校验；写操作必须 `writeAudit`；同步更新 [docs/api.md](docs/api.md)。
- 新接口默认要求会话 + `x-meark-request: admin`；只有明确公开的只读接口可以豁免，并在文档里写明原因。
- 新字段要考虑旧数据：给默认值、读取时兜底，不在请求路径做昂贵迁移。

## 文档改动

- 文档状态只有“现状 / 规范 / 历史”三种，写在 [docs/README](docs/README.md)。
- 不把计划写成现状；未上线内容放“未开始 / 已知限制”。
- 命令必须能按文档给出的路径直接复制执行；Wrangler 命令明确进 `apps/admin`，其余默认在仓库根目录。
- 改完在 PR 里勾选“文档已同步”。

## PR 自查

- [ ] 范围单一，标题能说清结果
- [ ] 类型检查与对应构建通过
- [ ] `design:check` 全绿（视觉改动另跑 `visual:check`）
- [ ] 新增 / 修改的接口、表、命令已写进文档
- [ ] 没有提交密钥、构建产物、本地缓存
- [ ] 破坏性变更写清回滚方式

## 许可

私有项目，默认保留所有权利。提交 PR 即表示同意以相同条款授权维护者使用该贡献。
