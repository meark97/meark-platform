import assert from "node:assert/strict";
import test from "node:test";
import { buildSql, sqlString } from "../scripts/blocks-sql.ts";

const block = {
  site: "design",
  slug: "bento-grid",
  name: "Bento 网格",
  summary: "it's a summary",
  tags: ["layout"],
  metaJson: "{}",
  promptMd: "prompt",
  demoKey: "effects/bento-grid/index.html",
  status: "published",
  sortOrder: 1,
};

test("sqlString escapes single quotes", () => {
  assert.equal(sqlString("it's"), "'it''s'");
});

test("buildSql emits one upsert per block plus archive sweep", () => {
  const sql = buildSql([block], "2026-12-04T00:00:00.000Z");
  assert.equal(sql.split("INSERT INTO blocks").length - 1, 1);
  assert.match(sql, /'it''s a summary'/);
  assert.match(sql, /'2026-12-04T00:00:00.000Z'/);
  assert.match(sql, /UPDATE blocks\s+SET status = 'archived'/);
  assert.match(sql, /WHERE site = 'design' AND slug NOT IN \('bento-grid'\)/);
});

test("buildSql returns empty string for empty input", () => {
  assert.equal(buildSql([]), "");
});
