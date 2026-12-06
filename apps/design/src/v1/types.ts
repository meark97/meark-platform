export type TokenGroup = "semantic" | "scale" | "alpha";
export type TokenRole = "foreground" | "background" | "line" | "other";

export interface TokenDefinition {
  name: string;
  key: string;
  label: string;
  group: TokenGroup;
  subgroup: string;
  role: TokenRole;
  description: string;
  dark: string;
  fixedLight: boolean;
  scaleFamily?: string;
  scaleStep?: string;
}

export interface CustomToken {
  name: string;
  group: TokenGroup;
  dark: string;
  label: string;
  description: string;
}

export interface PresetDraft {
  tokens: Record<string, string>;
  custom: CustomToken[];
}

export interface ColorPreset extends PresetDraft {
  id: string;
  name: string;
  builtIn: boolean;
  updatedAt: string;
}

export interface StoredPresetState {
  version: 1;
  activeId: string;
  presets: ColorPreset[];
}

export interface ContrastPair {
  foreground: string;
  background: string;
  mode: "dark" | "light";
  ratio: number;
  pass: boolean;
}

export interface IconElementPath {
  tag: "path";
  d: string;
}

export interface IconElementCircle {
  tag: "circle";
  cx: number;
  cy: number;
  r: number;
}

export interface IconElementRect {
  tag: "rect";
  x: number;
  y: number;
  width: number;
  height: number;
  rx?: number;
}

export interface IconElementLine {
  tag: "line";
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}

export type IconElement =
  | IconElementPath
  | IconElementCircle
  | IconElementRect
  | IconElementLine;

export interface IconDefinition {
  slug: string;
  title: string;
  category: string;
  tags: string[];
  description: string;
  elements: IconElement[];
}

export interface IconFile {
  version: number;
  viewBox: string;
  strokeWidth: number;
  icons: IconDefinition[];
}

export interface ComponentState {
  name: string;
  label: string;
}

export interface ComponentApiRow {
  name: string;
  type: string;
  default: string;
  description: string;
}

export interface ComponentDefinition {
  slug: string;
  name: string;
  title: string;
  category: string;
  summary: string;
  description: string;
  status: "stable" | "beta" | "draft";
  since: string;
  tags: string[];
  usage: string[];
  avoid: string[];
  tokens: string[];
  states: ComponentState[];
  a11y: string[];
  keyboard: string[];
  api: ComponentApiRow[];
}

export interface ComponentFile {
  version: number;
  components: ComponentDefinition[];
}

export interface TypographyToken {
  name: string;
  value: string;
  usage: string;
}

export interface SpacingToken {
  name: string;
  value: string;
  usage: string;
}
