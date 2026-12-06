import {
  clamp,
  contrastRatio,
  formatColor,
  mirrorLightness,
  oklchToRgba,
  parseColor,
  rgbaToOklch,
} from "./color";
import { TOKEN_DEFINITIONS, TOKEN_MAP } from "../data/tokens";
import type { ContrastPair, TokenDefinition } from "../types";

const FOREGROUND_KEYS = [
  "--mk-text",
  "--mk-text-2",
  "--mk-text-3",
  "--mk-accent",
  "--mk-success",
  "--mk-warning",
  "--mk-danger",
] as const;

const BACKGROUND_KEYS = [
  "--mk-bg",
  "--mk-bg-sunken",
  "--mk-surface",
  "--mk-surface-2",
  "--mk-surface-3",
] as const;

const INVERSE_FOREGROUND_KEYS = ["--mk-inverse-ink", "--mk-inverse-muted"] as const;
const INVERSE_BACKGROUND_KEY = "--mk-inverse-bg";

export const CONTRAST_PAIR_KEYS: Array<{ foreground: string; background: string }> = [
  ...FOREGROUND_KEYS.flatMap((foreground) =>
    BACKGROUND_KEYS.map((background) => ({ foreground, background })),
  ),
  ...INVERSE_FOREGROUND_KEYS.map((foreground) => ({
    foreground,
    background: INVERSE_BACKGROUND_KEY,
  })),
];

function valueFor(tokens: Record<string, string>, name: string): string | undefined {
  return tokens[name];
}

function parseValue(tokens: Record<string, string>, name: string): ReturnType<typeof parseColor> {
  const value = valueFor(tokens, name);
  return value ? parseColor(value) : null;
}

function initialLightValue(token: TokenDefinition, darkValue: string): string {
  if (token.fixedLight) return darkValue;
  const parsed = parseColor(darkValue);
  if (!parsed) return darkValue;
  return formatColor(mirrorLightness(parsed));
}

function adjustedColor(darkValue: string, lightness: number): string {
  const parsed = parseColor(darkValue);
  if (!parsed) return darkValue;
  const oklch = rgbaToOklch(parsed);
  return formatColor(oklchToRgba({ ...oklch, l: clamp(lightness, 0, 1) }));
}

function minContrastFor(name: string, values: Record<string, string>): number {
  let minimum = Number.POSITIVE_INFINITY;
  for (const pair of CONTRAST_PAIR_KEYS) {
    if (pair.foreground !== name && pair.background !== name) continue;
    const fg = parseValue(values, pair.foreground);
    const bg = parseValue(values, pair.background);
    if (!fg || !bg) continue;
    minimum = Math.min(minimum, contrastRatio(fg, bg));
  }
  return Number.isFinite(minimum) ? minimum : Number.POSITIVE_INFINITY;
}

function contrastThreshold(): number {
  return 4.5;
}

function nudgeForContrast(
  name: string,
  darkValue: string,
  lightValues: Record<string, string>,
): string {
  const initial = lightValues[name];
  if (!initial) return initial ?? darkValue;
  const current = parseColor(initial);
  if (!current) return initial;
  const currentOklch = rgbaToOklch(current);
  const initialLightness = currentOklch.l;
  const candidates: number[] = [];
  for (let step = 8; step <= 97; step += 1) {
    candidates.push(step / 100);
  }
  candidates.sort((a, b) => Math.abs(a - initialLightness) - Math.abs(b - initialLightness));

  let bestLightness = initialLightness;
  let bestContrast = minContrastFor(name, lightValues);

  for (const lightness of candidates) {
    const candidateValue = adjustedColor(darkValue, lightness);
    const previous = lightValues[name];
    if (previous === undefined) continue;
    lightValues[name] = candidateValue;
    const contrast = minContrastFor(name, lightValues);
    lightValues[name] = previous;
    if (contrast > bestContrast) {
      bestContrast = contrast;
      bestLightness = lightness;
    }
    if (contrast >= contrastThreshold()) {
      return candidateValue;
    }
  }

  return adjustedColor(darkValue, bestLightness);
}

export function buildLightValues(
  darkTokens: Record<string, string>,
  customNames: string[] = [],
): Record<string, string> {
  const light: Record<string, string> = {};

  for (const token of TOKEN_DEFINITIONS) {
    const darkValue = darkTokens[token.name] ?? token.dark;
    light[token.name] = initialLightValue(token, darkValue);
  }

  for (const name of customNames) {
    const darkValue = darkTokens[name];
    if (!darkValue) continue;
    const customGroup = name.match(/^--mk-custom-(semantic|scale|alpha)-/)?.[1];
    light[name] = customGroup === "semantic" || customGroup === undefined
      ? deriveCustomLight(darkValue)
      : darkValue;
  }

  const adjustable = new Set<string>([...FOREGROUND_KEYS, ...BACKGROUND_KEYS]);
  for (const name of adjustable) {
    const token = TOKEN_MAP[name];
    if (!token || token.fixedLight) continue;
    light[name] = nudgeForContrast(name, darkTokens[name] ?? token.dark, light);
  }

  for (let pass = 0; pass < 3; pass += 1) {
    for (const name of adjustable) {
      const token = TOKEN_MAP[name];
      if (!token || token.fixedLight) continue;
      const initial = light[name];
      if (!initial) continue;
      if (minContrastFor(name, light) >= contrastThreshold()) continue;
      light[name] = nudgeForContrast(name, darkTokens[name] ?? token.dark, light);
    }
  }

  return light;
}

function deriveCustomLight(darkValue: string): string {
  const parsed = parseColor(darkValue);
  if (!parsed) return darkValue;
  return formatColor(mirrorLightness(parsed));
}

export function buildContrastPairs(
  darkTokens: Record<string, string>,
  lightTokens: Record<string, string>,
): ContrastPair[] {
  return CONTRAST_PAIR_KEYS.flatMap((pair) => {
    const darkForeground = parseValue(darkTokens, pair.foreground);
    const darkBackground = parseValue(darkTokens, pair.background);
    const lightForeground = parseValue(lightTokens, pair.foreground);
    const lightBackground = parseValue(lightTokens, pair.background);
    const result: ContrastPair[] = [];
    if (darkForeground && darkBackground) {
      const ratio = contrastRatio(darkForeground, darkBackground);
      result.push({
        ...pair,
        mode: "dark",
        ratio,
        pass: ratio >= contrastThreshold(),
      });
    }
    if (lightForeground && lightBackground) {
      const ratio = contrastRatio(lightForeground, lightBackground);
      result.push({
        ...pair,
        mode: "light",
        ratio,
        pass: ratio >= contrastThreshold(),
      });
    }
    return result;
  });
}

export function allPairsPass(pairs: ContrastPair[]): boolean {
  return pairs.length > 0 && pairs.every((pair) => pair.pass);
}

export function tokenContrastPairs(name: string, pairs: ContrastPair[]): ContrastPair[] {
  return pairs.filter((pair) => pair.foreground === name || pair.background === name);
}

export function formatRatio(ratio: number): string {
  return `${ratio.toFixed(2)}:1`;
}

export function tokenLightValue(
  token: TokenDefinition,
  lightTokens: Record<string, string>,
): string {
  return lightTokens[token.name] ?? token.dark;
}
