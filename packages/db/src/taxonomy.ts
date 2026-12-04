/** 内置分类：迁移时写进 post_categories，也作为后台分类列表加载失败时的兜底。 */
export interface PostCategory {
  key: string;
  label: string;
}

export const POST_CATEGORIES: readonly PostCategory[] = [
  { key: "frontend", label: "前端工程" },
  { key: "ai-tools", label: "AI 工具" },
  { key: "general", label: "通用方法" },
];

/** 英文 key 与中文 label 都接受；未知值返回 null，交给调用方规范化并提示 */
export function knownPostCategoryKey(input: string): string | null {
  const trimmed = input.trim();
  const lower = trimmed.toLowerCase();
  const hit = POST_CATEGORIES.find((item) => item.key === lower || item.label === trimmed);
  return hit?.key ?? null;
}
