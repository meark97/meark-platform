import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useBlocker, useNavigate, useParams } from "react-router-dom";
import { PageHeader } from "../components/Shell";
import { confirmAction } from "../components/confirm";
import { Icon } from "../components/icons";
import {
  Button,
  Card,
  CardBody,
  CardFoot,
  CardHead,
  Drawer,
  Field,
  Input,
  Select,
  Spinner,
  Status,
  Tabs,
  Textarea,
} from "../components/ui";
import {
  api,
  type PostDetail,
  type PostPayload,
  type PostStatus,
  type PreviewResult,
  type SiteInfo,
} from "../lib/api";
import { fromLocalInput, toLocalInput } from "../lib/format";
import { showToast } from "../lib/toast";

interface FormState {
  site: string;
  category: string;
  slug: string;
  title: string;
  description: string;
  bodyMd: string;
  tags: string;
  status: PostStatus;
  coverKey: string;
  publishedAt: string;
}

const EMPTY_FORM: FormState = {
  site: "wiki",
  category: "frontend",
  slug: "",
  title: "",
  description: "",
  bodyMd: "",
  tags: "",
  status: "draft",
  coverKey: "",
  publishedAt: "",
};

const STATUS_OPTIONS = [
  { value: "draft", label: "草稿" },
  { value: "published", label: "已发布" },
  { value: "archived", label: "已归档" },
];

type UpdateForm = <K extends keyof FormState>(key: K, value: FormState[K]) => void;

export function PostEditor() {
  const params = useParams();
  const navigate = useNavigate();
  const editingId = params.id && params.id !== "new" ? Number(params.id) : null;

  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [sites, setSites] = useState<SiteInfo[]>([]);
  const [loading, setLoading] = useState(editingId !== null);
  const [saving, setSaving] = useState(false);
  const [tab, setTab] = useState<"edit" | "preview">("edit");
  const [preview, setPreview] = useState<PreviewResult | null>(null);
  const [previewError, setPreviewError] = useState("");
  const [propsOpen, setPropsOpen] = useState(false);
  const [savedForm, setSavedForm] = useState<FormState>(EMPTY_FORM);
  const skipBlockRef = useRef(false);

  const dirty = useMemo(() => JSON.stringify(form) !== JSON.stringify(savedForm), [form, savedForm]);
  const blocker = useBlocker(
    ({ currentLocation, nextLocation }) =>
      dirty && !skipBlockRef.current && currentLocation.pathname !== nextLocation.pathname,
  );

  useEffect(() => {
    void api.sites().then(setSites).catch(() => setSites([]));
  }, []);

  useEffect(() => {
    skipBlockRef.current = false;
    if (editingId === null) {
      setForm(EMPTY_FORM);
      setSavedForm(EMPTY_FORM);
      setLoading(false);
      setPreview(null);
      return;
    }

    let alive = true;
    setLoading(true);

    api
      .post(editingId)
      .then((post: PostDetail) => {
        if (!alive) return;
        const next: FormState = {
          site: post.site,
          category: post.category,
          slug: post.slug,
          title: post.title,
          description: post.description,
          bodyMd: post.bodyMd,
          tags: post.tags.join(", "),
          status: post.status as PostStatus,
          coverKey: post.coverKey ?? "",
          publishedAt: toLocalInput(post.publishedAt),
        };
        setForm(next);
        setSavedForm(next);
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
  }, [editingId]);

  useEffect(() => {
    if (!form.bodyMd.trim()) {
      setPreview(null);
      return;
    }

    let alive = true;
    setPreviewError("");
    const timer = window.setTimeout(() => {
      api
        .preview(form.bodyMd)
        .then((result) => {
          if (alive) setPreview(result);
        })
        .catch((cause: unknown) => {
          if (alive) setPreviewError(cause instanceof Error ? cause.message : "预览失败");
        });
    }, 800);

    return () => {
      alive = false;
      window.clearTimeout(timer);
    };
  }, [form.bodyMd]);

  const stats = useMemo(() => {
    const chars = form.bodyMd.length;
    const headings = (form.bodyMd.match(/^\s{0,3}#{1,3}\s+/gm) ?? []).length;
    return { chars, headings };
  }, [form.bodyMd]);

  const update: UpdateForm = (key, value) => {
    setForm((current) => ({ ...current, [key]: value }));
  };

  const buildPayload = (): PostPayload | null => {
    if (!form.title.trim()) {
      showToast("标题不能为空", "error");
      return null;
    }
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(form.slug)) {
      showToast("slug 只能用小写字母、数字和连字符", "error");
      return null;
    }
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(form.category)) {
      showToast("分类只能用小写字母、数字和连字符", "error");
      return null;
    }
    if (!form.bodyMd.trim()) {
      showToast("正文不能为空", "error");
      return null;
    }

    return {
      site: form.site,
      category: form.category,
      slug: form.slug,
      title: form.title.trim(),
      description: form.description.trim(),
      bodyMd: form.bodyMd,
      tags: form.tags
        .split(/[,，]/)
        .map((tag) => tag.trim())
        .filter(Boolean),
      status: form.status,
      coverKey: form.coverKey.trim() || null,
      publishedAt: fromLocalInput(form.publishedAt),
    };
  };

  const save = async (): Promise<boolean> => {
    const payload = buildPayload();
    if (!payload) return false;

    setSaving(true);
    try {
      const nextForm: FormState = {
        ...form,
        title: payload.title,
        description: payload.description,
        tags: payload.tags.join(", "),
      };
      setForm(nextForm);
      setSavedForm(nextForm);

      if (editingId === null) {
        const { id } = await api.createPost(payload);
        showToast("已创建");
        setPropsOpen(false);
        skipBlockRef.current = true;
        navigate(`/posts/${id}`);
      } else {
        await api.updatePost(editingId, payload);
        showToast("已保存");
        setPropsOpen(false);
      }
      return true;
    } catch (cause) {
      showToast(cause instanceof Error ? cause.message : "保存失败", "error");
      return false;
    } finally {
      setSaving(false);
    }
  };

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent): void => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "s") {
        event.preventDefault();
        void save();
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  });

  const remove = async (): Promise<void> => {
    if (editingId === null) return;

    const confirmed = await confirmAction({
      title: "删除这篇文章",
      body: "正文、目录与已生成的 HTML 会一起从 D1 删除，公开站链接将返回 404。",
      confirmLabel: "删除文章",
      tone: "danger",
    });
    if (!confirmed) return;

    try {
      await api.deletePost(editingId);
      showToast("已删除");
      setPropsOpen(false);
      skipBlockRef.current = true;
      navigate("/posts");
    } catch (cause) {
      skipBlockRef.current = false;
      showToast(cause instanceof Error ? cause.message : "删除失败", "error");
    }
  };

  useEffect(() => {
    if (blocker.state !== "blocked") return;
    let active = true;

    void confirmAction({
      title: "离开这篇未保存的文章？",
      body: "正文或属性还有改动没保存，离开后这些修改会丢失。",
      confirmLabel: "离开",
      tone: "danger",
    }).then((confirmed) => {
      if (!active) return;
      if (confirmed) blocker.proceed();
      else blocker.reset();
    });

    return () => {
      active = false;
    };
  }, [blocker.state]);

  useEffect(() => {
    if (!dirty) return;
    const onBeforeUnload = (event: BeforeUnloadEvent): void => {
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [dirty]);

  if (loading) return <Spinner label="正在读取文章" />;

  return (
    <>
      <PageHeader
        title={editingId === null ? "写文章" : "编辑文章"}
        description="保存时服务端渲染正文，预览与公开站一致。"
        actions={
          <>
            {dirty ? <span className="ad-status ad-status--warning">未保存</span> : null}
            <Link className="ad-btn ad-btn--ghost" to="/posts">
              <Icon name="chevronLeft" size={14} />
              返回
            </Link>
            <Button
              className="ad-editor__props-trigger"
              variant="ghost"
              icon={<Icon name="tune" size={14} />}
              onClick={() => setPropsOpen(true)}
            >
              属性
            </Button>
            <Button
              variant="primary"
              loading={saving}
              onClick={() => void save()}
              icon={<Icon name="save" size={14} />}
            >
              保存
            </Button>
          </>
        }
      />

      <div className="ad-editor">
        <div className="ad-editor__main ad-stack">
          <Card>
            <CardBody>
              <label className="sr-only" htmlFor="post-title">
                标题
              </label>
              <input
                id="post-title"
                className="ad-title-input"
                value={form.title}
                placeholder="一句话说清这篇讲什么"
                onChange={(event) => update("title", event.target.value)}
              />
              <div className="mt-3">
                <Field label="摘要" hint="列表页与 SEO description 用，建议 80 字以内">
                  <Textarea
                    rows={2}
                    value={form.description}
                    placeholder="可选"
                    onChange={(event) => update("description", event.target.value)}
                  />
                </Field>
              </div>
            </CardBody>
          </Card>

          <Card>
            <CardBody flush>
              <Tabs
                className="ad-editor__tabs"
                label="编辑或预览"
                value={tab}
                onChange={(next) => setTab(next as "edit" | "preview")}
                items={[
                  { value: "edit", label: "编辑" },
                  { value: "preview", label: "预览" },
                ]}
              />

              {tab === "edit" ? (
                <textarea
                  className="ad-code"
                  aria-label="Markdown 正文"
                  value={form.bodyMd}
                  onChange={(event) => update("bodyMd", event.target.value)}
                  placeholder={"# 标题\n\n正文用 Markdown 写，支持 GFM 表格、任务列表、代码块。\n\n## 二级标题会进目录"}
                  spellCheck={false}
                />
              ) : (
                <div className="ad-editor__body px-5 py-4">
                  {previewError ? (
                    <p className="text-sm text-[color:var(--mk-danger)]">{previewError}</p>
                  ) : null}
                  {preview ? (
                    <article className="mk-prose" dangerouslySetInnerHTML={{ __html: preview.html }} />
                  ) : (
                    <p className="ad-muted text-sm">正文为空，没有可预览的内容。</p>
                  )}
                </div>
              )}
            </CardBody>
            <CardFoot>
              <span>
                已写 {stats.chars} 字符 · {stats.headings} 个标题
                {preview ? ` · 约 ${preview.readingMinutes} 分钟` : ""}
              </span>
              <span className="ad-muted text-xs">⌘S 保存</span>
            </CardFoot>
          </Card>
        </div>

        <aside className="ad-editor__side">
          <Inspector
            form={form}
            editingId={editingId}
            sites={sites}
            update={update}
            onDelete={editingId !== null ? () => void remove() : undefined}
          />
        </aside>
      </div>

      <Drawer
        open={propsOpen}
        onClose={() => setPropsOpen(false)}
        title="文章属性"
        description={editingId === null ? "新文章" : `文章 #${editingId}`}
        footer={
          <>
            {editingId !== null ? (
              <Button variant="danger" icon={<Icon name="trash" size={14} />} onClick={() => void remove()}>
                删除
              </Button>
            ) : null}
            <Button
              variant="primary"
              loading={saving}
              onClick={() => void save()}
              icon={<Icon name="save" size={14} />}
            >
              保存
            </Button>
          </>
        }
      >
        <Inspector form={form} editingId={editingId} sites={sites} update={update} bare />
      </Drawer>
    </>
  );
}

function Inspector({
  form,
  editingId,
  sites,
  update,
  onDelete,
  bare = false,
}: {
  form: FormState;
  editingId: number | null;
  sites: SiteInfo[];
  update: UpdateForm;
  onDelete?: () => void;
  bare?: boolean;
}) {
  const sections = (
    <div className="ad-inspector__sections">
      <section className="ad-inspector__sec">
        <h3 className="ad-inspector__title">发布</h3>
        <Field label="状态">
          <Select
            value={form.status}
            onChange={(next) => update("status", next as PostStatus)}
            options={STATUS_OPTIONS}
          />
        </Field>
        <Field label="发布时间" hint="留空则在发布时自动写入">
          <Input
            type="datetime-local"
            value={form.publishedAt}
            onChange={(event) => update("publishedAt", event.target.value)}
          />
        </Field>
      </section>

      <section className="ad-inspector__sec">
        <h3 className="ad-inspector__title">归属</h3>
        <Field label="站点">
          <Select
            value={form.site}
            onChange={(next) => update("site", next)}
            options={[
              { value: "wiki", label: "wiki · 知识库" },
              { value: "web", label: "web · 主站" },
              { value: "blocks", label: "blocks · 积木库" },
            ]}
          />
        </Field>
        <Field label="分类" hint="a-z0-9-，例如 frontend">
          <Input
            value={form.category}
            placeholder="frontend"
            onChange={(event) => update("category", event.target.value)}
          />
        </Field>
        <Field label="slug" hint="URL 尾段，同一站点内唯一">
          <Input
            value={form.slug}
            placeholder="css-grid-sucha"
            onChange={(event) => update("slug", event.target.value)}
          />
        </Field>
        <Field label="标签" hint="逗号分隔">
          <Input
            value={form.tags}
            placeholder="CSS, 布局"
            onChange={(event) => update("tags", event.target.value)}
          />
        </Field>
      </section>

      <section className="ad-inspector__sec">
        <h3 className="ad-inspector__title">封面</h3>
        <Field label="媒体 key" hint="从媒体库复制，可留空">
          <Input
            value={form.coverKey}
            placeholder="2026/11/xxxx-cover.webp"
            onChange={(event) => update("coverKey", event.target.value)}
          />
        </Field>
        {form.coverKey ? (
          <img
            src={`/media/${form.coverKey}`}
            alt="封面预览"
            className="ad-editor__cover"
          />
        ) : null}
      </section>

      {form.site === "wiki" && form.slug ? (
        <section className="ad-inspector__sec">
          <h3 className="ad-inspector__title">最终地址</h3>
          <p className="ad-url">https://wiki.meark.cn/knowledge/{form.category}/{form.slug}/</p>
        </section>
      ) : null}

      {sites.length > 0 ? (
        <p className="ad-inspector__note">共 {sites.length} 个站点共用这套文章表。</p>
      ) : null}
    </div>
  );

  if (bare) return <div className="ad-inspector ad-inspector--bare">{sections}</div>;

  return (
    <Card className="ad-inspector">
      <CardHead
        title="文章属性"
        note={editingId === null ? "新文章" : `文章 #${editingId}`}
        actions={<Status status={form.status} />}
      />
      <CardBody flush>{sections}</CardBody>
      {onDelete ? (
        <CardFoot>
          <span>删除后不可恢复，线上同时下线。</span>
          <Button
            variant="danger"
            size="sm"
            onClick={onDelete}
            icon={<Icon name="trash" size={13} />}
          >
            删除
          </Button>
        </CardFoot>
      ) : null}
    </Card>
  );
}
