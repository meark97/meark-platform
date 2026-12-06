#!/usr/bin/env node
/**
 * MeArk 7 条设计规则卡点（R-01 … R-07）
 * 依据：仓库根 AGENTS.md
 *
 * 用法：
 *   node scripts/design-rules-check.mjs                 # 校验
 *   node scripts/design-rules-check.mjs --update-baseline
 *
 * 退出码：0 无新增红项 / 1 有新增红项
 */
import { readFileSync, writeFileSync, readdirSync, statSync } from "node:fs";
import { join, dirname, extname } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const SITES = ["admin", "web", "wiki", "design", "lab", "api"];
const BASELINE_PATH = join(ROOT, "docs/design-rules-baseline.json");
const MAX_FONTS = 4;
const UPDATE_BASELINE = process.argv.includes("--update-baseline");

const results = [];
const pass = (site, id, msg) => results.push({ site, id, ok: true, warn: false, msg });
const warn = (site, id, msg) => results.push({ site, id, ok: true, warn: true, msg });
const fail = (site, id, msg) => results.push({ site, id, ok: false, warn: false, msg });

const read = (p) => readFileSync(p, "utf8");
const SKIP_DIR = /(node_modules|dist|\.astro|\.wrangler|\.git)/;

/** design 已切到 v1；旧 App/styles 保留但不参与新规则扫描。 */
const scanRoot = (site) => join(ROOT, "apps", site, site === "design" ? "src/v1" : "src");
const EXTS = new Set([".css", ".astro", ".tsx", ".ts"]);

function walk(dir, out = []) {
  if (!statSync(dir).isDirectory()) return out;
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    const st = statSync(p);
    if (st.isDirectory()) {
      if (!SKIP_DIR.test(name)) walk(p, out);
      continue;
    }
    if (EXTS.has(extname(name)) && !/\.test\./.test(name)) out.push(p);
  }
  return out;
}

/** 去掉 CSS 注释与 JS 行注释，避免注释里的示例值被统计 */
function stripComments(s) {
  return s
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .replace(/(^|[^:])\/\/.*$/gm, "$1");
}

function rel(p) {
  return p.replace(ROOT + "/", "");
}

/** 字号 token 解析：var(--mk-text-sm) 与 0.8125rem 应算同一种字号 */
const FONT_TOKENS = (() => {
  const css = stripComments(read(join(ROOT, "packages/design/src/tokens.css")));
  const map = new Map();
  for (const m of css.matchAll(/(--mk-text-[\w-]+)\s*:\s*([^;]+);/g)) {
    const value = m[2].trim();
    if (/^#/.test(value) || !/\d/.test(value)) continue;
    map.set(m[1], value);
  }
  return map;
})();

function resolveFontVars(value, seen = new Set()) {
  return value.replace(/var\(\s*(--[\w-]+)\s*(?:,[^)]*)?\)/g, (all, name) => {
    if (seen.has(name) || !FONT_TOKENS.has(name)) return all;
    seen.add(name);
    return resolveFontVars(FONT_TOKENS.get(name), seen);
  });
}

function remToPx(value) {
  return value.replace(/(-?\d*\.?\d+)rem\b/g, (_, n) => `${Number((parseFloat(n) * 16).toFixed(3))}px`);
}

function normalizeFont(value) {
  let v = value.replace(/!important/g, "").trim().replace(/\s+/g, " ");
  if (!v) return null;
  if (/^(inherit|unset|initial|revert|revert-layer|0|0px|100%)$/i.test(v)) return null;
  v = remToPx(resolveFontVars(v));
  return v;
}

function scanFontsIn(dir, filter = () => true) {
  const fonts = new Map();
  for (const file of walk(dir)) {
    if (!filter(file)) continue;
    const text = stripComments(read(file));
    for (const m of text.matchAll(/font-size\s*:\s*([^;}{]+)/g)) {
      const v = normalizeFont(m[1]);
      if (!v) continue;
      if (!fonts.has(v)) fonts.set(v, rel(file));
    }
  }
  return fonts;
}

function scanFonts(site) {
  const root = scanRoot(site);
  // design 的导出模板也含 font-size，但它由 design-check 的 V-03 管；R-01 只统计站点自身 CSS。
  return scanFontsIn(root, site === "design" ? (file) => file.endsWith(".css") : undefined);
}

/** design 例外：字号不设档数上限，但每个 font-size 必须走 CSS token。 */
function isTokenizedFont(value) {
  const withoutVars = value.replace(/var\([^)]*\)/g, "");
  return /var\(--[\w-]+\)/.test(value) && !/\b\d*\.?\d+(?:px|rem)\b/.test(withoutVars);
}

function scanSpacing(site) {
  const hits = [];
  for (const file of walk(scanRoot(site))) {
    if (![".css", ".astro", ".tsx", ".ts"].includes(extname(file))) continue;
    const text = stripComments(read(file));
    for (const m of text.matchAll(/(?:margin|padding|gap|row-gap|column-gap)(?:-(?:top|right|bottom|left|inline|block|inline-start|inline-end|block-start|block-end))?\s*:\s*([^;}{]+)/g)) {
      const value = m[1];
      for (const n of value.matchAll(/(-?\d*\.?\d+)(px|rem)\b/g)) {
        let px = parseFloat(n[1]);
        if (n[2] === "rem") px *= 16;
        if (!Number.isFinite(px) || Math.abs(px) <= 1) continue;
        if (Math.abs(px / 4 - Math.round(px / 4)) < 1e-9) continue;
        hits.push(`${rel(file)}|${Number(px.toFixed(2))}px`);
      }
    }
  }
  return hits;
}

/** 找 gradient 所在行的最近一个选择器；骨架屏 shimmer 是允许的加载态 */
function scanGradients(site) {
  const hits = [];
  for (const file of walk(scanRoot(site))) {
    if (extname(file) !== ".css") continue;
    const lines = stripComments(read(file)).split("\n");
    let selector = "";
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      if (line.includes("{")) selector = line.split("{")[0].trim();
      if (!/gradient/i.test(line)) continue;
      if (/skeleton/i.test(selector)) continue;
      hits.push(`${rel(file)}|${selector || "?"}`);
    }
  }
  return hits;
}

function scanEmoji(site) {
  const hits = [];
  for (const file of walk(scanRoot(site))) {
    const text = stripComments(read(file));
    for (const m of text.matchAll(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/gu)) {
      hits.push(`${rel(file)}|${m[0]}`);
    }
  }
  return hits;
}

function scanFakeNumbers(site) {
  const hits = [];
  for (const file of walk(scanRoot(site))) {
    if (![".tsx", ".astro", ".ts"].includes(extname(file))) continue;
    const text = stripComments(read(file));
    for (const m of text.matchAll(/\{[^}\n]*(?:\|\||\?\?)\s*\d+[^}\n]*\}/g)) {
      hits.push(`${rel(file)}|${m[0].trim()}`);
    }
  }
  return hits;
}

function scanBrandTokens(site) {
  const hits = [];
  for (const file of walk(scanRoot(site))) {
    const text = stripComments(read(file));
    for (const m of text.matchAll(/--mk-(?:accent-2|glow(?:-warm)?)\b/g)) {
      hits.push(`${rel(file)}|${m[0]}`);
    }
  }
  return hits;
}

function iconState(site) {
  const pkg = JSON.parse(read(join(ROOT, "apps", site, "package.json")));
  const deps = { ...(pkg.dependencies ?? {}), ...(pkg.devDependencies ?? {}) };
  const banned = Object.keys(deps).filter((d) =>
    /^(react-icons|@heroicons|@tabler\/icons|@fortawesome|feather-icons|@mdi|phosphor-react|@phosphor-icons)/.test(d)
  );
  const lucide = Object.keys(deps).filter((d) => d === "lucide-react" || d === "lucide-astro" || d === "@lucide/astro");
  let inlineSvg = 0;
  for (const file of walk(scanRoot(site))) {
    if (file.endsWith("BrandMark.astro")) continue;
    const text = read(file);
    for (const m of text.matchAll(/<svg\b/g)) {
      const before = text.slice(Math.max(0, m.index - 160), m.index);
      if (/FAVICON|BrandMark/.test(before)) continue; // 品牌标志 / favicon 不算图标
      inlineSvg++;
    }
  }
  return { banned, lucide, inlineSvg };
}

function signature(hits) {
  const map = {};
  for (const h of hits) map[h] = (map[h] ?? 0) + 1;
  return map;
}

function diff(now, base) {
  const added = [];
  const fixed = [];
  for (const [k, n] of Object.entries(now)) {
    const had = base[k] ?? 0;
    if (n > had) added.push(`${k}（+${n - had}）`);
  }
  for (const [k, n] of Object.entries(base)) {
    if ((now[k] ?? 0) < n) fixed.push(`${k}（-${n - (now[k] ?? 0)}）`);
  }
  return { added, fixed };
}

function loadBaseline() {
  try {
    return JSON.parse(read(BASELINE_PATH));
  } catch {
    return {};
  }
}

const baseline = loadBaseline();
const nextBaseline = {};
const sharedFonts = scanFontsIn(join(ROOT, "packages/design/src"));

nextBaseline.shared = { fonts: [...sharedFonts.keys()] };

for (const site of SITES) {
  const fonts = scanFonts(site);
  const spacing = signature(scanSpacing(site));
  const gradients = signature(scanGradients(site));
  const fakeNumbers = signature(scanFakeNumbers(site));
  const brand = signature(scanBrandTokens(site));
  const emoji = scanEmoji(site);
  const icons = iconState(site);

  nextBaseline[site] = {
    fonts: [...fonts.keys()],
    spacing,
    gradients,
    fakeNumbers,
    brand,
  };

  if (UPDATE_BASELINE) continue;

  const base = baseline[site] ?? {};

  // R-01 字号
  const baseFonts = new Set(base.fonts ?? []);
  const newFonts = [...fonts.keys()].filter((f) => !baseFonts.has(f));
  const fixedFonts = [...baseFonts].filter((f) => !fonts.has(f));
  if (site === "design") {
    const untokenized = [...fonts.keys()].filter((font) => !isTokenizedFont(font));
    if (untokenized.length) {
      fail(site, "R-01", `字号未 token 化：${untokenized.slice(0, 4).join(" · ")}`);
    } else {
      pass(site, "R-01", `字号 ${fonts.size} 种，全部 token 化（design 不设上限）`);
    }
  } else if (!base.fonts) {
    fail(site, "R-01", "缺基线；先运行 yarn design:rules:update");
  } else if (newFonts.length) {
    fail(site, "R-01", `新增字号：${newFonts.slice(0, 4).join(" · ")}`);
  } else if (fonts.size > MAX_FONTS) {
    const debt = fonts.size - MAX_FONTS;
    warn(
      site,
      "R-01",
      `字号 ${fonts.size} 种（上限 ${MAX_FONTS}，存量债 ${debt} 种${fixedFonts.length ? `，可收紧 ${fixedFonts.length} 种` : ""}）`
    );
  } else {
    pass(site, "R-01", `字号 ${fonts.size} 种，达标`);
  }

  // R-02 间距
  const spacingDiff = diff(spacing, base.spacing ?? {});
  const spacingTotal = Object.values(spacing).reduce((a, b) => a + b, 0);
  if (!base.spacing) fail(site, "R-02", "缺基线");
  else if (spacingDiff.added.length) fail(site, "R-02", `新增非 4px 间距：${spacingDiff.added.slice(0, 4).join(" · ")}`);
  else if (spacingTotal) warn(site, "R-02", `非 4px 间距 ${spacingTotal} 处（基线冻结${spacingDiff.fixed.length ? `，可收紧 ${spacingDiff.fixed.length} 类` : ""}）`);
  else pass(site, "R-02", "间距全部在 4px 网格上");

  // R-03 渐变
  const gradientDiff = diff(gradients, base.gradients ?? {});
  const gradientTotal = Object.values(gradients).reduce((a, b) => a + b, 0);
  if (!base.gradients) fail(site, "R-03", "缺基线");
  else if (gradientDiff.added.length) fail(site, "R-03", `新增装饰渐变：${gradientDiff.added.slice(0, 3).join(" · ")}`);
  else if (gradientTotal) warn(site, "R-03", `非骨架渐变 ${gradientTotal} 处（基线冻结）`);
  else pass(site, "R-03", "无装饰渐变");

  // R-04 emoji
  if (emoji.length) fail(site, "R-04", `发现 emoji：${[...new Set(emoji)].slice(0, 4).join(" · ")}`);
  else pass(site, "R-04", "无 emoji 图标");

  // R-05 图标
  if (site === "design") {
    if (icons.banned.length) fail(site, "R-05", `第二套图标库：${icons.banned.join(",")}`);
    else pass(site, "R-05", "自有 SVG 图标库（v1），旧 Lucide 仅保留在 legacy 代码");
  } else if (icons.banned.length) fail(site, "R-05", `第二套图标库：${icons.banned.join(",")}`);
  else if (icons.lucide.length) pass(site, "R-05", icons.lucide.join(","));
  else if (icons.inlineSvg > 0) warn(site, "R-05", `无图标库，内联 SVG ${icons.inlineSvg} 个（待迁移 Lucide）`);
  else pass(site, "R-05", "无图标需求");

  // R-06 数字兜底
  const fakeDiff = diff(fakeNumbers, base.fakeNumbers ?? {});
  const fakeTotal = Object.values(fakeNumbers).reduce((a, b) => a + b, 0);
  if (!base.fakeNumbers) fail(site, "R-06", "缺基线");
  else if (fakeDiff.added.length) fail(site, "R-06", `新增数字兜底：${fakeDiff.added.slice(0, 3).join(" · ")}`);
  else if (fakeTotal) warn(site, "R-06", `数字兜底 ${fakeTotal} 处（基线冻结）`);
  else pass(site, "R-06", "无写死数字兜底");

  // R-07 品牌色
  const brandDiff = diff(brand, base.brand ?? {});
  const brandTotal = Object.values(brand).reduce((a, b) => a + b, 0);
  if (!base.brand) fail(site, "R-07", "缺基线");
  else if (brandDiff.added.length) fail(site, "R-07", `新增第二品牌色/glow：${brandDiff.added.slice(0, 3).join(" · ")}`);
  else if (brandTotal) warn(site, "R-07", `第二品牌色/glow 引用 ${brandTotal} 处（基线冻结）`);
  else pass(site, "R-07", "只用 --mk-accent 品牌色");
}

// 共享组件字号单独一行
if (!UPDATE_BASELINE) {
  const baseShared = new Set(baseline.shared?.fonts ?? []);
  const newShared = [...sharedFonts.keys()].filter((f) => !baseShared.has(f));
  if (!baseline.shared?.fonts) fail("shared", "R-01", "缺共享组件基线");
  else if (newShared.length) fail("shared", "R-01", `共享组件新增字号：${newShared.slice(0, 4).join(" · ")}`);
  else if (sharedFonts.size > MAX_FONTS) warn("shared", "R-01", `共享组件字号 ${sharedFonts.size} 种（上限 ${MAX_FONTS}，待治理）`);
  else pass("shared", "R-01", `共享组件字号 ${sharedFonts.size} 种，达标`);
}

if (UPDATE_BASELINE) {
  writeFileSync(BASELINE_PATH, JSON.stringify(nextBaseline, null, 2) + "\n");
  console.log(`基线已写入 ${rel(BASELINE_PATH)}`);
  process.exit(0);
}

const bySite = {};
for (const r of results) (bySite[r.site] ??= []).push(r);
for (const [site, rows] of Object.entries(bySite)) {
  console.log(`\n${site}`);
  for (const r of rows) {
    const tag = r.ok ? (r.warn ? "WARN" : "PASS") : "FAIL";
    console.log(`  ${tag.padEnd(4)}  ${r.id}  ${r.msg}`);
  }
}

const failed = results.filter((r) => !r.ok);
const warned = results.filter((r) => r.ok && r.warn);
console.log(`\n合计 ${results.length} 项，红 ${failed.length} 项，黄 ${warned.length} 项`);
if (failed.length) {
  console.log("\n红色项为新增违规；修复后运行 yarn design:rules:update 收紧基线。");
  process.exit(1);
}
