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
