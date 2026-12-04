/**
 * 把本地 effects/<slug>/meta.json + prompt.md 同步到 blocks。
 * 用法：
 *   yarn workspace @meark/admin blocks:sync --local     # 只写本地 D1
 *   yarn workspace @meark/admin blocks:sync             # POST {API_BASE}/api/blocks
 *
 * 生产写路径只有 POST /api/blocks（会写 audit_log: block.import）。
 * 这里刻意不再提供 `wrangler d1 execute --remote` 直写，避免绕过鉴权与审计。
 */
import { execFileSync } from "node:child_process";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { readBlockSources, type BlockSource } from "./blocks-source";
import { buildSql } from "./blocks-sql";

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const adminDir = path.resolve(scriptDir, "..");
const sqlPath = path.join(adminDir, ".wrangler", "blocks-sync.sql");

/** 待确认：生产 API 入口；本地可 API_BASE=http://127.0.0.1:8787 覆盖 */
const API_BASE = process.env.API_BASE ?? "https://admin.meark.cn";
const DEV_EMAIL = process.env.ADMIN_DEV_EMAIL;
const SESSION_COOKIE = process.env.ADMIN_SESSION_COOKIE;

const local = process.argv.includes("--local");
const remoteFlag = process.argv.includes("--remote");

void main();

async function main(): Promise<void> {
  if (remoteFlag) {
    throw new Error("--remote 已移除：生产写入请不带参数执行（走 POST /api/blocks）");
  }

  const blocks = await readBlockSources();
  if (blocks.length === 0) {
    throw new Error("没有读到任何积木源文件，已中止同步");
  }

  if (local) {
    await syncLocal(blocks);
    return;
  }

  await syncRemote(blocks);
}

async function syncLocal(blocks: BlockSource[]): Promise<void> {
  const sql = buildSql(blocks);
  await mkdir(path.dirname(sqlPath), { recursive: true });
  await writeFile(sqlPath, sql, "utf8");

  execFileSync("npx", ["wrangler", "d1", "execute", "meark", "--local", "--yes", "--file", sqlPath], {
    cwd: adminDir,
    stdio: "inherit",
  });

  report(blocks, "本地 D1");
}

async function syncRemote(blocks: BlockSource[]): Promise<void> {
  if (!DEV_EMAIL && !SESSION_COOKIE) {
    throw new Error(
      "缺少管理员凭据：设置 ADMIN_DEV_EMAIL（配合 ALLOW_DEV_AUTH=1）或 ADMIN_SESSION_COOKIE 后重试",
    );
  }

  const headers: Record<string, string> = {
    "content-type": "application/json",
    "x-meark-request": "admin",
  };
  if (DEV_EMAIL) headers["x-meark-dev-email"] = DEV_EMAIL;
  if (SESSION_COOKIE) headers.cookie = SESSION_COOKIE;

  const response = await fetch(`${API_BASE.replace(/\/$/, "")}/api/blocks`, {
    method: "POST",
    headers,
    body: JSON.stringify({ blocks }),
  });

  const text = await response.text();
  if (!response.ok) {
    throw new Error(`POST /api/blocks 失败：${response.status} ${text.slice(0, 300)}`);
  }

  report(blocks, `API ${API_BASE}`);
  console.log(`响应：${text.slice(0, 300)}`);
}

function report(blocks: BlockSource[], target: string): void {
  const archived = blocks.filter((block) => block.status === "archived").length;
  console.log(`${target}：${blocks.length} 个积木（${blocks.length - archived} 公开 / ${archived} 隐藏）`);
}
