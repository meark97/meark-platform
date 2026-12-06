import rawTokens from "../../../content/tokens.json";
import type {
  PresetDraft,
  SpacingToken,
  TokenDefinition,
  TokenGroup,
  TokenRole,
  TypographyToken,
} from "../types";

interface RawSemanticToken {
  value: string;
  label: string;
  subgroup: string;
  role: TokenRole;
  description: string;
  fixedLight?: boolean;
}

interface RawScaleFamily {
  label: string;
  description: string;
  steps: Record<string, string>;
}

interface RawAlphaToken {
  value: string;
  label: string;
  subgroup: string;
  description: string;
}

interface RawTokens {
  version: number;
  semantic: Record<string, RawSemanticToken>;
  scales: Record<string, RawScaleFamily>;
  alpha: Record<string, RawAlphaToken>;
}

const source = rawTokens as unknown as RawTokens;

export const SUBGROUP_LABELS: Record<string, string> = {
  brand: "品牌",
  surface: "表面",
  text: "文字",
  inverse: "反色",
  status: "状态",
  line: "描边",
  alpha: "透明层",
  neutral: "Neutral",
  blue: "Blue",
  green: "Green",
  amber: "Amber",
  red: "Red",
};

function semanticToken(key: string, token: RawSemanticToken): TokenDefinition {
  return {
    name: `--mk-${key}`,
    key,
    label: token.label,
    group: "semantic",
    subgroup: token.subgroup,
    role: token.role,
    description: token.description,
    dark: token.value,
    fixedLight: token.fixedLight === true,
  };
}

function scales(): TokenDefinition[] {
  return Object.entries(source.scales).flatMap(([family, definition]) =>
    Object.entries(definition.steps).map(([step, value]) => ({
      name: `--mk-${family}-${step}`,
      key: `${family}-${step}`,
      label: `${definition.label} ${step}`,
      group: "scale" as const,
      subgroup: family,
      role: "other" as const,
      description: definition.description,
      dark: value,
      fixedLight: true,
      scaleFamily: family,
      scaleStep: step,
    })),
  );
}

function alphaTokens(): TokenDefinition[] {
  return Object.entries(source.alpha).map(([key, token]) => ({
    name: `--mk-${key}`,
    key,
    label: token.label,
    group: "alpha" as const,
    subgroup: token.subgroup,
    role: "other" as const,
    description: token.description,
    dark: token.value,
    fixedLight: true,
  }));
}

export const TOKEN_DEFINITIONS: TokenDefinition[] = [
  ...Object.entries(source.semantic).map(([key, token]) => semanticToken(key, token)),
  ...scales(),
  ...alphaTokens(),
];

export const TOKEN_MAP: Record<string, TokenDefinition> = Object.fromEntries(
  TOKEN_DEFINITIONS.map((token) => [token.name, token]),
);

export const BASE_TOKENS: Record<string, string> = Object.fromEntries(
  TOKEN_DEFINITIONS.map((token) => [token.name, token.dark]),
);

export const TOKEN_COUNTS = {
  semantic: TOKEN_DEFINITIONS.filter((token) => token.group === "semantic").length,
  scale: TOKEN_DEFINITIONS.filter((token) => token.group === "scale").length,
  alpha: TOKEN_DEFINITIONS.filter((token) => token.group === "alpha").length,
  total: TOKEN_DEFINITIONS.length,
} as const;

export function baseDraft(): PresetDraft {
  return { tokens: { ...BASE_TOKENS }, custom: [] };
}

export function tokensByGroup(group: TokenGroup): TokenDefinition[] {
  return TOKEN_DEFINITIONS.filter((token) => token.group === group);
}

export function subgroupTokens(group: TokenGroup, subgroup: string): TokenDefinition[] {
  return TOKEN_DEFINITIONS.filter((token) => token.group === group && token.subgroup === subgroup);
}

export const SEMANTIC_SUBGROUPS = Object.keys(source.semantic).reduce<string[]>((list, key) => {
  const token = source.semantic[key];
  if (token && !list.includes(token.subgroup)) list.push(token.subgroup);
  return list;
}, []);

export const SCALE_FAMILIES = Object.entries(source.scales).map(([family, definition]) => ({
  family,
  label: definition.label,
  description: definition.description,
  steps: Object.entries(definition.steps).map(([step, value]) => ({ step, value })),
}));

export const TYPOGRAPHY_TOKENS: TypographyToken[] = [
  { name: "--bl-text-7xl", value: "5.5rem", usage: "首页主标题，只在首屏使用。" },
  { name: "--bl-text-6xl", value: "4rem", usage: "章节级大标题与目录页标题。" },
  { name: "--bl-text-5xl", value: "3rem", usage: "页面主标题。" },
  { name: "--bl-text-4xl", value: "2.25rem", usage: "抽屉标题和重要区块标题。" },
  { name: "--bl-text-3xl", value: "1.75rem", usage: "工作台面板标题。" },
  { name: "--bl-text-2xl", value: "1.375rem", usage: "卡片标题、预设名称。" },
  { name: "--bl-text-xl", value: "1.125rem", usage: "小节标题与强调正文。" },
  { name: "--bl-text-lg", value: "1rem", usage: "导语、抽屉正文。" },
  { name: "--bl-text-md", value: "0.9375rem", usage: "按钮、导航和表单控件。" },
  { name: "--bl-text-base", value: "0.875rem", usage: "默认正文、表格与说明。" },
  { name: "--bl-text-sm", value: "0.8125rem", usage: "meta、标签和辅助说明。" },
  { name: "--bl-text-xs", value: "0.75rem", usage: "代码标签与最小号注释。" },
];

export const SPACING_TOKENS: SpacingToken[] = [
  { name: "--mk-space-1", value: "0.25rem", usage: "图标与文字之间的最小间隙。" },
  { name: "--mk-space-2", value: "0.5rem", usage: "标签、按钮内部的紧凑间距。" },
  { name: "--mk-space-3", value: "0.75rem", usage: "表单控件与列表项的默认间距。" },
  { name: "--mk-space-4", value: "1rem", usage: "面板内边距与常规分组。" },
  { name: "--mk-space-5", value: "1.25rem", usage: "卡片内边距与工具栏间距。" },
  { name: "--mk-space-6", value: "1.5rem", usage: "区块内边距与两栏间距。" },
  { name: "--mk-space-8", value: "2rem", usage: "章节之间的间距。" },
  { name: "--mk-space-10", value: "2.5rem", usage: "页面区块的大间距。" },
  { name: "--mk-space-12", value: "3rem", usage: "首屏与页面级留白。" },
];
