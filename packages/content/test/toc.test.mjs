import assert from "node:assert/strict";
import test from "node:test";
import { parseToc } from "../src/toc.ts";

test("parseToc returns normalized items", () => {
  assert.deepEqual(parseToc('[{"id":"a","text":"A","level":2},{"id":"b","text":"B","level":3}]'), [
    { id: "a", text: "A", level: 2 },
    { id: "b", text: "B", level: 3 },
  ]);
});

test("parseToc drops malformed items and defaults missing level to h2", () => {
  assert.deepEqual(parseToc('[{"id":"a","text":"A"},{"id":1},{"text":"no-id"},null,"x"]'), [
    { id: "a", text: "A", level: 2 },
  ]);
});

test("parseToc tolerates empty and non-json payloads", () => {
  assert.deepEqual(parseToc(null), []);
  assert.deepEqual(parseToc(""), []);
  assert.deepEqual(parseToc("not-json"), []);
  assert.deepEqual(parseToc("{}"), []);
});
