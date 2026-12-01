/**
 * 现阶段不启用的模块。入口过滤与占位路由都从这里取，
 * 不要在页面里直接写 false；打开功能时只改这一处。
 */
export const FEATURES = {
  fileManager: false,
  databaseGui: false,
  deployHistory: false,
  sslManager: false,
  cronJobs: false,
  backupRestore: false,
  monitoring: false,
  envVars: false,
  siteWizard: false,
} as const;

export type FeatureKey = keyof typeof FEATURES;

export function isEnabled(key: FeatureKey): boolean {
  return FEATURES[key];
}
