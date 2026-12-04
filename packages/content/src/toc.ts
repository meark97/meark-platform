export interface TocItem {
  id: string;
  text: string;
  level: number;
}

/**
 * D1 里 toc_json 是渲染时落库的字符串，历史数据可能有脏项。
 * 只保留 id/text 为字符串的条目，level 缺失按 h2 处理。
 */
export function parseToc(raw: string | null): TocItem[] {
  if (!raw) return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.flatMap((item) => {
      if (item === null || typeof item !== "object") return [];
      const record = item as Record<string, unknown>;
      if (typeof record.id !== "string" || typeof record.text !== "string") return [];
      const level = typeof record.level === "number" && Number.isFinite(record.level) ? record.level : 2;
      return [{ id: record.id, text: record.text, level }];
    });
  } catch {
    return [];
  }
}
