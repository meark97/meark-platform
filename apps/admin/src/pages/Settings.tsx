import { useEffect, useMemo, useRef, useState } from "react";
import { PageHeader } from "../components/Shell";
import { Icon } from "../components/icons";
import { Button, Field, Input, Spinner, Textarea } from "../components/ui";
import { SITE_KEY } from "@meark/sites";
import { api, type SiteInfo } from "../lib/api";
import { cn } from "../lib/cn";
import { showToast } from "../lib/toast";

const SITE_TABS: Array<{ key: string; label: string }> = [
  { key: SITE_KEY.WIKI, label: "知识库" },
  { key: SITE_KEY.WEB, label: "主站" },
  { key: SITE_KEY.DESIGN, label: "设计语言库" },
];

const FIELD_DEFS: Array<{ key: string; label: string; hint: string; multiline?: boolean }> = [
  { key: "site_name", label: "站点名称", hint: "显示在导航与浏览器标题后缀" },
  { key: "tagline", label: "一句话简介", hint: "首页标题下面那行" },
  { key: "description", label: "站点描述", hint: "meta description，搜索引擎摘要", multiline: true },
  { key: "contact_email", label: "联系邮箱", hint: "页脚与邮件入口" },
  { key: "footer_note", label: "页脚备注", hint: "版权、备案号等", multiline: true },
];

const DESCRIPTION_LIMIT = 120;

interface SiteDraft {
  values: Record<string, string>;
  saved: Record<string, string>;
  raw: Record<string, unknown>;
}

export function SettingsPage() {
  const [site, setSite] = useState<string>(SITE_KEY.WIKI);
  const [sites, setSites] = useState<SiteInfo[]>([]);
  const [values, setValues] = useState<Record<string, string>>({});
  const [saved, setSaved] = useState<Record<string, string>>({});
  const [raw, setRaw] = useState<Record<string, unknown>>({});
  const [drafts, setDrafts] = useState<Record<string, SiteDraft>>({});
  const draftsRef = useRef<Record<string, SiteDraft>>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    void api.sites().then(setSites).catch(() => setSites([]));
  }, []);

  useEffect(() => {
    const cached = draftsRef.current[site];
    if (cached) {
      setValues(cached.values);
      setSaved(cached.saved);
      setRaw(cached.raw);
      setLoading(false);
      return;
    }

    let alive = true;
    setLoading(true);

    api
      .settings(site)
      .then((result) => {
        if (!alive) return;
        setRaw(result.values);
        const next: Record<string, string> = {};
        for (const def of FIELD_DEFS) {
          const value = result.values[def.key];
          next[def.key] = value === undefined || value === null ? "" : String(value);
        }
        setValues(next);
        setSaved(next);
      })
      .catch((cause: unknown) => {
        if (alive) showToast(cause instanceof Error ? cause.message : "读取失败", "error");
      })
      .finally(() => {
        if (alive) setLoading(false);
      });

    return () => {
      alive = false;
    };
  }, [site]);

  const dirty = useMemo(
    () => FIELD_DEFS.some((def) => (values[def.key] ?? "") !== (saved[def.key] ?? "")),
    [values, saved],
  );

  const switchSite = (next: string): void => {
    if (next === site) return;

    const nextDrafts = dirty
      ? {
          ...draftsRef.current,
          [site]: { values, saved, raw },
        }
      : draftsRef.current;
    draftsRef.current = nextDrafts;
    setDrafts(nextDrafts);

    const cached = nextDrafts[next];
    if (cached) {
      setValues(cached.values);
      setSaved(cached.saved);
      setRaw(cached.raw);
      setLoading(false);
    } else {
      setValues({});
      setSaved({});
      setRaw({});
      setLoading(true);
    }
    setSite(next);
  };

  const save = async (): Promise<void> => {
    setSaving(true);
    try {
      const next: Record<string, unknown> = { ...raw };
      for (const def of FIELD_DEFS) {
        const value = values[def.key]?.trim();
        if (value) next[def.key] = value;
        else delete next[def.key];
      }
      await api.saveSettings(site, next);
      setRaw(next);
      setSaved(values);
      if (draftsRef.current[site]) {
        const updated = {
          ...draftsRef.current,
          [site]: { values, saved: values, raw: next },
        };
        draftsRef.current = updated;
        setDrafts(updated);
      }
      showToast("设置已保存");
    } catch (cause) {
      showToast(cause instanceof Error ? cause.message : "保存失败", "error");
    } finally {
      setSaving(false);
    }
  };

  const activeSite = sites.find((item) => item.key === site);

  const isDirtyFor = (key: string): boolean => {
    if (key === site) return dirty;
    const draft = drafts[key];
    return draft
      ? FIELD_DEFS.some((def) => (draft.values[def.key] ?? "") !== (draft.saved[def.key] ?? ""))
      : false;
  };

  const update = (key: string, value: string): void => {
    setValues((current) => ({ ...current, [key]: value }));
  };

  return (
    <>
      <PageHeader
        title="站点设置"
        description="每个站点一套文案与联系方式，保存后线上最多 5 分钟生效。"
      />

      <div className="ad-split ad-split--settings">
        <nav className="ad-sectionnav" aria-label="站点">
          {SITE_TABS.map((tab) => {
            const info = sites.find((item) => item.key === tab.key);
            return (
              <button
                key={tab.key}
                type="button"
                className={cn("ad-sectionnav__item ad-sectionnav__item--tall", site === tab.key && "is-active")}
                aria-current={site === tab.key ? "page" : undefined}
                onClick={() => switchSite(tab.key)}
              >
                <span className="ad-sectionnav__text">
                  <span>{tab.label}</span>
                  <span className="ad-sectionnav__host">{info?.host ?? `${tab.key}.meark.cn`}</span>
                </span>
                {isDirtyFor(tab.key) ? <span className="ad-dirtydot" aria-hidden="true" /> : null}
              </button>
            );
          })}
        </nav>

        {loading ? (
          <Spinner label="正在读取设置" />
        ) : (
          <section className="ad-formsec">
            <header className="ad-formsec__head">
              <div className="min-w-0">
                <h2 className="ad-formsec__title">
                  {SITE_TABS.find((tab) => tab.key === site)?.label ?? site}
                </h2>
                <p className="ad-formsec__note">
                  {activeSite ? `${activeSite.host} · ` : ""}留空即删除这一项，表单之外的配置原样保留
                </p>
              </div>
            </header>

            <div className="ad-fields ad-fields--stack">
              {FIELD_DEFS.map((def) => {
                const value = values[def.key] ?? "";
                const over = def.key === "description" && value.length > DESCRIPTION_LIMIT;

                return (
                  <Field
                    key={def.key}
                    label={def.label}
                    hint={
                      def.key === "description"
                        ? `${value.length} / ${DESCRIPTION_LIMIT} 字，超出会被搜索引擎截断`
                        : def.hint
                    }
                    error={over ? "描述偏长，建议压缩到 120 字内" : undefined}
                  >
                    {def.multiline ? (
                      <Textarea
                        rows={3}
                        value={value}
                        placeholder={def.hint}
                        onChange={(event) => update(def.key, event.target.value)}
                      />
                    ) : (
                      <Input
                        value={value}
                        placeholder={def.hint}
                        onChange={(event) => update(def.key, event.target.value)}
                      />
                    )}
                  </Field>
                );
              })}
            </div>

            <div className="ad-formsec__foot">
              <Button variant="primary" loading={saving} disabled={!dirty} onClick={() => void save()} icon={<Icon name="save" size={14} />}>
                保存设置
              </Button>
              {dirty ? <span className="ad-status ad-status--warning">有未保存的修改</span> : null}
              <span className="text-xs text-[color:var(--mk-text-3)]">保存后 CDN 缓存最多 5 分钟刷新</span>
            </div>
          </section>
        )}
      </div>
    </>
  );
}
