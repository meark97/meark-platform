import { useEffect, useMemo, useState, type ReactNode } from "react";
import { PageHeader } from "../components/Shell";
import { Icon } from "../components/icons";
import { Button, Field, IconButton, Input, Select, Spinner, Switch, Textarea } from "../components/ui";
import { SITE_KEY } from "@meark/sites";
import { api, type ProfileEntry } from "../lib/api";
import { cn } from "../lib/cn";
import { showToast } from "../lib/toast";

type FieldType = "text" | "textarea" | "number" | "select";

interface FieldDef {
  key: string;
  label: string;
  type: FieldType;
  hint?: string;
  options?: Array<{ value: string; label: string }>;
  /** 仅当同一 value 里某个键等于给定值时显示 */
  showWhen?: { key: string; equals: string };
  full?: boolean;
}

interface ListDef {
  key: string;
  label: string;
  fields: FieldDef[];
  defaults: Record<string, unknown>;
}

interface SectionDef {
  section: string;
  title: string;
  note: string;
  single?: boolean;
  /** 单条分区也显示条目头（名称可编辑，例如“联系”的邮箱） */
  labelField?: boolean;
  /** 放进条目头的小下拉，避免每个条目都占一整行 */
  headSelect?: FieldDef;
  fields: FieldDef[];
  list?: ListDef;
  defaultLabel: string;
  defaultValues: Record<string, unknown>;
}

const SECTIONS: SectionDef[] = [
  {
    section: "hero",
    title: "首屏",
    note: "主站首屏：两行标题与正文。强调词会自动高亮第二行中的同名词，留空则不强调。",
    single: true,
    fields: [
      { key: "display", label: "标题第一行", type: "text" },
      { key: "displayTail", label: "标题第二行", type: "text" },
      {
        key: "accent",
        label: "强调词",
        type: "text",
        hint: "第二行中需要高亮的词；留空则不强调",
      },
      { key: "body", label: "正文", type: "textarea", full: true },
    ],
    defaultLabel: "Meark",
    defaultValues: { display: "", displayTail: "", accent: "喜欢", body: "" },
  },
  {
    section: "about",
    title: "关于",
    note: "About 的第一段介绍；留空时主站使用默认站点描述。",
    single: true,
    fields: [{ key: "intro", label: "介绍", type: "textarea", full: true }],
    defaultLabel: "Meark",
    defaultValues: { intro: "" },
  },
  {
    section: "skills",
    title: "技能",
    note: "每组一个条目；主站按组展示名称与条目数。",
    fields: [],
    list: {
      key: "items",
      label: "技能项",
      fields: [{ key: "name", label: "名称", type: "text" }],
      defaults: { name: "" },
    },
    defaultLabel: "新分组",
    defaultValues: { items: [] },
  },
  {
    section: "now",
    title: "状态与目标",
    note: "每组标题会显示在 Now 列表左侧；「当前状态」不进入 Now，而是 About 的事实行。",
    fields: [],
    list: {
      key: "items",
      label: "条目",
      fields: [
        { key: "name", label: "名称", type: "text" },
        { key: "meta", label: "标签", type: "text" },
      ],
      defaults: { name: "", meta: "进行中" },
    },
    defaultLabel: "新卡片",
    defaultValues: { items: [] },
  },
  {
    section: "timeline",
    title: "经历",
    note: "左侧是年份区间，右侧是标题与一段描述；作品卡使用自己的描述。",
    fields: [
      { key: "title", label: "标题", type: "text" },
      { key: "desc", label: "描述", type: "textarea", full: true },
    ],
    defaultLabel: "2026",
    defaultValues: { title: "", desc: "" },
  },
  {
    section: "works",
    title: "作品",
    note: "条目名就是卡片标题；描述、链接、域名、截图和技术栈都会直接渲染。",
    fields: [
      { key: "desc", label: "描述", type: "textarea", full: true },
      { key: "url", label: "链接", type: "text" },
      { key: "host", label: "显示域名", type: "text" },
      {
        key: "image",
        label: "截图文件名",
        type: "text",
        hint: "如 work-wiki.jpg；也支持 /images/... 或 https:// 地址",
      },
      { key: "imageAlt", label: "截图说明", type: "text" },
      { key: "stack", label: "技术栈", type: "text" },
    ],
    defaultLabel: "新作品",
    defaultValues: { desc: "", url: "", host: "", image: "", imageAlt: "", stack: "" },
  },
  {
    section: "likes",
    title: "喜欢",
    note: "标签用于 About 的喜欢一行；照片条目会保留数据，但新版首页暂不渲染。",
    headSelect: {
      key: "kind",
      label: "类型",
      type: "select",
      options: [
        { value: "tag", label: "标签" },
        { value: "photo", label: "照片" },
      ],
    },
    fields: [
      { key: "img", label: "图片路径", type: "text", showWhen: { key: "kind", equals: "photo" } },
      {
        key: "caption",
        label: "图片说明",
        type: "text",
        showWhen: { key: "kind", equals: "photo" },
      },
    ],
    defaultLabel: "新标签",
    defaultValues: { kind: "tag" },
  },
  {
    section: "contact",
    title: "联系",
    note: "条目名就是邮箱地址本身，点开是 mailto 链接。",
    single: true,
    labelField: true,
    fields: [{ key: "note", label: "说明", type: "text", full: true }],
    defaultLabel: "hi@meark.cn",
    defaultValues: { note: "" },
  },
];

const SITE = SITE_KEY.WEB;

const entriesOf = (entries: ProfileEntry[], section: string): ProfileEntry[] =>
  entries
    .filter((entry) => entry.section === section)
    .sort((a, b) => a.sortOrder - b.sortOrder);

export function ProfilePage() {
  const [entries, setEntries] = useState<ProfileEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [active, setActive] = useState(SECTIONS[0]?.section ?? "hero");

  useEffect(() => {
    let alive = true;
    api
      .profile(SITE)
      .then((rows) => {
        if (alive) setEntries(rows);
      })
      .catch((cause: unknown) => {
        showToast(cause instanceof Error ? cause.message : "读取失败", "error");
      })
      .finally(() => {
        if (alive) setLoading(false);
      });
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    const targets = SECTIONS.map((def) => document.getElementById(`section-${def.section}`)).filter(
      (node): node is HTMLElement => node !== null,
    );
    if (targets.length === 0) return;

    const observer = new IntersectionObserver(
      (records) => {
        const visible = records
          .filter((record) => record.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0];
        if (visible) setActive(visible.target.id.replace("section-", ""));
      },
      { rootMargin: "-15% 0px -65% 0px", threshold: 0 },
    );

    targets.forEach((node) => observer.observe(node));
    return () => observer.disconnect();
  }, [loading]);

  const counts = useMemo(
    () =>
      SECTIONS.map((def) => ({
        section: def.section,
        count: entries.filter((entry) => entry.section === def.section).length,
      })),
    [entries],
  );

  const patchEntry = (target: ProfileEntry, patch: Partial<ProfileEntry>): void => {
    setEntries((current) =>
      current.map((entry) => (entry === target ? { ...entry, ...patch } : entry)),
    );
  };

  const patchValue = (target: ProfileEntry, key: string, value: unknown): void => {
    patchEntry(target, { value: { ...target.value, [key]: value } });
  };

  const addEntry = (def: SectionDef): void => {
    const siblings = entriesOf(entries, def.section);
    const next: ProfileEntry = {
      section: def.section,
      key: `${def.section}-${Date.now().toString(36)}`,
      label: def.defaultLabel,
      value: structuredClone(def.defaultValues),
      sortOrder: siblings.length,
      visible: true,
    };
    setEntries((current) => [...current, next]);
  };

  const removeEntry = (target: ProfileEntry): void => {
    setEntries((current) => current.filter((entry) => entry !== target));
  };

  const addItem = (target: ProfileEntry, list: ListDef): void => {
    const items = Array.isArray(target.value[list.key]) ? (target.value[list.key] as unknown[]) : [];
    patchValue(target, list.key, [...items, structuredClone(list.defaults)]);
  };

  const patchItem = (
    target: ProfileEntry,
    list: ListDef,
    index: number,
    key: string,
    value: unknown,
  ): void => {
    const items = Array.isArray(target.value[list.key])
      ? (target.value[list.key] as Array<Record<string, unknown>>)
      : [];
    const next = items.map((item, i) => (i === index ? { ...item, [key]: value } : item));
    patchValue(target, list.key, next);
  };

  const removeItem = (target: ProfileEntry, list: ListDef, index: number): void => {
    const items = Array.isArray(target.value[list.key])
      ? (target.value[list.key] as unknown[])
      : [];
    patchValue(
      target,
      list.key,
      items.filter((_, i) => i !== index),
    );
  };

  const save = async (): Promise<void> => {
    const normalized = SECTIONS.flatMap((def) =>
      entriesOf(entries, def.section).map((entry, index) => ({ ...entry, sortOrder: index })),
    );

    const keys = new Set<string>();
    for (const entry of normalized) {
      const id = `${entry.section}:${entry.key}`;
      if (keys.has(id)) {
        showToast(`分区「${entry.section}」里有重复的键：${entry.key}`, "error");
        return;
      }
      keys.add(id);
      if (!entry.label.trim()) {
        showToast(`分区「${entry.section}」里有条目没填名称`, "error");
        return;
      }
    }

    setSaving(true);
    try {
      await api.saveProfile(SITE, normalized);
      setEntries(normalized);
      showToast("资料已保存，主站最多 5 分钟后生效");
    } catch (cause) {
      showToast(cause instanceof Error ? cause.message : "保存失败", "error");
    } finally {
      setSaving(false);
    }
  };

  const jump = (section: string): void => {
    setActive(section);
    document.getElementById(`section-${section}`)?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  if (loading) return <Spinner label="正在读取资料" />;

  return (
    <>
      <PageHeader
        title="个人资料"
        description="新版主站首页的内容来源。保存后整页覆盖，删除条目即从主站移除。"
        actions={
          <>
            <a className="ad-btn" href="https://meark.cn/" target="_blank" rel="noopener noreferrer">
              查看主站
              <Icon name="external" size={13} />
            </a>
            <Button variant="primary" loading={saving} onClick={() => void save()} icon={<Icon name="save" size={14} />}>
              保存全部
            </Button>
          </>
        }
      />

      <div className="ad-split">
        <nav className="ad-sectionnav" aria-label="资料分区">
          {SECTIONS.map((def) => {
            const count = counts.find((item) => item.section === def.section)?.count ?? 0;
            return (
              <button
                key={def.section}
                type="button"
                className={cn("ad-sectionnav__item", active === def.section && "is-active")}
                onClick={() => jump(def.section)}
              >
                <span className="flex-1 text-start">{def.title}</span>
                <span className="ad-sectionnav__count">{count}</span>
              </button>
            );
          })}
        </nav>

        <div>
          {SECTIONS.map((def) => {
            const rows = entriesOf(entries, def.section);
            const hasHead = !def.single || def.labelField === true;
            const canAdd = !def.single || rows.length === 0;

            return (
              <section key={def.section} id={`section-${def.section}`} className="ad-formsec ad-anchor">
                <header className="ad-formsec__head">
                  <div className="min-w-0">
                    <h2 className="ad-formsec__title">{def.title}</h2>
                    <p className="ad-formsec__note">{def.note}</p>
                  </div>
                  {canAdd ? (
                    <Button size="sm" icon={<Icon name="plus" size={13} />} onClick={() => addEntry(def)}>
                      添加
                    </Button>
                  ) : hasHead ? null : rows[0] ? (
                    <Switch
                      checked={rows[0].visible}
                      label={rows[0].visible ? "显示" : "隐藏"}
                      onChange={(next) => patchEntry(rows[0] as ProfileEntry, { visible: next })}
                    />
                  ) : null}
                </header>

                {rows.length === 0 ? (
                  <p className="ad-formsec__empty">这个分区还是空的，主站会整段不渲染。</p>
                ) : (
                  rows.map((entry) => {
                    const fields = def.fields.filter(
                      (field) =>
                        !field.showWhen ||
                        String(entry.value[field.showWhen.key]) === field.showWhen.equals,
                    );
                    const items = def.list && Array.isArray(entry.value[def.list.key])
                      ? (entry.value[def.list.key] as Array<Record<string, unknown>>)
                      : [];

                    return (
                      <div key={`${entry.section}:${entry.key}`} className="ad-group">
                        {hasHead ? (
                          <div className="ad-group__head">
                            <Input
                              className="ad-group__name"
                              aria-label={`${def.title}条目名称`}
                              placeholder="名称"
                              value={entry.label}
                              onChange={(event) => patchEntry(entry, { label: event.target.value })}
                            />
                            <span className="ad-group__key">{entry.key}</span>
                            {def.headSelect ? (
                              <Select
                                aria-label={def.headSelect.label}
                                className="ad-select--sm w-[7rem]"
                                value={String(entry.value[def.headSelect.key] ?? "")}
                                onChange={(next) => patchValue(entry, def.headSelect!.key, next)}
                                options={def.headSelect.options ?? []}
                              />
                            ) : null}
                            <div className="ad-group__tools">
                              <Switch
                                checked={entry.visible}
                                label={entry.visible ? "显示" : "隐藏"}
                                onChange={(next) => patchEntry(entry, { visible: next })}
                              />
                              <IconButton
                                label={`删除 ${entry.label || "这个条目"}`}
                                onClick={() => removeEntry(entry)}
                              >
                                <Icon name="trash" size={13} />
                              </IconButton>
                            </div>
                          </div>
                        ) : null}

                        {fields.length > 0 ? (
                          <div className={cn("ad-fields", hasHead && "ad-group__body")}>
                            {fields.map((field) => (
                              <FieldInput
                                key={field.key}
                                field={field}
                                value={entry.value[field.key]}
                                onChange={(value) => patchValue(entry, field.key, value)}
                              />
                            ))}
                          </div>
                        ) : null}

                        {def.list ? (
                          <ItemList
                            list={def.list}
                            items={items}
                            onAdd={() => addItem(entry, def.list as ListDef)}
                            onPatch={(index, key, value) =>
                              patchItem(entry, def.list as ListDef, index, key, value)
                            }
                            onRemove={(index) => removeItem(entry, def.list as ListDef, index)}
                          />
                        ) : null}
                      </div>
                    );
                  })
                )}
              </section>
            );
          })}
        </div>
      </div>
    </>
  );
}

function FieldInput({
  field,
  value,
  onChange,
}: {
  field: FieldDef;
  value: unknown;
  onChange: (value: unknown) => void;
}): ReactNode {
  const text = value === undefined || value === null ? "" : String(value);

  return (
    <Field label={field.label} hint={field.hint} full={field.full}>
      {field.type === "textarea" ? (
        <Textarea rows={3} value={text} onChange={(event) => onChange(event.target.value)} />
      ) : field.type === "select" ? (
        <Select
          value={text}
          onChange={(next) => onChange(next)}
          options={field.options ?? []}
        />
      ) : field.type === "number" ? (
        <Input
          type="number"
          value={Number.isFinite(Number(text)) ? Number(text) : 0}
          onChange={(event) => onChange(Number(event.target.value))}
        />
      ) : (
        <Input value={text} onChange={(event) => onChange(event.target.value)} />
      )}
    </Field>
  );
}

function ItemList({
  list,
  items,
  onAdd,
  onPatch,
  onRemove,
}: {
  list: ListDef;
  items: Array<Record<string, unknown>>;
  onAdd: () => void;
  onPatch: (index: number, key: string, value: unknown) => void;
  onRemove: (index: number) => void;
}): ReactNode {
  return (
    <div className="ad-items">
      <div className="ad-items__bar">
        <span className="ad-field__label">{list.label}</span>
        <Button size="sm" variant="ghost" icon={<Icon name="plus" size={12} />} onClick={onAdd}>
          加一项
        </Button>
      </div>

      {items.map((item, index) => (
        <div key={index} className="ad-items__row">
          {list.fields.map((field) => {
            const raw = item[field.key];
            const isNumber = field.type === "number";
            return (
              <Input
                key={field.key}
                className={cn("ad-bare-input", isNumber && "ad-items__num")}
                aria-label={field.label}
                placeholder={field.label}
                type={isNumber ? "number" : "text"}
                value={isNumber ? (Number.isFinite(Number(raw)) ? Number(raw) : 0) : String(raw ?? "")}
                onChange={(event) =>
                  onPatch(index, field.key, isNumber ? Number(event.target.value) : event.target.value)
                }
              />
            );
          })}
          <IconButton label="删除这一行" onClick={() => onRemove(index)}>
            <Icon name="trash" size={13} />
          </IconButton>
        </div>
      ))}
    </div>
  );
}
