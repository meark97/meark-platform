#!/usr/bin/env node
/**
 * 视觉回归基线：四站 × 两断点的首屏像素快照。
 *
 *   yarn visual:update   # 用当前线上渲染重写基线（只在确认改动符合预期时跑）
 *   yarn visual:check    # 逐张比对，超出阈值即退出码 1
 *
 * 为什么要单独一套而不是塞进 design-check：它要开真浏览器、要走线上网络，
 * 每次 8 张快照要十几秒，判断的是"看起来变了没有"，不是"合同字段对不对"。
 *
 * 口径：
 * - 暗/亮两套配色各截一份（主题跟随系统，两种都是真实状态）
 * - 只截首屏视口（1440×900 / 375×812），不截全页——全页高度会随文章条数变化，
 *   那是内容差异，不是设计差异，混进来会让基线天天红。
 * - 关动效、固定 colorScheme/locale/时区、等 document.fonts.ready，把非设计变量压掉。
 * - 基线绑定 macOS + 当前 Chromium 构建：换机器或换浏览器版本，字形抗锯齿必然不同，
 *   此时应重写基线而不是放宽阈值。
 */

import { createHash } from "node:crypto";
import { existsSync, readdirSync } from "node:fs";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { homedir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const BASELINE_DIR = path.join(ROOT, "docs", "visual-baseline");
const META_FILE = path.join(BASELINE_DIR, "meta.json");
const DIFF_DIR = path.join(ROOT, ".visual-diff");

const SITES = [
  { id: "web", url: "https://meark.cn/" },
  { id: "wiki", url: "https://wiki.meark.cn/" },
  { id: "design", url: "https://design.meark.cn/" },
  { id: "admin", url: "https://admin.meark.cn/" },
];

const VIEWPORTS = [
  { label: "1440", width: 1440, height: 900 },
  { label: "375", width: 375, height: 812 },
];

/** 主题跟随系统，所以两套配色都是真实状态，各留一份基线 */
const SCHEMES = ["dark", "light"];

/** 判定：单像素任一通道差 > 12 才算"变了"；实测两次快照差异为 0 px，故阈值收到 0.02%（约 260 px） */
const PIXEL_TOLERANCE = 12;
const DIFF_RATIO_LIMIT = 0.0002;

function findChromium() {
  if (process.env.CHROMIUM_PATH) return process.env.CHROMIUM_PATH;

  const cache = process.env.PLAYWRIGHT_BROWSERS_PATH || path.join(homedir(), "Library", "Caches", "ms-playwright");
  const linux = path.join(homedir(), ".cache", "ms-playwright");
  const candidates = [];

  for (const dir of [cache, linux]) {
    if (!existsSync(dir)) continue;
    for (const entry of readdirSync(dir)) {
      if (!entry.startsWith("chromium-")) continue;
      candidates.push(path.join(dir, entry, "chrome-mac", "Chromium.app", "Contents", "MacOS", "Chromium"));
      candidates.push(
        path.join(dir, entry, "chrome-mac-arm64", "Google Chrome for Testing.app", "Contents", "MacOS", "Google Chrome for Testing"),
      );
      candidates.push(path.join(dir, entry, "chrome-linux", "chrome"));
    }
  }
  candidates.push("/Applications/Google Chrome.app/Contents/MacOS/Google Chrome");

  const found = candidates.find((item) => existsSync(item));
  if (!found) {
    throw new Error("找不到 Chromium：设 CHROMIUM_PATH，或先跑 npx playwright install chromium");
  }
  return found;
}

async function launch() {
  const { chromium } = await import("playwright-core");
  return chromium.launch({ executablePath: findChromium() });
}

async function capture(browser, site, viewport, scheme) {
  const context = await browser.newContext({
    viewport: { width: viewport.width, height: viewport.height },
    deviceScaleFactor: 1,
    colorScheme: scheme,
    locale: "zh-CN",
    timezoneId: "Asia/Shanghai",
    reducedMotion: "reduce",
    isMobile: viewport.width < 500,
    hasTouch: viewport.width < 500,
  });
  const page = await context.newPage();
  await page.goto(site.url, { waitUntil: "commit", timeout: 45_000 });
  // commit 只保证响应开始；等到 load 再截，避免把 JS 尚未挂载的空壳写进基线
  await page.waitForLoadState("load", { timeout: 20_000 }).catch(() => {});
  // load 有超时兜底；随后再等 DOM、样式表与字体，避免长连接页面把整套快照卡死
  await page
    .waitForFunction(
      () => document.readyState !== "loading" && document.styleSheets.length > 0,
      undefined,
      { timeout: 15_000 },
    )
    .catch(() => {});
  await page.evaluate(() => document.fonts.ready);
  await page
    .waitForFunction(
      () => {
        const frames = Array.from(document.querySelectorAll("iframe"));
        return frames.every((frame) => {
          try {
            return frame.contentDocument?.readyState === "complete";
          } catch {
            return true;
          }
        });
      },
      undefined,
      { timeout: 15_000 },
    )
    .catch(() => {});
  await page.evaluate(async () => {
    const visibleImages = Array.from(document.images).filter((image) => {
      const rect = image.getBoundingClientRect();
      return rect.bottom > 0 && rect.top < window.innerHeight;
    });
    await Promise.all(visibleImages.map((image) => image.decode?.().catch(() => {})));
  });
  await page.waitForTimeout(600);
  await page.addStyleTag({
    content: "*,*::before,*::after{animation:none!important;transition:none!important;caret-color:transparent!important}",
  });
  await page.evaluate(() => document.fonts.ready);
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(400);
  const buffer = await page.screenshot({ type: "png" });
  await context.close();
  return buffer;
}

async function diff(browser, baselinePng, currentPng) {
  const context = await browser.newContext();
  const page = await context.newPage();
  const result = await page.evaluate(
    async ({ a, b, tolerance }) => {
      const load = (data) =>
        new Promise((resolve, reject) => {
          const img = new Image();
          img.onload = () => resolve(img);
          img.onerror = () => reject(new Error("decode failed"));
          img.src = data;
        });
      const [imgA, imgB] = await Promise.all([load(a), load(b)]);
      if (imgA.width !== imgB.width || imgA.height !== imgB.height) {
        return { sizeMismatch: true, widthA: imgA.width, heightA: imgA.height, widthB: imgB.width, heightB: imgB.height };
      }
      const canvasA = new OffscreenCanvas(imgA.width, imgA.height);
      const canvasB = new OffscreenCanvas(imgA.width, imgB.height);
      const ctxA = canvasA.getContext("2d");
      const ctxB = canvasB.getContext("2d");
      ctxA.drawImage(imgA, 0, 0);
      ctxB.drawImage(imgB, 0, 0);
      const dataA = ctxA.getImageData(0, 0, imgA.width, imgA.height).data;
      const dataB = ctxB.getImageData(0, 0, imgB.width, imgB.height).data;

      let changed = 0;
      const total = imgA.width * imgA.height;
      const heat = new ImageData(imgA.width, imgA.height);
      for (let i = 0, p = 0; i < dataA.length; i += 4, p++) {
        const d = Math.max(
          Math.abs(dataA[i] - dataB[i]),
          Math.abs(dataA[i + 1] - dataB[i + 1]),
          Math.abs(dataA[i + 2] - dataB[i + 2]),
        );
        if (d > tolerance) {
          changed += 1;
          heat.data[i] = 255;
          heat.data[i + 1] = 40;
          heat.data[i + 2] = 40;
          heat.data[i + 3] = 255;
        } else {
          heat.data[i] = dataA[i];
          heat.data[i + 1] = dataA[i + 1];
          heat.data[i + 2] = dataA[i + 2];
          heat.data[i + 3] = 110;
        }
      }
      const canvasHeat = new OffscreenCanvas(imgA.width, imgA.height);
      canvasHeat.getContext("2d").putImageData(heat, 0, 0);
      const heatBlob = await canvasHeat.convertToBlob({ type: "image/png" });
      const heatDataUrl = await new Promise((resolve) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result);
        reader.readAsDataURL(heatBlob);
      });
      return { changed, total, heatDataUrl };
    },
    {
      a: `data:image/png;base64,${baselinePng.toString("base64")}`,
      b: `data:image/png;base64,${currentPng.toString("base64")}`,
      tolerance: PIXEL_TOLERANCE,
    },
  );
  await context.close();
  return result;
}

async function main() {
  const update = process.argv.includes("--update");
  if (!update && !existsSync(META_FILE)) {
    throw new Error("还没有基线：先跑 yarn visual:update 生成");
  }

  const browser = await launch();
  let failures = 0;

  if (update) {
    await mkdir(BASELINE_DIR, { recursive: true });
    const meta = {
      updatedAt: new Date().toISOString(),
      platform: `${process.platform}-${process.arch}`,
      chromiumVersion: browser.version(),
      viewports: VIEWPORTS,
      schemes: SCHEMES,
      pixelTolerance: PIXEL_TOLERANCE,
      diffRatioLimit: DIFF_RATIO_LIMIT,
      files: {},
    };
    for (const site of SITES) {
      for (const viewport of VIEWPORTS) {
        for (const scheme of SCHEMES) {
          const png = await capture(browser, site, viewport, scheme);
          const file = `${site.id}-${viewport.label}-${scheme}.png`;
          const target = path.join(BASELINE_DIR, file);
          await writeFile(target, png);
          meta.files[file] = createHash("sha256").update(png).digest("hex").slice(0, 16);
          console.log(`  写入 ${file}  ${(png.length / 1024).toFixed(1)}KB`);
        }
      }
    }
    await writeFile(META_FILE, `${JSON.stringify(meta, null, 2)}\n`);
    await browser.close();
    console.log(`\n基线已更新：${meta.files ? Object.keys(meta.files).length : 0} 张`);
    return;
  }

  const meta = JSON.parse(await readFile(META_FILE, "utf8"));
  console.log(`基线时间 ${meta.updatedAt}  ·  Chromium ${meta.chromiumVersion}  ·  ${meta.platform}`);
  if (`${process.platform}-${process.arch}` !== meta.platform) {
    console.log("  ! 当前平台与基线平台不同，字形渲染必然有差异，请重写基线而不是放宽阈值");
  }

  for (const site of SITES) {
    for (const viewport of VIEWPORTS) {
      for (const scheme of SCHEMES) {
      const file = `${site.id}-${viewport.label}-${scheme}.png`;
      const baselinePath = path.join(BASELINE_DIR, file);
      if (!existsSync(baselinePath)) {
        failures += 1;
        console.log(`  MISS  ${file}  基线缺失`);
        continue;
      }
      const baseline = await readFile(baselinePath);
      const current = await capture(browser, site, viewport, scheme);
      const result = await diff(browser, baseline, current);

      if (result.sizeMismatch) {
        failures += 1;
        console.log(
          `  FAIL  ${file}  尺寸不一致  基线 ${result.widthA}×${result.heightA}  当前 ${result.widthB}×${result.heightB}`,
        );
        continue;
      }

      const ratio = result.changed / result.total;
      const ratioText = `${(ratio * 100).toFixed(2)}%`;
      if (ratio > DIFF_RATIO_LIMIT) {
        failures += 1;
        await mkdir(DIFF_DIR, { recursive: true });
        const heatPath = path.join(DIFF_DIR, file);
        await writeFile(heatPath, Buffer.from(result.heatDataUrl.split(",")[1], "base64"));
        console.log(`  FAIL  ${file}  变化 ${ratioText} (${result.changed} px)  → ${path.relative(ROOT, heatPath)}`);
      } else {
        console.log(`  PASS  ${file}  变化 ${ratioText} (${result.changed} px)`);
      }
      }
    }
  }

  await browser.close();
  console.log(failures === 0 ? "\n视觉基线一致" : `\n视觉基线不一致：${failures} 张`);
  process.exitCode = failures === 0 ? 0 : 1;
}

main().catch((cause) => {
  console.error(cause instanceof Error ? cause.message : cause);
  process.exit(1);
});
