import { ICON_LIBRARY, iconReact, iconSvg, toReactName } from "../data/icons";
import {
  SCALE_FAMILIES,
  SPACING_TOKENS,
  TOKEN_DEFINITIONS,
  TYPOGRAPHY_TOKENS,
} from "../data/tokens";
import { composite, parseColor, relativeLuminance } from "./color";
import type { CustomToken } from "../types";
import { createZip } from "./zip";

export interface ExportInput {
  tokens: Record<string, string>;
  light: Record<string, string>;
  custom: CustomToken[];
}

function spacingVariables(): string {
  return SPACING_TOKENS.map(({ name, value }) => `  ${name}: ${value};`).join("\n");
}

function structuralVariables(): string {
  return `${spacingVariables()}\n  --mk-radius-sm: 0.375rem;\n  --mk-font-mono: ui-monospace, SFMono-Regular, Menlo, monospace;`;
}

function tokenLines(values: Record<string, string>, indent = "  "): string {
  return Object.entries(values)
    .map(([name, value]) => `${indent}${name}: ${value};`)
    .join("\n");
}

export function cssVariables(input: ExportInput): string {
  const dark = tokenLines(input.tokens);
  const light = tokenLines(input.light);
  return `/* MeArk Colors — generated from the active preset. */
:root {
  color-scheme: dark;
${dark}
}

@media (prefers-color-scheme: light) {
  :root {
    color-scheme: light;
${light}
  }
}

:root[data-theme="light"] {
  color-scheme: light;
${light}
}

:root[data-theme="dark"] {
  color-scheme: dark;
${dark}
}
`;
}

export function tailwindTheme(input: ExportInput): string {
  const lines = Object.keys(input.tokens)
    .map((name) => `  ${name.replace(/^--mk-/, "--color-")}: var(${name});`)
    .join("\n");
  return `@import "tailwindcss";

@theme {
${lines}
}
`;
}

export function colorJson(input: ExportInput): string {
  return JSON.stringify(
    {
      cssVars: {
        dark: input.tokens,
        light: input.light,
      },
    },
    null,
    2,
  );
}

export function singleFileHtml(input: ExportInput): string {
  const semantic = TOKEN_DEFINITIONS.filter((token) => token.group === "semantic");
  const alpha = TOKEN_DEFINITIONS.filter((token) => token.group === "alpha");
  const card = (name: string, label: string, dark: string, light: string) => `
      <article class="token-card">
        <div class="token-swatches"><span style="background:${dark}"></span><span style="background:${light}"></span></div>
        <strong>${label}</strong>
        <code>${name}</code>
        <div class="token-values"><span>暗 ${dark}</span><span>亮 ${light}</span></div>
      </article>`;
  const semanticCards = semantic
    .map((token) => card(token.name, token.label, input.tokens[token.name] ?? token.dark, input.light[token.name] ?? token.dark))
    .join("");
  const alphaCards = alpha
    .map((token) => card(token.name, token.label, input.tokens[token.name] ?? token.dark, input.light[token.name] ?? token.dark))
    .join("");
  const customCards = input.custom
    .map((token) => card(token.name, token.label, input.tokens[token.name] ?? token.dark, input.light[token.name] ?? token.dark))
    .join("");
  const readableOn = (value: string) => {
    const parsed = parseColor(value);
    if (!parsed) return "var(--mk-text)";
    const luminance = relativeLuminance(composite(parsed, { r: 255, g: 255, b: 255, a: 1 }));
    return luminance > 0.45 ? "var(--mk-inverse-bg)" : "var(--mk-inverse-ink)";
  };
  const scaleRows = SCALE_FAMILIES.map((family) => {
    const chips = family.steps.map((step) => {
      const name = `--mk-${family.family}-${step.step}`;
      const value = input.tokens[name] ?? step.value;
      return `<span class="scale-chip" style="background:${value};color:${readableOn(value)}" title="${name}">${step.step}</span>`;
    }).join("");
    return `<div class="scale-row"><h3>${family.label}</h3><div class="scale-chips">${chips}</div></div>`;
  }).join("");

  return `<!doctype html>
<html lang="zh-CN">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>MeArk Colors</title>
  <style>
${cssVariables(input)}
    :root {
      font-family: ui-sans-serif, system-ui, -apple-system, "Segoe UI", sans-serif;
      font-size: 100%;
      --doc-title: 3rem;
      --doc-section: 1.5rem;
      --doc-small: 0.75rem;
${structuralVariables()}
    }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      background: var(--mk-bg);
      color: var(--mk-text);
      line-height: 1.6;
    }
    main {
      width: min(72rem, calc(100% - 2rem));
      margin: 0 auto;
      padding: 3rem 0;
    }
    h1 { margin: 0 0 0.5rem; font-size: var(--doc-title); line-height: 1.05; letter-spacing: -0.04em; }
    h2 { margin: 0 0 1rem; font-size: var(--doc-section); letter-spacing: -0.02em; }
    h3 { margin: 0; font-size: var(--doc-small); font-weight: 500; }
    p { margin: 0; max-width: 62ch; color: var(--mk-text-2); }
    section { margin-top: 2rem; }
    .token-grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(13rem, 1fr));
      gap: 1px;
      border: 1px solid var(--mk-line);
      background: var(--mk-line);
    }
    .token-card { display: grid; gap: 0.5rem; padding: 0.75rem; background: var(--mk-surface); }
    .token-swatches { display: grid; grid-template-columns: 1fr 1fr; gap: 1px; height: 3rem; }
    .token-swatches span { display: block; }
    .token-card strong { font-size: var(--doc-small); font-weight: 500; }
    .token-card code, .token-values { color: var(--mk-text-3); font-family: var(--mk-font-mono); font-size: var(--doc-small); }
    .token-values { display: flex; flex-wrap: wrap; gap: 0.25rem 0.75rem; }
    .scale-list { display: grid; gap: 0.75rem; }
    .scale-row { display: grid; gap: 0.25rem; }
    .scale-chips { display: flex; flex-wrap: wrap; gap: 1px; border: 1px solid var(--mk-line); background: var(--mk-line); }
    .scale-chip { flex: 1 1 2.5rem; min-height: 2rem; padding: 0.25rem; color: var(--mk-text); font-family: var(--mk-font-mono); font-size: var(--doc-small); }
    footer { margin-top: 2rem; color: var(--mk-text-3); font-size: var(--doc-small); }
  </style>
</head>
<body>
  <main>
    <h1>MeArk Colors</h1>
    <p>当前预设的暗色与自动推导亮色变量。把这段 HTML 里的 :root 变量直接搬进你的项目即可。</p>
    <section>
      <h2>语义色 · ${semantic.length}</h2>
      <div class="token-grid">${semanticCards}</div>
    </section>
    <section>
      <h2>原始色阶 · ${SCALE_FAMILIES.length} 组</h2>
      <div class="scale-list">${scaleRows}</div>
    </section>
    <section>
      <h2>描边与透明层 · ${alpha.length}</h2>
      <div class="token-grid">${alphaCards}</div>
    </section>
    ${input.custom.length > 0 ? `<section><h2>自定义 · ${input.custom.length}</h2><div class="token-grid">${customCards}</div></section>` : ""}
    <footer>共 ${Object.keys(input.tokens).length} 个 token · 由 MeArk Design 导出</footer>
  </main>
</body>
</html>
`;
}

export function tokensConfigBundle(input: ExportInput): Blob {
  return createZip([
    { name: "tokens.css", content: cssVariables(input) },
    { name: "tailwind.css", content: tailwindTheme(input) },
    { name: "tokens.json", content: colorJson(input) },
    {
      name: "README.md",
      content: `# MeArk Tokens

- tokens.css：CSS 变量，包含暗色与自动推导亮色。
- tailwind.css：Tailwind v4 @theme 映射。
- tokens.json：cssVars.dark / cssVars.light 数据。

直接导入 tokens.css，或把 tailwind.css 放进 Tailwind v4 入口。
`,
    },
  ]);
}

export function multiFileBundle(input: ExportInput): Blob {
  const iconFiles = ICON_LIBRARY.flatMap((icon) => [
    { name: `icons/${icon.slug}.svg`, content: iconSvg(icon, { size: 24 }) },
    { name: `icons/${icon.slug}.tsx`, content: iconReact(icon) },
  ]);
  const iconIndex = ICON_LIBRARY
    .map((icon) => `export { ${toReactName(icon.slug)} } from "./${icon.slug}";`)
    .join("\n");
  return createZip([
    { name: "tokens.css", content: cssVariables(input) },
    { name: "tailwind.css", content: tailwindTheme(input) },
    { name: "tokens.json", content: colorJson(input) },
    ...iconFiles,
    { name: "icons/index.ts", content: `${iconIndex}\n` },
    {
      name: "README.md",
      content: `# MeArk Design Kit

- tokens.css / tailwind.css / tokens.json：当前预设的颜色与导出格式。
- icons/：SVG 与 React 组件，均为 24×24、线性、1.5 描边、currentColor。
- icons/index.ts：组件统一出口。

React 组件使用 TypeScript 严格模式，props 继承 SVGProps<SVGSVGElement>。
`,
    },
  ]);
}

export function designSystemStarter(input: ExportInput): Blob {
  return createZip([
    { name: "package.json", content: starterPackageJson() },
    { name: "index.html", content: starterIndexHtml() },
    { name: "vite.config.ts", content: starterViteConfig() },
    { name: "tsconfig.json", content: starterTsConfig() },
    { name: "src/main.tsx", content: starterMain() },
    { name: "src/App.tsx", content: starterApp() },
    { name: "src/tokens.ts", content: starterTokens(input) },
    { name: "src/icons.tsx", content: starterIcons() },
    { name: "src/styles.css", content: starterStyles(input) },
    {
      name: "README.md",
      content: `# MeArk Design Starter

一个最小可运行的 React 19 + Vite + TypeScript 站点，包含首页、Colors 目录、Icons 列表与详情、Tokens 页、Components / Motion 占位和主题切换。

\`\`\`bash
yarn install
yarn dev
yarn build
\`\`\`

不包含 Colors 工作台编辑逻辑、预设管理、搜索和 ZIP 导出，这些属于 MeArk Design 站本体。
`,
    },
  ]);
}

function starterPackageJson(): string {
  return JSON.stringify(
    {
      name: "meark-design-starter",
      private: true,
      version: "0.1.0",
      type: "module",
      packageManager: "yarn@1.22.22",
      scripts: {
        dev: "vite",
        build: "tsc -b && vite build",
        preview: "vite preview",
      },
      dependencies: {
        react: "^19.3.1",
        "react-dom": "^19.3.1",
      },
      devDependencies: {
        "@types/react": "^19.2.2",
        "@types/react-dom": "^19.2.1",
        "@vitejs/plugin-react": "^5.1.1",
        typescript: "^5.9.3",
        vite: "^8.3.8",
      },
    },
    null,
    2,
  );
}

function starterIndexHtml(): string {
  return `<!doctype html>
<html lang="zh-CN">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>MeArk Design Starter</title>
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/src/main.tsx"></script>
  </body>
</html>
`;
}

function starterViteConfig(): string {
  return `import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
});
`;
}

function starterTsConfig(): string {
  return JSON.stringify(
    {
      compilerOptions: {
        target: "ES2022",
        useDefineForClassFields: true,
        lib: ["ES2022", "DOM", "DOM.Iterable"],
        module: "ESNext",
        skipLibCheck: true,
        moduleResolution: "Bundler",
        allowImportingTsExtensions: true,
        resolveJsonModule: true,
        isolatedModules: true,
        noEmit: true,
        jsx: "react-jsx",
        strict: true,
        noUnusedLocals: true,
        noUnusedParameters: true,
        noFallthroughCasesInSwitch: true,
        noUncheckedIndexedAccess: true,
      },
      include: ["src"],
    },
    null,
    2,
  );
}

function starterMain(): string {
  return `import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App";
import "./styles.css";

const container = document.getElementById("root");
if (!container) throw new Error("Missing #root");

createRoot(container).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
`;
}

function starterTokens(input: ExportInput): string {
  const tokenList = TOKEN_DEFINITIONS.map((token) => ({
    name: token.name,
    label: token.label,
    group: token.group,
    subgroup: token.subgroup,
    description: token.description,
    dark: input.tokens[token.name] ?? token.dark,
    light: input.light[token.name] ?? token.dark,
  }));
  const customList = input.custom.map((token) => ({
    name: token.name,
    label: token.label,
    group: token.group,
    subgroup: "custom",
    description: token.description,
    dark: input.tokens[token.name] ?? token.dark,
    light: input.light[token.name] ?? token.dark,
  }));
  return `export interface StarterToken {
  name: string;
  label: string;
  group: string;
  subgroup: string;
  description: string;
  dark: string;
  light: string;
}

export const tokenList: StarterToken[] = ${JSON.stringify([...tokenList, ...customList], null, 2)};

export const darkTokens: Record<string, string> = Object.fromEntries(
  tokenList.map((token) => [token.name, token.dark]),
);

export const lightTokens: Record<string, string> = Object.fromEntries(
  tokenList.map((token) => [token.name, token.light]),
);

export const typographyTokens = ${JSON.stringify(TYPOGRAPHY_TOKENS, null, 2)};
`;
}

function starterIcons(): string {
  const data = JSON.stringify(ICON_LIBRARY, null, 2);
  return `import type { SVGProps } from "react";

export interface IconElementPath { tag: "path"; d: string; }
export interface IconElementCircle { tag: "circle"; cx: number; cy: number; r: number; }
export interface IconElementRect { tag: "rect"; x: number; y: number; width: number; height: number; rx?: number; }
export interface IconElementLine { tag: "line"; x1: number; y1: number; x2: number; y2: number; }
export type IconElement = IconElementPath | IconElementCircle | IconElementRect | IconElementLine;

export interface IconDefinition {
  slug: string;
  title: string;
  category: string;
  tags: string[];
  description: string;
  elements: IconElement[];
}

export const iconList: IconDefinition[] = ${data};

interface IconProps extends SVGProps<SVGSVGElement> {
  name: string;
  size?: number;
}

export function Icon({ name, size = 24, ...props }: IconProps) {
  const icon = iconList.find((entry) => entry.slug === name);
  if (!icon) return null;
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.5}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...props}
    >
      {icon.elements.map((element, index) => {
        if (element.tag === "path") return <path key={index} d={element.d} />;
        if (element.tag === "circle") return <circle key={index} cx={element.cx} cy={element.cy} r={element.r} />;
        if (element.tag === "rect") return <rect key={index} x={element.x} y={element.y} width={element.width} height={element.height} rx={element.rx} />;
        return <line key={index} x1={element.x1} y1={element.y1} x2={element.x2} y2={element.y2} />;
      })}
    </svg>
  );
}
`;
}

function starterApp(): string {
  return `import { useEffect, useState } from "react";
import { Icon, iconList } from "./icons";
import { tokenList, typographyTokens } from "./tokens";

type ThemeMode = "system" | "light" | "dark";
type Route = "home" | "colors" | "icons" | "tokens" | "components" | "motion";

const navItems: Array<{ route: Route; label: string; icon: string }> = [
  { route: "home", label: "总览", icon: "home" },
  { route: "colors", label: "Colors", icon: "palette" },
  { route: "icons", label: "Icons", icon: "shapes" },
  { route: "tokens", label: "Tokens", icon: "type" },
  { route: "components", label: "Components", icon: "component" },
  { route: "motion", label: "Motion", icon: "motion" },
];

function readRoute(): Route {
  const value = window.location.hash.replace(/^#\\/?/, "");
  return value === "colors" || value === "icons" || value === "tokens" || value === "components" || value === "motion"
    ? value
    : "home";
}

function readTheme(): ThemeMode {
  const value = window.localStorage.getItem("meark-starter-theme");
  return value === "light" || value === "dark" ? value : "system";
}

export default function App() {
  const [route, setRoute] = useState<Route>(readRoute);
  const [theme, setTheme] = useState<ThemeMode>(readTheme);
  const [selectedIcon, setSelectedIcon] = useState<string | null>(null);

  useEffect(() => {
    const onHashChange = () => setRoute(readRoute());
    window.addEventListener("hashchange", onHashChange);
    return () => window.removeEventListener("hashchange", onHashChange);
  }, []);

  useEffect(() => {
    if (theme === "system") {
      delete document.documentElement.dataset.theme;
    } else {
      document.documentElement.dataset.theme = theme;
    }
    window.localStorage.setItem("meark-starter-theme", theme);
  }, [theme]);

  const go = (next: Route) => {
    window.location.hash = next === "home" ? "#/" : \`#/\${next}\`;
    setRoute(next);
  };

  const icon = selectedIcon ? iconList.find((entry) => entry.slug === selectedIcon) : undefined;
  const semanticTokens = tokenList.filter((token) => token.group === "semantic");

  return (
    <div className="app">
      <header className="topbar">
        <button className="brand" type="button" onClick={() => go("home")}>MEARK DESIGN</button>
        <nav className="nav" aria-label="主导航">
          {navItems.map((item) => (
            <button
              key={item.route}
              type="button"
              className={route === item.route ? "nav-item is-active" : "nav-item"}
              onClick={() => go(item.route)}
            >
              <Icon name={item.icon} size={18} />
              <span>{item.label}</span>
            </button>
          ))}
        </nav>
        <div className="theme" role="group" aria-label="主题">
          {(["system", "light", "dark"] as const).map((mode) => (
            <button
              key={mode}
              type="button"
              className={theme === mode ? "theme-button is-active" : "theme-button"}
              onClick={() => setTheme(mode)}
            >
              {mode === "system" ? "自动" : mode === "light" ? "亮" : "暗"}
            </button>
          ))}
        </div>
      </header>

      <main className="main">
        {route === "home" && (
          <section>
            <p className="kicker">MEARK DESIGN SYSTEM</p>
            <h1>把设计语言，收进一个站。</h1>
            <p className="lead">这是从 MeArk Design 导出的最小 starter。四个库共用一套 token、图标和主题切换。</p>
            <div className="hero-grid">
              {navItems.slice(1).map((item) => (
                <button key={item.route} type="button" className="hero-link" onClick={() => go(item.route)}>
                  <Icon name={item.icon} size={24} />
                  <span>{item.label}</span>
                  <small>{item.route === "components" || item.route === "motion" ? "即将上线" : "查看"}</small>
                </button>
              ))}
            </div>
          </section>
        )}

        {route === "colors" && (
          <section>
            <p className="kicker">LIBRARY / COLORS</p>
            <h1>Colors</h1>
            <p className="lead">语义色与自动推导亮色。工作台编辑逻辑不在 starter 内。</p>
            <div className="swatch-grid">
              {semanticTokens.map((token) => (
                <article className="swatch" key={token.name}>
                  <div className="swatch-pair">
                    <span style={{ background: token.dark }} />
                    <span style={{ background: token.light }} />
                  </div>
                  <h2>{token.label}</h2>
                  <code>{token.name}</code>
                  <p>{token.description}</p>
                </article>
              ))}
            </div>
          </section>
        )}

        {route === "icons" && (
          <section>
            <p className="kicker">LIBRARY / ICONS</p>
            <h1>Icons</h1>
            <p className="lead">全部为 24×24 线性图标，1.5 描边，currentColor。</p>
            <div className="icon-grid">
              {iconList.map((entry) => (
                <button key={entry.slug} type="button" className="icon-card" onClick={() => setSelectedIcon(entry.slug)}>
                  <Icon name={entry.slug} size={28} />
                  <span>{entry.title}</span>
                </button>
              ))}
            </div>
            {icon && (
              <aside className="detail">
                <div className="detail-head">
                  <Icon name={icon.slug} size={48} />
                  <button type="button" className="text-button" onClick={() => setSelectedIcon(null)}>关闭</button>
                </div>
                <h2>{icon.title}</h2>
                <code>{icon.slug}</code>
                <p>{icon.description}</p>
                <pre>{icon.elements.map((element) => element.tag).join(" · ")}</pre>
              </aside>
            )}
          </section>
        )}

        {route === "tokens" && (
          <section>
            <p className="kicker">FOUNDATION / TOKENS</p>
            <h1>Tokens</h1>
            <p className="lead">starter 直接携带当前预设的颜色与字号。</p>
            <div className="token-list">
              {typographyTokens.map((token) => (
                <div className="token-row" key={token.name}>
                  <span style={{ fontSize: token.value }}>Aa</span>
                  <code>{token.name}</code>
                  <small>{token.value}</small>
                  <p>{token.usage}</p>
                </div>
              ))}
            </div>
          </section>
        )}

        {(route === "components" || route === "motion") && (
          <section>
            <p className="kicker">LIBRARY / {route.toUpperCase()}</p>
            <h1>{route === "components" ? "Components" : "Motion"}</h1>
            <p className="lead">这个库正在整理中。Colors 与 Icons 已可用。</p>
          </section>
        )}
      </main>
    </div>
  );
}
`;
}

function starterStyles(input: ExportInput): string {
  return `${cssVariables(input)}
:root {
${structuralVariables()}
  --font-xs: 0.75rem;
  --font-sm: 0.8125rem;
  --font-base: 0.875rem;
  --font-lg: 1rem;
  --font-xl: 1.5rem;
  --font-2xl: 2.25rem;
  --font-3xl: 4rem;
  font-family: ui-sans-serif, system-ui, -apple-system, "Segoe UI", sans-serif;
  line-height: 1.6;
}

* { box-sizing: border-box; }
body { margin: 0; background: var(--mk-bg); color: var(--mk-text); }
button, input { font: inherit; }
.app { min-height: 100dvh; }
.topbar {
  position: sticky;
  top: 0;
  z-index: 10;
  display: flex;
  align-items: center;
  gap: var(--mk-space-4);
  padding: var(--mk-space-3) var(--mk-space-6);
  border-bottom: 1px solid var(--mk-line);
  background: var(--mk-bg);
}
.brand { border: 0; background: transparent; color: var(--mk-text); font-weight: 700; letter-spacing: 0.08em; cursor: pointer; }
.nav { display: flex; flex-wrap: wrap; gap: var(--mk-space-1); }
.nav-item, .theme-button, .hero-link, .icon-card, .text-button {
  border: 1px solid transparent;
  background: transparent;
  color: var(--mk-text-2);
  border-radius: var(--mk-radius-sm);
  cursor: pointer;
}
.nav-item { display: inline-flex; align-items: center; gap: var(--mk-space-2); padding: var(--mk-space-2) var(--mk-space-3); font-size: var(--font-sm); }
.nav-item.is-active, .nav-item:hover { background: var(--mk-surface-2); color: var(--mk-text); }
.theme { display: flex; gap: var(--mk-space-1); margin-left: auto; }
.theme-button { padding: var(--mk-space-1) var(--mk-space-2); font-size: var(--font-xs); }
.theme-button.is-active { border-color: var(--mk-line-strong); color: var(--mk-text); }
.main { width: min(72rem, calc(100% - 2rem)); margin: 0 auto; padding: var(--mk-space-12) 0; }
.kicker { margin: 0 0 var(--mk-space-4); color: var(--mk-text-3); font-size: var(--font-xs); letter-spacing: 0.12em; }
h1 { margin: 0; font-size: clamp(var(--font-2xl), 7vw, var(--font-3xl)); line-height: 1.02; letter-spacing: -0.05em; }
h2 { margin: 0; font-size: var(--font-lg); }
.lead { max-width: 62ch; color: var(--mk-text-2); font-size: var(--font-lg); }
.hero-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(12rem, 1fr)); gap: 1px; margin-top: var(--mk-space-10); border: 1px solid var(--mk-line); background: var(--mk-line); }
.hero-link { display: grid; gap: var(--mk-space-3); padding: var(--mk-space-5); background: var(--mk-surface); text-align: left; }
.hero-link:hover { background: var(--mk-surface-2); }
.hero-link small { color: var(--mk-text-3); }
.swatch-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(15rem, 1fr)); gap: 1px; margin-top: var(--mk-space-8); border: 1px solid var(--mk-line); background: var(--mk-line); }
.swatch { padding: var(--mk-space-4); background: var(--mk-surface); }
.swatch-pair { display: grid; grid-template-columns: 1fr 1fr; height: 4rem; border: 1px solid var(--mk-line); }
.swatch h2 { margin-top: var(--mk-space-3); }
.swatch code, .detail code { color: var(--mk-text-3); font-size: var(--font-xs); }
.swatch p { color: var(--mk-text-2); font-size: var(--font-sm); }
.icon-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(8rem, 1fr)); gap: 1px; margin-top: var(--mk-space-8); border: 1px solid var(--mk-line); background: var(--mk-line); }
.icon-card { display: grid; justify-items: center; gap: var(--mk-space-2); padding: var(--mk-space-5); background: var(--mk-surface); color: var(--mk-text); }
.icon-card:hover { background: var(--mk-surface-2); }
.detail { margin-top: var(--mk-space-6); padding: var(--mk-space-5); border: 1px solid var(--mk-line-strong); background: var(--mk-surface); }
.detail-head { display: flex; justify-content: space-between; align-items: start; }
.text-button { color: var(--mk-accent); font-size: var(--font-sm); }
.detail pre { overflow: auto; padding: var(--mk-space-4); background: var(--mk-bg-sunken); color: var(--mk-text-2); }
.token-list { margin-top: var(--mk-space-8); border-top: 1px solid var(--mk-line); }
.token-row { display: grid; grid-template-columns: 4rem 12rem 5rem 1fr; align-items: baseline; gap: var(--mk-space-4); padding: var(--mk-space-4) 0; border-bottom: 1px solid var(--mk-line); }
.token-row small, .token-row p { color: var(--mk-text-2); }
@media (max-width: 48rem) {
  .topbar { flex-wrap: wrap; padding: var(--mk-space-3); }
  .nav { order: 3; width: 100%; overflow-x: auto; flex-wrap: nowrap; }
  .theme { margin-left: 0; }
  .token-row { grid-template-columns: 3rem 1fr; }
  .token-row p { grid-column: 1 / -1; }
}
`;
}
