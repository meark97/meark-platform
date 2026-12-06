import { BASE_TOKENS, TOKEN_MAP } from "../data/tokens";
import { buildLightValues } from "./theme";
import { parseColor } from "./color";
import type {
  ColorPreset,
  CustomToken,
  PresetDraft,
  StoredPresetState,
  TokenGroup,
} from "../types";

export const PRESET_STORAGE_KEY = "meark-design-colors-v1";
export const STORAGE_VERSION = 1;

const CUSTOM_TOKEN_PATTERN = /^--mk-custom-(semantic|scale|alpha)-[a-z0-9]+(?:-[a-z0-9]+)*$/;

function createId(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  return `preset-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

export function cloneDraft(draft: PresetDraft): PresetDraft {
  return {
    tokens: { ...draft.tokens },
    custom: draft.custom.map((token) => ({ ...token })),
  };
}

export function clonePreset(preset: ColorPreset): ColorPreset {
  return { ...cloneDraft(preset), id: preset.id, name: preset.name, builtIn: preset.builtIn, updatedAt: preset.updatedAt };
}

export function makeDefaultPreset(): ColorPreset {
  return {
    id: "default",
    name: "MeArk Dark",
    builtIn: true,
    updatedAt: new Date().toISOString(),
    tokens: { ...BASE_TOKENS },
    custom: [],
  };
}

export function makePreset(name: string, draft: PresetDraft, builtIn = false): ColorPreset {
  return {
    id: createId(),
    name: name.trim() || "未命名预设",
    builtIn,
    updatedAt: new Date().toISOString(),
    tokens: { ...draft.tokens },
    custom: draft.custom.map((token) => ({ ...token })),
  };
}

export function duplicatePreset(preset: ColorPreset): ColorPreset {
  return makePreset(`${preset.name} 副本`, cloneDraft(preset));
}

export function resetPreset(preset: ColorPreset): ColorPreset {
  return {
    ...clonePreset(preset),
    updatedAt: new Date().toISOString(),
    tokens: { ...BASE_TOKENS },
    custom: [],
  };
}

export function isDirty(draft: PresetDraft, preset: ColorPreset): boolean {
  return JSON.stringify(draft.tokens) !== JSON.stringify(preset.tokens) ||
    JSON.stringify(draft.custom) !== JSON.stringify(preset.custom);
}

export function loadPresetState(): StoredPresetState {
  if (typeof window === "undefined") {
    return { version: STORAGE_VERSION, activeId: "default", presets: [makeDefaultPreset()] };
  }
  try {
    const raw = window.localStorage.getItem(PRESET_STORAGE_KEY);
    if (!raw) {
      return { version: STORAGE_VERSION, activeId: "default", presets: [makeDefaultPreset()] };
    }
    const parsed: unknown = JSON.parse(raw);
    if (!isStoredState(parsed)) {
      return { version: STORAGE_VERSION, activeId: "default", presets: [makeDefaultPreset()] };
    }
    const presets = parsed.presets.filter(isColorPreset);
    if (presets.length === 0) {
      return { version: STORAGE_VERSION, activeId: "default", presets: [makeDefaultPreset()] };
    }
    const activeId = presets.some((preset) => preset.id === parsed.activeId)
      ? parsed.activeId
      : (presets[0]?.id ?? "default");
    return { version: STORAGE_VERSION, activeId, presets };
  } catch {
    return { version: STORAGE_VERSION, activeId: "default", presets: [makeDefaultPreset()] };
  }
}

export function savePresetState(state: StoredPresetState): void {
  try {
    window.localStorage.setItem(PRESET_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Storage can be unavailable in private modes; the editor remains usable in memory.
  }
}

function isStoredState(value: unknown): value is StoredPresetState {
  if (!value || typeof value !== "object") return false;
  const record = value as Record<string, unknown>;
  return record.version === STORAGE_VERSION &&
    typeof record.activeId === "string" &&
    Array.isArray(record.presets);
}

function isColorPreset(value: unknown): value is ColorPreset {
  if (!value || typeof value !== "object") return false;
  const record = value as Record<string, unknown>;
  if (!Array.isArray(record.custom) || !record.custom.every(isCustomToken)) return false;
  if (!record.custom.every((token) => CUSTOM_TOKEN_PATTERN.test(token.name))) return false;
  return typeof record.id === "string" &&
    typeof record.name === "string" &&
    typeof record.builtIn === "boolean" &&
    typeof record.updatedAt === "string" &&
    isTokenRecord(record.tokens) &&
    isCompleteTokenRecord(record.tokens, record.custom);
}

function isCompleteTokenRecord(value: Record<string, string>, custom: CustomToken[]): boolean {
  const names = new Set(Object.keys(value));
  const customNames = new Set(custom.map((token) => token.name));
  const hasAllBuiltIns = Object.keys(BASE_TOKENS).every((name) => names.has(name));
  const onlyKnown = [...names].every((name) => Boolean(TOKEN_MAP[name]) || customNames.has(name));
  const customComplete = custom.every((token) => names.has(token.name));
  return hasAllBuiltIns && onlyKnown && customComplete;
}

function isTokenRecord(value: unknown): value is Record<string, string> {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  return Object.entries(value).every(([key, entry]) =>
    key.startsWith("--mk-") && typeof entry === "string" && parseColor(entry) !== null,
  );
}

function isCustomToken(value: unknown): value is CustomToken {
  if (!value || typeof value !== "object") return false;
  const record = value as Record<string, unknown>;
  return typeof record.name === "string" &&
    (record.group === "semantic" || record.group === "scale" || record.group === "alpha") &&
    typeof record.dark === "string" &&
    typeof record.label === "string" &&
    typeof record.description === "string" &&
    parseColor(record.dark as string) !== null;
}

export function validateCustomTokenName(
  name: string,
  existing: CustomToken[],
): string | null {
  if (!CUSTOM_TOKEN_PATTERN.test(name)) {
    return "名称必须是 --mk-custom-(semantic|scale|alpha)-kebab-name。";
  }
  if (TOKEN_MAP[name]) return "不能覆盖内置 token。";
  if (existing.some((token) => token.name === name)) return "自定义 token 名称必须唯一。";
  return null;
}

export function createCustomToken(
  name: string,
  group: TokenGroup,
  dark: string,
  label: string,
  description: string,
): CustomToken {
  return { name, group, dark, label: label.trim() || name, description: description.trim() || "自定义 token。" };
}

export function exportPresetJson(preset: ColorPreset): string {
  return JSON.stringify(
    {
      name: preset.name,
      version: 1,
      tokens: preset.tokens,
      custom: preset.custom,
    },
    null,
    2,
  );
}

export interface ImportedPreset {
  name: string;
  draft: PresetDraft;
}

export function parseImportedPreset(source: string): ImportedPreset | string {
  let value: unknown;
  try {
    value = JSON.parse(source);
  } catch {
    return "JSON 解析失败，请检查文件内容。";
  }
  if (!value || typeof value !== "object") return "JSON 顶层必须是对象。";
  const record = value as Record<string, unknown>;
  const name = typeof record.name === "string" && record.name.trim() ? record.name.trim() : "导入的预设";
  if (name.length > 40) return "预设名称过长，最多 40 个字符。";
  const tokensSource = record.tokens ?? (typeof record.cssVars === "object" && record.cssVars
    ? (record.cssVars as Record<string, unknown>).dark
    : undefined);
  if (!isTokenRecord(tokensSource)) return "缺少 tokens 或 cssVars.dark，或 token 值不是合法颜色。";
  const customSource = Array.isArray(record.custom) ? record.custom : [];
  const custom: CustomToken[] = [];
  for (const entry of customSource) {
    if (!isCustomToken(entry)) return "custom 中存在非法条目。";
    if (!CUSTOM_TOKEN_PATTERN.test(entry.name)) {
      return `自定义 token 名称必须是 --mk-custom-(semantic|scale|alpha)-kebab-name：${entry.name}`;
    }
    if (TOKEN_MAP[entry.name]) return `自定义 token 不能覆盖内置 token：${entry.name}`;
    if (custom.some((token) => token.name === entry.name)) return `自定义 token 重复：${entry.name}`;
    custom.push({ ...entry });
  }
  if (!Object.keys(BASE_TOKENS).every((tokenName) => tokenName in tokensSource)) {
    return "tokens 缺少内置 token，无法导入。";
  }
  const customNames = new Set(custom.map((token) => token.name));
  const unknown = Object.keys(tokensSource).find((tokenName) => !TOKEN_MAP[tokenName] && !customNames.has(tokenName));
  if (unknown) return `tokens 中存在未声明的 token：${unknown}`;
  const missingCustom = custom.find((token) => !(token.name in tokensSource));
  if (missingCustom) return `tokens 缺少自定义 token：${missingCustom.name}`;
  return { name, draft: { tokens: { ...tokensSource }, custom } };
}

export function buildPresetExportJson(tokens: Record<string, string>, custom: CustomToken[]): string {
  return JSON.stringify(
    {
      name: "MeArk Colors",
      version: 1,
      cssVars: {
        dark: tokens,
        light: buildLightValues(tokens, custom.map((token) => token.name)),
      },
      custom,
    },
    null,
    2,
  );
}
