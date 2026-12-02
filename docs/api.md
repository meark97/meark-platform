# API 契约

> 状态：现状 · 最后核对 2026-11-30
> 实现：`apps/admin/worker/index.ts` + `worker/routes/*`，公开积木 API 在 `apps/blocks/worker/index.ts`。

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

## 3. 文章

### GET `/api/posts`

查询参数：

| 参数 | 允许值 | 说明 |
|---|---|---|
| `site` | `web` / `wiki` / `blocks` | 不传则全部 |
| `status` | `all` / `draft` / `published` / `archived` | 不传则全部 |
| `category` | 字符串 ≤40 | 精确匹配 |
| `q` | 字符串 ≤80 | 标题 `LIKE %q%` |

返回 `{ posts: PostSummary[] }`，按 `updated_at` 降序，最多 200 条。

`PostSummary`：`{ id, site, category, slug, title, description, status, tags, readingMinutes, publishedAt, updatedAt }`。

### GET `/api/posts/:id`

返回 `{ post }`，在 Summary 基础上多 `bodyMd`、`bodyHtml`、`toc`、`coverKey`、`createdAt`。不存在 404。

### POST `/api/posts`

```json
{
  "site": "wiki",
  "category": "frontend",
  "slug": "css-grid-sucha",
  "title": "CSS Grid 速查",
  "description": "一页纸的 Grid 用法",
  "bodyMd": "# 标题\n\n正文",
  "tags": ["CSS", "布局"],
  "status": "published",
  "coverKey": null,
  "publishedAt": null
}
```

校验：

| 字段 | 规则 |
|---|---|
| `site` | 枚举 |
| `category` / `slug` | `^[a-z0-9]+(-[a-z0-9]+)*$`；slug ≤80，category ≤40 |
| `title` | 1–120 |
| `description` | 0–300 |
| `bodyMd` | 1–300000 |
| `tags` | ≤12 条，每条 1–24 |
| `status` | `draft` / `published` / `archived` |
| `coverKey` | 字符串 ≤200 或 null |
| `publishedAt` | 字符串 ≤40 或 null |

成功 `201 { id }`；同站点 slug 冲突 `409`。`status=published` 且 `publishedAt` 为空时自动写当前时间。

### PUT `/api/posts/:id`

请求体同 POST。成功 `{ ok: true }`；冲突 `409`；不存在 `404`。

### DELETE `/api/posts/:id`

成功 `{ ok: true }`；不存在 `404`。审计写 `post.delete`。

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

`markdown` ≤300000。后台预览与线上渲染走同一条 `renderMarkdown`，不会出现“预览一套、线上一套”。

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

## 7. 积木（后台）

### GET `/api/blocks?site=blocks`

返回 `{ blocks: [{ id, slug, name, summary, tags, status, demoKey, updatedAt }] }`。后台列表不返回 `meta` 与 `prompt`。

### POST `/api/blocks`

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

### PATCH `/api/blocks/:id`

```json
{ "status": "published" }
```

只改状态；成功 `{ ok: true }`。审计 `block.status`。后台**不提供**编辑 `meta` / `prompt` 的接口，规格随代码发布。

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
curl http://127.0.0.1:8787/api/posts?site=wiki \
  -H 'x-meark-dev-email: dev@meark.cn'

curl -X POST http://127.0.0.1:8787/api/posts \
  -H 'content-type: application/json' \
  -H 'x-meark-request: admin' \
  -H 'x-meark-dev-email: dev@meark.cn' \
  -d '{"site":"wiki","category":"general","slug":"hello","title":"Hello","bodyMd":"# Hello"}'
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
