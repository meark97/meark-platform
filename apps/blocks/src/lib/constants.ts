import type { Stack } from "../types";

/** 分面顺序沿用旧站，保证用户肌肉记忆不变 */
export const CATEGORY_ORDER = ["animation", "interaction", "layout", "component", "canvas", "visual", "feedback"];

export const CATEGORY_LABELS: Record<string, string> = {
  animation: "动画",
  interaction: "交互",
  layout: "布局",
  component: "组件",
  canvas: "Canvas",
  visual: "视觉",
  feedback: "反馈",
};

export const SCENE_ORDER = ["landing", "pricing", "portfolio", "dashboard", "form", "marketing", "mobile"];

export const SCENE_LABELS: Record<string, string> = {
  landing: "落地页",
  pricing: "价格页",
  portfolio: "作品集",
  dashboard: "后台",
  form: "表单页",
  marketing: "营销页",
  mobile: "移动端",
};

export const FEEL_LABELS: Record<string, string> = {
  tech: "科技感",
  premium: "高级",
  restrained: "克制",
  playful: "活泼",
  minimal: "极简",
  bold: "强烈",
  retro: "复古",
};

export const STACKS: Array<{ value: Stack; label: string; hint: string }> = [
  { value: "react", label: "React", hint: "函数组件 + TS + CSS Modules" },
  { value: "vue3", label: "Vue 3", hint: "script setup + scoped" },
  { value: "vanilla", label: "原生", hint: "单文件 HTML/CSS/JS" },
];

export const STYLING_LABELS: Record<string, string> = {
  css: "原生 CSS",
  modules: "CSS Modules",
  tailwind: "Tailwind",
};

export const DEPS_LABELS: Record<string, string> = {
  zero: "零依赖",
  allow: "允许依赖",
};

export const OUTPUT_LABELS: Record<string, string> = {
  single: "单文件",
  multi: "多文件组件",
};

export function labelOf(map: Record<string, string>, key: string): string {
  return map[key] ?? key;
}

/** 类别按固定顺序排，未知类别落到末尾，避免筛选条顺序抖动 */
export function orderBy(list: string[], order: string[]): string[] {
  const known = order.filter((item) => list.includes(item));
  const rest = list.filter((item) => !order.includes(item)).sort();
  return [...known, ...rest];
}
