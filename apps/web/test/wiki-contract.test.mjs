import assert from "node:assert/strict";
import test from "node:test";
import { readWikiNotes } from "../src/lib/wiki-contract.ts";

const row = {
  slug: "kapian-bijifa",
  title: "卡片笔记法",
  category: "general",
  updatedAt: "2026-12-03T10:36:13.359Z",
};

test("readWikiNotes maps rows and passes the wiki site filter", async () => {
  let seen = null;
  const notes = await readWikiNotes({}, 50, async (_db, params) => {
    seen = params;
    return [row];
  });
  assert.deepEqual(seen, { site: "wiki", status: "published", limit: 50 });
  assert.deepEqual(notes, [
    { slug: "kapian-bijifa", title: "卡片笔记法", category: "general", updatedAt: row.updatedAt },
  ]);
});

test("readWikiNotes degrades to empty list when loader throws", async () => {
  const original = console.error;
  console.error = () => {};
  try {
    const notes = await readWikiNotes({}, 200, async () => {
      throw new Error("D1_ERROR");
    });
    assert.deepEqual(notes, []);
  } finally {
    console.error = original;
  }
});

test("readWikiNotes keeps empty table as empty list", async () => {
  const notes = await readWikiNotes({}, 200, async () => []);
  assert.deepEqual(notes, []);
});
