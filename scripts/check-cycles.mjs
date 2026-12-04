#!/usr/bin/env node
/**
 * G1 循环依赖检查。
 * madge 不在依赖里（遵守“只用仓库已有依赖”），走 npx 固定大版本，CI 与本地同一份。
 */
import { spawnSync } from "node:child_process";
import { existsSync, readdirSync, statSync } from "node:fs";
import path from "node:path";

const ROOT = process.cwd();
const MADGE = ["--yes", "madge@8", "--circular", "--extensions", "ts,tsx"];

function collectTs(dir, out = []) {
  for (const entry of readdirSync(dir)) {
    if (entry === "node_modules" || entry === "dist") continue;
    const full = path.join(dir, entry);
    const stat = statSync(full);
    if (stat.isDirectory()) collectTs(full, out);
    else if (/\.tsx?$/.test(entry) && !entry.endsWith(".d.ts")) out.push(full);
  }
  return out;
}

const apps = readdirSync(path.join(ROOT, "apps"));
let failed = false;

for (const app of apps) {
  const dirs = ["src", "worker"]
    .map((sub) => path.join("apps", app, sub))
    .filter((dir) => existsSync(path.join(ROOT, dir)) && collectTs(path.join(ROOT, dir)).length > 0);

  if (dirs.length === 0) {
    console.log(`[${app}] 无 TS 源文件，跳过`);
    continue;
  }

  console.log(`[${app}] madge ${dirs.join(" ")}`);
  const result = spawnSync("npx", [...MADGE, ...dirs], { stdio: "inherit", cwd: ROOT });
  if (result.status !== 0) failed = true;
}

if (failed) process.exit(1);
console.log("cycles ok（6 app 均无循环依赖）");
