# 数据模型

> 状态：现状 · 最后核对 2026-12-06
> 唯一事实源：`packages/db/src/schema.ts`（Drizzle）与 `packages/db/migrations/*.sql`（SQL）。两者字段必须同步。

## 1. 约定

- **数据库**：Cloudflare D1，SQLite 语法；一个库 `meark` 由站群共享。后台写，公开站与 API 只读。
- **归属**：每张业务表都有 `site`（`web` / `wiki` / `design`），公开站只查自己的 `site`。
- **时间**：全部存 **ISO 8601 UTC 字符串**（`new Date().toISOString()`），展示层再转本地时区；不做时区换算存储。
- **状态**：`draft` / `published` / `archived`；公开站只读 `published`。
- **JSON**：结构化值存 `*_json` 文本列，读取时 `JSON.parse`，解析失败回退空值，不让一条坏数据打挂页面。
- **ID**：自增整数；前端路由用 `id`，公开 URL 用 `category + slug`。

## 2. 表一览

| 表 | 作用 | 唯一约束 |
|---|---|---|
| `posts` | 知识库文章；后台只写 `site=wiki` | `(site, slug)` |
| `post_categories` | 知识库分类主数据 | `key` |
| `blocks` | 设计语言站历史资产表；当前无公开读 | `(site, slug)` |
| `profile_entries` | 主站资料条目 | `(site, section, key)` |
| `settings` | 站点级键值配置 | `(site, key)` |
| `media` | 媒体元数据 | `key` |
| `audit_log` | 后台写操作审计 | 无（按时间索引） |

## 3. posts

| 列 | 类型 | 约束 / 默认 | 说明 |
|---|---|---|---|
| `id` | INTEGER | PK AUTOINCREMENT | |
| `site` | TEXT | NOT NULL DEFAULT `'wiki'` | 后台固定写 `wiki`；旧数据可能含其他值 |
| `category` | TEXT | NOT NULL DEFAULT `'general'` | 正则 `^[a-z0-9]+(-[a-z0-9]+)*$`，≤40；固定分类见 `packages/db/src/taxonomy.ts` |
| `slug` | TEXT | NOT NULL | 同正则，≤80；同站点内唯一 |
| `title` | TEXT | NOT NULL | ≤120 |
| `description` | TEXT | NOT NULL DEFAULT `''` | ≤300，列表摘要与 SEO description |
| `body_md` | TEXT | NOT NULL | 原始 Markdown，≤300k |
| `body_html` | TEXT | NOT NULL | 保存时渲染的成品，公开站直接读 |
| `toc_json` | TEXT | NOT NULL DEFAULT `'[]'` | `{ id, text, level }[]`，只收 h1–h3 |
| `reading_minutes` | INTEGER | NOT NULL DEFAULT 1 | 中文 400 字/分 + 西文 200 词/分，四舍五入，最小 1 |
| `cover_key` | TEXT | NULL | 媒体 key，不是 URL |
| `tags_json` | TEXT | NOT NULL DEFAULT `'[]'` | 字符串数组，≤12 条，每条 ≤24 |
| `status` | TEXT | NOT NULL DEFAULT 'draft' | `draft` / `published` / `archived`；后台上下架只切 draft / published |
| `published_at` | TEXT | NULL | 发布时为空则写当前时间 |
| `created_at` | TEXT | NOT NULL | |
| `updated_at` | TEXT | NOT NULL | 每次写入更新 |

索引：

- `posts_site_slug_idx` UNIQUE `(site, slug)`
- `posts_site_status_idx` `(site, status)`
- `posts_category_idx` `(site, category)`

**注意**：唯一键是 `(site, slug)`，不是 `(site, category, slug)`。同一站点内不同分类也不能用同一个 slug；公开 URL 仍带分类段。

### toc_json

```json
[
  { "id": "为什么写入时渲染", "text": "为什么写入时渲染", "level": 2 }
]
```

`id` 由 `github-slugger` 生成，与 `body_html` 里标题的 `id` 完全一致；`rehype-sanitize` 的 `clobberPrefix` 置空，否则会变成 `user-content-*`，目录锚点对不上。

## 4. blocks

| 列 | 类型 | 约束 / 默认 | 说明 |
|---|---|---|---|
| `id` | INTEGER | PK | |
| `site` | TEXT | NOT NULL DEFAULT `'design'` | |
| `slug` | TEXT | NOT NULL | ≤60，同正则；同站点唯一 |
| `name` | TEXT | NOT NULL | ≤60 |
| `summary` | TEXT | NOT NULL DEFAULT `''` | ≤200，历史摘要 |
| `tags_json` | TEXT | NOT NULL DEFAULT `'[]'` | ≤8 条，每条 ≤20 |
| `meta_json` | TEXT | NOT NULL DEFAULT `'{}'` | 原始 meta，≤20k |
| `prompt_md` | TEXT | NOT NULL DEFAULT `''` | 历史规格，≤100k |
| `demo_key` | TEXT | NOT NULL DEFAULT `''` | 历史 demo key，形如 `<slug>/demo.html` |
| `status` | TEXT | NOT NULL DEFAULT `'draft'` | 当前不公开读；数据保留 |
| `sort_order` | INTEGER | NOT NULL DEFAULT 0 | 升序；旧 `blocks:sync` 写入时按目录名递增 10 |
| `created_at` / `updated_at` | TEXT | NOT NULL | |

索引：`blocks_site_slug_idx` UNIQUE `(site, slug)`、`blocks_status_idx (status)`。

### meta_json

历史数据保留的 `meta_json` 结构如下；v0.2 起没有公开读接口，仅后台导入与归档使用：

```json
{
  "id": "bento-grid",
  "name": "Bento 网格",
  "aka": ["便当盒布局", "Bento"],
  "category": "layout",
  "subcategory": "grid",
  "scenes": ["landing", "portfolio"],
  "feel": ["tech", "premium"],
  "params": [{ "key": "columns", "desc": "列数", "default": "4" }],
  "a11y": "键盘可达；减弱动效下取消位移",
  "notFor": ["需要严格表格语义的场景"],
  "version": "1.0.0",
  "updated": "2026-11-22"
}
```

前端模板仍依赖 `aka / category / scenes / feel / params / a11y / notFor / version / updated`；新增字段可加，不改已有语义。

## 5. profile_entries

主站资料型内容。每个条目是一个 `section + key + value`。

| 列 | 类型 | 约束 / 默认 | 说明 |
|---|---|---|---|
| `id` | INTEGER | PK | |
| `site` | TEXT | NOT NULL DEFAULT `'web'` | 目前只有 `web` 在用 |
| `section` | TEXT | NOT NULL | `^[a-z0-9-]{1,24}$` |
| `key` | TEXT | NOT NULL | `^[a-z0-9-]{1,40}$` |
| `label` | TEXT | NOT NULL DEFAULT `''` | 展示名 / 年份 / 邮箱；≤120 |
| `value_json` | TEXT | NOT NULL DEFAULT `'{}'` | 结构化值 |
| `sort_order` | INTEGER | NOT NULL DEFAULT 0 | 分区内排序 |
| `visible` | INTEGER | NOT NULL DEFAULT 1 | 0 / 1 |
| `updated_at` | TEXT | NOT NULL | |

索引：`profile_site_section_key_idx` UNIQUE `(site, section, key)`、`profile_site_section_idx (site, section)`。

### 分区与 value 结构

| section | 单条 / 多条 | label | value |
|---|---|---|---|
| `hero` | 单条 | 名称（默认 `Meark`） | `{ display, displayTail, accent, body }`；`accent` 是第二行中要高亮的词 |
| `about` | 单条 | 名称（默认 `Meark`） | `{ intro }` |
| `skills` | 多条分组 | 分组名 | `{ items: [{ name }] }`；旧的 `level` 字段可保留，但新版首页不展示 |
| `now` | 多条 | 组名 | `{ items: [{ name, meta }] }`；“当前状态”组进入 About facts，其余组渲染为 Now |
| `timeline` | 多条 | 年份区间 | `{ title, desc }` |
| `works` | 多条 | 作品名 | `{ desc, url, host, image, imageAlt, stack }`；`image` 为文件名或完整路径 |
| `likes` | 多条 | 标签名 / 照片名 | 标签 `{ kind: "tag" }`；照片 `{ kind: "photo", img, caption }`，新版首页只渲染标签 |
| `contact` | 单条 | 邮箱本身（可点 `mailto:`） | `{ note }` |

保存是**整站覆盖**：PUT 传入的集合就是最终状态，没传的条目会被删除。后台负责排序与去重，服务端只做 schema 校验。

## 6. settings

| 列 | 类型 | 约束 / 默认 | 说明 |
|---|---|---|---|
| `id` | INTEGER | PK | |
| `site` | TEXT | NOT NULL | `web` / `wiki` / `design` |
| `key` | TEXT | NOT NULL | `^[a-z0-9_]{1,40}$` |
| `value_json` | TEXT | NOT NULL DEFAULT `'{}'` | 任意 JSON |
| `updated_at` | TEXT | NOT NULL | |

唯一索引 `settings_site_key_idx (site, key)`。读取时合并成 map，前端拿到 `{ site, values }`。

当前后台维护的键（其余键原样保留）：

| key | 用途 |
|---|---|
| `site_name` | 站点名称，导航与标题后缀 |
| `tagline` | 一句话简介 |
| `description` | meta description，建议 ≤120 字 |
| `contact_email` | 页脚与邮件入口 |
| `footer_note` | 版权 / 备案等 |

## 7. media

| 列 | 类型 | 约束 / 默认 | 说明 |
|---|---|---|---|
| `id` | INTEGER | PK | |
| `key` | TEXT | NOT NULL | 对象 key，如 `2026/11/ab12cd34-cover.webp` |
| `filename` | TEXT | NOT NULL | 原文件名，仅展示 |
| `mime` | TEXT | NOT NULL | 白名单内 |
| `size` | INTEGER | NOT NULL DEFAULT 0 | 字节 |
| `alt` | TEXT | NOT NULL DEFAULT `''` | 预留，当前后台不填 |
| `created_at` | TEXT | NOT NULL | |
| `uploaded_by` | TEXT | NOT NULL DEFAULT `''` | 登录身份 |

唯一索引 `media_key_idx (key)`。对象本体在 KV（`media:<key>`）或 R2；D1 只存元数据。

key 生成规则：`YYYY/MM/<uuid8>-<slug化文件名>.<safeExt>`；扩展名去非字母数字，文件名截 40 字符。

## 8. audit_log

| 列 | 类型 | 约束 / 默认 | 说明 |
|---|---|---|---|
| `id` | INTEGER | PK | |
| `actor` | TEXT | NOT NULL | 登录身份（邮箱 / GitHub login） |
| `action` | TEXT | NOT NULL | 见下表 |
| `target` | TEXT | NOT NULL | 文章 `site/slug`、媒体 key、站点 key、设计资产 id |
| `detail_json` | TEXT | NOT NULL DEFAULT `'{}'` | 补充信息 |
| `created_at` | TEXT | NOT NULL | |

索引 `audit_created_idx (created_at)`。后台只读最近 20 条。

当前 action：

`post.import`、`post.status`、`post.delete`、`profile.replace`、`settings.update`、`media.upload`、`media.delete`、`block.import`。旧 `post.create` / `post.update` / `block.status` 只可能存在于历史审计。

## 9. 查询与写入位置

| 操作 | 函数 | 文件 |
|---|---|---|
| 文章列表 / 详情 / 按 slug 查 | `listPosts` / `getPost` / `getPostBySlug` / `getPostBySiteSlug` | `packages/db/src/posts.ts` |
| 文章写 | `createPost` / `updatePost` / `updatePostMeta` / `deletePost` / `publishPost` | `packages/db/src/posts.ts` |
| 设计资产 | `upsertBlock`（历史导入；无公开读） | `packages/db/src/blocks.ts` |
| 资料 | `listProfile` / `replaceProfile` | `packages/db/src/profile.ts` |
| 设置 | `listSettings` / `setSetting` | `packages/db/src/settings.ts` |
| 媒体 | `listMedia` / `createMedia` / `deleteMedia` | `packages/db/src/media.ts` |
| 分类 | `listCategories` / `getCategoryByKey` / `createCategory` / `updateCategory` / `deleteCategory` / `countPostsByCategory` | `packages/db/src/categories.ts` |
| 统计 / 审计 | `getStats` / `writeAudit` / `recentAudit` | `packages/db/src/stats.ts` / `audit.ts` |

路由层不直接写 SQL；公开站也只调这些查询函数。

**写权限边界**：`createPost` / `updatePost` / `deletePost` / `replaceProfile` / `setSetting` / `createMedia` / `deleteMedia` / `createCategory` / `updateCategory` / `deleteCategory` / `writeAudit` 只允许在 `apps/admin` 的 Worker 里调用。`apps/api` 只允许导入 `listPosts` / `getPostBySiteSlug` / `listCategories` / `listProfile` 四个只读函数；不要为了“复用一个函数”把写函数带进公开 API。

## 10. 迁移与种子

```bash
yarn db:migrate:local      # 本地
yarn db:migrate:remote     # 线上，需 wrangler login
yarn db:seed:local         # 需先起 dev:admin-api（8787）
```

- 迁移目录：`packages/db/migrations/`，文件名递增；`wrangler.toml` 的 `migrations_dir` 指向这里。
- 种子：`apps/admin/scripts/seed-local.ts`。文章调用 `POST /api/posts/import`（按 wiki + slug 新增或覆盖，保留原发布时间）；设计资产通过 `POST /api/blocks` 按 `(site='design', slug)` upsert；设置逐键写入。读取同级的 `meark-wiki/src/content/knowledge` 与历史 `meark-blocks/effects`，源文件不反向写回。
- 旧积木同步：`yarn workspace @meark/admin blocks:sync --local|--remote` 仍指向 `meark-blocks/effects`，v0.2 起不再执行；设计站内容以 `apps/design/content/*.json` 为准。
- `0004_design_site_identity.sql` 把 `blocks` / `settings` 的 `site='blocks'` 迁到 `design`，并把 `blocks.site` 默认值改为 `design`；它不重命名表，也不改写 `audit_log` 历史。
- `0002_post_categories.sql` 建分类表并写入内置三类（`frontend` / `ai-tools` / `general`）；后台新建、改名、删除的分类只存在于 D1，不回写代码。改 key 时 `updateCategory` 在同一 D1 batch 内同步迁移该分类下的 wiki 文章。
- 迁移只增不删；破坏性变更单独写迁移，先 `wrangler d1 export`。

## 11. 加字段 / 加表检查清单

- [ ] 先写迁移 SQL，再改 `schema.ts`；两边类型、默认值、可空性一致
- [ ] 新列给默认值或允许 NULL，避免旧行读取失败
- [ ] 更新 [api.md](api.md) 的请求 / 返回；若字段进入公开 API，同时更新 [public-api.md](public-api.md)
- [ ] 更新本文档的表结构
- [ ] 需要审计的写操作补 `writeAudit`
- [ ] 本地 `db:migrate:local` + 种子 + 页面走一遍
- [ ] 线上部署前 `db:migrate:remote`，确认 Worker 先兼容旧数据

## 12. post_categories

| 列 | 类型 | 约束 / 默认 | 说明 |
|---|---|---|---|
| `id` | INTEGER | PK AUTOINCREMENT | |
| `key` | TEXT | NOT NULL，唯一 | 进 URL 与 `posts.category`，正则 `^[a-z0-9]+(-[a-z0-9]+)*$`，≤40 |
| `label` | TEXT | NOT NULL | 公开页显示名，中文，≤24 |
| `sort_order` | INTEGER | NOT NULL DEFAULT 0 | 后台新建按当前最大值 +10 |
| `created_at` | TEXT | NOT NULL | |

- 内置三类由迁移写入：`frontend` 前端工程、`ai-tools` AI 工具、`general` 通用方法。`packages/db/src/taxonomy.ts` 保留同一份常量，只作为后台分类列表加载失败时的兜底与 frontmatter 中文名映射。
- 公开站不读这张表做聚合，文章分类仍以 `posts.category` 为准；表只提供 `key → label` 映射与分类排序。
- 删除保护：`countPostsByCategory > 0` 时 `DELETE /api/categories/:key` 返回 409，避免出现没有显示名的分类。
