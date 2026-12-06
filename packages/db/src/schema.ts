import { index, integer, sqliteTable, text, uniqueIndex } from "drizzle-orm/sqlite-core";

/**
 * 站群共用一张表结构：每个站点用 site 字段区分。
 * 时间统一存 ISO 8601 字符串（UTC），展示层再按站点时区格式化。
 */

export const posts = sqliteTable(
  "posts",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    site: text("site").notNull().default("wiki"),
    category: text("category").notNull().default("general"),
    slug: text("slug").notNull(),
    title: text("title").notNull(),
    description: text("description").notNull().default(""),
    /** 原始 Markdown，后台编辑用 */
    bodyMd: text("body_md").notNull(),
    /** 写入时渲染好的 HTML，公开站直接读取，不在请求路径解析 Markdown */
    bodyHtml: text("body_html").notNull(),
    /** 目录结构 JSON：{ id, text, level }[] */
    tocJson: text("toc_json").notNull().default("[]"),
    readingMinutes: integer("reading_minutes").notNull().default(1),
    coverKey: text("cover_key"),
    tagsJson: text("tags_json").notNull().default("[]"),
    /** draft | published | archived */
    status: text("status").notNull().default("draft"),
    publishedAt: text("published_at"),
    createdAt: text("created_at").notNull(),
    updatedAt: text("updated_at").notNull(),
  },
  (t) => [
    uniqueIndex("posts_site_slug_idx").on(t.site, t.slug),
    index("posts_site_status_idx").on(t.site, t.status),
    index("posts_category_idx").on(t.site, t.category),
  ],
);

export const blocks = sqliteTable(
  "blocks",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    site: text("site").notNull().default("design"),
    slug: text("slug").notNull(),
    name: text("name").notNull(),
    summary: text("summary").notNull().default(""),
    tagsJson: text("tags_json").notNull().default("[]"),
    metaJson: text("meta_json").notNull().default("{}"),
    promptMd: text("prompt_md").notNull().default(""),
    demoKey: text("demo_key").notNull().default(""),
    status: text("status").notNull().default("draft"),
    sortOrder: integer("sort_order").notNull().default(0),
    createdAt: text("created_at").notNull(),
    updatedAt: text("updated_at").notNull(),
  },
  (t) => [
    uniqueIndex("blocks_site_slug_idx").on(t.site, t.slug),
    index("blocks_status_idx").on(t.status),
  ],
);

/** 知识库分类主数据；key 是 URL 段，label 是显示名 */
export const postCategories = sqliteTable(
  "post_categories",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    key: text("key").notNull(),
    label: text("label").notNull(),
    sortOrder: integer("sort_order").notNull().default(0),
    createdAt: text("created_at").notNull(),
  },
  (t) => [uniqueIndex("post_categories_key_idx").on(t.key)],
);

/** 主站的资料型内容：技能、经历、项目、状态卡都用 section + key 描述 */
export const profileEntries = sqliteTable(
  "profile_entries",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    site: text("site").notNull().default("web"),
    section: text("section").notNull(),
    key: text("key").notNull(),
    label: text("label").notNull().default(""),
    valueJson: text("value_json").notNull().default("{}"),
    sortOrder: integer("sort_order").notNull().default(0),
    visible: integer("visible").notNull().default(1),
    updatedAt: text("updated_at").notNull(),
  },
  (t) => [
    uniqueIndex("profile_site_section_key_idx").on(t.site, t.section, t.key),
    index("profile_site_section_idx").on(t.site, t.section),
  ],
);

export const settings = sqliteTable(
  "settings",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    site: text("site").notNull(),
    key: text("key").notNull(),
    valueJson: text("value_json").notNull().default("{}"),
    updatedAt: text("updated_at").notNull(),
  },
  (t) => [uniqueIndex("settings_site_key_idx").on(t.site, t.key)],
);

export const media = sqliteTable(
  "media",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    key: text("key").notNull(),
    filename: text("filename").notNull(),
    mime: text("mime").notNull(),
    size: integer("size").notNull().default(0),
    alt: text("alt").notNull().default(""),
    createdAt: text("created_at").notNull(),
    uploadedBy: text("uploaded_by").notNull().default(""),
  },
  (t) => [uniqueIndex("media_key_idx").on(t.key)],
);

export const auditLog = sqliteTable(
  "audit_log",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    actor: text("actor").notNull(),
    action: text("action").notNull(),
    target: text("target").notNull(),
    detailJson: text("detail_json").notNull().default("{}"),
    createdAt: text("created_at").notNull(),
  },
  (t) => [index("audit_created_idx").on(t.createdAt)],
);

export type PostRow = typeof posts.$inferSelect;
export type NewPostRow = typeof posts.$inferInsert;
export type PostCategoryRow = typeof postCategories.$inferSelect;
export type BlockRow = typeof blocks.$inferSelect;
export type MediaRow = typeof media.$inferSelect;
export type SettingRow = typeof settings.$inferSelect;
export type ProfileEntryRow = typeof profileEntries.$inferSelect;
