# API 契约

> 状态：现状 · 最后核对 2026-12-04
> 实现：`apps/admin/worker/index.ts` + `worker/routes/*`，公开积木 API 在 `apps/blocks/worker/index.ts`。
> `api.meark.cn` 的公开只读 `/v1/*` 不在本文，见 [public-api](public-api.md)。

## 1. 通用约定

- **前缀**：后台 `https://admin.meark.cn/api`；积木库 `https://blocks.meark.cn/api`。
- **格式**：请求与响应均为 JSON（媒体上传除外，用 `multipart/form-data`）。
- **鉴权**：后台除 `/api/health` 外都要求会话（cookie）或本地开发身份；详见 [auth](auth.md)。
- **写操作第二道闸**：非 `GET/HEAD` 必须带 `x-meark-request: admin`，否则 403。
- **缓存**：后台 API 全部 `cache-control: no-store`；公开积木 API `public, max-age=300, s-maxage=300`。
- **错误形状**：

```json
{ "error": "同一站点下 slug 已存在" }
```

zod 校验失败会多一个 `issues` 数组。错误文案是中文短句，不回传堆栈。

- **状态码**：`200` 成功、`201` 创建、`204` 预检、`400` 参数不合法、`401` 未登录、`403` 缺请求头 / 不在白名单、`404` 不存在、`405` 方法不允许、`409` slug 冲突、`413` 文件过大、`415` 类型不支持、`500` 服务端异常、`503` 未配置 / 存储不可用。

## 2. 后台：身份与元信息

| 方法 | 路径 | 入参 | 返回 |
|---|---|---|---|
| GET | `/api/health` | — | `{ ok: true, now }`；不要求会话 |
| GET | `/api/me` | — | `{ email, source }`；`email` 实际是 GitHub login（或 Access / 开发身份），`source` 为 `github` / `access` / `dev` |
| GET | `/api/sites` | — | `{ sites: [{ key, name, label, host, accent, kind }] }` |
| GET | `/api/stats` | — | `{ stats: { posts: { total, published, draft }, blocks, media } }` |
| GET | `/api/audit` | — | `{ entries: AuditEntry[] }`，最近 20 条 |

`AuditEntry`：`{ id, actor, action, target, detailJson, createdAt }`。

## 3. 文章（仅 wiki）

文章只服务知识库，`site` 固定为 `wiki`，列表接口不接受站点参数；后台不再提供新建 / 编辑接口，唯一写入口是导入。

### GET `/api/posts`

查询参数：

| 参数 | 允许值 | 说明 |
|---|---|---|
| `status` | `all` / `draft` / `published` / `archived` | 不传则全部 |
| `category` | 字符串 ≤40 | 精确匹配 |
| `q` | 字符串 ≤80 | 标题 `LIKE %q%` |

返回 `{ posts: PostSummary[] }`，只含 `site='wiki'`，按 `updated_at` 降序，最多 200 条。

`PostSummary`：`{ id, site, category, slug, title, description, status, tags, readingMinutes, publishedAt, updatedAt }`。

### GET `/api/posts/:id`

返回 `{ post }`，在 Summary 基础上多 `bodyMd`、`bodyHtml`、`toc`、`coverKey`、`createdAt`。不存在或非 wiki 404。

### POST `/api/posts/import`

```json
{
  "category": "frontend",
  "slug": "css-grid-sucha",
  "title": "CSS Grid 速查",
  "description": "一页纸的 Grid 用法",
  "bodyMd": "## 容器属性\n\n正文",
  "tags": ["CSS", "布局"],
  "status": "draft",
  "coverKey": null,
  "publishedAt": null
}
```

校验：

| 字段 | 规则 |
|---|---|
| `category` / `slug` | `^[a-z0-9]+(-[a-z0-9]+)*$`；slug ≤80，category ≤40 |
| `title` | 1–120 |
| `description` | 0–300 |
| `bodyMd` | 1–300000，**只传正文，不含 `--- frontmatter ---`** |
| `tags` | ≤12 条，每条 1–24 |
| `status` | `draft` / `published` / `archived` |
| `coverKey` | 字符串 ≤200 或 null |
| `publishedAt` | ISO 字符串 ≤40 或 null |

按 `(site='wiki', slug)` 判断新增或覆盖：

- 新增成功 `201 { id, mode: "created" }`；覆盖成功 `200 { id, mode: "updated" }`；同 slug 覆盖保留文章 id。
- 覆盖已发布文章时，请求未显式传 `publishedAt` 则保留原发布时间；新增且 `status=published` 且未传时写当前时间。
- 分类可以随覆盖修改；正文由服务端 `renderMarkdown` 重新生成 `bodyHtml`、`toc`、`readingMinutes`。
- 审计写 `post.import`。旧 `POST /api/posts` 与 `PUT /api/posts/:id` 已删除。

### PATCH `/api/posts/:id`

```json
{ "title": "新标题", "category": "design-notes" }
```

`status`、`title`、`category` 都可选，但至少一个：

- 只传 `status`：`published` 时把 `publishedAt` 写当前时间，`draft` / `archived` 清空发布时间；审计 `post.status`。
- 传 `title` 或 `category`：只改这两列并刷新 `updatedAt`，不动正文、状态和发布时间（`updatePostMeta`）；`category` 必须是分类表里已有的 key，否则 400。审计 `post.update`，detail 记录改前标题 / 分类。
- 成功 `{ ok: true }`；不存在或非 wiki 404。

### DELETE `/api/posts/:id`

成功 `{ ok: true }`；不存在 404。审计写 `post.delete`。

### GET `/api/categories`

返回 `{ categories: [{ key, label, sortOrder, postCount }] }`，按 `sortOrder` 升序。`postCount` 是该分类下（`site='wiki'`）的文章数。

### POST `/api/categories`

```json
{ "key": "she-ji-sui-bi", "label": "设计随笔" }
```

`key` 由前端按中文名生成拼音后传入，规则同 slug（`a-z0-9-`，≤40）；`label` 1–24。成功 `201 { category }`，同 key 已存在 409。审计 `category.create`。

### PATCH `/api/categories/:key`

```json
{ "key": "design-notes", "label": "设计笔记" }
```

两个字段都可选，但至少一个。只传 `label` 改显示名；传 `key` 改标识，会把 `posts` 里该分类的 wiki 文章一起改成新 key（同一 D1 batch）。`key` 已被其它分类占用时 409；分类不存在 404。成功 `200 { category }`。审计 `category.update`，detail 记录改前 / 改后。

### DELETE `/api/categories/:key`

分类下还有文章时返回 `409 { error, postCount }`，提示先改分类；空分类删除成功 `{ ok: true }`。审计 `category.delete`。

### POST `/api/preview`

```json
{ "markdown": "# 标题\n\n正文" }
```

返回与写入管线一致的结果：

```json
{
  "html": "<h1 id=\"标题\">标题</h1>…",
  "toc": [{ "id": "标题", "text": "标题", "level": 1 }],
  "readingMinutes": 1,
  "plainText": "标题 正文"
}
```

`markdown` ≤300000。后台导入预览与线上渲染走同一条 `renderMarkdown`，不会出现“预览一套、线上一套”。

## 4. 媒体

### GET `/api/media`

返回 `{ media: MediaItem[] }`，按创建时间降序，最多 200 条。

`MediaItem`：`{ id, key, filename, mime, size, alt, createdAt, url }`。`url` 由 `PUBLIC_MEDIA_BASE` + key 拼出；未配置时为 `/media/<key>`。

### POST `/api/media`

`multipart/form-data`，字段名 `file`。

| 限制 | 值 |
|---|---|
| 单文件大小 | ≤ 10 MB（`413`） |
| MIME 白名单 | `image/png`、`image/jpeg`、`image/webp`、`image/avif`、`image/gif`、`application/pdf`（`415`） |
| 空文件 | `400` |
| 存储未配置 | `503` |

成功 `201 { key, url }`。文件写 KV（`media:<key>`）或 R2，D1 写元数据，审计 `media.upload`。

### DELETE `/api/media/:id`

删除 D1 行与对象，成功 `{ ok: true }`；不存在 `404`。审计 `media.delete`。

### GET `/media/<key>`

公开直出，不需要会话。响应头：

```
content-type: <上传时的 MIME>
cache-control: public, max-age=31536000, immutable
x-content-type-options: nosniff
```

未配置存储 `503`，对象不存在 `404`。**不收 SVG**：同源直出会有脚本执行风险。

## 5. 主站资料

### GET `/api/profile?site=web`

`site` 只接受 `web` / `wiki` / `blocks`，默认 `web`。返回：

```json
{
  "site": "web",
  "entries": [
    {
      "section": "hero",
      "key": "hero",
      "label": "Meark",
      "value": { "lead": "…", "display": "做前端", "displayTail": "…" },
      "sortOrder": 0,
      "visible": true
    }
  ]
}
```

### PUT `/api/profile`

```json
{ "site": "web", "entries": [ { "section": "hero", "key": "hero", "label": "Meark", "value": {}, "sortOrder": 0, "visible": true } ] }
```

- 最多 200 条；`section` 匹配 `^[a-z0-9-]{1,24}$`，`key` 匹配 `^[a-z0-9-]{1,40}$`，`label` ≤120，`sortOrder` 0–999，`visible` 布尔。
- **整站覆盖**：没传的条目会被删除。后台保存前会校验 `section:key` 唯一与 `label` 非空。
- 成功 `{ ok: true, updated }`。审计 `profile.replace`。

## 6. 站点设置

### GET `/api/settings?site=wiki`

`site` 枚举，默认 `wiki`。返回 `{ site, values }`，`values` 是键值 map（值已 JSON.parse）。

### PUT `/api/settings`

```json
{ "site": "wiki", "values": { "site_name": "meark-wiki", "description": "…" } }
```

- `values` 至少 1 项；键匹配 `^[a-z0-9_]{1,40}$`，值任意 JSON。
- 只写传入的键，未传的键保留（与 profile 的整站覆盖不同）。
- 成功 `{ ok: true, updated }`。审计 `settings.update`。

## 7. 积木（后台 / 同步）

后台不提供积木列表与状态管理，页面 `/blocks` 已删除。积木目录唯一源是本地 `meark-blocks/effects/<slug>/meta.json` 与 `prompt.md`。

### POST `/api/blocks`

只保留给 `seed-local` 的批量写入，不供后台界面调用；`blocks:sync` 直接执行 D1 SQL，不经过此接口。

```json
{
  "blocks": [
    {
      "site": "blocks",
      "slug": "bento-grid",
      "name": "Bento 网格",
      "summary": "…",
      "tags": ["layout", "landing"],
      "metaJson": "{\"category\":\"layout\"}",
      "promptMd": "# Bento 网格\n…",
      "demoKey": "bento-grid/demo.html",
      "status": "published",
      "sortOrder": 10
    }
  ]
}
```

- 1–200 条；`slug` ≤60 且同正则；`name` ≤60；`summary` ≤200；`tags` ≤8；`metaJson` ≤20k；`promptMd` ≤100k；`demoKey` ≤200；`sortOrder` 0–9999。
- 按 `(site, slug)` 幂等 upsert，可重复导入。
- 成功 `{ ok: true, imported }`。审计 `block.import`。

### 本地 / 远程同步

```bash
# 写入本地 D1（apps/admin/.wrangler 下的 miniflare sqlite）
yarn workspace @meark/admin blocks:sync --local

# 写入远程 D1（要求已 wrangler login）
yarn sync:blocks:remote
```

脚本读取本地源，生成 upsert + 把 D1 中存在但本地已删除的积木置为 `archived` 的 SQL，再执行 `wrangler d1 execute meark --local|--remote --file`。状态映射：`meta.hidden`、`meta.status=archived` 或 `draft` → `archived`，其余 → `published`。

### GET/PATCH 已删除

不存在 `GET /api/blocks` 与 `PATCH /api/blocks/:id`；公开积木 API 仍由 `apps/blocks/worker` 提供，只读 `status='published'`。

## 8. 鉴权端点（非 `/api`）

| 方法 | 路径 | 说明 |
|---|---|---|
| GET | `/auth/github` | 302 到 GitHub 授权页；带一次性 `mk_oauth_state`（10 分钟） |
| GET | `/auth/github/callback` | 校验 state → 换 token → 读 `login` → 白名单 → 签 `mk_session` → 302 `/` |
| GET | `/auth/logout` | 清会话 cookie → 302 `/` |

未配置 `GITHUB_CLIENT_ID` 时返回 503；state 不匹配 400；账号不在白名单 403；GitHub 换取失败 502。

## 9. 公开积木 API

`apps/blocks/worker/index.ts`，只读、无会话。

| 方法 | 路径 | 返回 |
|---|---|---|
| GET | `/api/blocks` | `{ blocks: BlockPayload[] }`，`site='blocks'` 且 `status='published'`，按 `sort_order, slug` 升序 |
| GET | `/api/health` | `{ ok: true }` |
| OPTIONS | `/api/*` | `204`，带 CORS 头 |
| 其他 | `/api/blocks` | `405` |

`BlockPayload`：`{ slug, name, summary, demoKey, tags, meta, prompt, updatedAt }`。

响应头：

```
cache-control: public, max-age=300, s-maxage=300
access-control-allow-origin: https://blocks.meark.cn
access-control-allow-methods: GET, OPTIONS
```

未命中 `/api/*` 的路径交给 `env.ASSETS` 做 SPA 回退。

## 10. 调用示例

本地开发（`ALLOW_DEV_AUTH=1`）：

```bash
curl http://127.0.0.1:8787/api/posts \
  -H 'x-meark-dev-email: dev@meark.cn'

curl -X POST http://127.0.0.1:8787/api/posts/import \
  -H 'content-type: application/json' \
  -H 'x-meark-request: admin' \
  -H 'x-meark-dev-email: dev@meark.cn' \
  -d '{"category":"general","slug":"hello","title":"Hello","bodyMd":"## Hello","status":"draft"}'
```

线上已登录会话（浏览器里复制 cookie）：

```bash
curl https://admin.meark.cn/api/stats \
  -H 'cookie: mk_session=…' \
  -H 'x-meark-request: admin'
```

上传：

```bash
curl -X POST https://admin.meark.cn/api/media \
  -H 'cookie: mk_session=…' \
  -H 'x-meark-request: admin' \
  -F 'file=@cover.webp'
```

## 11. 变更规则

- 没有 `/v1` 版本段；前后端在同一个仓库，破坏性改动必须同一次提交改完调用方与本文档。
- 新增字段优先可选、给默认值；删除字段先确认四端都不再读取。
- 新写接口默认要求会话 + `x-meark-request`；公开只读接口要写明原因与缓存策略。
- 所有写操作补审计；错误文案保持“发生了什么 + 怎么改”。
