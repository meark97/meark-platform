#!/usr/bin/env node
/**
 * G5 线上冒烟（首次部署后手动触发，不进 push CI）。
 * 覆盖：admin health / web 首页 / wiki 首页 / design 首页 / design API 410 / 旧域名 301 与 API 410；
 * api 与 lab 默认跳过。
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
    name: "design.home",
    url: `${process.env.SMOKE_DESIGN_BASE ?? "https://design.meark.cn"}/`,
    assert: async (response) => {
      const html = await response.text();
      if (response.status !== 200 || !html.includes("MeArk Design")) {
        throw new Error(`status=${response.status} 缺少 MeArk Design`);
      }
      return `${html.length} bytes`;
    },
  },
  {
    name: "design.api.blocks",
    url: `${process.env.SMOKE_DESIGN_BASE ?? "https://design.meark.cn"}/api/blocks`,
    assert: async (response) => {
      const body = await response.json();
      if (response.status !== 410 || !body?.error) throw new Error(`status=${response.status}`);
      return "410";
    },
  },
  {
    name: "blocks.redirect",
    url: `${process.env.SMOKE_BLOCKS_BASE ?? "https://blocks.meark.cn"}/colors?x=1`,
    init: { redirect: "manual" },
    assert: async (response) => {
      const location = response.headers.get("location");
      if (response.status !== 301 || location !== "https://design.meark.cn/colors?x=1") {
        throw new Error(`status=${response.status} location=${location}`);
      }
      return location;
    },
  },
  {
    name: "blocks.api",
    url: `${process.env.SMOKE_BLOCKS_BASE ?? "https://blocks.meark.cn"}/api/blocks`,
    assert: async (response) => {
      const body = await response.json();
      if (response.status !== 410 || !body?.error) throw new Error(`status=${response.status}`);
      return "410";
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
    const response = await fetch(check.url, {
      signal: AbortSignal.timeout(10_000),
      redirect: "follow",
      ...check.init,
    });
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
