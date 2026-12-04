export interface Env {
  DB: D1Database;
  /** 逗号分隔的公开站点 Origin；本地 localhost 不依赖此变量 */
  ALLOWED_ORIGINS?: string;
}
