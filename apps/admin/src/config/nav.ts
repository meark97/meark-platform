import type { IconName } from "../components/icons";
import { FEATURES, type FeatureKey } from "./features";

export interface NavItem {
  to: string;
  label: string;
  icon: IconName;
  end?: boolean;
  feature?: FeatureKey;
}

export interface NavGroup {
  label: string;
  items: NavItem[];
}

export const NAV_GROUPS: NavGroup[] = [
  {
    label: "内容",
    items: [
      { to: "/", label: "概览", icon: "dashboard", end: true },
      { to: "/posts", label: "文章", icon: "posts" },
      { to: "/blocks", label: "积木", icon: "blocks" },
      { to: "/media", label: "媒体", icon: "media" },
    ],
  },
  {
    label: "站点",
    items: [
      { to: "/profile", label: "资料", icon: "profile" },
      { to: "/settings", label: "设置", icon: "settings" },
    ],
  },
  {
    label: "系统",
    items: [
      { to: "/audit", label: "审计", icon: "audit" },
      { to: "/files", label: "文件", icon: "files", feature: "fileManager" },
      { to: "/database", label: "数据库", icon: "database", feature: "databaseGui" },
      { to: "/deploy", label: "部署", icon: "deploy", feature: "deployHistory" },
      { to: "/ssl", label: "SSL", icon: "ssl", feature: "sslManager" },
      { to: "/cron", label: "定时任务", icon: "cron", feature: "cronJobs" },
      { to: "/backup", label: "备份", icon: "backup", feature: "backupRestore" },
      { to: "/monitor", label: "监控", icon: "monitor", feature: "monitoring" },
      { to: "/env", label: "环境变量", icon: "env", feature: "envVars" },
    ],
  },
];

export const NAV_ITEMS: NavItem[] = NAV_GROUPS.flatMap((group) =>
  group.items.filter((item) => !item.feature || FEATURES[item.feature]),
);

export function visibleGroups(): NavGroup[] {
  return NAV_GROUPS.map((group) => ({
    ...group,
    items: group.items.filter((item) => !item.feature || FEATURES[item.feature]),
  })).filter((group) => group.items.length > 0);
}
