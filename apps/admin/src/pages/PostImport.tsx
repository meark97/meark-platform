import { useEffect, useMemo, useState, type ChangeEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { PageHeader } from "../components/Shell";
import { confirmAction } from "../components/confirm";
import { Icon } from "../components/icons";
import {
  Button,
  Card,
  CardBody,
  CardFoot,
  Field,
  Input,
  Pill,
  Select,
  Spinner,
  type SelectOption,
} from "../components/ui";
import { api, type ApiCategory, type PostStatus } from "../lib/api";
import {
  assetUrlMapKey,
  basenameUrlMapKey,
  parseUpload,
  rewriteLocalImages,
  slugify,
  type ParsedDocument,
} from "../lib/import-document";
import { formatDate } from "../lib/format";
import { FALLBACK_CATEGORIES, notifyCategoriesChanged } from "../lib/use-categories";
import { showToast } from "../lib/toast";

const DEFAULT_CATEGORIES: ApiCategory[] = FALLBACK_CATEGORIES;

const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const CATEGORY_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export function PostImport() {
  const navigate = useNavigate();
  const [doc, setDoc] = useState<ParsedDocument | null>(null);
  const [preview, setPreview] = useState("");
  const [extraWarnings, setExtraWarnings] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState<PostStatus | null>(null);
  const [error, setError] = useState("");
  const [categories, setCategories] = useState<ApiCategory[]>(DEFAULT_CATEGORIES);
  const [adding, setAdding] = useState(false);
  const [newLabel, setNewLabel] = useState("");
  const [creating, setCreating] = useState(false);
  const [removing, setRemoving] = useState(false);
  const [renaming, setRenaming] = useState(false);
  const [renameLabel, setRenameLabel] = useState("");
  const [renameKey, setRenameKey] = useState("");
  const [savingRename, setSavingRename] = useState(false);

  useEffect(() => {
    void api
      .categories()
      .then((items) => setCategories(items.length > 0 ? items : DEFAULT_CATEGORIES))
      .catch(() => setCategories(DEFAULT_CATEGORIES));
  }, []);

  const removeCategory = async (): Promise<void> => {
    if (!doc) return;
    const current = categories.find((item) => item.key === doc.category);
    if (!current) return setError("当前分类不存在");

    if (current.postCount > 0) {
      return setError(`「${current.label}」下还有 ${current.postCount} 篇文章，先改分类再删除`);
    }

    const confirmed = await confirmAction({
      title: `删除分类「${current.label}」`,
      body: "分类会从下拉里移除，不影响已导入文章。",
      confirmLabel: "删除分类",
      tone: "danger",
    });
    if (!confirmed) return;

    setError("");
    setRemoving(true);
    try {
      await api.deleteCategory(current.key);
      setCategories((items) => items.filter((item) => item.key !== current.key));
      update({ category: "general" });
      notifyCategoriesChanged();
      showToast(`已删除分类「${current.label}」`);
    } catch (cause: unknown) {
      setError(cause instanceof Error ? cause.message : "删除分类失败");
    } finally {
      setRemoving(false);
    }
  };

  const addCategory = async (): Promise<void> => {
    const label = newLabel.trim();
    const key = slugify(label);
    if (!doc) return;
    if (!label || !key) return setError("分类名称无法生成 key，请换一个");

    const existing = categories.find((item) => item.key === key);
    if (existing) {
      update({ category: existing.key });
      setNewLabel("");
      setAdding(false);
      showToast(`已选中现有分类「${existing.label}」`);
      return;
    }

    setError("");
    setCreating(true);
    try {
      const created = await api.createCategory({ key, label });
      setCategories((current) => [...current, created]);
      update({ category: created.key });
      setNewLabel("");
      setAdding(false);
      notifyCategoriesChanged();
      showToast(`已添加分类「${created.label}」`);
    } catch (cause: unknown) {
      setError(cause instanceof Error ? cause.message : "添加分类失败");
    } finally {
      setCreating(false);
    }
  };

  const startRename = (): void => {
    const current = categories.find((item) => item.key === doc?.category);
    if (!current) return setError("当前分类不存在");
    setRenameLabel(current.label);
    setRenameKey(current.key);
    setAdding(false);
    setRenaming(true);
  };

  const saveRename = async (): Promise<void> => {
    if (!doc) return;
    const current = categories.find((item) => item.key === doc.category);
    if (!current) return setError("当前分类不存在");

    const label = renameLabel.trim();
    const key = renameKey.trim().toLowerCase();
    if (!label) return setError("分类名称不能为空");
    if (!CATEGORY_PATTERN.test(key)) return setError("分类 key 只能使用 a-z、0-9 和连字符");
    if (key !== current.key && categories.some((item) => item.key === key)) {
      return setError(`分类 key「${key}」已被其他分类占用`);
    }

    setError("");
    setSavingRename(true);
    try {
      const result = await api.updateCategory(current.key, {
        label,
        ...(key !== current.key ? { key } : {}),
      });
      const next = result.category;
      setCategories((items) =>
        items.map((item) =>
          item.key === current.key
            ? { ...item, key: next.key, label: next.label, sortOrder: next.sortOrder }
            : item,
        ),
      );
      update({ category: next.key });
      setRenaming(false);
      notifyCategoriesChanged();
      showToast(
        key !== current.key
          ? `已改为「${next.label}」，${current.postCount} 篇文章已同步到 ${next.key}`
          : `已改名为「${next.label}」`,
      );
    } catch (cause: unknown) {
      setError(cause instanceof Error ? cause.message : "修改分类失败");
    } finally {
      setSavingRename(false);
    }
  };

  const chooseFile = async (event: ChangeEvent<HTMLInputElement>): Promise<void> => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    setLoading(true);
    setError("");
    setDoc(null);
    setPreview("");
    setExtraWarnings([]);

    try {
      const next = await parseUpload(file);
      const rendered = await api.preview(next.bodyMd);
      setDoc(next);
      setPreview(rendered.html);
    } catch (cause: unknown) {
      setError(cause instanceof Error ? cause.message : "文档读取失败");
    } finally {
      setLoading(false);
    }
  };

  const update = (patch: Partial<Pick<ParsedDocument, "title" | "slug" | "category">>): void => {
    setDoc((current) => (current ? { ...current, ...patch } : current));
  };

  const importDocument = async (status: PostStatus): Promise<void> => {
    if (!doc) return;

    const title = doc.title.trim();
    const slug = doc.slug.trim();
    const category = doc.category.trim();
    if (!title) return setError("标题不能为空");
    if (!SLUG_PATTERN.test(slug)) return setError("slug 只能使用 a-z、0-9 和连字符");
    if (!CATEGORY_PATTERN.test(category)) return setError("category 只能使用 a-z、0-9 和连字符");

    setError("");
    setSaving(status);

    try {
      const existing = (await api.posts({ status: "all" })).find((post) => post.slug === slug);
      if (existing) {
        const confirmed = await confirmAction({
          title: `覆盖《${existing.title}》`,
          body: "同一 slug 已存在。继续会覆盖正文、标题和元数据，文章 id 不变。",
          confirmLabel: "覆盖并导入",
          tone: "danger",
        });
        if (!confirmed) {
          setSaving(null);
          return;
        }
      }

      let bodyMd = doc.bodyMd;
      const warnings: string[] = [];
      if (doc.assets.length > 0) {
        const urlByPath = new Map<string, string>();
        for (const asset of doc.assets) {
          const bytes = new Uint8Array(asset.data.byteLength);
          bytes.set(asset.data);
          const uploaded = await api.upload(
            new File([bytes.buffer], asset.filename, { type: asset.mime }),
          );
          urlByPath.set(assetUrlMapKey(asset.path), uploaded.url);
          urlByPath.set(basenameUrlMapKey(asset.filename), uploaded.url);
        }
        const rewritten = rewriteLocalImages(bodyMd, doc.baseDir, urlByPath);
        bodyMd = rewritten.bodyMd;
        warnings.push(...rewritten.warnings);
      }

      const result = await api.importPost({
        title,
        slug,
        category,
        description: doc.description,
        tags: doc.tags,
        bodyMd,
        status,
        publishedAt: doc.publishedAt,
      });

      setExtraWarnings(warnings);
      showToast(result.mode === "updated" ? "已覆盖更新" : "已导入");
      navigate(`/posts/${result.id}`);
    } catch (cause: unknown) {
      const message = cause instanceof Error ? cause.message : "导入失败";
      setError(message);
      showToast(message, "error");
    } finally {
      setSaving(null);
    }
  };

  const categoryOptions = useMemo<SelectOption[]>(() => {
    const options: SelectOption[] = categories.map((item) => ({
      value: item.key,
      label: item.label,
    }));
    if (doc && !categories.some((item) => item.key === doc.category)) {
      options.push({ value: doc.category, label: `未建分类：${doc.category}` });
    }
    return options;
  }, [doc, categories]);

  const warnings = [...(doc?.warnings ?? []), ...extraWarnings];

  return (
    <>
      <PageHeader
        title="导入文章"
        description="只写入知识库。支持 Markdown，或带图片的 zip；后台不再提供正文编辑器。"
        actions={
          <Link className="ad-btn ad-btn--ghost" to="/posts">
            <Icon name="chevronLeft" size={14} />
            返回文章
          </Link>
        }
      />

      <div className="ad-stack">
        <Card>
          <CardBody>
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="min-w-0">
                <p className="ad-text-body font-medium">选择本地文档</p>
                <p className="mt-1 text-xs text-[color:var(--mk-text-3)]">
                  .md / .markdown / .txt，或含 index.md 与图片目录的 .zip。docx、pdf 请先在本地转成 Markdown。
                </p>
              </div>
              <label className="ad-btn ad-btn--primary ad-btn--sm cursor-pointer">
                <Icon name="upload" size={14} />
                选择文件
                <input
                  className="sr-only"
                  type="file"
                  accept=".md,.markdown,.txt,.zip,text/markdown,application/zip"
                  onChange={(event) => void chooseFile(event)}
                />
              </label>
            </div>
            {loading ? <div className="mt-4"><Spinner label="正在解析文档" /></div> : null}
            {error ? <p className="ad-field__error mt-3" role="alert">{error}</p> : null}
            {doc ? (
              <p className="mt-3 text-xs text-[color:var(--mk-text-3)]">
                已读取 <span className="ad-mono">{doc.filename}</span>
                {doc.assets.length > 0 ? ` · ${doc.assets.length} 张图片` : ""}
              </p>
            ) : null}
          </CardBody>
        </Card>

        {doc ? (
          <>
            <Card>
              <CardBody>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <Field label="标题" required>
                    <Input value={doc.title} onChange={(event) => update({ title: event.target.value })} />
                  </Field>
                  <Field label="slug" hint="发布后决定 URL；只允许 a-z、0-9、连字符" required>
                    <Input value={doc.slug} onChange={(event) => update({ slug: event.target.value })} />
                  </Field>
                  <Field label="分类" hint="可新建；key 进 URL /knowledge/<category>/" required>
                    <div className="flex items-center gap-2">
                      <Select
                        className="min-w-0 flex-1"
                        value={doc.category}
                        onChange={(value) => update({ category: value })}
                        options={categoryOptions}
                        aria-label="文章分类"
                      />
                      <Button
                        size="sm"
                        variant="ghost"
                        icon={<Icon name="plus" size={13} />}
                        onClick={() => {
                          setRenaming(false);
                          setAdding((current) => !current);
                        }}
                      >
                        新建
                      </Button>
                      {categories.some((item) => item.key === doc.category) ? (
                        <Button size="sm" variant="ghost" disabled={creating} onClick={startRename}>
                          改名
                        </Button>
                      ) : null}
                      {categories.some((item) => item.key === doc.category) ? (
                        <Button
                          size="sm"
                          variant="ghost"
                          loading={removing}
                          disabled={creating}
                          onClick={() => void removeCategory()}
                        >
                          删除
                        </Button>
                      ) : null}
                    </div>
                    {adding ? (
                      <div className="mt-2 flex items-center gap-2">
                        <Input
                          className="min-w-0 flex-1"
                          value={newLabel}
                          placeholder="分类名称，如 设计随笔"
                          aria-label="新分类名称"
                          onChange={(event) => setNewLabel(event.target.value)}
                        />
                        <Button
                          size="sm"
                          variant="primary"
                          loading={creating}
                          onClick={() => void addCategory()}
                        >
                          添加
                        </Button>
                      </div>
                    ) : null}
                    {renaming ? (
                      <div className="mt-2 space-y-2">
                        <div className="flex items-center gap-2">
                          <Input
                            className="min-w-0 flex-1"
                            value={renameLabel}
                            placeholder="显示名称，如 设计随笔"
                            aria-label="分类显示名"
                            onChange={(event) => setRenameLabel(event.target.value)}
                          />
                          <Button
                            size="sm"
                            variant="primary"
                            loading={savingRename}
                            onClick={() => void saveRename()}
                          >
                            保存
                          </Button>
                        </div>
                        <div className="flex items-center gap-2">
                          <Input
                            className="min-w-0 flex-1 ad-mono"
                            value={renameKey}
                            placeholder="category key"
                            aria-label="分类 key"
                            onChange={(event) => setRenameKey(event.target.value)}
                          />
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => {
                              setRenaming(false);
                              setError("");
                            }}
                          >
                            取消
                          </Button>
                        </div>
                        <p className="text-xs text-[color:var(--mk-text-3)]">
                          key 决定 URL /knowledge/&lt;category&gt;/；改 key 会同步更新该分类下所有文章。
                        </p>
                      </div>
                    ) : null}
                  </Field>
                  <div className="ad-field">
                    <span className="ad-field__label">frontmatter</span>
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      <Pill tone="muted">状态 {doc.status}</Pill>
                      {doc.publishedAt ? <Pill tone="muted">{formatDate(doc.publishedAt)}</Pill> : null}
                      {doc.tags.map((tag) => <Pill key={tag} tone="muted">{tag}</Pill>)}
                    </div>
                  </div>
                </div>
                {doc.description ? (
                  <p className="mt-3 text-xs text-[color:var(--mk-text-3)]">{doc.description}</p>
                ) : null}
                {warnings.length > 0 ? (
                  <ul className="mt-3 space-y-1 text-xs text-[color:var(--mk-warning)]">
                    {warnings.map((warning) => <li key={warning}>{warning}</li>)}
                  </ul>
                ) : null}
              </CardBody>
              <CardFoot>
                <span>正文不在此处修改；要改内容，请修改本地文件后重新导入。</span>
                <div className="flex gap-2">
                  <Button
                    size="sm"
                    variant="ghost"
                    loading={saving === "draft"}
                    disabled={saving !== null}
                    onClick={() => void importDocument("draft")}
                  >
                    导入为草稿
                  </Button>
                  <Button
                    size="sm"
                    variant="primary"
                    loading={saving === "published"}
                    disabled={saving !== null}
                    onClick={() => void importDocument("published")}
                  >
                    导入并发布
                  </Button>
                </div>
              </CardFoot>
            </Card>

            <Card>
              <CardBody>
                <p className="mb-3 text-xs font-medium text-[color:var(--mk-text-3)]">正文预览</p>
                <article className="mk-prose ad-preview-prose" dangerouslySetInnerHTML={{ __html: preview }} />
              </CardBody>
            </Card>
          </>
        ) : null}
      </div>
    </>
  );
}
