# MeArk Design v0.2 范围与验收（线上身份收口）

> 状态：已发布 · 线上、文档与视觉基线完成；`meark-design-v0.2.0` tagged · 最后核对 2026-12-06
> 适用：`apps/design` 从本地 v0.1.0 切换到线上 `design.meark.cn`，并完成 `blocks` → `design` 的线上身份迁移。
> 关联：[design-v1-acceptance](design-v1-acceptance.md)、[design-v1-implementation](design-v1-implementation.md)、[deployment](deployment.md)、[data-model](data-model.md)。

## 0. 一句话

v0.2.0 不新增组件或动效，只把已经跑通的 v0.1.0 直接部署为 `design.meark.cn`：新 Worker `meark-design`、旧 `blocks.meark.cn` 整站 301、公开 `/api/blocks` 下线、D1 的 `site='blocks'` 迁移为 `site='design'`。

### 0.1 执行状态（2026-12-06）

| 项 | 结果 |
|---|---|
| `meark-design` | 已部署，版本 `3e702b7a-ae14-40db-93ac-281400845885`，绑定 `design.meark.cn`；首页 kicker 为 `V0.2`，OG 图为 design 品牌 |
| `meark-blocks` | 已切换为跳转 Worker，版本 `1d260269-b313-40a5-b995-fbe810e6bc14`；回滚版本 `84dda5e2-2ce8-48ca-8e17-0302c74d6455` |
| D1 | `0004_design_site_identity.sql` 已应用；`blocks` 20 行全部为 `design`，旧 `blocks` 为 0；`settings` 为 design 5 / web 5 / wiki 5 |
| admin / api | 已部署；admin health 200；API 对 `https://design.meark.cn` 返回 CORS，对旧 `blocks` Origin 不返回 |
| 冒烟 | `yarn smoke` 7 项全部 PASS |
| 浏览器 | 1440 / 390 首页加载 200；旧深链最终落到新域名 `/colors?x=1`；无控制台 error；移动导航显示 `MeArk Design v0.2 · 2026` |
| 视觉基线 | 16 张已用 Chromium 159 重建；`visual:check` 连续两次 0 px；`design` 4 张就位，旧 `blocks` 基线已删除 |
| 版本 | annotated tag `meark-design-v0.2.0` 已创建，指向发布 commit |

V-01 至 V-25 已通过。

## 1. 版本边界

### 1.1 本版做

- 新建 Worker `meark-design`，绑定 `design.meark.cn`。
- 旧 Worker `meark-blocks` 从站点服务改为纯跳转 Worker，绑定 `blocks.meark.cn`。
- 旧域名页面与静态资源整站 301 到新域名，保留 path 与 query。
- 公开 `GET /api/blocks` 从 200 改为 410；新旧域名一致。
- D1 的 `blocks.site` 与 `settings.site` 从 `blocks` 迁移为 `design`；`blocks.site` 默认值改为 `design`。
- canonical、OG、`site.contract.json`、API CORS、冒烟脚本、视觉基线、部署文档同步改名。
- 打 tag `meark-design-v0.2.0`。

### 1.2 本版不做

- 不实现 Components / Motion，两者继续占位。
- 不改 Colors / Icons / Tokens 的功能、数据与视觉。
- 不删除旧版 `src/App.tsx`、`src/components/*`、`public/effects/*`、`bl-` CSS 前缀。
- 不重命名 `blocks` 表；只改 `site` 值和默认值，避免无收益的表结构迁移。
- 不改主站作品卡里的 “Blocks 积木库” 文案与截图；这是内容更新，不是身份迁移。
- 不做对齐、灰度、双写或并行预览。线上只有自己看，直接切换，保留 tag 与 D1 备份即可。
- 不发 npm 包，不做登录、后台、搜索。

### 1.3 为什么可以跳过灰度

- 线上没有真实用户，旧站也不是收入或登录入口。
- v1 是静态 SPA，不依赖线上 D1 读路径；新 Worker 可以先独立上线并验证。
- 旧域名在切换前仍由旧 Worker 服务；切换后用 Worker version 回滚即可恢复。
- 真正的不可逆点是 D1 数据迁移，因此迁移前必须导出备份，迁移后必须验收。

## 2. 已锁定决策

| 决策 | 结果 | 说明 |
|---|---|---|
| 新域名 | `design.meark.cn` | 不再使用 `blocks.meark.cn` 作为产品域名 |
| 新 Worker | `meark-design` | 新建，不重命名旧 Worker |
| 旧 Worker | `meark-blocks` | 保留 Worker 名称与旧域名绑定，代码改为纯跳转 |
| 旧域名页面 | 整站 301 | 保留 path 与 query，跳到 `https://design.meark.cn` |
| 旧域名 API | `/api/*` 410 | 不把 API 请求 301 到新域名；直接返回 Gone |
| 新域名 API | `/api/blocks` 410 | 设计站 v1 不读取 D1，不再提供公开 blocks API |
| 后台导入 | `admin.meark.cn/api/blocks` 保留 | 仅后台维护入口；写入数据的 `site` 改为 `design` |
| D1 | `blocks` / `settings` 的 `site='blocks'` → `'design'` | `blocks.site` 默认值改为 `design`；审计日志不改写 |
| 版本 | `meark-design-v0.2.0` | 产品作用域 tag；不表示其他应用也到 0.2 |

### 2.1 “整站 301”的准确含义

- 页面、SPA 深链、静态资源：`301` 到新域名同一 path。
- `/api/blocks` 及其他 `/api/*`：`410`，不跳转。
- 非 GET / HEAD 的旧页面请求：`405`，避免把写请求错误地 301 成 GET。
- 旧域名不再提供站点内容，也不再把旧 API 作为兼容层保留。

## 3. 用户路径

### 3.1 新域名

1. 打开 `https://design.meark.cn/`，看到 MeArk Design 首页。
2. 顶部导航进入 `/colors`、`/icons`、`/tokens`、`/components`、`/motion`。
3. `/colors/editor` 可用，主题与预设从 `meark-design-*` 本地键恢复。
4. 刷新任意深链不 404；未知路径仍由站内 404 处理。

### 3.2 旧链接

1. 打开 `https://blocks.meark.cn/colors?x=1`。
2. 收到 `301`，Location 为 `https://design.meark.cn/colors?x=1`。
3. 浏览器最终落在新域名，页面状态与直接访问新域名一致。
4. 旧域名下的 `favicon.svg`、`og.png` 等静态资源同样 301。

### 3.3 API

1. `GET https://blocks.meark.cn/api/blocks` 返回 `410`，不返回积木数据。
2. `GET https://design.meark.cn/api/blocks` 同样返回 `410`。
3. `GET https://design.meark.cn/api/health` 返回 `200`，仅用于部署探活。
4. 后台 `POST https://admin.meark.cn/api/blocks` 仍可用，但数据写入 `site='design'`。

### 3.4 数据

1. D1 `blocks` 表中不再存在 `site='blocks'` 的行。
2. 旧行保留 `id`、`slug`、内容与时间，只改 `site`。
3. `settings` 中旧 `blocks` 行迁移为 `design`；若存在同 key 的 `design` 行，迁移前先人工处理冲突。
4. `audit_log` 中的历史 `target='blocks'` 保留，不改写历史。

## 4. 验收标准

| 编号 | 验收项 | 操作 | 期望 |
|---|---|---|---|
| V-01 | 新域名可访问 | `curl -sSI https://design.meark.cn/` | `200`，`content-type: text/html` |
| V-02 | 新域名证书与 DNS | 浏览器打开新域名 | 无证书错误，地址栏为 `design.meark.cn` |
| V-03 | 顶部导航 | 1440px 打开首页 | 六个导航项存在，当前项有 2px 强调色下边线 |
| V-04 | 深链 | 直接打开 `/colors`、`/colors/editor`、`/icons`、`/tokens` | 均 `200`，不落到首页 |
| V-05 | 占位页 | 打开 `/components`、`/motion` | 显示占位内容，不出现假组件或假数量 |
| V-06 | 未知路径 | 打开 `/not-a-route` | 站内 404，不出现服务器错误 |
| V-07 | canonical / OG | 查看首页 HTML | `canonical`、`og:url`、`og:image` 均为 `design.meark.cn` |
| V-08 | 旧域名首页 | `curl -sSI https://blocks.meark.cn/` | `301`，Location 为 `https://design.meark.cn/` |
| V-09 | 旧域名深链 | `curl -sS -o /dev/null -w '%{http_code} %{redirect_url}\n' 'https://blocks.meark.cn/colors?x=1'` | `301 https://design.meark.cn/colors?x=1` |
| V-10 | 旧域名静态资源 | 请求旧域名 `/favicon.svg` | `301` 到新域名同 path |
| V-11 | 旧域名 API | `curl -sS -i https://blocks.meark.cn/api/blocks` | `410`，JSON，无 blocks 数据 |
| V-12 | 新域名 API | `curl -sS -i https://design.meark.cn/api/blocks` | `410`，JSON，无 blocks 数据 |
| V-13 | 健康检查 | `curl -sS https://design.meark.cn/api/health` | `200`，`{"ok":true}` |
| V-14 | D1 blocks 数据 | 查询 `SELECT site, COUNT(*) FROM blocks GROUP BY site;` | 只有 `design`，没有 `blocks` |
| V-15 | D1 settings 数据 | 查询 `SELECT site, COUNT(*) FROM settings GROUP BY site;` | 不再有 `blocks` |
| V-16 | 后台导入契约 | 后台 `POST /api/blocks` 使用 design 数据 | 成功；写入行 `site='design'` |
| V-17 | API CORS | 检查 `api.meark.cn` 允许来源 | 包含 `https://design.meark.cn`，不再依赖 `blocks` |
| V-18 | 主题 | 切换亮/暗色后刷新 | 主题保持，`localStorage` 键为 `meark-design-site-theme` |
| V-19 | 导出 | 打开 Colors 工作台，导出 CSS / Tailwind / JSON | 文件可下载，内容与当前预设一致 |
| V-20 | 控制台 | 浏览器打开首页、Colors、Icons | 无 error；无失败的旧 `/api/blocks` 请求 |
| V-21 | 移动端 | 390px 打开首页与移动导航 | 导航可用，无横向滚动 |
| V-22 | 质量闸门 | `yarn typecheck:all && yarn design:check && yarn design:rules && yarn build:design` | 全部通过 |
| V-23 | 冒烟 | 更新后的 `yarn smoke` | 全部 PASS |
| V-24 | 文档 | `docs/README.md`、`deployment.md`、`data-model.md`、`api.md`、`public-api.md`、`architecture.md`、`theme-boundary.md`、`README.md`、`AI_CONTEXT.md` | 不再把 `blocks` 写成当前线上站点 |
| V-25 | 版本 | `git tag -n1 --list 'meark-design-v0.2.0'` | 存在 annotated tag，指向验收后的 commit |

## 5. 发布与回滚

### 5.1 发布顺序

1. 记录 `meark-blocks` 当前 version id，导出 D1 备份。
2. 部署 `meark-design`，先验证 `design.meark.cn`，不改旧域名。
3. 确认新域名首页、深链、导出、控制台都正常。
4. 部署 `meark-blocks` 的跳转版本，旧域名开始 301。
5. 执行 D1 `0004` 迁移。
6. 部署使用 `SITE_KEY.DESIGN` 的 admin 与 api。
7. 跑冒烟、视觉基线、验收表，最后打 tag。

### 5.2 回滚

| 时点 | 回滚动作 | 结果 |
|---|---|---|
| 新 Worker 已部署，旧域名未切 | 删除或回滚 `meark-design`，旧站不受影响 | 旧站继续服务 |
| 旧域名已切 301，D1 未迁移 | `wrangler rollback <old-version> --name meark-blocks` | 旧域名恢复旧站 |
| D1 已迁移 | 先用备份 / Time Travel 恢复 D1，再回滚 admin/api 与旧 Worker | 数据与代码回到迁移前 |
| 新域名解析错误 | 删除 `design.meark.cn` 的自定义域绑定，保留旧 Worker | 不影响旧域名 |

D1 迁移后不要只回滚 Worker：旧 Worker 的代码读 `site='blocks'`，数据已经是 `design`，会出现空列表。必须按“先数据、后代码”的顺序回滚。

## 6. 本版遗留

- 主站作品卡仍是 “Blocks 积木库”，需要单独的内容与截图更新。
- 旧 20 个 effects、旧 `src/App.tsx`、旧组件、`bl-` 前缀仍在仓库中。
- `blocks` 表名保留；`/api/blocks` 后台路径名保留。
- `yarn sync:blocks:remote` 仍指向旧 `meark-blocks/effects` 源目录，v0.2 不执行；后续版本决定删除或改造成设计站内容管线。
- `docs/blocks.md` 是历史文档，不随 v0.2 改写。

## 7. 完成定义

同时满足以下条件才算 v0.2.0 完成：

- 验收表 V-01 到 V-25 全部有证据。
- `design.meark.cn` 是唯一对外设计站域名。
- 旧域名页面 301、API 410。
- D1 不再有 `site='blocks'` 的业务数据。
- 远端 `main` 包含本次提交，tag 已创建并推送。
- 部署文档、数据模型、API 文档与代码一致。
