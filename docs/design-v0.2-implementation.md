# MeArk Design v0.2 实现方案（线上身份迁移）

> 状态：已执行 · 最后核对 2026-12-06
> 执行状态：线上部署、旧域名切换、D1 迁移、admin/api 部署、最终文案与 OG 重部署、冒烟、视觉基线与文档已完成；发布 commit 已打 `meark-design-v0.2.0` annotated tag。
> 适用：把本地 v0.1.0 部署为 `design.meark.cn`，并完成 Worker、301、公开 API 与 D1 的 `blocks` → `design` 迁移。
> 范围与验收见 [design-v0.2-scope](design-v0.2-scope.md)；v1 功能细节见 [design-v1-implementation](design-v1-implementation.md)。

## 0. 执行结果（2026-12-06）

### 0.1 本地闸门

| 命令 | 结果 |
|---|---|
| `yarn typecheck:all` | 通过 |
| `yarn design:check` | 30 项，红 0 |
| `yarn design:rules` | 43 项，红 0 / 黄 0 |
| `yarn build:design` | 通过，45 modules |
| `yarn guard:all` | 通过 |
| `yarn workspace @meark/admin test` | 7 项通过 |
| 两个 `wrangler deploy --dry-run` | 通过 |
| D1 迁移临时 SQLite 验证 | `blocks` / `settings` 均为 `design`，默认值已变 |

### 0.2 线上版本

| 资源 | 结果 |
|---|---|
| `meark-design` | `3e702b7a-ae14-40db-93ac-281400845885`，`design.meark.cn` |
| `meark-blocks` | `1d260269-b313-40a5-b995-fbe810e6bc14`，跳转版本 |
| `meark-blocks` 回滚点 | `84dda5e2-2ce8-48ca-8e17-0302c74d6455` |
| `meark-admin` | `5c2e377b-87a4-4e1a-a230-3dd649e87073` |
| `meark-api` | `8ad0e6d0-088b-4101-9efa-30fdbc4299c0` |

### 0.3 D1

- 迁移前：`blocks` 20 行 `blocks`；`settings` 5 行 `blocks`。
- 备份：`apps/admin/.wrangler/backup-2026-12-06-pre-design.sql`（108K）。
- 迁移：`0004_design_site_identity.sql`，8 条命令，5.12ms。
- 迁移后：`blocks` 20 行全部 `design`，`site='blocks'` 为 0；`settings` 为 `design` 5 / `web` 5 / `wiki` 5。

### 0.4 线上验收

- `yarn smoke` 7 项全部 PASS：admin health、web home、wiki home、design home、design API 410、旧域名 301、旧 API 410。
- `design.meark.cn` 首页 / `/colors` 200；`/api/blocks` 410；`/api/health` 200；canonical / OG 为 design。
- 旧域名 `/` 301 到新域名 `/`；`/colors?x=1` 301 保留 path/query；`/favicon.svg` 301；`/api/blocks` 410。
- admin health 200；API 对 `Origin: https://design.meark.cn` 返回 ACAO，对旧 `blocks` Origin 不返回。
- 1440 / 390 浏览器加载 200，无控制台 error；移动导航显示 `MeArk Design v0.2 · 2026`；旧深链最终落到 `https://design.meark.cn/colors?x=1`。
- `visual:update` 重建 16 张基线（Chromium 159），`visual:check` 连续两次全部 0 px；旧 `blocks` 基线文件已删除。

### 0.5 发布

- 三个提交：身份迁移、视觉基线、文档收口；`meark-design-v0.2.0` annotated tag 打在文档提交上。

## 1. 目标架构

```text
design.meark.cn  →  Worker meark-design   →  dist 静态资源
                         └─ /api/blocks  →  410
                         └─ /api/health  →  200

blocks.meark.cn  →  Worker meark-blocks   →  301 /api 除外
                         └─ /api/*       →  410

admin.meark.cn/api/blocks  →  D1 meark.blocks(site='design')
```

三个边界必须同时成立：

1. `meark-design` 是新 Worker，不继承 `meark-blocks` 的 D1 绑定。
2. `meark-blocks` 不再是站点 Worker，只做 301 与 API 410。
3. 后台 `POST /api/blocks` 保留，但它的站点字段从 `blocks` 改成 `design`；公开 `GET /api/blocks` 不再存在。

## 2. 资源决策表

| 资源 | v0.1 现状 | v0.2 目标 | 备注 |
|---|---|---|---|
| 域名 | `blocks.meark.cn` | `design.meark.cn` | 旧域名保留，只做跳转 |
| Worker | `meark-blocks` | `meark-design` | 新建；旧 Worker 保留名字 |
| 旧 Worker 代码 | SPA + `/api/blocks` | 纯 301 + API 410 | 不再绑定 D1 / ASSETS |
| D1 绑定 | design Worker 绑 `DB` | design Worker 不绑 D1 | v1 不读 D1 |
| D1 数据 | `site='blocks'` | `site='design'` | `blocks` 与 `settings` 都迁 |
| 公开 API | `GET /api/blocks` 200 | 新旧域名均 410 | 不再返回积木数据 |
| 后台导入 | `POST /api/blocks` 写 blocks | 同路径写 design | 路径名保留，避免改后台客户端 |
| canonical | blocks | design | `index.html` 与 `site.contract.json` |
| CORS | 允许 blocks | 允许 design | `apps/api` 的默认白名单与 wrangler 变量 |
| tag | `meark-design-v0.1.0` | `meark-design-v0.2.0` | 验收后创建 |

## 3. 文件变更清单

### 3.1 Worker 与部署

| 文件 | 动作 | 内容 |
|---|---|---|
| `apps/design/wrangler.toml` | 修改 | `name = "meark-design"`；route 改 `design.meark.cn`；删除 `[[d1_databases]]`；保留 `[assets]` 与 `run_worker_first = ["/api/*"]` |
| `apps/design/wrangler.redirect.toml` | 新增 | `name = "meark-blocks"`；`main = "worker/redirect.ts"`；route `blocks.meark.cn`；不绑 D1 / ASSETS |
| `apps/design/worker/index.ts` | 重写 | 只保留 ASSETS 与 `/api/*` 处理；删除 DB、observability、SITE_KEY 引用 |
| `apps/design/worker/redirect.ts` | 新增 | 旧域名 301；`/api/*` 410；非 GET/HEAD 405 |
| `apps/design/package.json` | 修改 | 移除 `@meark/db`、`@meark/observability`、`@meark/sites`；新增 `deploy:redirect`；版本改 `0.2.0` |
| `package.json` | 修改 | 新增 `deploy:design:redirect` 快捷命令 |

`apps/design/wrangler.toml` 目标内容：

```toml
name = "meark-design"
main = "worker/index.ts"
compatibility_date = "2026-11-01"
compatibility_flags = ["nodejs_compat"]

[assets]
directory = "./dist"
binding = "ASSETS"
not_found_handling = "single-page-application"
run_worker_first = ["/api/*"]

[[routes]]
pattern = "design.meark.cn"
custom_domain = true
```

`apps/design/wrangler.redirect.toml` 目标内容：

```toml
name = "meark-blocks"
main = "worker/redirect.ts"
compatibility_date = "2026-11-01"
compatibility_flags = ["nodejs_compat"]

[[routes]]
pattern = "blocks.meark.cn"
custom_domain = true
```

不要在 `wrangler.redirect.toml` 里保留 `[assets]` 或 D1 绑定。旧 Worker 只应能跳转，不能再回源到旧 SPA。

### 3.2 站点身份与内容

| 文件 | 动作 | 内容 |
|---|---|---|
| `packages/sites/src/index.ts` | 修改 | `blocks` 条目改成 `design`；`name = "meark-design"`、`label = "设计语言库"`、`host = "design.meark.cn"`；新增 `SITE_KEY.DESIGN`，删除 `SITE_KEY.BLOCKS` |
| `packages/db/src/schema.ts` | 修改 | `blocks.site` 默认值 `blocks` → `design`；注释同步 |
| `packages/db/migrations/0004_design_site_identity.sql` | 新增 | 重建 `blocks` 表并把 `blocks` / `settings` 的 site 值迁到 `design` |
| `apps/design/index.html` | 修改 | `canonical`、`og:url`、`og:image` 都改 `https://design.meark.cn/...` |
| `apps/design/site.contract.json` | 修改 | `site = "design.meark.cn"`；`seoTitlePattern` 保持 `{name} · MeArk Design` |
| `apps/design/src/v1/pages/HomePage.tsx` | 修改 | 删除“v1 只做本地与预览验收”的页脚文案，改成设计语言站定位；不改其他 UI |
| `apps/design/docs/generated-catalog.md` | 不手改 | 仍由 `scripts/design-content.mjs` 生成 |

`packages/sites` 目标条目：

```ts
{
  key: "design",
  name: "meark-design",
  label: "设计语言库",
  host: "design.meark.cn",
  accent: "#78a6ff",
  kind: "design",
}
```

`accent` 取当前 `packages/design/src/tokens.css` 的 `--mk-accent`。不要在 v0.2 顺便调整视觉色。

### 3.3 后台与 API

| 文件 | 动作 | 内容 |
|---|---|---|
| `apps/admin/worker/routes/blocks.ts` | 修改 | `z.literal(SITE_KEY.DESIGN)`；审计 target 改为 design |
| `apps/admin/scripts/blocks-source.ts` | 修改 | 输出 `site: SITE_KEY.DESIGN` |
| `apps/admin/scripts/blocks-sql.ts` | 修改 | archive sweep 条件改为 `site = 'design'`，用 `SITE_KEY.DESIGN` 生成 SQL，不写裸字面量 |
| `apps/admin/scripts/seed-local.ts` | 修改 | 设置项改为 design；`site_name` 改 `meark-design` |
| `apps/admin/src/pages/Settings.tsx` | 修改 | `SITE_KEY.DESIGN`，标签改“设计语言库” |
| `apps/admin/src/pages/Dashboard.tsx` | 修改 | “积木” KPI 改“设计资产”；站点说明改 `web · wiki · design` |
| `apps/admin/test/blocks-sql.test.mjs` | 修改 | fixture 的 `site` 改 `design`；断言 archive SQL 使用 design |
| `apps/api/src/lib/cors.ts` | 修改 | 默认白名单把 `https://blocks.meark.cn` 换成 `https://design.meark.cn` |
| `apps/api/wrangler.toml` | 修改 | `ALLOWED_ORIGINS` 同步替换 |

`apps/admin/worker/routes/blocks.ts` 的路径仍是 `/api/blocks`，只改数据字段：

```ts
const blockSchema = z.object({
  site: z.literal(SITE_KEY.DESIGN).default(SITE_KEY.DESIGN),
  // 其余字段不变
});
```

不要删除 `POST /api/blocks`：它是后台维护入口，不是公开读接口。v0.2 下线的是 `GET https://blocks.meark.cn/api/blocks` 与 `GET https://design.meark.cn/api/blocks`。

`apps/admin/scripts/sync-blocks-remote.ts` 仍从同级 `meark-blocks/effects` 读取旧积木源，v0.2 **不执行**。如后续继续保留该脚本，需要单独把它改成设计站的内容管线；不要在本版顺手跑一次，把 20 个旧积木重新写进 design。

### 3.4 脚本与文档

| 文件 | 动作 | 内容 |
|---|---|---|
| `scripts/smoke.mjs` | 修改 | 删除 blocks API 200 检查；新增 design 首页、design `/api/blocks` 410、旧域名 301、旧 API 410 |
| `scripts/visual-snapshot.mjs` | 修改 | `blocks` 站点改为 `design`，URL 改 `https://design.meark.cn/`；截图前等待 `load`，修复 admin 登录卡尚未挂载时的竞态 |
| `scripts/guards/site-literal-allowlist.json` | 修改 | 删除 `schema.ts` 中 `site` 默认值 `blocks` 的白名单项；表名 `blocks` 的项保留 |
| `docs/deployment.md` | 修改 | 资源表、域名表、发布命令、回滚、检查清单全部改 design；旧域名写 301 |
| `docs/data-model.md` | 修改 | `blocks.site` 默认值、site 枚举、同步说明改 design |
| `docs/api.md` | 修改 | 删除公开 `GET /api/blocks`；后台 `POST /api/blocks` 改 design |
| `docs/public-api.md` | 修改 | 删除 blocks 作为公开 API 来源；如无替代则明确不暴露 blocks |
| `docs/README.md` | 修改 | 增加 v0.2 两份文档索引 |
| `docs/design-v1-implementation.md` | 修改 | 在“本地与线上命名边界”加一句：v0.2 已迁移，详见 v0.2 文档 |
| `CHANGELOG.md` | 修改 | 增加 v0.2.0 条目 |

## 4. Worker 实现

### 4.1 新站 Worker

`apps/design/worker/index.ts` 目标实现：

```ts
interface Env {
  ASSETS: Fetcher;
}

const GONE = { error: "公开接口已下线，请访问 https://design.meark.cn" };

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);

    if (url.pathname === "/api/blocks" || url.pathname.startsWith("/api/blocks/")) {
      return json(GONE, 410);
    }

    if (url.pathname === "/api/health") {
      return json({ ok: true });
    }

    if (url.pathname.startsWith("/api/")) {
      return json({ error: "接口不存在" }, 404);
    }

    return env.ASSETS.fetch(request);
  },
} satisfies ExportedHandler<Env>;

function json(payload: unknown, status = 200): Response {
  return new Response(JSON.stringify(payload), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "no-store",
    },
  });
}
```

要求：

- 不引入 `@meark/db`、`@meark/observability`、`@meark/sites`。
- 不返回 CORS 头；设计站没有跨域 API 需求。
- `/api/blocks` 对 GET / HEAD / OPTIONS / POST 一律 410。
- 其余路径交给 `ASSETS`，由 `not_found_handling = "single-page-application"` 处理深链。

### 4.2 旧站跳转 Worker

`apps/design/worker/redirect.ts` 目标实现：

```ts
const TARGET_ORIGIN = "https://design.meark.cn";
type Env = Record<string, never>;

export default {
  fetch(request: Request): Response {
    const url = new URL(request.url);

    if (url.pathname === "/api/blocks" || url.pathname.startsWith("/api/")) {
      return json({ error: "公开接口已下线" }, 410);
    }

    if (request.method !== "GET" && request.method !== "HEAD") {
      return new Response("Method Not Allowed", {
        status: 405,
        headers: { allow: "GET, HEAD" },
      });
    }

    return new Response(null, {
      status: 301,
      headers: {
        location: `${TARGET_ORIGIN}${url.pathname}${url.search}`,
        "cache-control": "public, max-age=3600",
        "x-robots-tag": "noindex",
      },
    });
  },
} satisfies ExportedHandler<Env>;

function json(payload: unknown, status = 200): Response {
  return new Response(JSON.stringify(payload), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "no-store",
    },
  });
}
```

验收点：

- `/colors?x=1` → 301 `https://design.meark.cn/colors?x=1`。
- `/` → 301 `https://design.meark.cn/`。
- `/api/blocks` → 410，不 301。
- `POST /` → 405，不把写请求 301 成 GET。
- 不保留旧站静态资源；任何页面路径都跳转。

## 5. D1 迁移

### 5.1 迁移前检查

```bash
cd apps/admin

# 记录旧 Worker 版本，回滚时用 version id
npx wrangler versions list --name meark-blocks

# 导出备份；文件名带日期
npx wrangler d1 export meark --remote --output backup-$(date +%F)-pre-design.sql

# 1) 确认 site 分布
npx wrangler d1 execute meark --remote --command \
  "SELECT site, COUNT(*) AS n FROM blocks GROUP BY site;"
npx wrangler d1 execute meark --remote --command \
  "SELECT site, COUNT(*) AS n FROM settings GROUP BY site;"

# 2) 确认没有 blocks/design 同 slug 或同 key 冲突
npx wrangler d1 execute meark --remote --command \
  "SELECT slug, COUNT(*) AS n FROM blocks WHERE site IN ('blocks','design') GROUP BY slug HAVING n > 1;"
npx wrangler d1 execute meark --remote --command \
  "SELECT key, COUNT(*) AS n FROM settings WHERE site IN ('blocks','design') GROUP BY key HAVING n > 1;"
```

预期：

- `blocks` 表只有 `blocks` 一组数据，没有 `design`。
- `settings` 可能只有 `blocks`；如果有 `design` 同 key，先人工合并。
- 两个冲突查询都返回空。

### 5.2 迁移文件

新增 `packages/db/migrations/0004_design_site_identity.sql`：

```sql
-- 0004 · 设计语言站身份迁移
-- 1) blocks 表重建：site 默认值改为 design，旧 blocks 行改为 design
-- 2) settings 表的 blocks 行改为 design
-- 3) 不改 audit_log 历史；不改表名 blocks

CREATE TABLE blocks_next (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  site TEXT NOT NULL DEFAULT 'design',
  slug TEXT NOT NULL,
  name TEXT NOT NULL,
  summary TEXT NOT NULL DEFAULT '',
  tags_json TEXT NOT NULL DEFAULT '[]',
  meta_json TEXT NOT NULL DEFAULT '{}',
  prompt_md TEXT NOT NULL DEFAULT '',
  demo_key TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'draft',
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

INSERT INTO blocks_next (
  id, site, slug, name, summary, tags_json, meta_json,
  prompt_md, demo_key, status, sort_order, created_at, updated_at
)
SELECT
  id,
  CASE WHEN site = 'blocks' THEN 'design' ELSE site END,
  slug, name, summary, tags_json, meta_json,
  prompt_md, demo_key, status, sort_order, created_at, updated_at
FROM blocks;

DROP TABLE blocks;

ALTER TABLE blocks_next RENAME TO blocks;

CREATE UNIQUE INDEX IF NOT EXISTS blocks_site_slug_idx
  ON blocks (site, slug);

CREATE INDEX IF NOT EXISTS blocks_status_idx
  ON blocks (status);

UPDATE settings
SET site = 'design'
WHERE site = 'blocks';
```

### 5.3 迁移后验证

```bash
npx wrangler d1 execute meark --remote --command \
  "SELECT site, COUNT(*) AS n FROM blocks GROUP BY site;"
npx wrangler d1 execute meark --remote --command \
  "SELECT site, COUNT(*) AS n FROM settings GROUP BY site;"
npx wrangler d1 execute meark --remote --command \
  "SELECT COUNT(*) AS n FROM blocks WHERE site = 'blocks';"
```

期望：`blocks` 与 `settings` 只出现 `design`；最后一条为 `0`。

### 5.4 迁移顺序与不可逆点

1. 先部署并验证新 Worker。
2. 再切旧域名 301，确保旧站不再读 D1。
3. 停止任何 `sync:blocks` / 后台 blocks 写入。
4. 导出 D1 备份。
5. 执行 `0004`。
6. 部署使用 `SITE_KEY.DESIGN` 的 admin 与 api。

D1 迁移后，旧 admin 代码仍按 `site='blocks'` 查询，会读空；因此不要让旧 admin 在新数据上继续运行。回滚时必须先恢复 D1，再回滚 admin 代码。

## 6. 部署步骤

### 6.1 本地质量闸门

```bash
cd /Users/philia093/Code/MeArks/meark-platform

yarn typecheck:all
yarn design:check
yarn design:rules
yarn build:design
```

预期：`typecheck` 通过；design-check 红 0；design-rules 红 0 黄 0；build 成功。

### 6.2 新 Worker 上线

```bash
yarn deploy:design
```

部署后先只验证新域名：

```bash
curl -sSI https://design.meark.cn/
curl -sSI https://design.meark.cn/colors
curl -sS -i https://design.meark.cn/api/blocks
curl -sS https://design.meark.cn/api/health
curl -s https://design.meark.cn/ | rg 'canonical|og:url|og:image'
```

通过标准：

- 首页与 `/colors` 为 200。
- `/api/blocks` 为 410，返回 JSON。
- `/api/health` 为 200，`{"ok":true}`。
- canonical / OG 均为 `design.meark.cn`。

此时旧域名仍由旧 Worker 服务；如果新域名有问题，删除新域名绑定即可，不影响旧站。

### 6.3 旧域名切换

新域名验证通过后：

```bash
yarn deploy:design:redirect
```

验证：

```bash
curl -sS -o /dev/null -w '%{http_code} %{redirect_url}\n' https://blocks.meark.cn/
curl -sS -o /dev/null -w '%{http_code} %{redirect_url}\n' 'https://blocks.meark.cn/colors?x=1'
curl -sS -i https://blocks.meark.cn/api/blocks
```

通过标准：

- 首页 301 到 `https://design.meark.cn/`。
- 深链 301 且保留 path/query。
- API 410，不跳转。

### 6.4 D1 与后台

```bash
yarn db:migrate:remote
yarn deploy:admin
yarn deploy:api
```

如果 `deploy:api` 没有实际改动，可以跳过；但 `apps/api` 的 CORS 白名单改了就必须部署。

### 6.5 部署后检查

```bash
yarn smoke
yarn visual:update
yarn visual:check
```

`visual:update` 会重写基线；只在确认新域名首屏符合预期后执行。基线单独提交，不要和代码改动混在一个 commit。v0.2 执行时本机 Chromium 已从 131 升到 159，因此 16 张全部重建；`visual:check` 连续两次 0 px。

## 7. 测试清单

| 编号 | 命令 / 操作 | 预期 |
|---|---|---|
| T-01 | `yarn typecheck:all` | 通过 |
| T-02 | `yarn design:check` | 红 0 |
| T-03 | `yarn design:rules` | 红 0、黄 0 |
| T-04 | `yarn build:design` | 成功 |
| T-05 | `curl -sSI https://design.meark.cn/` | 200 |
| T-06 | `curl -sSI https://design.meark.cn/colors/editor` | 200 |
| T-07 | `curl -sS -i https://design.meark.cn/api/blocks` | 410 |
| T-08 | `curl -sS https://design.meark.cn/api/health` | 200 `{"ok":true}` |
| T-09 | 旧域名 `/` | 301 新域名 `/` |
| T-10 | 旧域名 `/colors?x=1` | 301 新域名 `/colors?x=1` |
| T-11 | 旧域名 `/api/blocks` | 410 |
| T-12 | 新域名首页 HTML | canonical / OG 为 design |
| T-13 | D1 `blocks` / `settings` | 只有 design |
| T-14 | 后台 `POST /api/blocks` | 写入 design |
| T-15 | `yarn smoke` | 全部 PASS |
| T-16 | 1440px / 390px 浏览器 | 无控制台 error；导航与主题正常 |
| T-17 | Colors 导出 | 四类导出可下载 |
| T-18 | `git tag -n1 --list 'meark-design-v0.2.0'` | 存在 |

## 8. 已知限制

- `blocks` 表名与 `/api/blocks` 后台路径保留；这是兼容命名，不是线上站点名。
- 旧 20 个 effects、旧 `src/App.tsx`、旧组件、`bl-` 前缀未清理；v0.2 不把清理和迁移混在一起。
- 主站作品卡仍显示 “Blocks 积木库”；需要单独更新内容和截图。
- `sync:blocks` 仍指向旧 `meark-blocks/effects`，v0.2 不执行；后续版本决定删除或改造。
- 旧域名 301 有 `max-age=3600`，浏览器可能缓存 1 小时；需要立即失效时在 Cloudflare 清缓存。
- D1 迁移会重建 `blocks` 表；迁移窗口内旧 admin 不能读写 blocks。旧站已经 301，公开面不受影响。
- `design.meark.cn` 不配置 `www` 别名；当前只服务裸子域。

## 9. 完成后的提交与 tag

建议拆成三个 commit，避免把代码、数据、文档搅在一起：

1. `refactor(design): 将线上身份迁移到 design 域名`
   - Worker、wrangler、site registry、D1 migration、admin/api、脚本、文档。
2. `docs(design): 记录 v0.2 验收结果`
   - 更新验收证据、部署文档最后核对日期。
3. `chore(release): 发布 MeArk Design v0.2.0`
   - 版本号、CHANGELOG、tag。

tag 只打在最终验收 commit 上：

```bash
git tag -a meark-design-v0.2.0 -m "MeArk Design v0.2.0：design.meark.cn 上线，blocks 域名 301，公开 API 下线，D1 site 迁移"
git push origin main
git push origin meark-design-v0.2.0
```

## 10. 参考

- [design-v0.2-scope](design-v0.2-scope.md)
- [design-v1-acceptance](design-v1-acceptance.md)
- [design-v1-implementation](design-v1-implementation.md)
- [deployment](deployment.md)
- [data-model](data-model.md)
- [api](api.md)
