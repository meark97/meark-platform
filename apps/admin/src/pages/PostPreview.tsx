import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { PageHeader } from "../components/Shell";
import { Icon } from "../components/icons";
import {
  Button,
  Card,
  CardBody,
  Empty,
  Field,
  Input,
  Modal,
  Pill,
  Select,
  Spinner,
  Status,
  type SelectOption,
} from "../components/ui";
import { api, type PostDetail } from "../lib/api";
import { formatDateTime } from "../lib/format";
import { useCategories, useCategoryLabels } from "../lib/use-categories";
import { showToast } from "../lib/toast";

export function PostPreviewPage() {
  const categoryLabel = useCategoryLabels();
  const categories = useCategories();
  const params = useParams();
  const id = Number(params.id);
  const [post, setPost] = useState<PostDetail | null>(null);
  const [error, setError] = useState("");
  const [editing, setEditing] = useState(false);
  const [editTitle, setEditTitle] = useState("");
  const [editCategory, setEditCategory] = useState("");
  const [editError, setEditError] = useState("");
  const [savingEdit, setSavingEdit] = useState(false);

  useEffect(() => {
    if (!Number.isInteger(id)) {
      setError("文章 id 不合法");
      return;
    }

    let alive = true;
    api
      .post(id)
      .then((value) => {
        if (alive) setPost(value);
      })
      .catch((cause: unknown) => {
        if (alive) setError(cause instanceof Error ? cause.message : "加载失败");
      });

    return () => {
      alive = false;
    };
  }, [id]);

  const publicUrl = post
    ? `https://wiki.meark.cn/knowledge/${post.category}/${post.slug}/`
    : "";

  const openEdit = (): void => {
    if (!post) return;
    setEditTitle(post.title);
    setEditCategory(post.category);
    setEditError("");
    setEditing(true);
  };

  const saveEdit = async (): Promise<void> => {
    if (!post) return;
    const title = editTitle.trim();
    if (!title) return setEditError("标题不能为空");

    const payload: { title?: string; category?: string } = {};
    if (title !== post.title) payload.title = title;
    if (editCategory !== post.category) payload.category = editCategory;
    if (Object.keys(payload).length === 0) {
      setEditing(false);
      return;
    }

    setEditError("");
    setSavingEdit(true);
    try {
      await api.updatePostInfo(post.id, payload);
      setPost((current) => (current ? { ...current, title, category: editCategory } : current));
      setEditing(false);
      showToast("已更新文章信息");
    } catch (cause: unknown) {
      setEditError(cause instanceof Error ? cause.message : "保存失败");
    } finally {
      setSavingEdit(false);
    }
  };

  const categoryOptions: SelectOption[] = categories.map((item) => ({
    value: item.key,
    label: item.label,
  }));
  if (post && !categories.some((item) => item.key === post.category)) {
    categoryOptions.push({ value: post.category, label: `未登记分类：${post.category}` });
  }

  return (
    <>
      <PageHeader
        title={post?.title ?? "文章预览"}
        description="预览与元数据维护；正文以本地导入源为准，后台不提供正文编辑。"
        actions={
          <>
            <Link className="ad-btn ad-btn--ghost" to="/posts">
              <Icon name="chevronLeft" size={14} />
              返回文章
            </Link>
            {post ? (
              <Button size="sm" variant="ghost" icon={<Icon name="edit" size={13} />} onClick={openEdit}>
                编辑信息
              </Button>
            ) : null}
            {post?.status === "published" ? (
              <a className="ad-btn ad-btn--primary" href={publicUrl} target="_blank" rel="noreferrer">
                <Icon name="external" size={14} />
                打开公开页
              </a>
            ) : null}
          </>
        }
      />

      {error ? (
        <Card>
          <CardBody>
            <Empty
              icon={<Icon name="error" size={20} />}
              title="文章读取失败"
              hint={error}
              action={<Link className="ad-btn ad-btn--primary ad-btn--sm mt-2" to="/posts">返回列表</Link>}
            />
          </CardBody>
        </Card>
      ) : !post ? (
        <Spinner label="正在读取文章" />
      ) : (
        <div className="mx-auto flex w-full max-w-[52rem] flex-col gap-4">
          <Card>
            <CardBody>
              <div className="flex flex-wrap items-center gap-2">
                <Status status={post.status} />
                <Pill tone="muted">{categoryLabel(post.category)}</Pill>
                <span className="ad-mono text-xs text-[color:var(--mk-text-3)]">
                  /knowledge/{post.category}/{post.slug}/
                </span>
              </div>
              <h1 className="ad-preview-title mt-4 font-semibold tracking-tight">{post.title}</h1>
              {post.description ? (
                <p className="ad-text-body mt-2 text-[color:var(--mk-text-2)]">{post.description}</p>
              ) : null}
              <div className="mt-4 flex flex-wrap gap-x-4 gap-y-1 text-xs text-[color:var(--mk-text-3)]">
                <span>{post.readingMinutes} 分钟阅读</span>
                <span>更新于 {formatDateTime(post.updatedAt)}</span>
                {post.publishedAt ? <span>发布于 {formatDateTime(post.publishedAt)}</span> : null}
              </div>
              {post.tags.length > 0 ? (
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {post.tags.map((tag) => <Pill key={tag} tone="muted">{tag}</Pill>)}
                </div>
              ) : null}
            </CardBody>
          </Card>

          <Card>
            <CardBody>
              <article className="mk-prose ad-preview-prose" dangerouslySetInnerHTML={{ __html: post.bodyHtml }} />
            </CardBody>
          </Card>
        </div>
      )}

      <Modal
        open={editing}
        onClose={() => setEditing(false)}
        title="编辑文章信息"
        description="只改标题和分类。正文以本地导入源为准，要改内容请改本地文件后重新导入。"
        size="sm"
        footer={
          <>
            <Button variant="ghost" onClick={() => setEditing(false)}>
              取消
            </Button>
            <Button variant="primary" loading={savingEdit} onClick={() => void saveEdit()}>
              保存
            </Button>
          </>
        }
      >
        <div className="space-y-3">
          <Field label="标题" required>
            <Input value={editTitle} onChange={(event) => setEditTitle(event.target.value)} />
          </Field>
          <Field
            label="分类"
            hint="换分类会改变公开页 URL；分类不存在时先在文章列表的「分类管理」里新建"
            required
          >
            <Select
              value={editCategory}
              onChange={setEditCategory}
              options={categoryOptions}
              aria-label="文章分类"
            />
          </Field>
          <p className="ad-mono text-xs text-[color:var(--mk-text-3)]">
            slug 不改：/knowledge/{editCategory || "category"}/{post?.slug ?? "slug"}/
          </p>
          {editError ? (
            <p className="ad-field__error" role="alert">
              {editError}
            </p>
          ) : null}
        </div>
      </Modal>
    </>
  );
}
