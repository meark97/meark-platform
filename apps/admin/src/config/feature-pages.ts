import type { IconName } from "../components/icons";
import type { FeatureKey } from "./features";

export interface FeaturePageMeta {
  path: string;
  group: "站点" | "系统";
  label: string;
  icon: IconName;
  description: string;
  planned: string[];
}

/** 未启用模块的唯一说明源：路由、面包屑和占位页都从这里取。 */
export const FEATURE_PAGES: Record<FeatureKey, FeaturePageMeta> = {
  fileManager: {
    path: "/files",
    group: "系统",
    label: "文件",
    icon: "files",
    description: "直接浏览 R2 存储里的对象，按前缀、大小和上传时间管理文件。",
    planned: ["对象列表与预览", "按前缀筛选", "批量删除与迁移"],
  },
  databaseGui: {
    path: "/database",
    group: "系统",
    label: "数据库",
    icon: "database",
    description: "查看 D1 表结构、索引和只读查询结果，写操作仍走受控 API。",
    planned: ["表结构与索引", "只读 SQL 查询", "导出查询结果"],
  },
  deployHistory: {
    path: "/deploy",
    group: "系统",
    label: "部署",
    icon: "deploy",
    description: "汇总 Cloudflare Pages 与 Workers 的部署记录、提交和回滚点。",
    planned: ["最近部署与提交", "环境对比", "一键回滚"],
  },
  sslManager: {
    path: "/ssl",
    group: "系统",
    label: "SSL",
    icon: "ssl",
    description: "查看域名证书、到期时间和 Cloudflare 绑定状态。",
    planned: ["证书与域名绑定", "到期提醒", "强制 HTTPS 检查"],
  },
  cronJobs: {
    path: "/cron",
    group: "系统",
    label: "定时任务",
    icon: "cron",
    description: "管理 Cron Trigger、最近运行结果与失败重试。",
    planned: ["任务清单", "运行历史", "失败告警"],
  },
  backupRestore: {
    path: "/backup",
    group: "系统",
    label: "备份",
    icon: "backup",
    description: "D1 与 R2 的备份快照、恢复演练和保留策略。",
    planned: ["手动与定时备份", "恢复前预览", "保留周期"],
  },
  monitoring: {
    path: "/monitor",
    group: "系统",
    label: "监控",
    icon: "monitor",
    description: "请求量、错误率和延迟趋势，异常时给出可定位的请求样本。",
    planned: ["核心指标趋势", "错误分组", "慢请求样本"],
  },
  envVars: {
    path: "/env",
    group: "系统",
    label: "环境变量",
    icon: "env",
    description: "查看 Worker 变量名与绑定来源；secret 只显示是否存在，不显示明文。",
    planned: ["变量与绑定清单", "环境差异", "secret 最后更新时间"],
  },
  siteWizard: {
    path: "/sites/new",
    group: "站点",
    label: "新建站点",
    icon: "globe",
    description: "为站群新增一个站点，完成域名、内容库和部署目标初始化。",
    planned: ["站点信息与域名", "内容库初始化", "部署目标绑定"],
  },
};

export const FEATURE_KEYS = Object.keys(FEATURE_PAGES) as FeatureKey[];
