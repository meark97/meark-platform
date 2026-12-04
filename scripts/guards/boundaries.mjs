#!/usr/bin/env node
/**
 * G3 依赖边界守卫（替代 dependency-cruiser，仓库没有该依赖）。
 * 三条规则：
 *   1. apps/* 之间禁止相对路径互引；
 *   2. packages/db 之外禁止裸写 .prepare( / .exec(（SQL 必须留在数据层）；
 *   3. packages/db 之外禁止从 @meark/db 直接 import 表对象（schema.ts 的表只给数据层用）。
 * 例外登记在 boundary-exemptions.json，必须写理由与复查期限。
 */
import { readdirSync, readFileSync, statSync, existsSync } from "node:fs";
import path from "node:path";
import ts from "typescript";

const ROOT = process.cwd();
const EXEMPTIONS_PATH = "scripts/guards/boundary-exemptions.json";
const SKIP_DIRS = new Set(["node_modules", "dist", ".wrangler", ".astro", "test"]);
const TABLE_EXPORTS = new Set([
  "posts",
  "blocks",
  "media",
  "profileEntries",
  "postCategories",
  "settings",
  "auditLog",
]);
const RAW_SQL_METHODS = new Set(["prepare", "exec"]);

const exemptions = existsSync(EXEMPTIONS_PATH)
  ? JSON.parse(readFileSync(EXEMPTIONS_PATH, "utf8")).entries
  : [];
const usedExemptions = new Set();

function walk(dir, out = []) {
  for (const entry of readdirSync(dir)) {
    if (SKIP_DIRS.has(entry)) continue;
    const full = path.join(dir, entry);
    const stat = statSync(full);
    if (stat.isDirectory()) walk(full, out);
    else if (/\.(ts|tsx)$/.test(entry) && !entry.endsWith(".d.ts")) out.push(full);
  }
  return out;
}

const rel = (file) => path.relative(ROOT, file).split(path.sep).join("/");

function appOf(relative) {
  const match = /^apps\/([^/]+)\//.exec(relative);
  return match ? match[1] : null;
}

function exemptionFor(file, rule) {
  const entry = exemptions.find((item) => item.file === file && item.rule === rule);
  if (entry) usedExemptions.add(`${entry.file}:${entry.rule}`);
  return entry;
}

const violations = [];
const files = [...walk(path.join(ROOT, "apps")), ...walk(path.join(ROOT, "packages"))];

for (const file of files) {
  const relative = rel(file);
  const text = readFileSync(file, "utf8");
  const source = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  const myApp = appOf(relative);

  const report = (rule, line, message) => {
    if (exemptionFor(relative, rule)) return;
    violations.push({ file: relative, line, rule, message });
  };

  const visit = (node) => {
    if (ts.isImportDeclaration(node) && ts.isStringLiteral(node.moduleSpecifier)) {
      const specifier = node.moduleSpecifier.text;

      if (specifier.startsWith(".") && myApp) {
        const resolved = rel(path.resolve(path.dirname(file), specifier));
        const targetApp = appOf(resolved);
        if (targetApp && targetApp !== myApp) {
          report(
            "cross-app",
            lineOf(source, node),
            `apps/${myApp} 直接 import 了 apps/${targetApp}（${specifier}），跨端只能走 HTTP 契约`,
          );
        }
      }

      if (specifier === "@meark/db" && ts.isImportClause(node) && node.importClause?.namedBindings) {
        const bindings = node.importClause.namedBindings;
        if (ts.isNamedImports(bindings)) {
          const tables = bindings.elements
            .map((element) => element.propertyName?.text ?? element.name.text)
            .filter((name) => TABLE_EXPORTS.has(name) && !relative.startsWith("packages/db/"));
          if (tables.length > 0) {
            report(
              "schema-tables",
              lineOf(source, node),
              `直接引用了表对象 ${tables.join(", ")}；请用 packages/db 暴露的查询函数`,
            );
          }
        }
      }
    }

    if (
      ts.isCallExpression(node) &&
      ts.isPropertyAccessExpression(node.expression) &&
      RAW_SQL_METHODS.has(node.expression.name.text) &&
      !relative.startsWith("packages/db/")
    ) {
      report("raw-sql", lineOf(source, node), `在数据层之外调用 .${node.expression.name.text}()，SQL 必须收敛到 packages/db`);
    }

    ts.forEachChild(node, visit);
  };

  visit(source);
}

function lineOf(source, node) {
  return source.getLineAndCharacterOfPosition(node.getStart()).line + 1;
}

for (const entry of exemptions) {
  if (!usedExemptions.has(`${entry.file}:${entry.rule}`)) {
    console.warn(`NOTE 备案豁免当前未命中：${entry.file} [${entry.rule}]（${entry.reason}）`);
  }
}

if (violations.length > 0) {
  for (const item of violations) {
    console.error(`[${item.rule}] ${item.file}:${item.line} ${item.message}`);
  }
  process.exit(1);
}

console.log(`boundaries ok（${files.length} 文件，豁免 ${usedExemptions.size}/${exemptions.length}）`);
