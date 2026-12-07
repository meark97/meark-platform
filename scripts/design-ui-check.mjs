#!/usr/bin/env node
/**
 * UI 合同检查：组件几何 + 动效行为。
 *
 * 这不是审美评审，也不是全页像素基线。它检查的是一组可以被测量的事实：
 * - 组件在 1440 / 390 / 320 三档视口下不溢出、不被裁切；
 * - Switch 的白点始终在轨道内，上下边距对称，开关两态的左右边距互换；
 * - Dropdown 菜单与触发器左对齐、位于触发器下方、不跑出视口；
 * - 动效只使用允许的属性、时长落在 token 内，减少动效时保留最终状态。
 *
 * 用法：
 *   DESIGN_URL=http://127.0.0.1:5181 yarn design:ui:check
 *   DESIGN_URL=https://design.meark.cn yarn design:ui:check
 *
 * 默认检查本地 preview；发布后要验证线上，显式传 DESIGN_URL=https://design.meark.cn，
 * 避免默认拿旧线上版本给新构建自证。
 * 审美、层级、品牌气质仍然需要人眼评审；这个脚本负责让可测的 UI 事实不再靠碰巧发现。
 */

import { existsSync, readFileSync, readdirSync } from "node:fs";
import { homedir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const BASE_URL = (process.env.DESIGN_URL || "http://127.0.0.1:5181").replace(/\/+$/, "");
const COMPONENTS = JSON.parse(
  readFileSync(path.join(ROOT, "apps", "design", "content", "components.json"), "utf8"),
).components.map((item) => ({ slug: item.slug, name: item.name, title: item.title }));
const VIEWPORTS = [
  { label: "1440", width: 1440, height: 1000 },
  { label: "390", width: 390, height: 844 },
  { label: "320", width: 320, height: 760 },
];
const MOTION_DURATIONS = { fast: 120, base: 200, slow: 400 };
const failures = [];
const passes = [];

function pass(name, detail = "") {
  passes.push(name);
  console.log(`  PASS  ${name}${detail ? `  ${detail}` : ""}`);
}

function fail(name, detail = "") {
  failures.push({ name, detail });
  console.error(`  FAIL  ${name}${detail ? `  ${detail}` : ""}`);
}

function near(name, actual, expected, tolerance = 0.5, detail = "") {
  const delta = Math.abs(actual - expected);
  if (delta <= tolerance) pass(name, detail || `差 ${delta.toFixed(2)}px`);
  else fail(name, `实际 ${actual.toFixed(2)}，期望 ${expected.toFixed(2)}，差 ${delta.toFixed(2)}px${detail ? `  ${detail}` : ""}`);
}

function atMost(name, actual, limit, detail = "") {
  if (actual <= limit) pass(name, detail || `${actual.toFixed(2)} ≤ ${limit}`);
  else fail(name, `${actual.toFixed(2)} > ${limit}${detail ? `  ${detail}` : ""}`);
}

function truthy(name, value, detail = "") {
  if (value) pass(name, detail);
  else fail(name, detail);
}

function identityTransform(value) {
  return value === "none" || value === "matrix(1, 0, 0, 1, 0, 0)";
}

function parseMs(value) {
  if (typeof value === "number") return value;
  const text = String(value).trim().split(",")[0];
  if (text.endsWith("ms")) return Number.parseFloat(text);
  if (text.endsWith("s")) return Number.parseFloat(text) * 1000;
  return Number.parseFloat(text);
}

function parseSecondsList(value) {
  return String(value)
    .split(",")
    .map((item) => parseMs(item.trim()));
}

function isAllowedAnimationProperty(property) {
  const normalized = property.trim().toLowerCase();
  return ["transform", "opacity", "clip-path", "background", "background-color", "border-color", "box-shadow", "color", "display", "overlay"].includes(normalized);
}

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
  await page.waitForTimeout(180);
}

async function checkNoOverflow(page, label) {
  const overflow = await page.evaluate(() => ({
    width: document.documentElement.scrollWidth - document.documentElement.clientWidth,
  }));
  atMost(`${label} 页面横向溢出`, overflow.width, 1, `${overflow.width}px`);
  return overflow;
}

async function switchMeasure(page) {
  return page.evaluate(() => {
    const label = Array.from(document.querySelectorAll(".ui-switch")).find((item) =>
      item.textContent?.includes("实时预览"),
    );
    if (!label) return null;
    const input = label.querySelector("input");
    const track = label.querySelector(".ui-switch__track");
    const thumb = label.querySelector(".ui-switch__thumb");
    const copy = label.querySelector(".ui-switch__copy");
    if (!(input instanceof HTMLInputElement) || !(track instanceof HTMLElement) || !(thumb instanceof HTMLElement)) {
      return null;
    }
    const rect = (node) => {
      const box = node.getBoundingClientRect();
      return { x: box.x, y: box.y, width: box.width, height: box.height, right: box.right, bottom: box.bottom };
    };
    const trackBox = rect(track);
    const thumbBox = rect(thumb);
    return {
      checked: input.checked,
      track: trackBox,
      thumb: thumbBox,
      copy: copy instanceof HTMLElement ? rect(copy) : null,
      gaps: {
        left: thumbBox.x - trackBox.x,
        right: trackBox.right - thumbBox.right,
        top: thumbBox.y - trackBox.y,
        bottom: trackBox.bottom - thumbBox.bottom,
      },
      trackStyle: {
        borderTop: getComputedStyle(track).borderTopWidth,
        shadow: getComputedStyle(track).boxShadow,
      },
    };
  });
}

async function setSwitch(page, desired) {
  const current = await switchMeasure(page);
  if (!current) throw new Error("Switch demo 不存在");
  if (current.checked === desired) return;
  await page.locator(".ui-switch").filter({ hasText: "实时预览" }).click();
  await page.waitForTimeout(190);
}

async function runRouteSplit(page, viewport) {
  await openPage(page, "/", "h1");
  const initialScripts = await page.evaluate(() =>
    performance
      .getEntriesByType("resource")
      .map((entry) => entry.name.split("/").pop() ?? "")
      .filter((name) => name.endsWith(".js")),
  );
  truthy(
    `${viewport.label} 首页未预载组件详情`,
    !initialScripts.some((name) => name.includes("ComponentDetailPage")),
    initialScripts.join(", "),
  );

  if (viewport.label === "1440") {
    await page.getByRole("link", { name: "组件", exact: true }).first().click();
    await page.waitForFunction(
      () => document.querySelector("h1")?.textContent?.includes("组件总览"),
      null,
      { timeout: 15_000 },
    );
    truthy(`1440 首页点击可进入组件总览`, true);
  } else {
    await page.evaluate(() => {
      window.history.pushState({}, "", "/components");
      window.dispatchEvent(new Event("meark:navigate"));
    });
    await page.waitForFunction(
      () => document.querySelector("h1")?.textContent?.includes("组件总览"),
      null,
      { timeout: 15_000 },
    );
    truthy(`${viewport.label} 客户端路由可进入组件总览`, true);
  }

  truthy(`${viewport.label} 组件总览无加载残留`, (await page.locator(".bl-route-loading").count()) === 0);

  await page.evaluate(() => {
    window.history.pushState({}, "", "/components/alert");
    window.dispatchEvent(new Event("meark:navigate"));
  });
  await page.waitForSelector(".bl-component-hero__title", { timeout: 15_000 });
  const title = (await page.locator("h1").first().textContent())?.trim() ?? "";
  truthy(`${viewport.label} 懒加载组件详情可渲染`, title.includes("Alert"), title);

  const detailScripts = await page.evaluate(() =>
    performance
      .getEntriesByType("resource")
      .map((entry) => entry.name.split("/").pop() ?? "")
      .filter((name) => name.endsWith(".js")),
  );
  truthy(
    `${viewport.label} 详情代码按路由加载`,
    detailScripts.some((name) => name.includes("ComponentDetailPage")),
    detailScripts.join(", "),
  );
}

async function runSwitch(page, viewport) {
  await openPage(page, "/components/switch", ".ui-switch");
  await setSwitch(page, false);
  const off = await switchMeasure(page);
  await setSwitch(page, true);
  const on = await switchMeasure(page);
  if (!off || !on) throw new Error("Switch 几何数据不可用");

  near(`Switch ${viewport.label} 关闭态上下边距`, off.gaps.top, off.gaps.bottom, 0.5, `${off.gaps.top} / ${off.gaps.bottom}`);
  near(`Switch ${viewport.label} 开启态上下边距`, on.gaps.top, on.gaps.bottom, 0.5, `${on.gaps.top} / ${on.gaps.bottom}`);
  near(`Switch ${viewport.label} 开启/关闭右侧边距`, on.gaps.right, off.gaps.left, 0.5, `${on.gaps.right} / ${off.gaps.left}`);
  near(`Switch ${viewport.label} 开启/关闭左侧边距`, on.gaps.left, off.gaps.right, 0.5, `${on.gaps.left} / ${off.gaps.right}`);
  near(`Switch ${viewport.label} 行程`, on.gaps.left - off.gaps.left, off.gaps.right - off.gaps.left, 0.5);
  truthy(`Switch ${viewport.label} 白点在轨道内`, off.gaps.left >= -0.5 && off.gaps.right >= -0.5 && on.gaps.left >= -0.5 && on.gaps.right >= -0.5 && on.gaps.top >= -0.5 && on.gaps.bottom >= -0.5);
  near(`Switch ${viewport.label} 轨道描边`, Number.parseFloat(off.trackStyle.borderTop), 0, 0.1, off.trackStyle.borderTop);
  truthy(`Switch ${viewport.label} 轨道使用 inset 描边`, off.trackStyle.shadow.includes("inset"), off.trackStyle.shadow);
  truthy(`Switch ${viewport.label} 切换不移动文案`, !off.copy || !on.copy || (Math.abs(off.copy.x - on.copy.x) <= 0.5 && Math.abs(off.copy.y - on.copy.y) <= 0.5));
  await checkNoOverflow(page, `Switch ${viewport.label}`);

  await setSwitch(page, true);
  const transition = await page.evaluate(async () => {
    const label = Array.from(document.querySelectorAll(".ui-switch")).find((item) =>
      item.textContent?.includes("实时预览"),
    );
    const input = label?.querySelector("input");
    const thumb = label?.querySelector(".ui-switch__thumb");
    if (!(input instanceof HTMLInputElement) || !(thumb instanceof HTMLElement)) return null;
    input.click();
    await new Promise((resolve) => setTimeout(resolve, 24));
    const style = getComputedStyle(thumb);
    return {
      animations: thumb.getAnimations().map((animation) => ({
        type: animation.constructor.name,
        property: animation instanceof CSSTransition ? animation.transitionProperty : "",
        duration: animation.effect?.getTiming().duration ?? 0,
        iterations: animation.effect?.getTiming().iterations ?? 1,
      })),
      transitionProperty: style.transitionProperty,
      transitionDuration: style.transitionDuration,
    };
  });
  if (!transition) throw new Error("Switch 动效数据不可用");
  const transformAnimation = transition.animations.find((item) => item.property === "transform");
  truthy(`Switch ${viewport.label} 切换产生 transform 过渡`, Boolean(transformAnimation), transition.animations.map((item) => item.property).join(", "));
  if (transformAnimation) near(`Switch ${viewport.label} 过渡时长`, parseMs(transformAnimation.duration), MOTION_DURATIONS.fast, 1);
  truthy(`Switch ${viewport.label} 过渡属性无布局属性`, transition.transitionProperty.split(",").every(isAllowedAnimationProperty), transition.transitionProperty);
  truthy(`Switch ${viewport.label} 过渡时长无无限循环`, transition.animations.every((item) => item.iterations !== Infinity));
  await page.waitForTimeout(180);

  const reducedContextInfo = await page.evaluate(() => {
    const thumb = document.querySelector(".ui-switch__thumb");
    return thumb instanceof HTMLElement ? getComputedStyle(thumb).transitionDuration : "";
  });
  truthy(`Switch ${viewport.label} 动效可计算`, Boolean(reducedContextInfo), reducedContextInfo);
}

async function dropdownMeasure(page) {
  return page.evaluate(() => {
    const root = document.querySelector(".ui-dropdown");
    const trigger = root?.querySelector(".ui-button");
    const menu = document.querySelector(".ui-dropdown__menu");
    if (!(root instanceof HTMLElement) || !(trigger instanceof HTMLElement) || !(menu instanceof HTMLElement)) {
      return null;
    }
    const rect = (node) => {
      const box = node.getBoundingClientRect();
      return { x: box.x, y: box.y, width: box.width, height: box.height, right: box.right, bottom: box.bottom };
    };
    return {
      root: rect(root),
      trigger: rect(trigger),
      menu: rect(menu),
      canvas: document.querySelector(".bl-demo-frame__canvas") instanceof HTMLElement
        ? rect(document.querySelector(".bl-demo-frame__canvas"))
        : null,
      expanded: trigger.getAttribute("aria-expanded"),
      viewport: { width: window.innerWidth, height: window.innerHeight },
      overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    };
  });
}

async function runDropdown(page, viewport) {
  await openPage(page, "/components/dropdown", ".ui-dropdown .ui-button");
  const trigger = page.locator(".ui-dropdown .ui-button").first();
  await trigger.scrollIntoViewIfNeeded();
  const before = await trigger.boundingBox();
  await trigger.click();
  const menu = page.locator(".ui-dropdown__menu");
  await menu.waitFor({ state: "visible", timeout: 2_000 }).catch(() => {});
  await page.waitForTimeout(60);
  const opened = await dropdownMeasure(page);
  if (!opened) throw new Error("Dropdown 打开后菜单不存在");

  near(`Dropdown ${viewport.label} 菜单左边缘`, opened.menu.x, opened.trigger.x, 1, `${opened.menu.x} / ${opened.trigger.x}`);
  truthy(`Dropdown ${viewport.label} 菜单宽度不小于触发器`, opened.menu.width >= opened.trigger.width - 0.5, `${opened.menu.width} / ${opened.trigger.width}`);
  truthy(`Dropdown ${viewport.label} 菜单在触发器下方`, opened.menu.y >= opened.trigger.bottom - 0.5, `${opened.menu.y} / ${opened.trigger.bottom}`);
  atMost(`Dropdown ${viewport.label} 菜单与触发器间距`, opened.menu.y - opened.trigger.bottom, 8, `${(opened.menu.y - opened.trigger.bottom).toFixed(2)}px`);
  truthy(`Dropdown ${viewport.label} 根盒不被拉伸`, opened.root.width <= opened.trigger.width + 1, `${opened.root.width} / ${opened.trigger.width}`);
  truthy(`Dropdown ${viewport.label} 菜单右边界在视口内`, opened.menu.right <= opened.viewport.width - 8, `${opened.menu.right} / ${opened.viewport.width}`);
  truthy(`Dropdown ${viewport.label} 菜单左边界在画布内`, !opened.canvas || opened.menu.x >= opened.canvas.x - 0.5, opened.canvas ? `${opened.menu.x} / ${opened.canvas.x}` : "无画布");
  truthy(`Dropdown ${viewport.label} 菜单右边界在画布内`, !opened.canvas || opened.menu.right <= opened.canvas.right + 0.5, opened.canvas ? `${opened.menu.right} / ${opened.canvas.right}` : "无画布");
  truthy(`Dropdown ${viewport.label} 菜单下边界在画布内`, !opened.canvas || opened.menu.bottom <= opened.canvas.bottom + 0.5, opened.canvas ? `${opened.menu.bottom.toFixed(2)} / ${opened.canvas.bottom.toFixed(2)}` : "无画布");
  atMost(`Dropdown ${viewport.label} 页面横向溢出`, opened.overflow, 1, `${opened.overflow}px`);
  truthy(`Dropdown ${viewport.label} aria-expanded=true`, opened.expanded === "true", opened.expanded ?? "null");
  if (before) near(`Dropdown ${viewport.label} 打开不移动触发器`, opened.trigger.y, before.y, 0.5, `${opened.trigger.y} / ${before.y}`);

  await page.keyboard.press("Escape");
  await page.waitForTimeout(80);
  let afterClose = await dropdownMeasure(page);
  truthy(`Dropdown ${viewport.label} Esc 关闭菜单`, !afterClose);
  truthy(`Dropdown ${viewport.label} Esc 后焦点回到触发器`, await page.evaluate(() => document.activeElement?.classList.contains("ui-button") ?? false));

  await trigger.focus();
  await page.keyboard.press("Enter");
  await menu.waitFor({ state: "visible", timeout: 2_000 }).catch(() => {});
  await page.waitForTimeout(40);
  const firstRole = await page.evaluate(() => document.activeElement?.getAttribute("role"));
  truthy(`Dropdown ${viewport.label} 打开后首项聚焦`, firstRole === "menuitem", firstRole ?? "null");
  await page.keyboard.press("ArrowDown");
  const movedRole = await page.evaluate(() => document.activeElement?.getAttribute("role"));
  truthy(`Dropdown ${viewport.label} ArrowDown 移动焦点`, movedRole === "menuitem", movedRole ?? "null");
  await page.keyboard.press("Escape");
  await page.waitForTimeout(80);
  afterClose = await dropdownMeasure(page);
  truthy(`Dropdown ${viewport.label} 键盘路径可关闭`, !afterClose);
}

async function runTooltip(page, viewport) {
  await openPage(page, "/components/tooltip", ".ui-demo-tooltip-row");
  const triggers = page.locator(".ui-tooltip .ui-button");
  const count = await triggers.count();
  truthy(`Tooltip ${viewport.label} 触发器数量`, count === 2, String(count));

  for (let index = 0; index < count; index += 1) {
    const trigger = triggers.nth(index);
    await trigger.hover();
    await page.waitForTimeout(220);
    const bubble = page.locator(".ui-tooltip__bubble").first();
    const box = await bubble.boundingBox();
    if (!box) {
      fail(`Tooltip ${viewport.label} 第 ${index + 1} 个气泡`, "未出现");
      continue;
    }
    const viewportWidth = await page.evaluate(() => window.innerWidth);
    truthy(`Tooltip ${viewport.label} 第 ${index + 1} 个气泡在视口内`, box.x >= 8 && box.x + box.width <= viewportWidth - 8, `${box.x.toFixed(1)} ~ ${(box.x + box.width).toFixed(1)} / ${viewportWidth}`);
    truthy(`Tooltip ${viewport.label} 第 ${index + 1} 个气泡有宽度`, box.width > 0, `${box.width.toFixed(1)}px`);
    await page.mouse.move(1, 1);
    await page.waitForTimeout(180);
    truthy(`Tooltip ${viewport.label} 第 ${index + 1} 个气泡可关闭`, (await page.locator(".ui-tooltip__bubble").count()) === 0);
  }
  await checkNoOverflow(page, `Tooltip ${viewport.label}`);
}

async function runBadge(page, viewport) {
  await openPage(page, "/components/badge", ".ui-badge");
  const dot = await page.evaluate(() => {
    const node = document.querySelector(".ui-badge--dot-only");
    if (!(node instanceof HTMLElement)) return null;
    const box = node.getBoundingClientRect();
    return {
      role: node.getAttribute("role"),
      label: node.getAttribute("aria-label"),
      width: box.width,
      height: box.height,
      text: node.textContent?.trim() ?? "",
    };
  });
  truthy(`Badge ${viewport.label} 数量徽标存在`, Boolean(dot));
  truthy(`Badge ${viewport.label} 数量徽标有可读名称`, dot?.role === "img" && Boolean(dot?.label?.includes("未读")), `${dot?.role} ${dot?.label}`);
  truthy(`Badge ${viewport.label} 数量徽标不重复文本`, dot?.text === "", dot?.text);
  atMost(`Badge ${viewport.label} 数量徽标不膨胀`, Math.max(dot?.width ?? 99, dot?.height ?? 99), 28, `${dot?.width.toFixed(1)}×${dot?.height.toFixed(1)}`);
  await checkNoOverflow(page, `Badge ${viewport.label}`);
}

async function runAlert(page, viewport) {
  await openPage(page, "/components/alert", ".ui-alert");
  const initial = await page.evaluate(() => {
    const alerts = Array.from(document.querySelectorAll(".ui-alert"));
    return {
      count: alerts.length,
      roles: alerts.map((node) => node.getAttribute("role")),
      dismissible: Boolean(document.querySelector(".ui-alert .ui-alert__close")),
    };
  });
  truthy(`Alert ${viewport.label} 四个语义示例存在`, initial.count >= 4, String(initial.count));
  truthy(`Alert ${viewport.label} 普通信息使用 status`, initial.roles.filter((role) => role === "status").length >= 2, initial.roles.join(","));
  truthy(`Alert ${viewport.label} 警告使用 alert`, initial.roles.filter((role) => role === "alert").length >= 2, initial.roles.join(","));
  truthy(`Alert ${viewport.label} 存在可关闭示例`, initial.dismissible);

  const close = page.locator(".ui-alert__close").first();
  await close.click();
  await page.waitForFunction(() => !document.querySelector(".ui-alert__close"));
  const afterClose = await page.evaluate(() => ({
    alerts: document.querySelectorAll(".ui-alert").length,
    activeTag: document.activeElement?.tagName ?? "",
    activeText: document.activeElement?.textContent?.trim() ?? "",
  }));
  truthy(`Alert ${viewport.label} 关闭后移除`, afterClose.alerts === initial.count - 1, String(afterClose.alerts));
  truthy(`Alert ${viewport.label} 关闭后焦点回到恢复入口`, afterClose.activeTag === "BUTTON" && afterClose.activeText === "重新显示警告", `${afterClose.activeTag} ${afterClose.activeText}`);

  await page.getByRole("button", { name: "重新显示警告" }).click();
  await page.waitForFunction(() => Boolean(document.querySelector(".ui-alert__close")));
  truthy(`Alert ${viewport.label} 可重新显示`, (await page.locator(".ui-alert").count()) === initial.count);
  await checkNoOverflow(page, `Alert ${viewport.label}`);
}

async function runProgress(page, viewport) {
  await openPage(page, "/components/progress", ".ui-progress");
  const initial = await page.evaluate(() => {
    const bars = Array.from(document.querySelectorAll(".ui-progress progress"));
    const first = bars[0];
    const label = first ? document.getElementById(first.getAttribute("aria-labelledby") ?? "") : null;
    return {
      count: bars.length,
      value: first instanceof HTMLProgressElement ? first.value : null,
      max: first instanceof HTMLProgressElement ? first.max : null,
      label: label?.textContent?.trim() ?? "",
      activeTag: document.activeElement?.tagName ?? "",
    };
  });
  truthy(`Progress ${viewport.label} 两个示例存在`, initial.count === 2, String(initial.count));
  truthy(`Progress ${viewport.label} 初值为 35`, initial.value === 35, String(initial.value));
  truthy(`Progress ${viewport.label} max 为 100`, initial.max === 100, String(initial.max));
  truthy(`Progress ${viewport.label} 标签已关联`, initial.label.includes("导入组件代码"), initial.label);
  truthy(`Progress ${viewport.label} 初始不抢焦点`, initial.activeTag !== "PROGRESS", initial.activeTag);

  await page.getByRole("button", { name: "推进进度" }).click();
  await page.waitForFunction(() => {
    const bar = document.querySelector(".ui-progress progress");
    return bar instanceof HTMLProgressElement && bar.value === 72;
  });
  const near = await page.evaluate(() => {
    const bar = document.querySelector(".ui-progress progress");
    return {
      value: bar instanceof HTMLProgressElement ? bar.value : null,
      text: document.querySelector(".ui-progress__value")?.textContent?.trim() ?? "",
      status: document.querySelector("[role=status]")?.textContent ?? "",
    };
  });
  truthy(`Progress ${viewport.label} 推进到 72`, near.value === 72, String(near.value));
  truthy(`Progress ${viewport.label} 文本同步 72%`, near.text === "72%", near.text);
  truthy(`Progress ${viewport.label} 状态文本同步`, near.status.includes("72%"), near.status.trim().slice(0, 60));

  await page.getByRole("button", { name: "推进进度" }).click();
  await page.waitForFunction(() => {
    const bar = document.querySelector(".ui-progress progress");
    return bar instanceof HTMLProgressElement && bar.value === 100;
  });
  const complete = await page.evaluate(() => {
    const bar = document.querySelector(".ui-progress progress");
    return {
      value: bar instanceof HTMLProgressElement ? bar.value : null,
      text: document.querySelector(".ui-progress__value")?.textContent?.trim() ?? "",
      status: document.querySelector("[role=status]")?.textContent ?? "",
      success: Boolean(document.querySelector(".ui-progress--success")),
      activeTag: document.activeElement?.tagName ?? "",
    };
  });
  truthy(`Progress ${viewport.label} 完成为 100`, complete.value === 100, String(complete.value));
  truthy(`Progress ${viewport.label} 完成文本为 100%`, complete.text === "100%", complete.text);
  truthy(`Progress ${viewport.label} 完成状态可播报`, complete.status.includes("已完成"), complete.status.trim().slice(0, 60));
  truthy(`Progress ${viewport.label} 完成切换成功色`, complete.success);
  truthy(`Progress ${viewport.label} 完成不抢焦点`, complete.activeTag !== "PROGRESS", complete.activeTag);

  await page.getByRole("button", { name: "重置" }).click();
  await page.waitForFunction(() => {
    const bar = document.querySelector(".ui-progress progress");
    return bar instanceof HTMLProgressElement && bar.value === 35;
  });
  truthy(`Progress ${viewport.label} 可重置`, true);
  await checkNoOverflow(page, `Progress ${viewport.label}`);
}

async function runComponentAudit(page, viewport) {
  for (const component of COMPONENTS) {
    await openPage(page, `/components/${component.slug}`, ".bl-demo-frame__canvas");
    const audit = await page.evaluate(() => {
      const canvas = document.querySelector(".bl-demo-frame__canvas");
      if (!(canvas instanceof HTMLElement)) return null;
      const canvasRect = canvas.getBoundingClientRect();
      const controls = Array.from(
        canvas.querySelectorAll('button, select, textarea, [role="button"], [role="tab"], [role="switch"]'),
      )
        .filter((node) => node instanceof HTMLElement)
        .map((node) => {
          const box = node.getBoundingClientRect();
          const style = getComputedStyle(node);
          return {
            text: (node.getAttribute("aria-label") || node.textContent || "").trim().slice(0, 32),
            width: box.width,
            height: box.height,
            left: box.left,
            right: box.right,
            top: box.top,
            bottom: box.bottom,
            visible: box.width > 0 && box.height > 0 && style.display !== "none" && style.visibility !== "hidden" && Number(style.opacity) > 0.01,
          };
        })
        .filter((item) => item.visible);
      return {
        h1: document.querySelector("h1")?.textContent?.trim() ?? "",
        canvas: { width: canvasRect.width, height: canvasRect.height, left: canvasRect.left, right: canvasRect.right, top: canvasRect.top, bottom: canvasRect.bottom },
        overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
        small: controls.filter((item) => item.width < 20 || item.height < 20),
        clipped: controls.filter((item) => item.left < canvasRect.left - 1 || item.right > canvasRect.right + 1 || item.top < canvasRect.top - 1 || item.bottom > canvasRect.bottom + 1),
      };
    });
    if (!audit) {
      fail(`${component.name} ${viewport.label} 预览画布`, "不存在");
      continue;
    }
    truthy(`${component.name} ${viewport.label} 标题`, audit.h1.length > 0, audit.h1);
    truthy(`${component.name} ${viewport.label} 画布宽度`, audit.canvas.width >= 200, `${audit.canvas.width.toFixed(1)}px`);
    truthy(`${component.name} ${viewport.label} 画布高度`, audit.canvas.height >= 80, `${audit.canvas.height.toFixed(1)}px`);
    atMost(`${component.name} ${viewport.label} 页面横向溢出`, audit.overflow, 1, `${audit.overflow}px`);
    truthy(`${component.name} ${viewport.label} 控件最小点击区域`, audit.small.length === 0, audit.small.map((item) => `${item.text || "控件"} ${item.width.toFixed(1)}×${item.height.toFixed(1)}`).join(" | "));
    truthy(`${component.name} ${viewport.label} 控件不被画布裁切`, audit.clipped.length === 0, audit.clipped.map((item) => `${item.text || "控件"} @${item.left.toFixed(1)},${item.top.toFixed(1)}`).join(" | "));
  }
}

async function runMotion(page, viewport) {
  await openPage(page, "/motion", ".bl-motion");
  const tokenInfo = await page.evaluate(() => {
    const style = getComputedStyle(document.documentElement);
    return {
      fast: style.getPropertyValue("--mk-dur-fast").trim(),
      base: style.getPropertyValue("--mk-dur-base").trim(),
      slow: style.getPropertyValue("--mk-dur-slow").trim(),
      ease: style.getPropertyValue("--mk-ease").trim(),
      mode: document.querySelector(".bl-motion")?.getAttribute("data-motion"),
    };
  });
  truthy(`Motion ${viewport.label} 默认完整动效`, tokenInfo.mode === "full", tokenInfo.mode ?? "null");
  near(`Motion ${viewport.label} fast token`, parseMs(tokenInfo.fast), MOTION_DURATIONS.fast, 0.5, tokenInfo.fast);
  near(`Motion ${viewport.label} base token`, parseMs(tokenInfo.base), MOTION_DURATIONS.base, 0.5, tokenInfo.base);
  near(`Motion ${viewport.label} slow token`, parseMs(tokenInfo.slow), MOTION_DURATIONS.slow, 0.5, tokenInfo.slow);
  truthy(`Motion ${viewport.label} easing token`, tokenInfo.ease.includes("cubic-bezier"), tokenInfo.ease);

  const sequence = await page.evaluate(() => {
    return Array.from(document.querySelectorAll(".bl-motion-sequence__item")).map((item) => {
      const style = getComputedStyle(item);
      return {
        name: style.animationName,
        duration: style.animationDuration,
        delay: style.animationDelay,
        animations: item.getAnimations().length,
        opacity: style.opacity,
        transform: style.transform,
      };
    });
  });
  truthy(`Motion ${viewport.label} 顺序项数量为 4`, sequence.length === 4, String(sequence.length));
  sequence.forEach((item, index) => {
    truthy(`Motion ${viewport.label} 顺序项 ${index + 1} 使用 row-in`, item.name === "bl-motion-row-in", item.name);
    near(`Motion ${viewport.label} 顺序项 ${index + 1} 时长`, parseMs(item.duration), MOTION_DURATIONS.slow, 1, item.duration);
  });
  for (let index = 1; index < sequence.length; index += 1) {
    near(`Motion ${viewport.label} 顺序项 ${index} 与 ${index + 1} 延迟差`, parseMs(sequence[index].delay) - parseMs(sequence[index - 1].delay), 60, 1);
  }
  await page.waitForTimeout(900);
  const sequenceFinal = await page.evaluate(() =>
    Array.from(document.querySelectorAll(".bl-motion-sequence__item")).map((item) => {
      const style = getComputedStyle(item);
      return { opacity: Number.parseFloat(style.opacity), transform: style.transform };
    }),
  );
  truthy(`Motion ${viewport.label} 顺序项最终可见`, sequenceFinal.every((item) => item.opacity > 0.99 && identityTransform(item.transform)), JSON.stringify(sequenceFinal));

  await page.locator(".bl-motion-duration").filter({ hasText: "快" }).click();
  await page.waitForTimeout(40);
  const fill = await page.evaluate(() => {
    const node = document.querySelector(".bl-motion-rhythm__fill");
    return node instanceof HTMLElement ? { duration: getComputedStyle(node).animationDuration, name: getComputedStyle(node).animationName } : null;
  });
  truthy(`Motion ${viewport.label} 快档演示使用 fill 动画`, Boolean(fill) && fill.name === "bl-motion-fill", fill ? `${fill.name} ${fill.duration}` : "null");
  if (fill) near(`Motion ${viewport.label} 快档 fill 时长`, parseMs(fill.duration), MOTION_DURATIONS.fast, 1, fill.duration);

  const feedback = page.locator(".bl-motion-feedback__button");
  await feedback.scrollIntoViewIfNeeded();
  const feedbackBox = await feedback.boundingBox();
  if (feedbackBox) {
    await page.mouse.move(feedbackBox.x + feedbackBox.width / 2, feedbackBox.y + feedbackBox.height / 2);
    await page.mouse.down();
    await page.waitForTimeout(150);
    const activeTransform = await feedback.evaluate((node) => getComputedStyle(node).transform);
    truthy(`Motion ${viewport.label} 反馈按下缩放`, activeTransform.includes("0.97"), activeTransform);
    await page.mouse.up();
  }

  const dialog = page.locator(".bl-motion-dialog");
  await page.getByRole("button", { name: "打开面板" }).click();
  await dialog.waitFor({ state: "visible", timeout: 2_000 });
  await page.waitForTimeout(30);
  const dialogMotion = await page.evaluate(() => {
    const node = document.querySelector(".bl-motion-dialog");
    if (!(node instanceof HTMLElement)) return null;
    const style = getComputedStyle(node);
    return {
      animations: node.getAnimations().map((animation) => ({
        property: animation instanceof CSSTransition ? animation.transitionProperty : "",
        duration: animation.effect?.getTiming().duration ?? 0,
      })),
      properties: style.transitionProperty,
      opacity: Number.parseFloat(style.opacity),
      transform: style.transform,
    };
  });
  if (!dialogMotion) throw new Error("Motion dialog 不可用");
  truthy(`Motion ${viewport.label} 对话框过渡包含 opacity/transform`, ["opacity", "transform"].every((property) => dialogMotion.properties.includes(property)), dialogMotion.properties);
  truthy(`Motion ${viewport.label} 对话框过渡不含布局属性`, dialogMotion.properties.split(",").every(isAllowedAnimationProperty), dialogMotion.properties);
  truthy(`Motion ${viewport.label} 对话框过渡实际运行`, dialogMotion.animations.length > 0, String(dialogMotion.animations.length));
  truthy(`Motion ${viewport.label} 对话框过渡时长不超过 base`, dialogMotion.animations.every((item) => parseMs(item.duration) <= MOTION_DURATIONS.base), JSON.stringify(dialogMotion.animations));
  await page.waitForTimeout(260);
  const dialogOpen = await page.evaluate(() => {
    const node = document.querySelector(".bl-motion-dialog");
    if (!(node instanceof HTMLElement)) return null;
    return { open: node.hasAttribute("open"), opacity: Number.parseFloat(getComputedStyle(node).opacity), transform: getComputedStyle(node).transform };
  });
  truthy(`Motion ${viewport.label} 对话框最终可见`, Boolean(dialogOpen?.open) && dialogOpen.opacity === 1 && dialogOpen.transform === "none", JSON.stringify(dialogOpen));
  await page.getByRole("button", { name: "关闭面板" }).click();
  await page.waitForTimeout(260);
  truthy(`Motion ${viewport.label} 对话框可关闭`, !(await dialog.evaluate((node) => node.hasAttribute("open"))));

  const infinite = await page.evaluate(() =>
    document.getAnimations().filter((animation) => animation.effect?.getTiming().iterations === Infinity).length,
  );
  atMost(`Motion ${viewport.label} 无限循环动画`, infinite, 0, `${infinite} 个`);
  await checkNoOverflow(page, `Motion ${viewport.label}`);
}

async function runReducedMotion(browser, viewport) {
  const context = await browser.newContext({
    viewport: { width: viewport.width, height: viewport.height },
    deviceScaleFactor: 1,
    colorScheme: "light",
    locale: "zh-CN",
    timezoneId: "Asia/Shanghai",
    reducedMotion: "reduce",
  });
  const page = await context.newPage();
  const errors = [];
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  page.on("pageerror", (error) => errors.push(error.message));
  await openPage(page, "/motion", ".bl-motion");
  const reduced = await page.evaluate(() => {
    const root = document.querySelector(".bl-motion");
    const item = document.querySelector(".bl-motion-sequence__item");
    const thumb = document.querySelector(".ui-switch__thumb");
    const style = item instanceof HTMLElement ? getComputedStyle(item) : null;
    return {
      mode: root?.getAttribute("data-motion"),
      sequenceName: style?.animationName,
      sequenceOpacity: style ? Number.parseFloat(style.opacity) : 0,
      sequenceTransform: style?.transform,
      switchTransition: thumb instanceof HTMLElement ? getComputedStyle(thumb).transitionDuration : "",
    };
  });
  truthy(`Reduced ${viewport.label} 页面进入减少动效状态`, reduced.mode === "reduced", reduced.mode ?? "null");
  truthy(`Reduced ${viewport.label} 顺序项不播放动画`, reduced.sequenceName === "none", reduced.sequenceName ?? "null");
  truthy(`Reduced ${viewport.label} 顺序项保留最终状态`, reduced.sequenceOpacity > 0.99 && identityTransform(reduced.sequenceTransform), JSON.stringify(reduced));

  await openPage(page, "/components/switch", ".ui-switch");
  const reducedSwitch = await page.evaluate(() => {
    const thumb = document.querySelector(".ui-switch__thumb");
    return thumb instanceof HTMLElement ? getComputedStyle(thumb).transitionDuration : "";
  });
  truthy(`Reduced ${viewport.label} Switch 过渡被压缩`, parseSecondsList(reducedSwitch).every((ms) => ms <= 20), reducedSwitch || "无 Switch");

  await openPage(page, "/motion", ".bl-motion");
  await page.getByRole("button", { name: "打开面板" }).click();
  await page.waitForTimeout(260);
  const reducedDialog = await page.evaluate(() => {
    const node = document.querySelector(".bl-motion-dialog");
    if (!(node instanceof HTMLElement)) return null;
    return { open: node.hasAttribute("open"), opacity: Number.parseFloat(getComputedStyle(node).opacity), transform: getComputedStyle(node).transform };
  });
  truthy(`Reduced ${viewport.label} 对话框保留最终状态`, Boolean(reducedDialog?.open) && reducedDialog.opacity === 1 && identityTransform(reducedDialog.transform), JSON.stringify(reducedDialog));
  if (errors.length) fail(`Reduced ${viewport.label} console/page error`, errors.join(" | "));
  else pass(`Reduced ${viewport.label} console/page error`, "0");
  await context.close();
}

async function main() {
  if (!existsSync(path.join(ROOT, "node_modules", "playwright-core"))) {
    throw new Error("缺少 playwright-core：先在仓库根目录执行 yarn install");
  }
  const { chromium } = await import("playwright-core");
  const browser = await chromium.launch({ executablePath: findChromium() });
  console.log(`UI 合同检查  ${BASE_URL}`);
  console.log(`视口 ${VIEWPORTS.map((item) => item.label).join(" / ")}`);

  try {
    for (const viewport of VIEWPORTS) {
      console.log(`\n[${viewport.label}]`);
      const context = await browser.newContext({
        viewport: { width: viewport.width, height: viewport.height },
        deviceScaleFactor: 1,
        colorScheme: "light",
        locale: "zh-CN",
        timezoneId: "Asia/Shanghai",
        reducedMotion: "no-preference",
      });
      const page = await context.newPage();
      const errors = [];
      page.on("console", (message) => {
        if (message.type() === "error") errors.push(message.text());
      });
      page.on("pageerror", (error) => errors.push(error.message));

      await runRouteSplit(page, viewport);
      await runSwitch(page, viewport);
      await runDropdown(page, viewport);
      await runTooltip(page, viewport);
      await runBadge(page, viewport);
      await runAlert(page, viewport);
      await runProgress(page, viewport);
      await runComponentAudit(page, viewport);
      await runMotion(page, viewport);
      if (errors.length) fail(`${viewport.label} console/page error`, errors.join(" | "));
      else pass(`${viewport.label} console/page error`, "0");
      await context.close();
      await runReducedMotion(browser, viewport);
    }
  } finally {
    await browser.close();
  }

  console.log(`\n合计 ${passes.length + failures.length} 项，检查 ${passes.length} 项通过，${failures.length} 项失败`);
  if (failures.length) process.exitCode = 1;
}

main().catch((cause) => {
  console.error(cause instanceof Error ? cause.message : cause);
  process.exit(1);
});
