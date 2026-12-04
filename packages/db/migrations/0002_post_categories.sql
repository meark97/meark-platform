-- 知识库分类主数据：key 进 URL 与 posts.category，label 是公开页显示名。
-- 分类可在后台新建；删除与改名暂不提供。
CREATE TABLE IF NOT EXISTS post_categories (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  key TEXT NOT NULL,
  label TEXT NOT NULL,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL
);

CREATE UNIQUE INDEX IF NOT EXISTS post_categories_key_idx ON post_categories (key);

-- 内置三类，与 packages/db/src/taxonomy.ts 的默认映射保持一致
INSERT OR IGNORE INTO post_categories (key, label, sort_order, created_at) VALUES
  ('frontend', '前端工程', 10, '2026-12-03T00:00:00.000Z'),
  ('ai-tools', 'AI 工具', 20, '2026-12-03T00:00:00.000Z'),
  ('general', '通用方法', 30, '2026-12-03T00:00:00.000Z');
