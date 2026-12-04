import { useCallback, useEffect, useMemo, useState } from "react";
import { POST_CATEGORIES } from "@meark/db/taxonomy";
import { api, type ApiCategory } from "./api";

/** 接口挂掉时的兜底，和迁移里写入的内置三类一致 */
export const FALLBACK_CATEGORIES: ApiCategory[] = POST_CATEGORIES.map((item, index) => ({
  key: item.key,
  label: item.label,
  sortOrder: (index + 1) * 10,
  postCount: 0,
}));

const CATEGORIES_CHANGED = "meark:categories-changed";

/** 分类新建 / 改名 / 删除后广播，让已经挂载的列表与预览同步刷新显示名 */
export function notifyCategoriesChanged(): void {
  window.dispatchEvent(new Event(CATEGORIES_CHANGED));
}

/**
 * 分类主数据在 D1。页面挂载时拉一次，并监听分类变更事件；
 * 接口失败时退回内置三类，不阻塞列表与预览渲染。
 */
export function useCategories(): ApiCategory[] {
  const [items, setItems] = useState<ApiCategory[]>(FALLBACK_CATEGORIES);

  useEffect(() => {
    let alive = true;
    const load = (): void => {
      void api
        .categories()
        .then((next) => {
          if (alive && next.length > 0) setItems(next);
        })
        .catch(() => undefined);
    };
    load();
    window.addEventListener(CATEGORIES_CHANGED, load);
    return () => {
      alive = false;
      window.removeEventListener(CATEGORIES_CHANGED, load);
    };
  }, []);

  return items;
}

/** 分类 key → 中文显示名；未登记的分类回退 key */
export function useCategoryLabels(): (key: string) => string {
  const items = useCategories();
  const labels = useMemo(() => new Map(items.map((item) => [item.key, item.label])), [items]);
  return useCallback((key: string) => labels.get(key) ?? key, [labels]);
}
