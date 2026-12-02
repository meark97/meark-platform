import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { PageHeader } from "../components/Shell";
import { confirmAction } from "../components/confirm";
import { Icon } from "../components/icons";
import {
  Button,
  Card,
  CardBody,
  CardFoot,
  DataTable,
  Empty,
  IconButton,
  Input,
  Pill,
  Select,
  Status,
  type TableColumn,
} from "../components/ui";
import { api, type PostSummary, type SiteInfo } from "../lib/api";
import { formatDateTime } from "../lib/format";
import { showToast } from "../lib/toast";

const STATUS_OPTIONS = [
  { value: "all", label: "全部状态" },
  { value: "published", label: "已发布" },
  { value: "draft", label: "草稿" },
  { value: "archived", label: "已归档" },
];

const SITE_LABEL: Record<string, string> = {
  web: "主站",
  wiki: "知识库",
  blocks: "积木库",
};

export function PostsPage() {
  const [posts, setPosts] = useState<PostSummary[]>([]);
  const [sites, setSites] = useState<SiteInfo[]>([]);
  const [site, setSite] = useState("all");
  const [status, setStatus] = useState("all");
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async (): Promise<void> => {
    setLoading(true);
    setError("");
    try {
      const list = await api.posts({
        site: site === "all" ? undefined : site,
        status: status === "all" ? undefined : status,
        q: query.trim() || undefined,
      });
      setPosts(list);
    } catch (cause: unknown) {
      setError(cause instanceof Error ? cause.message : "加载失败");
    } finally {
      setLoading(false);
    }
  }, [query, site, status]);

  useEffect(() => {
    void api.sites().then(setSites).catch(() => setSites([]));
  }, []);

  useEffect(() => {
    void load();
  }, [site, status]);

  const remove = async (post: PostSummary): Promise<void> => {
    const confirmed = await confirmAction({
      title: `删除《${post.title}》`,
      body: "文章会从 D1 与公开站同时消失，链接将返回 404，且无法恢复。",
      confirmLabel: "删除文章",
      tone: "danger",
    });
    if (!confirmed) return;

    try {
      await api.deletePost(post.id);
      showToast("已删除");
      setPosts((current) => current.filter((item) => item.id !== post.id));
    } catch (cause: unknown) {
      showToast(cause instanceof Error ? cause.message : "删除失败", "error");
    }
  };

  const columns: TableColumn<PostSummary>[] = [
    {
      key: "title",
      header: "标题",
      sortValue: (post) => post.title,
      cell: (post) => (
        <>
          <Link className="ad-table__title" to={`/posts/${post.id}`}>
            {post.title}
          </Link>
          {post.description ? <span className="ad-table__sub">{post.description}</span> : null}
        </>
      ),
    },
    {
      key: "site",
      header: "站点",
      width: "7rem",
      hide: "sm",
      sortValue: (post) => post.site,
      cell: (post) => <Pill tone="muted">{SITE_LABEL[post.site] ?? post.site}</Pill>,
    },
    {
      key: "category",
      header: "分类",
      width: "8rem",
      hide: "md",
      sortValue: (post) => post.category,
      cell: (post) => <span className="ad-mono ad-muted">{post.category || "—"}</span>,
    },
    {
      key: "status",
      header: "状态",
      width: "7rem",
      sortValue: (post) => post.status,
      cell: (post) => <Status status={post.status} />,
    },
    {
      key: "reading",
      header: "阅读",
      width: "5rem",
      align: "end",
      hide: "md",
      sortValue: (post) => post.readingMinutes,
      cell: (post) => <span className="ad-muted">{post.readingMinutes} 分钟</span>,
    },
    {
      key: "updated",
      header: "更新",
      width: "11rem",
      hide: "md",
      sortValue: (post) => post.updatedAt,
      cell: (post) => (
        <span className="ad-mono ad-muted whitespace-nowrap">{formatDateTime(post.updatedAt)}</span>
      ),
    },
  ];

  return (
    <>
      <PageHeader
        title="文章"
        description="站群文章都在这里。保存时服务端渲染正文，公开站直接读取成品。"
        actions={
          <Link className="ad-btn ad-btn--primary ad-btn--sm" to="/posts/new">
            <Icon name="newPost" size={14} />
            写文章
          </Link>
        }
      />

      <Card>
        <CardBody flush>
          <div className="ad-toolbar">
            <div className="ad-search">
              <Icon name="search" size={14} />
              <Input
                placeholder="搜索标题，回车执行"
                aria-label="搜索文章标题，回车执行"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key !== "Enter" || event.nativeEvent.isComposing) return;
                  void load();
                }}
              />
            </div>

            <Select
              className="w-[9rem]"
              aria-label="按站点筛选"
              value={site}
              onChange={setSite}
              options={[
                { value: "all", label: "全部站点" },
                ...sites.map((item) => ({ value: item.key, label: item.name })),
              ]}
            />

            <Select
              className="w-[8rem]"
              aria-label="按状态筛选"
              value={status}
              onChange={setStatus}
              options={STATUS_OPTIONS}
            />

            <div className="ad-toolbar__spacer" />

            <Button
              size="sm"
              variant="ghost"
              icon={<Icon name="refresh" size={13} />}
              onClick={() => void load()}
              loading={loading}
            >
              刷新
            </Button>
          </div>

          {error ? (
            <Empty
              icon={<Icon name="error" size={20} />}
              title="文章读取失败"
              hint={error}
              action={<Button onClick={() => void load()}>重试</Button>}
            />
          ) : (
            <DataTable
              bare
              rows={posts}
              columns={columns}
              rowKey={(post) => post.id}
              loading={loading}
              pageSize={20}
              initialSort={{ key: "updated", direction: "desc" }}
              caption="文章列表"
              empty={
                <Empty
                  icon={<Icon name="posts" size={20} />}
                  title="没有匹配的文章"
                  hint="换一个筛选条件，或直接写一篇新的。"
                  action={
                    <Link className="ad-btn ad-btn--primary ad-btn--sm mt-2" to="/posts/new">
                      写文章
                    </Link>
                  }
                />
              }
              rowActions={(post) => (
                <>
                  <Link
                    className="ad-btn ad-btn--ghost ad-btn--sm"
                    to={`/posts/${post.id}`}
                    aria-label={`编辑《${post.title}》`}
                  >
                    <Icon name="edit" size={14} />
                  </Link>
                  <IconButton label={`删除《${post.title}》`} onClick={() => void remove(post)}>
                    <Icon name="trash" size={14} />
                  </IconButton>
                </>
              )}
            />
          )}
        </CardBody>
        <CardFoot>
          <span>共 {posts.length} 篇</span>
          <span>列表上限 200 条</span>
        </CardFoot>
      </Card>
    </>
  );
}
