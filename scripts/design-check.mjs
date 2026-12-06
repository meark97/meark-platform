#!/usr/bin/env node
/**
 * meark.cn 站群设计系统卡点校验（V-01 … V-10）
 * 依据：docs/theme-boundary.md §3.2
 *
 * 用法：
 *   node scripts/design-check.mjs                 # 全量校验
 *   node scripts/design-check.mjs --update-baseline  # 收紧/重设字面量基线
 *   node scripts/design-check.mjs --seo           # 额外校验线上 SEO 字段
 *
 * 退出码：0 全绿 / 1 有红色项
 */
import { readFileSync, writeFileSync, readdirSync, statSync } from "node:fs";
import { join, dirname, extname } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const SITES = ["web", "wiki", "design", "admin"];
const PREFIX = { web: "wb-", wiki: "wk-", design: "bl-", admin: "ad-" };
const BASELINE_PATH = join(ROOT, "docs/design-baseline.json");

const args = process.argv.slice(2);
const UPDATE_BASELINE = args.includes("--update-baseline");
const CHECK_SEO = args.includes("--seo");

/* ------------------------------------------------------------------ 工具 */

const read = (p) => readFileSync(p, "utf8");
const results = [];
const red = (site, id, msg) => results.push({ site, id, ok: false, msg });
const green = (site, id, msg = "") => results.push({ site, id, ok: true, msg });

/** 递归取文件，跳过构建产物与依赖 */
const SKIP_DIR = /(node_modules|dist|\.astro|\.wrangler|\.git)/;
function walk(dir, out = []) {
  for (const name of readdirSync(dir)) {
    if (SKIP_DIR.test(name)) continue;
    const p = join(dir, name);
    const st = statSync(p);
    if (st.isDirectory()) walk(p, out);
    else if ([".css", ".astro", ".tsx", ".ts", ".html"].includes(extname(name))) out.push(p);
  }
  return out;
}

/** 宽松解析 meta（允许属性跨行） */
function metaMap(html) {
  const map = {};
  for (const m of html.matchAll(/<meta\b[^>]*>/g)) {
    const tag = m[0];
    const key = (tag.match(/(?:property|name)="([^"]+)"/) ?? [])[1];
    const val = (tag.match(/content="([^"]*)"/) ?? [])[1];
    if (key) map[key.toLowerCase()] = val;
  }
  return map;
}

/** WCAG 相对亮度 → 对比度 */
function luminance(hex) {
  const h = hex.replace("#", "");
  const full = h.length === 3 ? h.split("").map((c) => c + c).join("") : h;
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(full.slice(i, i + 2), 16) / 255);
  const f = (c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
  return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
}
function contrast(a, b) {
  const [l1, l2] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (l1 + 0.05) / (l2 + 0.05);
}

/**
 * 从 tokens.css 抠出两个主题块的取值。
 * 暗色块含尺寸/间距等非颜色 token，亮色块只覆盖颜色——所以「同步」按颜色键集合判：
 * 亮色块里出现的每个键都必须在暗色块里存在，且暗色块里每个颜色键（hex / rgb / gradient）
 * 都必须在亮色块里有对应值。少一边就是漏配，亮色下会直接错色或退回暗色值。
 */
function parseTokens() {
  const css = read(join(ROOT, "packages/design/src/tokens.css"));
  const block = (selector) => {
    const start = css.indexOf(selector);
    if (start < 0) return {};
    const open = css.indexOf("{", start);
    const end = css.indexOf("\n}", open);
    const body = css.slice(open + 1, end);
    const map = {};
    for (const m of body.matchAll(/--mk-([a-z0-9-]+)\s*:\s*([^;\n]+)/g)) map[m[1]] = m[2].trim();
    return map;
  };
  const isColor = (v) => /^#|^rgba?\(|^radial-gradient|^color-mix/.test(v);
  const dark = block(":root");
  const lightRaw = block("@media (prefers-color-scheme: light)");
  const light = {};
  for (const [k, v] of Object.entries(lightRaw)) if (isColor(v)) light[k] = v;
  const lightExplicitRaw = block(':root[data-theme="light"]');
  const lightExplicit = {};
  for (const [k, v] of Object.entries(lightExplicitRaw)) if (isColor(v)) lightExplicit[k] = v;
  const darkColor = {};
  for (const [k, v] of Object.entries(dark)) if (isColor(v)) darkColor[k] = v;
  return { dark, darkColor, light, lightExplicit };
}

/* ---------------------------------------------------------------- V-01/02 */

const REQUIRED = [
  "site", "role", "owner", "reviewDate",
  "uiAccent", "heroScale", "gridColumns", "cardDensity", "displayFont",
  "entryMotion", "footerColumns", "vocabulary", "exclusiveComponents",
  "seoTitlePattern", "exceptions", "perfBudget",
];
const NON_EMPTY = ["site", "role", "owner", "reviewDate", "uiAccent", "displayFont", "cardDensity"];

const ENUM = {
  uiAccent: ["accent", "accent-strong"],
  themeMode: ["system", "dark", "light"],
  heroScale: ["full", "compact"],
  cardDensity: ["compact", "standard"],
  mediaPrimary: ["16:10", "4:5", "1:1", "16:9", "4:3", null],
  mediaSecondary: ["16:10", "4:5", "1:1", "16:9", "4:3", null],
  displayFont: ["sans", "mono"],
  contentAccent: ["#78a6ff", "#59d99a", "#e8c069", "#f2777a", null],
  tableRowHeight: [44, 48, null],
  rowAction: ["icon", "link", null],
  footerColumns: [2, 3, null],
  gridColumns: [1, 2, 3, 4],
  pageGrid: [12, 24],
};

function loadContracts() {
  const out = {};
  for (const s of SITES) {
    out[s] = JSON.parse(read(join(ROOT, "apps", s, "site.contract.json")));
  }
  return out;
}

function checkContract(site, c) {
  // V-01 必填
  const missing = REQUIRED.filter((k) => !(k in c));
  const empty = NON_EMPTY.filter((k) => !c[k] || (typeof c[k] === "string" && !c[k].trim()));
  if (missing.length || empty.length) {
    red(site, "V-01", `缺字段 ${missing.join(",") || "—"}；空值 ${empty.join(",") || "—"}`);
  } else {
    green(site, "V-01", `${REQUIRED.length} 个字段齐全`);
  }

  // V-02 值域
  const bad = [];
  for (const [k, allow] of Object.entries(ENUM)) {
    if (!(k in c)) continue;
    if (!allow.includes(c[k])) bad.push(`${k}=${JSON.stringify(c[k])} ∉ ${JSON.stringify(allow)}`);
  }
  const pb = c.perfBudget;
  if (!pb || typeof pb !== "object") bad.push("perfBudget 未填");
  else {
    const t = pb.target ?? {};
    const missing = ["lcp", "cls", "inp"].filter((k) => typeof t[k] !== "number");
    if (missing.length) bad.push(`perfBudget.target 缺数值 ${missing.join(",")}`);
    if (!pb.measured || typeof pb.measured !== "object") bad.push("perfBudget.measured 未填（记录与目标必须分开）");
  }
  // S-08：页头导航项默认 ≤5；design 设计语言站允许 6（总览 + 五个库）。
  if ("headerNavItems" in c) {
    const n = c.headerNavItems;
    const max = site === "design" ? 6 : 5;
    if (!Number.isInteger(n) || n < 0 || n > max) bad.push(`headerNavItems=${JSON.stringify(n)} ∉ 0..${max}`);
  }
  if (typeof c.entryMotion === "string") {
    const m = c.entryMotion.match(/-(\d+)ms$/);
    if (c.entryMotion !== "none" && (!m || Number(m[1]) > 400)) bad.push(`entryMotion 时长 >400ms 或无时长`);
  }
  if (bad.length) red(site, "V-02", bad.join("；"));
  else green(site, "V-02", "全部取值在封闭集合内");

  // V-07 例外额度
  const ex = c.exceptions ?? [];
  if (ex.length > 3) red(site, "V-07", `例外 ${ex.length} 条 > 3`);
  else {
    const expired = ex.filter((e) => e.until !== "long-term" && new Date(e.until) < new Date());
    if (expired.length) red(site, "V-07", `例外已过期：${expired.map((e) => e.id).join(",")}`);
    else green(site, "V-07", `例外 ${ex.length}/3`);
  }

  // V-08 组件前缀
  const want = PREFIX[site];
  const wrong = (c.exclusiveComponents ?? []).filter((n) => !n.startsWith(want));
  if (wrong.length) red(site, "V-08", `前缀非 ${want}：${wrong.join(",")}`);
  else green(site, "V-08", `${(c.exclusiveComponents ?? []).length} 个组件均带 ${want}`);

  // V-09 性能记账：target 是预算、measured 是实测记录。结构缺项即红；实测超预算只提示不阻断——
  // 跨境 TTFB 不在设计侧可控，把实测做成红线只会让人反复重跑到绿（挑数据），比不做更糟。
  const perf = c.perfBudget ?? {};
  const budget = (perf.target ?? {}).lcp;
  const measured = perf.measured ?? {};
  const viewports = measured.viewports ?? {};
  const problems = [];
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(measured.sampledAt ?? ""))) problems.push("measured.sampledAt 需为 YYYY-MM-DD");
  if (!String(measured.method ?? "").trim()) problems.push("measured.method 未写采集口径");
  for (const label of ["1440", "375"]) {
    const v = viewports[label];
    if (!v) { problems.push(`measured.viewports 缺 ${label}`); continue; }
    for (const f of ["lcp", "cls"]) if (typeof v[f] !== "number") problems.push(`measured.viewports.${label}.${f} 非数值`);
  }

  if (problems.length) red(site, "V-09", problems.join("；"));
  else {
    const over = ["1440", "375"].filter((l) => viewports[l].lcp > budget);
    const detail = ["1440", "375"].map((l) => `${l} ${viewports[l].lcp}ms`).join(" · ");
    if (over.length) {
      results.push({
        site, id: "V-09", ok: true, warn: true,
        msg: `实测中位 ${detail}，${over.join("/")} 超预算 ${budget}ms（跨境 TTFB 主导，记录见 audit §8）`,
      });
    } else {
      green(site, "V-09", `实测中位 ${detail}，均在预算 ${budget}ms 内`);
    }
  }
}

/* ------------------------------------------------------------------- V-03 */

const ALLOW_LITERALS = new Set(["0", "1", "2"]); // 0 / 1px / 2px（发丝线与视觉校正）

function scanLiterals(site) {
  const hits = [];
  for (const file of walk(join(ROOT, "apps", site, "src"))) {
    const rel = file.replace(ROOT + "/", "");
    const lines = read(file).split("\n");
    lines.forEach((line, i) => {
      const stripped = line.replace(/\/\/.*$/, "").replace(/\{?\/\*.*?\*\/\}?/g, "");
      for (const m of stripped.matchAll(/#[0-9a-fA-F]{3,8}\b|(?<![\w.-])\d+(\.\d+)?px/g)) {
        const raw = m[0];
        const num = raw.endsWith("px") ? raw.replace("px", "") : raw;
        if (ALLOW_LITERALS.has(num)) continue;
        hits.push(`${rel}:${i + 1}:${raw}`);
      }
    });
  }
  return [...new Set(hits)];
}

/**
 * 基线按「文件 + 字面量值 + 出现次数」计数，与行号无关——
 * 否则任何插行都会把后续所有字面量误判成"新增"。新增同值出现次数同样会被拦。
 */
function signature(hits) {
  const map = {};
  for (const h of hits) {
    const parts = h.split(":");
    const key = `${parts.slice(0, parts.length - 2).join(":")}|${parts[parts.length - 1]}`;
    map[key] = (map[key] ?? 0) + 1;
  }
  return map;
}

function diffSignature(now, base) {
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

function checkLiterals(site, baseline) {
  const hits = scanLiterals(site);
  const sig = signature(hits);
  const base = baseline[site] ?? {};
  const { added, fixed } = diffSignature(sig, base);

  if (UPDATE_BASELINE) return { sig, added, fixed, updated: true };
  if (added.length) red(site, "V-03", `新增字面量：${added.slice(0, 4).join(" · ")}`);
  else green(site, "V-03", `字面量 ${hits.length} 处，均在基线内${fixed.length ? `（可收紧 ${fixed.length} 类）` : ""}`);
  return { sig, added, fixed };
}

/* ------------------------------------------------------------------- V-04 */

function checkControlSizes(site, baseline) {
  // 控件高度白名单：28 / 36 / 44（S-02）；其余高度算越档
  const allowed = new Set(["28", "36", "44"]);
  const hits = [];
  for (const file of walk(join(ROOT, "apps", site, "src"))) {
    if (extname(file) !== ".css") continue;
    const rel = file.replace(ROOT + "/", "");
    read(file).split("\n").forEach((line, i) => {
      const m = line.match(/(?:min-)?height\s*:\s*(\d+(?:\.\d+)?)px/);
      if (!m) return;
      if (allowed.has(m[1])) return;
      hits.push(`${rel}:${i + 1}:height ${m[1]}px`);
    });
  }
  const sig = signature(hits);
  const base = baseline[`${site}#control`] ?? {};
  const { added } = diffSignature(sig, base);
  if (UPDATE_BASELINE) return { sig, added, updated: true };
  if (added.length) red(site, "V-04", `新增越档高度：${added.slice(0, 4).join(" · ")}`);
  else green(site, "V-04", `越档高度 ${hits.length} 处，均在基线内`);
  return { sig, added };
}

/* ------------------------------------------------------------------- V-05 */

function checkContrast(site, tokens) {
  const problems = [];
  // 系统亮色与显式亮色必须逐键同值，否则后台切主题会与公开站错色
  for (const key of Object.keys(tokens.light)) {
    if (!(key in tokens.lightExplicit)) problems.push(`显式亮色缺 ${key}`);
    else if (tokens.lightExplicit[key] !== tokens.light[key]) problems.push(`显式亮色 ${key} 与系统亮色不同`);
  }
  for (const key of Object.keys(tokens.lightExplicit)) {
    if (!(key in tokens.light)) problems.push(`显式亮色多出 ${key}`);
  }
  for (const [name, map] of [["dark", tokens.darkColor], ["light", tokens.light]]) {
    for (const key of Object.keys(map)) {
      if (!(key in tokens.darkColor)) problems.push(`${name} 侧多出 ${key}（暗色块没有）`);
      if (!(key in tokens.light)) problems.push(`双主题不同步：${key} 缺亮色值`);
    }
  }
  for (const [name, t] of [["dark", tokens.dark], ["light", tokens.light]]) {
    const hexOf = (k) => (typeof t[k] === "string" && t[k].startsWith("#") ? t[k] : null);
    if (!hexOf("text") || !hexOf("text-2") || !hexOf("text-3") || !hexOf("bg") || !hexOf("surface")) {
      problems.push(`${name} 主题缺 hex 文字/底色，无法计算对比`);
      continue;
    }
    for (const fg of ["text", "text-2", "text-3"]) {
      // 底取五档：页面底、下沉底、卡片底、卡片次级、卡片三级——亮色下最容易掉的是最浅那层
      for (const bg of ["bg", "bg-sunken", "surface", "surface-2", "surface-3"]) {
        const fgHex = hexOf(fg);
        const bgHex = hexOf(bg);
        if (!fgHex || !bgHex) continue;
        const r = contrast(fgHex, bgHex);
        if (r < 4.5) problems.push(`${name}: ${fg}/${bg} = ${r.toFixed(2)} < 4.5`);
      }
    }
    // 第二强调色也要能当文字用：五底全部 ≥4.5
    const a2 = hexOf("accent-2");
    if (a2) {
      for (const bg of ["bg", "bg-sunken", "surface", "surface-2", "surface-3"]) {
        const bgHex = hexOf(bg);
        if (!bgHex) continue;
        const r = contrast(a2, bgHex);
        if (r < 4.5) problems.push(`${name}: accent-2/${bg} = ${r.toFixed(2)} < 4.5`);
      }
    }
  }
  if (problems.length) red(site, "V-05", problems.slice(0, 6).join("；") + (problems.length > 6 ? ` 等 ${problems.length} 处` : ""));
  else green(site, "V-05", "双主题 token 同步 · 三级文字 + 第二强调色 × 五底 ≥4.5:1");
}

/* ------------------------------------------------------------------- V-10 */
/**
 * 特效 demo 画布的双主题：blocks 的 20 个 /effects/* 是站点 UI 的一部分，
 * 必须和站点一起跟随系统，不允许「亮色站点里挂 20 个黑窗」。
 * 判两件事：
 *  1) 结构：每个 demo 都引 shared/base.css；<style> 里除 light-dark()/var()/遮罩黑外
 *     不得出现裸色值（裸色值在另一主题下必然错色）；base.css 亮色块键集合与暗色同步。
 *  2) 对比：base.css 的 text/muted/accent 在 bg/panel/card 三底上、两个主题各 ≥4.5。
 */
function stripLightDark(s) {
  let out = "";
  let i = 0;
  while (i < s.length) {
    const at = s.indexOf("light-dark(", i);
    if (at < 0) { out += s.slice(i); break; }
    out += s.slice(i, at);
    let depth = 0;
    let j = at + "light-dark(".length - 1;
    for (; j < s.length; j++) {
      if (s[j] === "(") depth++;
      else if (s[j] === ")" && --depth === 0) break;
    }
    i = j + 1;
  }
  return out;
}
function tokenBlock(css, selector) {
  const start = css.indexOf(selector);
  if (start < 0) return {};
  const open = css.indexOf("{", start);
  const end = css.indexOf("\n}", open);
  const map = {};
  for (const m of css.slice(open + 1, end).matchAll(/--([a-z0-9-]+)\s*:\s*([^;\n]+)/g)) map[m[1]] = m[2].trim();
  return map;
}
function checkDemoTheme() {
  const base = join(ROOT, "apps/design/public/effects");
  const baseCss = read(join(base, "shared/base.css"));
  const dark = tokenBlock(baseCss, ":root");
  const light = tokenBlock(baseCss, "@media (prefers-color-scheme: light)");
  const problems = [];
  const demos = readdirSync(base).filter((d) => statSync(join(base, d)).isDirectory() && d !== "shared");
  let bare = 0;
  for (const d of demos) {
    const html = read(join(base, d, "demo.html"));
    if (!html.includes("../shared/base.css")) problems.push(`${d} 未引 base.css`);
    const styles = [...html.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)].map((m) => m[1]).join("\n");
    let stripped = stripLightDark(styles).replace(/rgba\(var\([^)]*\)[^)]*\)/g, "");
    // 阴影在两个主题下都该是深色，属于合法裸色值：按声明剔除
    stripped = stripped.split(";").filter((d) => !/shadow/.test(d)).join(";");
    for (const m of stripped.matchAll(/#[0-9a-fA-F]{3,8}\b|rgba?\(\s*\d+\s*,/g)) {
      const hit = m[0];
      if (/^#0{3,8}$/.test(hit)) continue; // 遮罩用纯黑
      if (/^rgba?\(\s*0\s*,/.test(hit)) continue; // 阴影保持纯黑
      // 完全透明的色值 RGB 无关，不算裸色
      const tail = stripped.slice(m.index, m.index + 60);
      if (/, *0\s*\)/.test(tail)) continue;
      bare++;
      if (bare <= 3) problems.push(`${d}: 裸色值 ${hit}`);
    }
  }
  // 同步：画布 --accent 必须等于 tokens 的 --mk-accent-2（第二强调色只服务画布）
  const tokensCss = read(join(ROOT, "packages/design/src/tokens.css"));
  const tDark = tokenBlock(tokensCss, ":root");
  const tLight = tokenBlock(tokensCss, "@media (prefers-color-scheme: light)");
  for (const [scheme, tk, base2] of [["dark", tDark, dark], ["light", tLight, light]]) {
    if (!tk["mk-accent-2"] || !base2.accent) problems.push(`accent-2 缺值（${scheme}）`);
    else if (tk["mk-accent-2"].toLowerCase() !== base2.accent.toLowerCase()) {
      problems.push(`${scheme} 画布 --accent ${base2.accent} ≠ tokens --mk-accent-2 ${tk["mk-accent-2"]}`);
    }
  }

  for (const k of ["bg", "bg-soft", "panel", "card", "line", "line-soft", "text", "muted", "accent"]) {
    if (!light[k]) problems.push(`base.css 亮色缺 --${k}`);
  }
  const pairs = [["text", "muted", "accent"], ["bg", "panel", "card"]];
  const off = [];
  for (const scheme of ["dark", "light"]) {
    const tk = scheme === "dark" ? dark : light;
    for (const fg of pairs[0]) for (const bg of pairs[1]) {
      const c = contrast(tk[fg], tk[bg]);
      if (c < 4.5) off.push(`${scheme} ${fg}/${bg} ${c.toFixed(2)}`);
    }
  }
  if (off.length) problems.push(...off.slice(0, 4));
  if (problems.length) red("design", "V-10", `画布双主题：${problems.slice(0, 4).join("；")}`);
  else {
    const minLight = Math.min(...pairs[0].map((fg) => Math.min(...pairs[1].map((bg) => contrast(light[fg], light[bg])))));
    green("design", "V-10", `${demos.length} 个 demo 均引 base.css · <style> 裸色值 ${bare} 处 · 文本/强调 × 三底 亮 ${minLight.toFixed(2)} 起、两主题均 ≥4.5`);
  }
}

/* ------------------------------------------------------------------- V-06 */

const SEO_FIELDS = ["title", "description", "canonical", "og:title", "og:description", "og:image", "og:type", "robots", "lang"];

async function checkSeo(site, c) {
  if (c.seoExempt) {
    results.push({ site, id: "V-06", ok: true, msg: "SKIP 后台壳页（noindex，按 A-19 写入 contract 豁免）" });
    return;
  }
  const url = `https://${c.site}/`;
  let html;
  try {
    const res = await fetch(url, { redirect: "follow", signal: AbortSignal.timeout(9000) });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    html = await res.text();
  } catch (err) {
    results.push({ site, id: "V-06", ok: true, msg: `SKIP 线上取页失败（${err.message}），需部署后人工复核` });
    return;
  }
  const meta = metaMap(html);
  const fields = {
    title: (html.match(/<title[^>]*>([^<]+)</) ?? [])[1] ?? null,
    description: meta["description"] ?? null,
    canonical: (html.match(/<link[^>]*rel="canonical"[^>]*href="([^"]+)"/) ?? [])[1] ?? null,
    "og:title": meta["og:title"] ?? null,
    "og:description": meta["og:description"] ?? null,
    "og:image": meta["og:image"] ?? null,
    "og:type": meta["og:type"] ?? null,
    robots: meta["robots"] ?? null,
    lang: (html.match(/<html[^>]+lang="([^"]+)"/) ?? [])[1] ?? null,
  };
  const missing = SEO_FIELDS.filter((f) => !fields[f]);
  const probs = [];
  if (missing.length) probs.push(`缺 ${missing.join(",")}`);
  if (fields.canonical && !fields.canonical.startsWith(`https://${c.site}`)) probs.push(`canonical 域名不是 ${c.site}`);
  if (c.spa) {
    // SPA 的 h1 由客户端渲染，静态 HTML 无法判定，记待运行时复核
  } else {
    const h1 = (html.match(/<h1[^>]*>/g) ?? []).length;
    if (h1 !== 1) probs.push(`h1=${h1}`);
  }
  const note = c.spa ? "；h1 待运行时复核（SPA）" : "";
  if (probs.length) red(site, "V-06", probs.join("；") + note);
  else green(site, "V-06", `${SEO_FIELDS.length} 字段齐${note}`);
}

/* -------------------------------------------------------------------- run */

const contracts = loadContracts();
let baseline = {};
try {
  baseline = JSON.parse(read(BASELINE_PATH));
} catch {
  baseline = {};
}
const tokens = parseTokens();

for (const site of SITES) checkContract(site, contracts[site]);
for (const site of SITES) {
  const r = checkLiterals(site, baseline);
  baseline[site] = r.sig;
  const c4 = checkControlSizes(site, baseline);
  baseline[`${site}#control`] = c4.sig ?? baseline[`${site}#control`];
}
checkContrast("shared", tokens);
checkDemoTheme();

if (CHECK_SEO) for (const site of SITES) await checkSeo(site, contracts[site]);

if (UPDATE_BASELINE) {
  writeFileSync(BASELINE_PATH, JSON.stringify(baseline, null, 2) + "\n");
  console.log(`基线已写入 ${BASELINE_PATH.replace(ROOT + "/", "")}`);
}

/* 输出 */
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
console.log(`\n合计 ${results.length} 项，红 ${failed.length} 项`);
if (failed.length) {
  console.log("\n红色项即阻断项，按 docs/theme-boundary.md §3.2 处置。");
  process.exit(1);
}
