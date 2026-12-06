import { chmodSync, copyFileSync, existsSync, mkdirSync } from "node:fs";
import { join } from "node:path";

const root = process.cwd();
const src = join(root, "scripts/git-hooks/pre-commit");
const dir = join(root, ".git/hooks");
const dest = join(dir, "pre-commit");

if (!existsSync(src)) {
  console.log("缺 scripts/git-hooks/pre-commit");
  process.exit(1);
}
if (!existsSync(dir)) mkdirSync(dir, { recursive: true });
if (existsSync(dest)) {
  console.log("已有 .git/hooks/pre-commit，未覆盖。如确认可替换请手动删除后重跑。");
  process.exit(0);
}
copyFileSync(src, dest);
chmodSync(dest, 0o755);
console.log("已安装 pre-commit 钩子：提交前跑 design:check 与 design:rules");
