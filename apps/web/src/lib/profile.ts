import { env } from "cloudflare:workers";
import { createDb, listProfile } from "@meark/db";
import { SITE_KEY } from "@meark/sites";
import { readWikiNotes } from "./wiki-contract";

export const SITE = SITE_KEY.WEB;
export const SITE_NAME = "MeArk";
export const SITE_TAGLINE = "前端开发 · 个人站点";
export const SITE_DESCRIPTION = "Meark 的个人站点：主站、知识库、积木库，以及海边、书和打字机。";

export interface HeroValue {
  display: string;
  displayTail: string;
  accent: string;
  body: string;
}

interface LegacyHeroValue extends Partial<HeroValue> {
  lead?: string;
  city?: string;
  avatar?: string;
  photo?: string;
  photoAlt?: string;
}

export interface SkillItem {
  name: string;
  level?: number;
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
  image: string;
  imageAlt: string;
  stack: string;
}

export interface AboutValue {
  intro: string;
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
  about: ProfileRow<AboutValue> | null;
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
  const v = value as LegacyHeroValue;
  return {
    display: v.display ?? "做前端",
    displayTail: v.displayTail ?? "把喜欢的东西攒成站点。",
    accent: v.accent ?? "喜欢",
    body: v.body ?? SITE_DESCRIPTION,
  };
};

export function dbFrom() {
  return createDb(env.DB);
}

export async function loadHome(): Promise<HomeData> {
  const db = dbFrom();
  const [rawProfile, wikiNotes] = await Promise.all([listProfile(db, SITE), readWikiNotes(db)]);

  const rows = (rawProfile as unknown as RawRow[]).filter((row) => row.visible === 1);
  const skillGroups = group<{ items: SkillItem[] }>(rows, "skills");
  const nowCards = group<{ items: NowItem[] }>(rows, "now");
  const timeline = group<TimelineValue>(rows, "timeline");
  const works = group<WorkValue>(rows, "works");
  const likes = group<Record<string, string>>(rows, "likes");
  const contactRow = rows.find((row) => row.section === "contact");
  const heroRow = rows.find((row) => row.section === "hero");
  const aboutRow = rows.find((row) => row.section === "about");

  return {
    hero: heroRow ? heroFallback(parseValue(heroRow.valueJson, heroFallback({}))) : heroFallback({}),
    skillGroups,
    nowCards,
    timeline,
    works,
    about: aboutRow
      ? {
          key: aboutRow.key,
          label: aboutRow.label,
          value: parseValue<AboutValue>(aboutRow.valueJson, { intro: SITE_DESCRIPTION }),
        }
      : null,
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
      notes: wikiNotes.length,
    },
  };
}
