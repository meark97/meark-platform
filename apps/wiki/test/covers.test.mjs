import assert from "node:assert/strict";
import test from "node:test";
import { noteCover } from "../src/lib/covers.ts";

test("coverKey wins over the legacy slug map", () => {
  assert.equal(
    noteCover({ slug: "css-grid-sucha", coverKey: "2026/12/abc.jpg" }),
    "https://admin.meark.cn/media/2026/12/abc.jpg",
  );
});

test("blank coverKey falls back to the slug map", () => {
  assert.equal(noteCover({ slug: "css-grid-sucha", coverKey: "  " }), "https://wiki.meark.cn/images/notes/css-grid.jpg");
  assert.equal(noteCover({ slug: "css-grid-sucha", coverKey: null }), "https://wiki.meark.cn/images/notes/css-grid.jpg");
});

test("unknown slug falls back to the default book cover", () => {
  assert.equal(noteCover({ slug: "unknown" }), "https://wiki.meark.cn/images/book.jpg");
});
