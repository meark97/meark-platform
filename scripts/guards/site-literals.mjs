#!/usr/bin/env node
/**
 * G2 站点键守卫（替代 ESLint no-restricted-syntax，仓库没有 ESLint 依赖）。
 * 规则：apps/ 与 packages/ 里不允许出现 "web" | "wiki" | "blocks" 字面量，
 * 唯一来源是 @meark/sites；存量登记在 allowlist，到期必须复查。
 */
import { readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import ts from "typescript";

const ROOT = process.cwd();
const SITE_VALUES = new Set(["web", "wiki", "blocks"]);
const ALLOWLIST_PATH = "scripts/guards/site-literal-allowlist.json";
const SCAN_ROOTS = ["apps", "packages"];
const SKIP_DIRS = new Set(["node_modules", "dist", ".wrangler", ".astro"]);

function walk(dir, out = []) {
  for (const entry of readdirSync(dir)) {
    if (SKIP_DIRS.has(entry)) continue;
    const full = path.join(dir, entry);
    const stat = statSync(full);
    if (stat.isDirectory()) walk(full, out);
    else if (/\.(ts|tsx|astro|mjs)$/.test(entry)) out.push(full);
  }
  return out;
}

function rel(file) {
  return path.relative(ROOT, file).split(path.sep).join("/");
}

function scanTs(file) {
  const text = readFileSync(file, "utf8");
  const source = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  const hits = [];

  const visit = (node) => {
    if (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) {
      if (SITE_VALUES.has(node.text) && !isModuleSpecifier(node)) {
        const { line } = source.getLineAndCharacterOfPosition(node.getStart());
        hits.push({ file: rel(file), line: line + 1, literal: node.text });
      }
    }
    ts.forEachChild(node, visit);
  };
  visit(source);
  return hits;
}

function isModuleSpecifier(node) {
  const parent = node.parent;
  if (!parent) return false;
  return ts.isImportDeclaration(parent) || ts.isExportDeclaration(parent) || ts.isExternalModuleReference(parent);
}

function scanText(file) {
  const lines = readFileSync(file, "utf8").split("\n");
  const hits = [];
  lines.forEach((line, index) => {
    for (const literal of SITE_VALUES) {
      if (line.includes(`"${literal}"`) || line.includes(`'${literal}'`)) {
        hits.push({ file: rel(file), line: index + 1, literal });
      }
    }
  });
  return hits;
}

const allowlist = JSON.parse(readFileSync(ALLOWLIST_PATH, "utf8")).entries;
const allowKey = (entry) => `${entry.file}:${entry.line}:${entry.literal}`;
const allowed = new Map(allowlist.map((entry) => [allowKey(entry), entry]));
const seen = new Set();
const violations = [];

for (const root of SCAN_ROOTS) {
  for (const file of walk(path.join(ROOT, root))) {
    const relative = rel(file);
    if (relative.startsWith("packages/sites/")) continue;
    const hits = relative.endsWith(".ts") || relative.endsWith(".tsx") ? scanTs(file) : scanText(file);
    for (const hit of hits) {
      const key = allowKey(hit);
      if (allowed.has(key)) {
        seen.add(key);
        continue;
      }
      violations.push(hit);
    }
  }
}

const today = new Date().toISOString().slice(0, 10);
const stale = allowlist.filter((entry) => !seen.has(allowKey(entry)));
const expired = allowlist.filter((entry) => entry.expires < today);

for (const entry of allowlist) {
  if (expired.includes(entry)) {
    console.error(`EXPIRED ${entry.file}:${entry.line} "${entry.literal}" 复查期限 ${entry.expires} 已过（${entry.reason}）`);
  }
}

if (violations.length > 0 || stale.length > 0 || expired.length > 0) {
  for (const hit of violations) {
    console.error(`FORBIDDEN ${hit.file}:${hit.line} 站点字面量 "${hit.literal}"，请改用 SITE_KEY / SiteKey`);
  }
  for (const entry of stale) {
    console.error(`STALE ${entry.file}:${entry.line} 白名单未命中，行号可能已漂移，请复查后删除该条`);
  }
  process.exit(1);
}

console.log(`site-literals ok（白名单 ${allowlist.length} 条，全部命中且未过期）`);
