export type Stack = "react" | "vue3" | "vanilla";

export interface BlockParam {
  key: string;
  label: string;
  default: string | number | boolean;
  type: string;
  unit?: string;
}

/** D1 里 meta_json 的结构；旧站建库脚本的产物，字段可能缺省 */
export interface BlockMeta {
  aka?: string[];
  category?: string;
  subcategory?: string;
  scenes?: string[];
  feel?: string[];
  params?: BlockParam[];
  a11y?: string;
  notFor?: string[];
  version?: number;
  updated?: string;
}

export interface Block {
  slug: string;
  name: string;
  summary: string;
  demoKey: string;
  tags: string[];
  meta: BlockMeta;
  prompt: string;
  updatedAt: string;
}

export function metaList(meta: BlockMeta, key: "aka" | "scenes" | "feel" | "notFor"): string[] {
  const value = meta[key];
  return Array.isArray(value) ? value : [];
}

export function metaParams(meta: BlockMeta): BlockParam[] {
  return Array.isArray(meta.params) ? meta.params : [];
}
