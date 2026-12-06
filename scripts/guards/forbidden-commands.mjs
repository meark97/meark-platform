#!/usr/bin/env node
/**
 * A-05 配套白名单：写路径只允许 SQL 落本地 D1。
 * 扫描脚本、package.json scripts 与 workflows，禁止出现 `d1 execute ... --remote`。
 */
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";

const ROOT = process.cwd();
const ALLOWLIST_PATH = "scripts/guards/forbidden-command-allowlist.json";
const TARGETS = [
  "scripts",
  "apps/admin/scripts",
  "apps/api/scripts",
  "apps/design/scripts",
  "apps/web/scripts",
  "apps/wiki/scripts",
  "apps/lab/scripts",
  ".github/workflows",
];
const FILES = ["package.json", "apps/admin/package.json", "apps/api/package.json", "apps/design/package.json"].map(
  (file) => path.join(ROOT, file),
);

function walk(dir, out = []) {
  if (!existsSync(dir)) return out;
  for (const entry of readdirSync(dir)) {
    const full = path.join(dir, entry);
    const stat = statSync(full);
    if (stat.isDirectory()) walk(full, out);
    else out.push(full);
  }
  return out;
}

const allowlist = existsSync(path.join(ROOT, ALLOWLIST_PATH))
  ? JSON.parse(readFileSync(path.join(ROOT, ALLOWLIST_PATH), "utf8")).entries
  : [];
const allowed = new Set(allowlist.map((entry) => `${entry.file}:${entry.line}`));

const files = [
  ...TARGETS.flatMap((dir) => walk(path.join(ROOT, dir))).filter((file) => /\.(mjs|js|ts|yml|yaml|json)$/.test(file)),
  ...FILES.filter((file) => existsSync(file)),
];

const hits = [];
for (const file of files) {
  const relative = path.relative(ROOT, file).split(path.sep).join("/");
  if (relative.includes("node_modules") || relative.startsWith("scripts/guards/")) continue;
  const lines = readFileSync(file, "utf8").split("\n");
  lines.forEach((line, index) => {
    if (/^\s*(\*|\/\/|#)/.test(line)) return;
    const normalized = line.replace(/\s+/g, " ");
    const isRemoteD1 = /d1 execute/.test(normalized) && /--remote/.test(normalized);
    const isRemoteFile = /--remote/.test(normalized) && /--file/.test(normalized) && /d1/.test(normalized);
    if (!isRemoteD1 && !isRemoteFile) return;
    if (allowed.has(`${relative}:${index + 1}`)) return;
    hits.push({ file: relative, line: index + 1, text: normalized.trim().slice(0, 160) });
  });
}

if (hits.length > 0) {
  for (const hit of hits) {
    console.error(`FORBIDDEN-COMMAND ${hit.file}:${hit.line} ${hit.text}`);
  }
  console.error("生产写入只能走 POST /api/blocks；本地 D1 请用 --local。");
  process.exit(1);
}

console.log(`forbidden-commands ok（扫描 ${files.length} 个文件，白名单 ${allowlist.length} 条）`);
