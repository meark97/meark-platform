import type { Db } from "@meark/db";
import { SITE_KEY } from "@meark/sites";

/** 主站只需要这四列；wiki 的表结构变化不应该穿透到首页模板 */
export interface WikiNote {
  slug: string;
  title: string;
  category: string;
  updatedAt: string;
}

interface WikiNoteRow {
  slug: string;
  title: string;
  category: string;
  updatedAt: string;
}

type NoteLoader = (
  db: Db,
  params: { site: string; status: "published"; limit: number },
) => Promise<WikiNoteRow[]>;

/** 延迟加载，测试注入 loader 时完全不触碰 drizzle */
const defaultLoader: NoteLoader = async (db, params) => {
  const { listPosts } = await import("@meark/db");
  return listPosts(db, params);
};

/**
 * 跨站只读契约：主站读 wiki 文章只走这里。
 * wiki 空表、查询异常都降级为空数组，首页其他区块照常渲染，不整页 500。
 */
export async function readWikiNotes(db: Db, limit = 200, load: NoteLoader = defaultLoader): Promise<WikiNote[]> {
  try {
    const rows = await load(db, { site: SITE_KEY.WIKI, status: "published", limit });
    return rows.map((row) => ({
      slug: row.slug,
      title: row.title,
      category: row.category,
      updatedAt: row.updatedAt,
    }));
  } catch (cause) {
    console.error("[web] wiki notes unavailable", cause instanceof Error ? cause.message : cause);
    return [];
  }
}
