import assert from "node:assert/strict";
import test from "node:test";
import { parseIntegerParam, parseSlug } from "../src/lib/params.ts";

test("parseIntegerParam falls back only for absent or blank input", () => {
  assert.equal(parseIntegerParam(null, 20, 1, 50), 20);
  assert.equal(parseIntegerParam("  ", 20, 1, 50), 20);
  assert.equal(parseIntegerParam(null, 0, 1, 50), null);
  assert.equal(parseIntegerParam("", 51, 1, 50), null);
});

test("parseIntegerParam rejects out-of-range, non-integer and signed input", () => {
  assert.equal(parseIntegerParam("1", 20, 1, 50), 1);
  assert.equal(parseIntegerParam("50", 20, 1, 50), 50);
  assert.equal(parseIntegerParam("0", 20, 1, 50), null);
  assert.equal(parseIntegerParam("51", 20, 1, 50), null);
  assert.equal(parseIntegerParam("-1", 20, 1, 50), null);
  assert.equal(parseIntegerParam("1e2", 20, 1, 50), null);
  assert.equal(parseIntegerParam("0x10", 20, 1, 50), null);
});

test("parseSlug enforces pattern and length bounds", () => {
  assert.equal(parseSlug(" css-grid-sucha ", 80), "css-grid-sucha");
  assert.equal(parseSlug(null, 80), null);
  assert.equal(parseSlug("   ", 80), null);
  assert.equal(parseSlug("CSS", 80), null);
  assert.equal(parseSlug("a--b", 80), null);
  assert.equal(parseSlug("a".repeat(80), 80), "a".repeat(80));
  assert.equal(parseSlug("a".repeat(81), 80), null);
});
