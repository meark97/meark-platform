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

export function findSite(key: string): SiteDefinition | null {
  return SITES.find((site) => site.key === key) ?? null;
}
