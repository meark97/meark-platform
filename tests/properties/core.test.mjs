import assert from "node:assert/strict";
import test from "node:test";
import fc from "fast-check";

import { parseToc } from "../../packages/content/src/toc.ts";
import {
  contrastRatio,
  oklchToRgba,
  parseColor,
  rgbaToOklch,
  toHex,
} from "../../apps/design/src/v1/lib/color.ts";
import {
  exportPresetJson,
  loadPresetState,
  parseImportedPreset,
} from "../../apps/design/src/v1/lib/presets.ts";
import {
  BASE_TOKENS,
  TOKEN_DEFINITIONS,
} from "../../apps/design/src/v1/data/tokens.ts";
import { buildLightValues } from "../../apps/design/src/v1/lib/theme.ts";
import { getPrimaryNav } from "../../apps/wiki/src/lib/nav.ts";
import { parseIntegerParam, parseSlug } from "../../apps/api/src/lib/params.ts";
import { sqlString } from "../../apps/admin/scripts/blocks-sql.ts";

const opaqueRgb = fc.record({
  r: fc.integer({ min: 0, max: 255 }),
  g: fc.integer({ min: 0, max: 255 }),
  b: fc.integer({ min: 0, max: 255 }),
  a: fc.constant(1),
});

test("parseToc never throws and only returns finite, typed items", () => {
  fc.assert(
    fc.property(fc.string(), (raw) => {
      const items = parseToc(raw);
      assert.ok(Array.isArray(items));
      for (const item of items) {
        assert.equal(typeof item.id, "string");
        assert.equal(typeof item.text, "string");
        assert.equal(typeof item.level, "number");
        assert.ok(Number.isFinite(item.level));
      }
    }),
    { numRuns: 500 },
  );
});

test("parseToc preserves every structurally valid item in order", () => {
  const validItem = fc.record({
    id: fc.string(),
    text: fc.string(),
    level: fc.option(
      fc.oneof(
        fc.integer({ min: -10, max: 10 }),
        fc.double({ min: -10, max: 10, noNaN: true, noDefaultInfinity: true }),
      ),
      { nil: undefined },
    ),
  });

  fc.assert(
    fc.property(fc.array(validItem), (items) => {
      const parsed = parseToc(JSON.stringify(items));
      assert.equal(parsed.length, items.length);
      parsed.forEach((item, index) => {
        const source = items[index];
        assert.equal(item.id, source.id);
        assert.equal(item.text, source.text);
        const expectedLevel = typeof source.level === "number" ? source.level : 2;
        assert.ok(item.level === expectedLevel);
      });
    }),
    { numRuns: 300 },
  );
});

test("parseColor never throws and always returns in-range channels", () => {
  fc.assert(
    fc.property(fc.string(), (raw) => {
      const color = parseColor(raw);
      if (color === null) return;
      for (const channel of [color.r, color.g, color.b]) {
        assert.ok(Number.isFinite(channel));
        assert.ok(channel >= 0 && channel <= 255);
      }
      assert.ok(Number.isFinite(color.a));
      assert.ok(color.a >= 0 && color.a <= 1);
      assert.match(toHex(color), /^#[0-9a-f]{6}$/);
    }),
    { numRuns: 500 },
  );
});

test("OKLCH round-trip preserves opaque sRGB channels", () => {
  fc.assert(
    fc.property(opaqueRgb, (color) => {
      const roundTrip = oklchToRgba(rgbaToOklch(color));
      assert.equal(roundTrip.r, color.r);
      assert.equal(roundTrip.g, color.g);
      assert.equal(roundTrip.b, color.b);
    }),
    { numRuns: 300 },
  );
});

test("opaque contrast ratio is finite, bounded, and symmetric", () => {
  fc.assert(
    fc.property(opaqueRgb, opaqueRgb, (a, b) => {
      const first = contrastRatio(a, b);
      const second = contrastRatio(b, a);
      assert.ok(Number.isFinite(first));
      assert.ok(first >= 1 && first <= 21);
      assert.ok(Math.abs(first - second) < 1e-9);
    }),
    { numRuns: 300 },
  );
});

test("every exported preset round-trips through the import validator", () => {
  const preset = loadPresetState().presets[0];
  assert.ok(preset);

  const parsed = parseImportedPreset(exportPresetJson(preset));
  assert.equal(typeof parsed, "object");
  assert.equal(parsed.name, preset.name);
  assert.deepEqual(parsed.draft.tokens, preset.tokens);
  assert.deepEqual(parsed.draft.custom, preset.custom);
});

test("parseImportedPreset never throws on arbitrary text", () => {
  fc.assert(
    fc.property(fc.string(), (raw) => {
      const parsed = parseImportedPreset(raw);
      assert.ok(typeof parsed === "string" || (parsed && typeof parsed === "object"));
    }),
    { numRuns: 500 },
  );
});

test("buildLightValues covers every built-in token with parseable colors", () => {
  const light = buildLightValues(BASE_TOKENS);
  assert.deepEqual(
    Object.keys(light).sort(),
    TOKEN_DEFINITIONS.map((token) => token.name).sort(),
  );
  for (const value of Object.values(light)) {
    assert.notEqual(parseColor(value), null);
  }
});

test("primary nav keeps at most one active item and matches the route", () => {
  fc.assert(
    fc.property(fc.string(), (pathname) => {
      const nav = getPrimaryNav(pathname);
      assert.equal(nav.length, 3);
      assert.ok(nav.filter((item) => item.active).length <= 1);
      const notes = nav.find((item) => item.id === "notes");
      const archive = nav.find((item) => item.id === "archive");
      assert.equal(notes.active, pathname === "/" || pathname === "/index.html");
      const normalized = pathname.replace(/\/+$/, "") || "/";
      assert.equal(
        archive.active,
        normalized === "/knowledge" || normalized.startsWith("/knowledge/"),
      );
    }),
    { numRuns: 500 },
  );
});

test("parseSlug returns only canonical slugs within the requested bound", () => {
  fc.assert(
    fc.property(fc.string(), fc.integer({ min: 0, max: 40 }), (raw, maxLength) => {
      const parsed = parseSlug(raw, maxLength);
      if (parsed === null) return;
      assert.equal(parsed, raw.trim());
      assert.ok(parsed.length > 0 && parsed.length <= maxLength);
      assert.match(parsed, /^[a-z0-9]+(?:-[a-z0-9]+)*$/);
    }),
    { numRuns: 500 },
  );
});

test("parseIntegerParam returns only finite integers inside the range", () => {
  fc.assert(
    fc.property(fc.string(), fc.integer({ min: 0, max: 100 }), (raw, fallback) => {
      const parsed = parseIntegerParam(raw, fallback, 10, 20);
      if (parsed === null) return;
      assert.ok(Number.isInteger(parsed));
      assert.ok(parsed >= 10 && parsed <= 20);
    }),
    { numRuns: 500 },
  );
});

test("sqlString escapes exactly the single quotes it wraps", () => {
  fc.assert(
    fc.property(fc.string(), (value) => {
      const quoted = sqlString(value);
      assert.ok(quoted.startsWith("'") && quoted.endsWith("'"));
      assert.equal(quoted.slice(1, -1).replace(/''/g, "'"), value);
    }),
    { numRuns: 500 },
  );
});
