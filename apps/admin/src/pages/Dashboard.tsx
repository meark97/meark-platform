import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { PageHeader } from "../components/Shell";
import { Icon } from "../components/icons";
import {
  Button,
  Card,
  CardBody,
  CardFoot,
  CardHead,
  DataTable,
  Empty,
  KpiCard,
  Pill,
  Skeleton,
  Status,
  type TableColumn,
} from "../components/ui";
import {
  api,
  type AuditEntry,
  type BlockItem,
  type PostSummary,
  type SiteInfo,
  type Stats,
} from "../lib/api";
import { auditActionLabel } from "../lib/audit";
import { formatDateTime } from "../lib/format";

const SITE_LABEL: Record<string, string> = {
  web: "主站",
  wiki: "知识库",
  blocks: "积木库",
};

const postColumns: TableColumn<PostSummary>[] = [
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
    key: "status",
    header: "状态",
    width: "7rem",
    sortValue: (post) => post.status,
    cell: (post) => <Status status={post.status} />,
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

export function Dashboard() {
  const [stats, setStats] = useState<Stats | null>(null);
  const [posts, setPosts] = useState<PostSummary[]>([]);
  const [blocks, setBlocks] = useState<BlockItem[]>([]);
  const [audit, setAudit] = useState<AuditEntry[]>([]);
  const [sites, setSites] = useState<SiteInfo[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async (): Promise<void> => {
    setLoading(true);
    setError("");
    try {
      const [nextStats, nextPosts, nextBlocks, nextAudit, nextSites] = await Promise.all([
        api.stats(),
        api.posts({ status: "all" }),
        api.blocks(),
        api.audit({ limit: 20 }),
        api.sites(),
      ]);
      setStats(nextStats);
      setPosts(nextPosts);
      setBlocks(nextBlocks);
      setAudit(nextAudit.entries);
      setSites(nextSites);
    } catch (cause: unknown) {
      setError(cause instanceof Error ? cause.message : "加载失败");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const publishedBlocks = blocks.filter((block) => block.status === "published").length;
  const recentPosts = posts.slice(0, 6);
  const recentAudit = audit.slice(0, 5);

  const head = (
    <PageHeader
      title="概览"
      description="站群内容、站点状态与最近操作都在这里。"
      actions={
        <>
          <Button
            size="sm"
            variant="ghost"
            icon={<Icon name="refresh" size={13} />}
            loading={loading}
            onClick={() => void load()}
          >
            刷新
          </Button>
          <Link className="ad-btn ad-btn--primary ad-btn--sm" to="/posts/new">
            <Icon name="newPost" size={14} />
            写文章
          </Link>
        </>
      }
    />
  );

  if (error) {
    return (
      <>
        {head}
        <Card>
          <CardBody>
            <Empty
              icon={<Icon name="error" size={20} />}
              title="概览读取失败"
              hint={error}
              action={<Button onClick={() => void load()}>重试</Button>}
            />
          </CardBody>
        </Card>
      </>
    );
  }

  if (!stats) {
    return (
      <>
        {head}
        <div className="ad-kpi-grid">
          {Array.from({ length: 4 }, (_, index) => (
            <div key={index} className="ad-kpi">
              <Skeleton rows={3} />
            </div>
          ))}
        </div>
        <div className="ad-dash-grid mt-4">
          <Card>
            <CardBody>
              <Skeleton variant="table" rows={5} />
            </CardBody>
          </Card>
          <Card>
            <CardBody>
              <Skeleton rows={5} />
            </CardBody>
          </Card>
        </div>
      </>
    );
  }

  return (
    <>
      {head}

      <div className="ad-kpi-grid">
        <KpiCard
          label="文章"
          value={stats.posts.total}
          icon="posts"
          note={`已发布 ${stats.posts.published} · 草稿 ${stats.posts.draft}`}
        />
        <KpiCard
          label="积木"
          value={stats.blocks}
          icon="blocks"
          note={`已发布 ${publishedBlocks} 个`}
        />
        <KpiCard label="媒体" value={stats.media} icon="media" note="图片与文档" />
        <KpiCard
          label="站点"
          value={sites.length}
          icon="globe"
          note="web · wiki · blocks"
        />
      </div>

      <div className="ad-dash-grid mt-4">
        <Card>
          <CardHead
            title="最近文章"
            note="按更新时间倒序"
            actions={
              <Link className="ad-btn ad-btn--ghost ad-btn--sm" to="/posts">
                全部文章
              </Link>
            }
          />
          <CardBody flush>
            <DataTable
              bare
              rows={recentPosts}
              columns={postColumns}
              rowKey={(post) => post.id}
              loading={loading}
              initialSort={{ key: "updated", direction: "desc" }}
              empty={
                <Empty
                  icon={<Icon name="posts" size={20} />}
                  title="还没有文章"
                  hint="从「写文章」开始，先把第一篇放进站群。"
                  action={
                    <Link className="ad-btn ad-btn--primary ad-btn--sm mt-2" to="/posts/new">
                      写文章
                    </Link>
                  }
                />
              }
            />
          </CardBody>
          <CardFoot>
            <span>最多显示 6 篇</span>
            <span>{posts.length} 篇总计</span>
          </CardFoot>
        </Card>

        <div className="ad-dash-side">
          <Card>
            <CardHead
              title="站点"
              note="三个公开站"
              actions={
                <a className="ad-btn ad-btn--ghost ad-btn--sm" href="https://meark.cn" target="_blank" rel="noreferrer">
                  站群首页
                </a>
              }
            />
            <CardBody flush>
              <div className="ad-list">
                {sites.map((site) => (
                  <div key={site.key} className="ad-list__item">
                    <span
                      className="h-1.5 w-1.5 shrink-0 rounded-full"
                      style={{ background: site.accent }}
                      aria-hidden="true"
                    />
                    <div className="ad-list__main">
                      <p className="ad-list__title">{site.label}</p>
                      <p className="ad-list__meta">{site.host}</p>
                    </div>
                    <a
                      href={`https://${site.host}`}
                      target="_blank"
                      rel="noreferrer"
                      className="ad-iconbtn"
                      aria-label={`打开 ${site.host}`}
                    >
                      <Icon name="arrowUpRight" size={14} />
                    </a>
                  </div>
                ))}
              </div>
            </CardBody>
          </Card>

          <Card>
            <CardHead
              title="操作记录"
              note="最近 5 条"
              actions={
                <Link className="ad-btn ad-btn--ghost ad-btn--sm" to="/audit">
                  全部审计
                </Link>
              }
            />
            <CardBody flush>
              {recentAudit.length === 0 ? (
                <Empty title="暂无记录" hint="新建、修改、删除都会记一条。" />
              ) : (
                <div className="ad-list">
                  {recentAudit.map((entry) => (
                    <div key={entry.id} className="ad-list__item">
                      <div className="ad-list__main">
                        <p className="ad-list__title flex min-w-0 items-baseline gap-1.5">
                          <span className="shrink-0">{auditActionLabel(entry.action)}</span>
                          <span
                            className="ad-mono min-w-0 truncate text-[color:var(--mk-text-3)]"
                            title={entry.target}
                          >
                            {entry.target}
                          </span>
                        </p>
                        <p className="ad-list__meta">
                          {entry.actor} · {formatDateTime(entry.createdAt)}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardBody>
          </Card>
        </div>
      </div>
    </>
  );
}
