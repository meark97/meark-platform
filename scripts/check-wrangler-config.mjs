#!/usr/bin/env node
/**
 * G4 配置一致性：所有 wrangler.toml 的 D1 指向同一个库，
 * migrations_dir 真实存在，迁移文件编号从 0001 连续递增。
 */
import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";

const ROOT = process.cwd();
const appsDir = path.join(ROOT, "apps");
const configs = readdirSync(appsDir)
  .map((app) => path.join(appsDir, app, "wrangler.toml"))
  .filter((file) => existsSync(file));

const problems = [];
const dbConfigs = [];
const migrationDirs = new Set();

for (const file of configs) {
  const relative = path.relative(ROOT, file).split(path.sep).join("/");
  const text = readFileSync(file, "utf8");
  const read = (key) => new RegExp(`^\\s*${key}\\s*=\\s*"([^"]+)"`, "m").exec(text)?.[1] ?? null;

  const databaseId = read("database_id");
  const databaseName = read("database_name");
  const migrationsDir = read("migrations_dir");

  if (!databaseId) continue;
  dbConfigs.push({ file: relative, databaseId, databaseName });

  if (databaseName !== "meark") {
    problems.push(`${relative} database_name=${databaseName ?? "(缺失)"}，期望 meark`);
  }

  if (migrationsDir) {
    const resolved = path.resolve(path.dirname(file), migrationsDir);
    if (!existsSync(resolved)) {
      problems.push(`${relative} migrations_dir 不存在：${migrationsDir}`);
    } else {
      migrationDirs.add(resolved);
    }
  }
}

const ids = new Set(dbConfigs.map((item) => item.databaseId));
if (ids.size !== 1) {
  problems.push(`database_id 不一致：${[...ids].join(", ")}（涉及 ${dbConfigs.map((item) => item.file).join(", ")}）`);
}

for (const dir of migrationDirs) {
  const files = readdirSync(dir)
    .filter((name) => /^\d{4}_.*\.sql$/.test(name))
    .sort();
  const relativeDir = path.relative(ROOT, dir).split(path.sep).join("/");

  if (files.length === 0) {
    problems.push(`${relativeDir} 没有迁移文件`);
    continue;
  }

  const numbers = files.map((name) => Number(name.slice(0, 4)));
  numbers.forEach((value, index) => {
    if (value !== index + 1) {
      problems.push(`${relativeDir} 迁移编号不连续：第 ${index + 1} 个是 ${String(value).padStart(4, "0")}`);
    }
  });
}

if (problems.length > 0) {
  for (const problem of problems) console.error(`CONFIG ${problem}`);
  process.exit(1);
}

console.log(
  `wrangler-config ok（${configs.length} 份 toml，${dbConfigs.length} 个 D1 绑定 -> ${[...ids][0]}，迁移目录 ${migrationDirs.size} 个）`,
);
