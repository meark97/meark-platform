/**
 * 站点注册表：全仓唯一的 site key 来源。
 * 任何 Worker / 脚本里写 "web" | "wiki" | "blocks" 字面量都视为缺陷（见 G2 守卫）。
 */
export const SITES = [
  {
    key: "web",
    name: "MeArkInfo",
    label: "主站 · 人物面板",
    host: "meark.cn",
    accent: "#78a6ff",
    kind: "profile",
  },
  {
    key: "wiki",
    name: "meark-wiki",
    label: "知识库",
    host: "wiki.meark.cn",
    accent: "#59d99a",
    kind: "wiki",
  },
  {
    key: "blocks",
    name: "meark-blocks",
    label: "积木库",
    host: "blocks.meark.cn",
    accent: "#e8c069",
    kind: "blocks",
  },
] as const;

export type SiteDefinition = (typeof SITES)[number];
export type SiteKey = SiteDefinition["key"];

export const SITE_KEYS = SITES.map((site) => site.key) as SiteKey[];

/** 代码里需要显式引用站点键时用这里，别写字面量 */
export const SITE_KEY = {
  WEB: "web",
  WIKI: "wiki",
  BLOCKS: "blocks",
} as const satisfies Record<string, SiteKey>;

export function findSite(key: string): SiteDefinition | null {
  return SITES.find((site) => site.key === key) ?? null;
}

export function isSiteKey(value: string): value is SiteKey {
  return SITES.some((site) => site.key === value);
}

/** 取站点键并保证类型收窄；未知值抛错，避免把脏参数带到 SQL */
export function requireSiteKey(value: string): SiteKey {
  if (!isSiteKey(value)) throw new Error(`未知站点键: ${value}`);
  return value;
}
