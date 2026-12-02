import { createDb, listPosts, listProfile } from "@meark/db";

export const SITE = "web";
export const SITE_NAME = "MeArk";
export const SITE_TAGLINE = "前端开发 · 个人站点";
export const SITE_DESCRIPTION = "Meark 的个人站点：主站、知识库、积木库，以及海边、书和打字机。";

export interface HeroValue {
  lead: string;
  display: string;
  displayTail: string;
  body: string;
  city: string;
  avatar: string;
  photo: string;
  photoAlt: string;
}

export interface SkillItem {
  name: string;
  level: number;
}

export interface NowItem {
  name: string;
  meta: string;
}

export interface TimelineValue {
  title: string;
  desc: string;
}

export interface WorkValue {
  desc: string;
  url: string;
  host: string;
}

export interface ContactValue {
  note: string;
}

export interface ProfileRow<T> {
  key: string;
  label: string;
  value: T;
}

export interface SkillGroup extends ProfileRow<{ items: SkillItem[] }> {}

export interface NowCard extends ProfileRow<{ items: NowItem[] }> {}

export interface TimelineEntry extends ProfileRow<TimelineValue> {}

export interface WorkEntry extends ProfileRow<WorkValue> {}

export interface LikeTag extends ProfileRow<{ kind: "tag" }> {}

export interface LikePhoto extends ProfileRow<{ kind: "photo"; img: string; caption: string }> {}

export interface Contact extends ProfileRow<ContactValue> {}

export interface HomeData {
  hero: HeroValue;
  skillGroups: SkillGroup[];
  nowCards: NowCard[];
  timeline: TimelineEntry[];
  works: WorkEntry[];
  likeTags: LikeTag[];
  likePhotos: LikePhoto[];
  contact: Contact | null;
  stats: { skills: number; timeline: number; works: number; notes: number };
}

interface RawRow {
  section: string;
  key: string;
  label: string;
  valueJson: string;
  visible: number;
}

function parseValue<T>(raw: string, fallback: T): T {
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function group<T>(rows: RawRow[], section: string): ProfileRow<T>[] {
  return rows
    .filter((row) => row.section === section)
    .map((row) => ({ key: row.key, label: row.label, value: parseValue(row.valueJson, {} as T) }));
}

const heroFallback = (value: unknown): HeroValue => {
  const v = value as Partial<HeroValue>;
  return {
    lead: v.lead ?? SITE_TAGLINE,
    display: v.display ?? "做前端",
    displayTail: v.displayTail ?? "把喜欢的东西攒成站点。",
    body: v.body ?? SITE_DESCRIPTION,
    city: v.city ?? "河北 · 唐山",
    avatar: v.avatar ?? "M",
    photo: v.photo ?? "",
    photoAlt: v.photoAlt ?? "",
  };
};

export function dbFrom(locals: App.Locals) {
  return createDb(locals.runtime.env.DB);
}

export async function loadHome(locals: App.Locals): Promise<HomeData> {
  const db = dbFrom(locals);
  const [rawProfile, published] = await Promise.all([
    listProfile(db, SITE),
    listPosts(db, { site: "wiki", status: "published", limit: 200 }),
  ]);

  const rows = (rawProfile as unknown as RawRow[]).filter((row) => row.visible === 1);
  const skillGroups = group<{ items: SkillItem[] }>(rows, "skills");
  const nowCards = group<{ items: NowItem[] }>(rows, "now");
  const timeline = group<TimelineValue>(rows, "timeline");
  const works = group<WorkValue>(rows, "works");
  const likes = group<Record<string, string>>(rows, "likes");
  const contactRow = rows.find((row) => row.section === "contact");
  const heroRow = rows.find((row) => row.section === "hero");

  return {
    hero: heroRow ? heroFallback(parseValue(heroRow.valueJson, heroFallback({}))) : heroFallback({}),
    skillGroups,
    nowCards,
    timeline,
    works,
    likeTags: likes.filter((like) => like.value.kind === "tag") as LikeTag[],
    likePhotos: likes.filter((like) => like.value.kind === "photo") as LikePhoto[],
    contact: contactRow
      ? {
          key: contactRow.key,
          label: contactRow.label,
          value: parseValue<ContactValue>(contactRow.valueJson, { note: "" }),
        }
      : null,
    stats: {
      skills: skillGroups.reduce((sum, item) => sum + (item.value.items?.length ?? 0), 0),
      timeline: timeline.length,
      works: works.length,
      notes: published.length,
    },
  };
}
