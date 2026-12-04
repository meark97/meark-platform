#!/usr/bin/env node
/**
 * G5 线上冒烟（首次部署后手动触发，不进 push CI）。
 * 覆盖：admin health / web 首页 / wiki 首页 / blocks API；api 与 lab 默认跳过（DNS 未解析）。
 * 需要纳入时：SMOKE_INCLUDE_API=1 SMOKE_INCLUDE_LAB=1 node scripts/smoke.mjs
 */
const checks = [
  {
    name: "admin.health",
    url: `${process.env.SMOKE_ADMIN_BASE ?? "https://admin.meark.cn"}/api/health`,
    assert: async (response) => {
      const body = await response.json();
      if (response.status !== 200 || body?.ok !== true) throw new Error(`status=${response.status} body=${JSON.stringify(body)}`);
      return `ok=${body.ok}`;
    },
  },
  {
    name: "web.home",
    url: `${process.env.SMOKE_WEB_BASE ?? "https://meark.cn"}/`,
    assert: async (response) => {
      const html = await response.text();
      if (response.status !== 200 || !html.includes("MeArk")) throw new Error(`status=${response.status} 缺少 MeArk`);
      return `${html.length} bytes`;
    },
  },
  {
    name: "wiki.home",
    url: `${process.env.SMOKE_WIKI_BASE ?? "https://wiki.meark.cn"}/`,
    assert: async (response) => {
      const html = await response.text();
      if (response.status !== 200 || !/meark/i.test(html)) throw new Error(`status=${response.status} 页面里没有 meark 标识`);
      return `${html.length} bytes`;
    },
  },
  {
    name: "blocks.api",
    url: `${process.env.SMOKE_BLOCKS_BASE ?? "https://blocks.meark.cn"}/api/blocks`,
    assert: async (response) => {
      const body = await response.json();
      if (response.status !== 200 || !Array.isArray(body?.blocks) || body.blocks.length === 0) {
        throw new Error(`status=${response.status} blocks=${body?.blocks?.length}`);
      }
      return `${body.blocks.length} blocks`;
    },
  },
];

if (process.env.SMOKE_INCLUDE_API === "1") {
  checks.push({
    name: "api.health",
    url: `${process.env.SMOKE_API_BASE ?? "https://api.meark.cn"}/v1/health`,
    assert: async (response) => {
      const body = await response.json();
      if (response.status !== 200 || body?.data?.db !== "ok") throw new Error(`status=${response.status}`);
      return `db=${body.data.db}`;
    },
  });
}

if (process.env.SMOKE_INCLUDE_LAB === "1") {
  checks.push({
    name: "lab.home",
    url: `${process.env.SMOKE_LAB_BASE ?? "https://lab.meark.cn"}/`,
    assert: async (response) => {
      if (response.status !== 200) throw new Error(`status=${response.status}`);
      return "200";
    },
  });
}

let failed = 0;
for (const check of checks) {
  try {
    const response = await fetch(check.url, { signal: AbortSignal.timeout(10_000), redirect: "follow" });
    const detail = await check.assert(response);
    const requestId = response.headers.get("x-meark-request-id") ?? "(缺 request-id)";
    console.log(`PASS ${check.name} ${check.url} ${detail} requestId=${requestId}`);
  } catch (cause) {
    failed += 1;
    console.error(`FAIL ${check.name} ${check.url} ${cause instanceof Error ? cause.message : cause}`);
  }
}

if (failed > 0) process.exit(1);
console.log(`smoke ok（${checks.length} 项；api/lab 未纳入时属预期）`);
