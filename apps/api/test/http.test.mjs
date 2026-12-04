import assert from "node:assert/strict";
import test from "node:test";
import { parseAllowedOrigins, resolveCors } from "../src/lib/cors.ts";
import { parseIntegerParam, parseSlug } from "../src/lib/params.ts";
import { parseToc, toPostDetail, toPostSummary, toProfileEntries } from "../src/lib/serializers.ts";

test("parseIntegerParam applies defaults and bounds", () => {
  assert.equal(parseIntegerParam(null, 20, 1, 50), 20);
  assert.equal(parseIntegerParam("", 20, 1, 50), 20);
  assert.equal(parseIntegerParam("7", 20, 1, 50), 7);
  assert.equal(parseIntegerParam("0", 20, 1, 50), null);
  assert.equal(parseIntegerParam("51", 20, 1, 50), null);
  assert.equal(parseIntegerParam("1.5", 20, 1, 50), null);
  assert.equal(parseIntegerParam("abc", 20, 1, 50), null);
});

test("parseSlug only accepts lowercase slug segments", () => {
  assert.equal(parseSlug("css-grid-sucha", 80), "css-grid-sucha");
  assert.equal(parseSlug("CSS-Grid", 80), null);
  assert.equal(parseSlug("css_grid", 80), null);
  assert.equal(parseSlug("-css", 80), null);
  assert.equal(parseSlug("css-", 80), null);
  assert.equal(parseSlug("a".repeat(81), 80), null);
});

test("CORS only echoes allowlisted or local origins", () => {
  const allowed = resolveCors("https://lab.meark.cn", undefined);
  assert.equal(allowed["access-control-allow-origin"], "https://lab.meark.cn");
  assert.equal(allowed["access-control-allow-methods"], "GET, HEAD, OPTIONS");
  assert.equal(allowed.vary, "origin");

  const local = resolveCors("http://localhost:4324", undefined);
  assert.equal(local["access-control-allow-origin"], "http://localhost:4324");

  assert.deepEqual(resolveCors("https://evil.example", undefined), {});
  assert.deepEqual(resolveCors(null, undefined), {});
});

test("configured origins replace defaults", () => {
  const configured = parseAllowedOrigins("https://one.example, https://two.example,");
  assert.deepEqual([...configured], ["https://one.example", "https://two.example"]);
  assert.equal(parseAllowedOrigins(undefined).has("https://meark.cn"), true);
});

test("profile serialization drops hidden entries and parses JSON values", () => {
  const rows = [
    { site: "web", section: "hero", key: "main", label: "首屏", valueJson: '{"title":"hi"}', sortOrder: 10, visible: 1 },
    { site: "web", section: "about", key: "secret", label: "隐藏", valueJson: '{"x":1}', sortOrder: 20, visible: 0 },
    { site: "web", section: "about", key: "bad", label: "坏值", valueJson: "not-json", sortOrder: 30, visible: 1 },
  ];
  const entries = toProfileEntries(rows);
  assert.deepEqual(entries.map((entry) => entry.key), ["main", "bad"]);
  assert.deepEqual(entries[0]?.value, { title: "hi" });
  assert.equal(entries[1]?.value, null);
});

test("toc serialization keeps valid items only", () => {
  assert.deepEqual(parseToc('[{"id":"a","text":"A","level":2},{"id":1}]'), [{ id: "a", text: "A", level: 2 }]);
  assert.deepEqual(parseToc("not-json"), []);
  assert.deepEqual(parseToc("{}"), []);
});

test("post summaries omit body fields and keep public metadata", () => {
  const row = {
    id: 3,
    site: "wiki",
    category: "general",
    slug: "kapian-bijifa",
    title: "卡片笔记法",
    description: "把碎片知识变成体系",
    bodyMd: "# 私密草稿",
    bodyHtml: "<p>正文</p>",
    readingMinutes: 1,
    tags: ["学习方法", "知识管理"],
    tagsJson: '["学习方法", "知识管理", 1]',
    tocJson: '[{"id":"a","text":"A","level":2}]',
    status: "published",
    publishedAt: "2026-10-09T16:00:00.000Z",
    updatedAt: "2026-12-03T10:36:13.359Z",
  };
  const summary = toPostSummary(row);
  assert.equal(Object.hasOwn(summary, "bodyMd"), false);
  assert.equal(Object.hasOwn(summary, "bodyHtml"), false);
  assert.deepEqual(summary.tags, ["学习方法", "知识管理"]);
  assert.equal(summary.readingMinutes, 1);

  const detail = toPostDetail(row);
  assert.equal(detail.bodyHtml, "<p>正文</p>");
  assert.deepEqual(detail.toc, [{ id: "a", text: "A", level: 2 }]);
  assert.equal(Object.hasOwn(detail, "bodyMd"), false);
});
