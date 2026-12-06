# 公开 API（api.meark.cn）

> 状态：现状 · 最后核对 2026-12-06
> 代码：`apps/api`；部署名 `meark-api`；域名 `api.meark.cn`。
> 相关：[architecture](architecture.md) §4.5、[deployment](deployment.md) §1、[data-model](data-model.md) §1。

## 1. 定位

`meark-api` 是站群的**公开只读出口**。它和 `web` / `wiki` 一样读同一个 D1 `meark`，但不参与后台写入，也不要求主站和知识库把内部查询改成网络请求。

三条硬规则：

1. **admin 是唯一写入口**：文章、分类、资料、设置、媒体的增删改只在 `apps/admin` 的 `/api/*`。公开 API 没有写路由，任何 `POST / PUT / PATCH / DELETE` 都返回 405。
2. **渲染站只查**：`web` / `wiki` 继续直接用 Drizzle 查 D1；`api.meark.cn` 只给 lab、外部工具和其他消费者使用。不要为了“统一”把站内渲染改成 `fetch("https://api.meark.cn")`，那会把进程内查询变成跨网络调用。
3. **只暴露公开数据**：文章只返回 `status = published` 且 `site = wiki`；资料只返回 `visible = 1`；不返回 `body_md`、`cover_key`、`toc_json` 等内部字段，`id` 仅作公开标识保留；不返回未发布内容。

## 2. 请求与响应约定

- Base URL：`https://api.meark.cn`；本地 `http://127.0.0.1:8791`。
- 版本：路径前缀 `/v1`；破坏性变更时新增 `/v2`，不原地改 `/v1` 的字段含义。
- 方法：`GET` / `HEAD` / `OPTIONS`；`OPTIONS` 只做 CORS 预检，返回 `204`。
- 响应统一 JSON：

```json
{ "ok": true, "data": { "...": "..." } }
```

```json
{ "ok": false, "error": { "code": "not_found", "message": "文章不存在或尚未发布" } }
```

- `HEAD` 与对应 `GET` 的状态和头一致，但无响应体。
- 所有错误响应 `Cache-Control: no-store`；内容接口默认 `public, max-age=300, s-maxage=300`。
- 安全头：`x-content-type-options: nosniff`、`referrer-policy: no-referrer`；没有 Cookie、没有鉴权、没有写入口。
- `GET /` 在浏览器（`Accept` 含 `text/html`）时返回状态页；`curl` 等机器请求返回服务信息 JSON。`/v1` 永远返回 JSON。

## 3. CORS

只对白名单 `Origin` 回 CORS，绝不使用 `*`：

- `https://meark.cn`
- `https://www.meark.cn`
- `https://wiki.meark.cn`
- `https://design.meark.cn`
- `https://lab.meark.cn`
- `https://block.meark.cn`（兼容旧域名写法）
- 本地 `http://localhost:<port>`、`http://127.0.0.1:<port>`

白名单可由 `wrangler.toml` 的 `ALLOWED_ORIGINS` 覆盖（逗号分隔）。预检响应：

```http
Access-Control-Allow-Origin: https://lab.meark.cn
Access-Control-Allow-Methods: GET, HEAD, OPTIONS
Access-Control-Allow-Headers: accept, content-type
Access-Control-Max-Age: 86400
Vary: origin
Allow: GET, HEAD, OPTIONS
```

不在白名单的 Origin 不会收到 `Access-Control-Allow-Origin`，浏览器会自行拦截；服务端仍返回数据，这是 CORS 的浏览器语义，不是服务端鉴权。

## 4. 端点

### 4.1 `GET /v1/health`

检查 Worker 与 D1 连通性。

```json
{
  "ok": true,
  "data": {
    "service": "meark-api",
    "version": "v1",
    "db": "ok",
    "now": "2026-12-04T07:43:19.809Z"
  }
}
```

- `Cache-Control: no-store`。
- D1 查询失败返回 `503 database_unavailable`。

### 4.2 `GET /v1/posts`

已发布 wiki 文章列表。

| 参数 | 类型 | 默认 | 约束 | 说明 |
|---|---|---|---|---|
| `category` | string | 空 | `^[a-z0-9]+(-[a-z0-9]+)*$`，≤40 | 分类 key，不是中文显示名 |
| `q` | string | 空 | ≤80 字符 | 标题模糊搜索（`LIKE %q%`） |
| `limit` | integer | 20 | 1–50 | 每页数量 |
| `offset` | integer | 0 | 0–5000 | 偏移 |

```json
{
  "ok": true,
  "data": {
    "posts": [
      {
        "id": 3,
        "site": "wiki",
        "category": "general",
        "slug": "kapian-bijifa",
        "title": "卡片笔记法：如何把碎片知识变成体系",
        "description": "用\"收集 → 加工 → 关联 → 输出\"四步，把学到的知识真正变成自己的。",
        "status": "published",
        "tags": ["学习方法", "知识管理"],
        "readingMinutes": 1,
        "publishedAt": "2026-10-09T16:00:00.000Z",
        "updatedAt": "2026-12-03T10:36:13.359Z"
      }
    ],
    "meta": { "count": 1, "limit": 20, "offset": 0 }
  }
}
```

- 列表不返回 `bodyHtml` / `bodyMd` / `toc`，需要正文时再请求详情。
- `site` 固定为 `wiki`；当前 API 不暴露 `web` / `design` 的内容。
- `count` 是本页条数，不是总数；需要总数时由消费者自己累计或后续新增专门端点。
- 参数非法返回 `400 invalid_pagination` / `invalid_category` / `invalid_query`。

### 4.3 `GET /v1/posts/:slug`

单篇已发布文章详情。

```json
{
  "ok": true,
  "data": {
    "post": {
      "id": 2,
      "site": "wiki",
      "category": "frontend",
      "slug": "css-grid-sucha",
      "title": "CSS Grid 布局速查",
      "description": "...",
      "bodyHtml": "<p>...</p>",
      "readingMinutes": 4,
      "tags": ["CSS", "前端", "布局"],
      "toc": [{ "id": "容器与轨道", "text": "容器与轨道", "level": 2 }],
      "status": "published",
      "publishedAt": "2026-10-14T16:00:00.000Z",
      "updatedAt": "2026-12-03T08:00:57.288Z"
    }
  }
}
```

- `slug` 必须是小写 `a-z0-9-`，≤80；非法返回 `400 invalid_slug`。
- 不存在或 `status != published` 统一返回 `404 not_found`，不泄露草稿是否存在。
- `bodyHtml` 来自保存时的 `rehype-sanitize` 白名单，不在请求时解析 Markdown。
- 不返回 `bodyMd`、`coverKey`、内部审计字段。

### 4.4 `GET /v1/categories`

知识库分类列表，按 `sort_order` 升序。

```json
{
  "ok": true,
  "data": {
    "categories": [
      { "key": "frontend", "label": "前端工程", "sortOrder": 10 },
      { "key": "ai-tools", "label": "AI 工具", "sortOrder": 20 },
      { "key": "general", "label": "通用方法", "sortOrder": 30 }
    ]
  }
}
```

### 4.5 `GET /v1/profile/web`

主站公开资料条目，只返回 `visible = 1` 的行。

```json
{
  "ok": true,
  "data": {
    "site": "web",
    "entries": [
      {
        "section": "about",
        "key": "main",
        "label": "关于",
        "value": { "...": "..." },
        "sortOrder": 10
      }
    ]
  }
}
```

- `value` 是 `value_json` 解析后的原值；解析失败为 `null`，不导致接口失败。
- 只支持 `site = web`；其他站返回 `404 not_found`。
- 该接口返回的是“资料条目”而不是拼好的页面结构；消费者需要自己按 `section` / `sortOrder` 组织。

### 4.6 未实现路由

```json
{ "ok": false, "error": { "code": "not_found", "message": "接口不存在" } }
```

`/v1` 之外的路径、未知方法组合都走这个响应。`OPTIONS` 例外，统一 204。

## 5. 缓存与生效

| 接口 | 缓存 | 说明 |
|---|---|---|
| `/`（JSON / HTML） | `no-store` | 服务信息不缓存 |
| `/v1/health` | `no-store` | 健康检查必须实时 |
| `/v1/posts` | `public, max-age=300, s-maxage=300` | 边缘最多 5 分钟 |
| `/v1/posts/:slug` | 同上 | |
| `/v1/categories` | 同上 | |
| `/v1/profile/web` | 同上 | |
| 所有错误 | `no-store` | 避免缓存 404 / 400 |

后台改文章后最多 5 分钟生效；没有主动 purge。需要立即下线时在后台改 `status`，再在 Cloudflare 控制台 Purge Everything。

## 6. 代码地图

```
apps/api/
  wrangler.toml          meark-api、D1 DB、ALLOWED_ORIGINS、api.meark.cn
  src/index.ts           方法闸门、CORS、路由分派、根页 / favicon、错误兜底
  src/lib/
    env.ts               Env { DB, ALLOWED_ORIGINS? }
    context.ts           RouteContext { db, request, url, cors }
    cors.ts              Origin 白名单、预检头
    params.ts            slug / 整数分页参数
    response.ts          统一信封、HEAD、缓存、安全头
    serializers.ts       PostRow → 公开详情；profile 过滤 visible
    landing.ts           浏览器根页 HTML
  src/routes/
    health.ts            D1 连通性
    posts.ts             列表 / 详情
    categories.ts        分类
    profile.ts           公开资料
  test/http.test.mjs     slug / 分页 / CORS / profile / toc 纯函数测试
```

## 7. 新增端点的步骤

1. 先确认数据是否已经公开：只读、无敏感字段、`published` / `visible` 过滤明确。
2. 在 `src/routes/` 新建 route，只从 `@meark/db` 导入只读函数（`listPosts` / `getPostBySiteSlug` / `listCategories` / `listProfile`）；**绝不导入写函数**。
3. 在 `src/index.ts` 增加路径分支；新路由必须继承 `cors`、`HEAD`、统一错误信封与缓存策略。
4. 在 `test/http.test.mjs` 为纯函数补测试；不 mock D1，真实 DB 查询靠本地 smoke 或后续集成测试。
5. 在本文档补入参、返回、错误码、缓存；改 `docs/README.md` 的最后核对。
6. 跑 `yarn workspace @meark/api typecheck`、`test`、`build`、`wrangler deploy --dry-run`，再部署。

## 8. 已知限制

- 没有鉴权、没有速率限制；公开数据可以匿名读，但被滥用时只能在 Cloudflare 侧加 WAF / Rate Limiting。
- 没有分页总数；`meta.count` 是本页条数。
- 没有 `ETag` / `If-None-Match`；缓存交给 Cloudflare 边缘与 `Cache-Control`。
- 没有覆盖 `design` / `web` 页面内容；API 是站群出口，不是通用 CMS 网关。
- `bodyHtml` 是渲染成品，消费者不要再用 Markdown 解析器二次处理。
- 分类、标签目前是中文/混合字符串，不在 API 层做语言或 slug 化。
