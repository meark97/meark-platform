#!/usr/bin/env node
/**
 * 组件级视觉基线：只截预览画布，不截整页。
 *
 * 为什么不用全页基线：整页几十万像素，14px 白点偏移或菜单错位会被页面面积稀释；
 * 组件画布只保留真实控件，任何可见变化都会触发差异。
 *
 * 基线只在“已确认视觉正确”的版本上生成，不能自动接受当前版本。更新后必须人工看一遍：
 *   yarn design:visual:components:update
 *   yarn design:visual:components:check
 *
 * 默认目标为本地 preview；发布前指向本地构建，避免拿旧线上版本自证：
 *   DESIGN_URL=http://127.0.0.1:5181 yarn design:visual:components:check
 */

import { createHash } from "node:crypto";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { homedir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const BASELINE_DIR = path.join(ROOT, "docs", "ui-baseline", "components");
const META_FILE = path.join(BASELINE_DIR, "meta.json");
const DIFF_DIR = path.join(ROOT, ".ui-diff");
const BASE_URL = (process.env.DESIGN_URL || "http://127.0.0.1:5181").replace(/\/+$/, "");
const COMPONENTS = JSON.parse(
  readFileSync(path.join(ROOT, "apps", "design", "content", "components.json"), "utf8"),
).components.map((item) => ({ slug: item.slug, name: item.name }));
const VIEWPORTS = [
  { label: "1440", width: 1440, height: 1000 },
  { label: "390", width: 390, height: 844 },
  { label: "320", width: 320, height: 760 },
];

function findChromium() {
  if (process.env.CHROMIUM_PATH) return process.env.CHROMIUM_PATH;

  const cache = process.env.PLAYWRIGHT_BROWSERS_PATH || path.join(homedir(), "Library", "Caches", "ms-playwright");
  const linux = path.join(homedir(), ".cache", "ms-playwright");
  const candidates = [];

  for (const dir of [cache, linux]) {
    if (!existsSync(dir)) continue;
    for (const entry of readdirSync(dir)) {
      if (!entry.startsWith("chromium-")) continue;
      candidates.push(
        path.join(dir, entry, "chrome-mac", "Chromium.app", "Contents", "MacOS", "Chromium"),
        path.join(dir, entry, "chrome-mac-arm64", "Google Chrome for Testing.app", "Contents", "MacOS", "Google Chrome for Testing"),
        path.join(dir, entry, "chrome-linux", "chrome"),
      );
    }
  }
  candidates.push("/Applications/Google Chrome.app/Contents/MacOS/Google Chrome");

  const found = candidates.find((item) => existsSync(item));
  if (!found) throw new Error("找不到 Chromium：设 CHROMIUM_PATH，或先跑 npx playwright install chromium");
  return found;
}

async function openPage(page, route, selector) {
  await page.goto(`${BASE_URL}${route}`, { waitUntil: "domcontentloaded", timeout: 45_000 });
  await page.waitForSelector(selector, { timeout: 20_000 });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(160);
}

async function freeze(page) {
  await page.addStyleTag({
    content: "*,*::before,*::after{animation:none!important;transition:none!important;caret-color:transparent!important}",
  });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(80);
}

async function capture(page, component) {
  await openPage(page, `/components/${component.slug}`, ".bl-demo-frame__canvas");
  const canvas = page.locator(".bl-demo-frame__canvas").first();

  if (component.slug === "toast") {
    await canvas.getByRole("button", { name: "信息" }).click();
    await page.waitForTimeout(80);
  }

  if (component.slug === "dropdown") {
    await freeze(page);
    const closed = await canvas.screenshot({ type: "png" });
    await canvas.locator(".ui-dropdown .ui-button").first().click();
    await page.waitForTimeout(80);
    const open = await canvas.screenshot({ type: "png" });
    return [
      { key: `${component.slug}`, buffer: closed },
      { key: `${component.slug}-open`, buffer: open },
    ];
  }

  if (component.slug === "tooltip") {
    await freeze(page);
    const closed = await canvas.screenshot({ type: "png" });
    await canvas.locator(".ui-tooltip .ui-button").first().hover();
    await page.waitForTimeout(220);
    const bubble = canvas.locator(".ui-tooltip__bubble").first();
    const canvasBox = await canvas.boundingBox();
    const bubbleBox = await bubble.boundingBox();
    if (!canvasBox || !bubbleBox) throw new Error("Tooltip 打开后边界不可用");
    const pad = 8;
    const canvasRight = canvasBox.x + canvasBox.width;
    const canvasBottom = canvasBox.y + canvasBox.height;
    const bubbleRight = bubbleBox.x + bubbleBox.width;
    const bubbleBottom = bubbleBox.y + bubbleBox.height;
    const clip = {
      x: Math.max(0, Math.min(canvasBox.x, bubbleBox.x) - pad),
      y: Math.max(0, Math.min(canvasBox.y, bubbleBox.y) - pad),
      width: Math.max(canvasRight, bubbleRight) - Math.min(canvasBox.x, bubbleBox.x) + pad * 2,
      height: Math.max(canvasBottom, bubbleBottom) - Math.min(canvasBox.y, bubbleBox.y) + pad * 2,
    };
    const open = await page.screenshot({ type: "png", clip });
    return [
      { key: `${component.slug}`, buffer: closed },
      { key: `${component.slug}-open`, buffer: open },
    ];
  }

  await freeze(page);
  return [{ key: component.slug, buffer: await canvas.screenshot({ type: "png" }) }];
}

async function main() {
  const update = process.argv.includes("--update");
  if (!update && !existsSync(META_FILE)) {
    throw new Error("还没有组件视觉基线：先在确认视觉正确后跑 yarn design:visual:components:update");
  }

  const { chromium } = await import("playwright-core");
  const browser = await chromium.launch({ executablePath: findChromium() });
  const meta = update
    ? {
        updatedAt: new Date().toISOString(),
        platform: `${process.platform}-${process.arch}`,
        chromiumVersion: browser.version(),
        baseUrl: BASE_URL,
        viewports: VIEWPORTS,
        files: {},
      }
    : JSON.parse(await readFile(META_FILE, "utf8"));
  if (!update && meta.platform !== `${process.platform}-${process.arch}`) {
    console.log("  ! 当前平台与基线平台不同，字形渲染必然有差异，请重写基线而不是放宽阈值");
  }

  const failures = [];
  console.log(`组件视觉基线  ${BASE_URL}`);
  console.log(`基线  ${meta.updatedAt}`);

  for (const viewport of VIEWPORTS) {
    const context = await browser.newContext({
      viewport: { width: viewport.width, height: viewport.height },
      deviceScaleFactor: 1,
      colorScheme: "light",
      locale: "zh-CN",
      timezoneId: "Asia/Shanghai",
      reducedMotion: "reduce",
    });
    const page = await context.newPage();

    for (const component of COMPONENTS) {
      const captures = await capture(page, component);
      for (const item of captures) {
        const file = `${item.key}-${viewport.label}.png`;
        const target = path.join(BASELINE_DIR, file);
        if (update) {
          await mkdir(BASELINE_DIR, { recursive: true });
          await writeFile(target, item.buffer);
          meta.files[file] = createHash("sha256").update(item.buffer).digest("hex").slice(0, 16);
          console.log(`  写入 ${file}  ${(item.buffer.length / 1024).toFixed(1)}KB`);
          continue;
        }

        if (!existsSync(target)) {
          failures.push(file);
          console.log(`  FAIL  ${file}  基线缺失`);
          continue;
        }
        const baseline = await readFile(target);
        if (baseline.equals(item.buffer)) {
          console.log(`  PASS  ${file}  ${(item.buffer.length / 1024).toFixed(1)}KB`);
        } else {
          failures.push(file);
          await mkdir(DIFF_DIR, { recursive: true });
          await writeFile(path.join(DIFF_DIR, file), item.buffer);
          console.log(`  FAIL  ${file}  像素变化  → ${path.relative(ROOT, path.join(DIFF_DIR, file))}`);
        }
      }
    }
    await context.close();
  }

  await browser.close();

  if (update) {
    await writeFile(META_FILE, `${JSON.stringify(meta, null, 2)}\n`);
    console.log(`\n基线已更新：${Object.keys(meta.files).length} 张；请人工检查 docs/ui-baseline/components`);
    return;
  }

  console.log(failures.length === 0 ? "\n组件视觉基线一致" : `\n组件视觉基线不一致：${failures.length} 张`);
  if (failures.length) process.exitCode = 1;
}

main().catch((cause) => {
  console.error(cause instanceof Error ? cause.message : cause);
  process.exit(1);
});
