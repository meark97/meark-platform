import assert from "node:assert/strict";
import test from "node:test";
import { getPrimaryNav, isArchivePath, isHomePath } from "../src/lib/nav.ts";

test("primary nav exposes stable labels and hrefs", () => {
  assert.deepEqual(
    getPrimaryNav("/").map(({ id, label, href }) => ({ id, label, href })),
    [
      { id: "notes", label: "笔记", href: "/#notes" },
      { id: "archive", label: "归档", href: "/knowledge/" },
      { id: "rss", label: "RSS", href: "/rss.xml" },
    ],
  );
});

test("only the matching route is marked current", () => {
  const cases = [
    ["/", ["notes"]],
    ["/index.html", ["notes"]],
    ["/knowledge", ["archive"]],
    ["/knowledge/", ["archive"]],
    ["/knowledge/frontend/", ["archive"]],
    ["/knowledge/frontend/extra/", ["archive"]],
    ["/knowledgeable", []],
    ["/knowledge-old/", []],
    ["/posts/css-grid-sucha/", []],
    ["/rss.xml", []],
    ["/Knowledge/", []],
  ];

  for (const [pathname, expected] of cases) {
    const activeIds = getPrimaryNav(pathname)
      .filter((item) => item.active)
      .map((item) => item.id);
    assert.deepEqual(activeIds, expected, pathname);
  }
});

test("route predicates only match complete path segments", () => {
  assert.equal(isHomePath("/"), true);
  assert.equal(isHomePath("/index.html"), true);
  assert.equal(isHomePath("/index.html/"), false);
  assert.equal(isHomePath("/posts/"), false);

  assert.equal(isArchivePath("/knowledge"), true);
  assert.equal(isArchivePath("/knowledge/"), true);
  assert.equal(isArchivePath("/knowledge/frontend/"), true);
  assert.equal(isArchivePath("/knowledgeable"), false);
  assert.equal(isArchivePath("/knowledge-old/"), false);
});
