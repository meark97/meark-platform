#!/usr/bin/env node
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const appDir = join(dirname(fileURLToPath(import.meta.url)), "..", "apps", "design");
const tokensPath = join(appDir, "content", "tokens.json");
const iconsPath = join(appDir, "content", "icons.json");
const componentsPath = join(appDir, "content", "components.json");
const themeTokensPath = join(appDir, "..", "..", "packages", "design", "src", "tokens.css");
const manifestDir = join(appDir, "src", "v1", "generated");
const manifestPath = join(manifestDir, "manifest.json");
const docsDir = join(appDir, "docs");
const catalogPath = join(docsDir, "generated-catalog.md");

const checkMode = process.argv.includes("--check");
const problems = [];

function fail(message) {
  problems.push(message);
}

function readJson(path) {
  try {
    return JSON.parse(readFileSync(path, "utf8"));
  } catch (error) {
    console.error(`读取失败：${path}`);
    console.error(error instanceof Error ? error.message : String(error));
    process.exit(1);
  }
}

function isColor(value) {
  return typeof value === "string" &&
    (/^#[0-9a-f]{3,8}$/i.test(value) || /^rgba?\(/i.test(value));
}

function isKebab(value) {
  return typeof value === "string" && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value);
}

function toReactName(slug) {
  return slug
    .split("-")
    .filter(Boolean)
    .map((part) => `${part.charAt(0).toUpperCase()}${part.slice(1)}`)
    .join("");
}

function escapeCell(value) {
  return String(value).replaceAll("|", "\\|").replaceAll("\n", " ");
}

const tokens = readJson(tokensPath);
const icons = readJson(iconsPath);
const components = readJson(componentsPath);
const themeCss = readFileSync(themeTokensPath, "utf8");
const availableThemeTokens = new Set(
  Array.from(themeCss.matchAll(/--mk-([a-z0-9-]+)\s*:/g), (match) => match[1]),
);
const entries = [];
const names = new Set();

if (!tokens || typeof tokens !== "object") fail("tokens.json 顶层必须是对象");
for (const key of ["semantic", "scales", "alpha"]) {
  if (!tokens[key] || typeof tokens[key] !== "object" || Array.isArray(tokens[key])) {
    fail(`tokens.${key} 必须是非空对象`);
  } else if (Object.keys(tokens[key]).length === 0) {
    fail(`tokens.${key} 不能为空`);
  }
}
if (!icons || typeof icons !== "object") fail("icons.json 顶层必须是对象");
if (!Array.isArray(icons.icons) || icons.icons.length === 0) fail("icons.icons 必须是非空数组");

function addName(name, context) {
  if (!isKebab(name)) {
    fail(`${context} 的 name 不是 kebab-case：${name}`);
    return;
  }
  if (names.has(name)) {
    fail(`name 重复：${name}（${context}）`);
    return;
  }
  names.add(name);
}

for (const [key, token] of Object.entries(tokens.semantic ?? {})) {
  if (!isKebab(key)) fail(`semantic key 不是 kebab-case：${key}`);
  if (!isColor(token.value)) fail(`semantic.${key}.value 不是合法颜色：${token.value}`);
  if (!token.label || !token.description || !token.subgroup) fail(`semantic.${key} 缺少 label / description / subgroup`);
  addName(key, `semantic.${key}`);
  entries.push({
    type: "color",
    name: key,
    title: token.label,
    description: token.description,
    categories: ["semantic", token.subgroup],
    tags: ["color", "semantic", token.subgroup],
    files: ["tokens.css", "tailwind.css"],
    docs: ["/colors", "/tokens"],
    meta: {
      tokenName: `--mk-${key}`,
      group: "semantic",
      role: token.role ?? "other",
    },
  });
}

for (const [family, definition] of Object.entries(tokens.scales ?? {})) {
  if (!isKebab(family)) fail(`scale family 不是 kebab-case：${family}`);
  if (!definition.label || !definition.description) fail(`scales.${family} 缺少 label / description`);
  const steps = Object.entries(definition.steps ?? {});
  if (steps.length !== 11) fail(`scales.${family} 必须有 11 阶，当前 ${steps.length}`);
  for (const [step, value] of steps) {
    if (!/^\d+$/.test(step)) fail(`scales.${family} 的阶名必须是数字：${step}`);
    if (!isColor(value)) fail(`scales.${family}.${step} 不是合法颜色：${value}`);
    const name = `${family}-${step}`;
    addName(name, `scales.${family}.${step}`);
    entries.push({
      type: "color",
      name,
      title: `${definition.label} ${step}`,
      description: definition.description,
      categories: ["scale", family],
      tags: ["color", "scale", family, step],
      files: ["tokens.css", "tailwind.css"],
      docs: ["/colors", "/tokens"],
      meta: {
        tokenName: `--mk-${name}`,
        group: "scale",
        role: "other",
      },
    });
  }
}

for (const [key, token] of Object.entries(tokens.alpha ?? {})) {
  if (!isKebab(key)) fail(`alpha key 不是 kebab-case：${key}`);
  if (!isColor(token.value)) fail(`alpha.${key}.value 不是合法颜色：${token.value}`);
  if (!token.label || !token.description) fail(`alpha.${key} 缺少 label / description`);
  addName(key, `alpha.${key}`);
  entries.push({
    type: "color",
    name: key,
    title: token.label,
    description: token.description,
    categories: ["alpha", token.subgroup ?? "alpha"],
    tags: ["color", "alpha", token.subgroup ?? "alpha"],
    files: ["tokens.css", "tailwind.css"],
    docs: ["/colors", "/tokens"],
    meta: {
      tokenName: `--mk-${key}`,
      group: "alpha",
      role: "other",
    },
  });
}

const iconSlugs = new Set();
for (const icon of icons.icons ?? []) {
  if (!isKebab(icon.slug)) fail(`icon slug 不是 kebab-case：${icon.slug}`);
  if (iconSlugs.has(icon.slug)) fail(`icon slug 重复：${icon.slug}`);
  iconSlugs.add(icon.slug);
  if (!icon.title || !icon.category || !icon.description) fail(`icon ${icon.slug} 缺少 title / category / description`);
  if (!Array.isArray(icon.tags) || icon.tags.length === 0) fail(`icon ${icon.slug} 缺少 tags`);
  if (!Array.isArray(icon.elements) || icon.elements.length === 0) fail(`icon ${icon.slug} 缺少 elements`);
  for (const [index, element] of (icon.elements ?? []).entries()) {
    if (!["path", "circle", "rect", "line"].includes(element.tag)) {
      fail(`icon ${icon.slug} 第 ${index + 1} 个元素 tag 非法：${element.tag}`);
      continue;
    }
    if (element.tag === "path" && typeof element.d !== "string") fail(`icon ${icon.slug} 第 ${index + 1} 个 path 缺少 d`);
    if (element.tag === "circle" && [element.cx, element.cy, element.r].some((value) => typeof value !== "number")) {
      fail(`icon ${icon.slug} 第 ${index + 1} 个 circle 缺少数值`);
    }
    if (element.tag === "rect" && [element.x, element.y, element.width, element.height].some((value) => typeof value !== "number")) {
      fail(`icon ${icon.slug} 第 ${index + 1} 个 rect 缺少数值`);
    }
    if (element.tag === "line" && [element.x1, element.y1, element.x2, element.y2].some((value) => typeof value !== "number")) {
      fail(`icon ${icon.slug} 第 ${index + 1} 个 line 缺少数值`);
    }
  }
  addName(icon.slug, `icon.${icon.slug}`);
  entries.push({
    type: "icon",
    name: icon.slug,
    title: icon.title,
    description: icon.description,
    categories: [icon.category],
    tags: icon.tags,
    files: [`icons/${icon.slug}.svg`, `icons/${icon.slug}.tsx`],
    docs: ["/icons"],
    meta: {
      viewBox: icons.viewBox,
      strokeWidth: icons.strokeWidth,
      reactExportName: toReactName(icon.slug),
    },
  });
}

if (!components || typeof components !== "object") fail("components.json 顶层必须是对象");
if (!Array.isArray(components.components) || components.components.length === 0) {
  fail("components.components 必须是非空数组");
}

const componentStatuses = new Set(["stable", "beta", "draft"]);
const componentCategories = new Set(["Actions", "Forms", "Overlays", "Navigation", "Feedback", "Data Display"]);
for (const component of components.components ?? []) {
  const context = `component.${component.slug ?? "unknown"}`;
  if (!isKebab(component.slug)) fail(`${context} 的 slug 不是 kebab-case：${component.slug}`);
  if (!component.name || !component.title || !component.category) fail(`${context} 缺少 name / title / category`);
  if (!componentCategories.has(component.category)) fail(`${context} 的 category 非法：${component.category}`);
  if (!component.summary || !component.description) fail(`${context} 缺少 summary / description`);
  if (!componentStatuses.has(component.status)) fail(`${context} 的 status 非法：${component.status}`);
  if (typeof component.since !== "string" || !/^\d+\.\d+\.\d+$/.test(component.since)) {
    fail(`${context} 的 since 必须是 semver：${component.since}`);
  }
  for (const key of ["tags", "usage", "avoid", "tokens", "states", "a11y", "keyboard", "api"]) {
    if (!Array.isArray(component[key]) || component[key].length === 0) fail(`${context}.${key} 必须是非空数组`);
  }
  const stateNames = new Set();
  for (const state of component.states ?? []) {
    if (!isKebab(state.name)) fail(`${context}.states 的 name 不是 kebab-case：${state.name}`);
    if (!state.label) fail(`${context}.states.${state.name} 缺少 label`);
    if (stateNames.has(state.name)) fail(`${context}.states 名称重复：${state.name}`);
    stateNames.add(state.name);
  }
  for (const token of component.tokens ?? []) {
    if (!availableThemeTokens.has(token)) fail(`${context}.tokens 引用了不存在的 token：${token}`);
  }
  for (const [index, row] of (component.api ?? []).entries()) {
    for (const key of ["name", "type", "default", "description"]) {
      if (typeof row[key] !== "string" || row[key].length === 0) {
        fail(`${context}.api 第 ${index + 1} 行缺少 ${key}`);
      }
    }
  }
  addName(component.slug, context);
  entries.push({
    type: "component",
    name: component.slug,
    title: `${component.name} · ${component.title}`,
    description: component.summary,
    categories: [component.category],
    tags: component.tags,
    files: [`components/${component.slug}.tsx`, `components/${component.slug}.css`],
    docs: [`/components/${component.slug}`],
    meta: {
      reactExportName: toReactName(component.slug),
      status: component.status,
      since: component.since,
      tokens: component.tokens,
    },
  });
}

if (icons.viewBox !== "0 0 24 24") fail(`icons.viewBox 必须是 0 0 24 24，当前 ${icons.viewBox}`);
if (icons.strokeWidth !== 1.5) fail(`icons.strokeWidth 必须是 1.5，当前 ${icons.strokeWidth}`);

entries.sort((a, b) => a.type.localeCompare(b.type) || a.name.localeCompare(b.name));

const manifest = {
  version: 1,
  generatedFrom: {
    tokens: "content/tokens.json",
    icons: "content/icons.json",
    components: "content/components.json",
  },
  entries,
};

const tokenEntries = entries.filter((entry) => entry.type === "color");
const iconEntries = entries.filter((entry) => entry.type === "icon");
const componentEntries = entries.filter((entry) => entry.type === "component");
const catalog = [
  "# MeArk Design 目录",
  "",
  "> 自动生成，不要手改。由 `scripts/design-content.mjs` 从 `apps/design/content/tokens.json`、`icons.json` 与 `components.json` 生成。",
  "",
  `- 颜色 token：${tokenEntries.length}`,
  `- 图标：${iconEntries.length}`,
  `- 组件：${componentEntries.length}`,
  "",
  "## Colors",
  "",
  "| Token | 名称 | 分组 | 暗色值 | 说明 |",
  "| --- | --- | --- | --- | --- |",
  ...tokenEntries.map((entry) => {
    const token = tokens.semantic[entry.name] ??
      tokens.alpha[entry.name] ??
      tokens.scales[entry.name.split("-").slice(0, -1).join("-")]?.steps?.[entry.name.split("-").at(-1)];
    const value = token?.value ?? token ?? "";
    return `| \`${entry.meta.tokenName}\` | ${escapeCell(entry.title)} | ${escapeCell(entry.categories.join(" / "))} | \`${escapeCell(value)}\` | ${escapeCell(entry.description)} |`;
  }),
  "",
  "## Icons",
  "",
  "| Slug | 名称 | 分类 | 标签 |",
  "| --- | --- | --- | --- |",
  ...iconEntries.map((entry) =>
    `| \`${entry.name}\` | ${escapeCell(entry.title)} | ${escapeCell(entry.categories.join(" / "))} | ${escapeCell(entry.tags.join(", "))} |`,
  ),
  "",
  "## Components",
  "",
  "| Slug | 名称 | 分类 | 状态 | Token |",
  "| --- | --- | --- | --- | --- |",
  ...componentEntries.map((entry) =>
    `| \`${entry.name}\` | ${escapeCell(entry.title)} | ${escapeCell(entry.categories.join(" / "))} | ${entry.meta.status} | ${entry.meta.tokens.map((token) => `\`--mk-${token}\``).join(", ")} |`,
  ),
  "",
].join("\n");

if (problems.length > 0) {
  console.error("design 内容校验失败：");
  for (const problem of problems) console.error(`- ${problem}`);
  process.exit(1);
}

const manifestText = `${JSON.stringify(manifest, null, 2)}\n`;

if (!existsSync(manifestDir)) mkdirSync(manifestDir, { recursive: true });
if (!existsSync(docsDir)) mkdirSync(docsDir, { recursive: true });

if (checkMode) {
  const currentManifest = existsSync(manifestPath) ? readFileSync(manifestPath, "utf8") : "";
  const currentCatalog = existsSync(catalogPath) ? readFileSync(catalogPath, "utf8") : "";
  if (currentManifest !== manifestText || currentCatalog !== catalog) {
    console.error("生成文件与源数据不一致，请运行 node scripts/design-content.mjs 后提交。");
    process.exit(1);
  }
  console.log(`design 内容校验通过：${tokenEntries.length} 个颜色 token，${iconEntries.length} 个图标，${componentEntries.length} 个组件。`);
  process.exit(0);
}

writeFileSync(manifestPath, manifestText, "utf8");
writeFileSync(catalogPath, catalog, "utf8");
console.log(`已生成 manifest 与目录：${tokenEntries.length} 个颜色 token，${iconEntries.length} 个图标，${componentEntries.length} 个组件。`);
