import { useEffect, useMemo, useState } from "react";
import { PageHeader } from "../components/Shell";
import { Icon } from "../components/icons";
import {
  Button,
  Card,
  CardBody,
  CardFoot,
  DataTable,
  Empty,
  Input,
  Pill,
  Select,
  Tabs,
  type TableColumn,
} from "../components/ui";
import { api, type BlockItem } from "../lib/api";
import { formatDateTime } from "../lib/format";
import { showToast } from "../lib/toast";

const STATUS_EDIT = [
  { value: "published", label: "已发布" },
  { value: "draft", label: "草稿" },
  { value: "archived", label: "已归档" },
];

const STATUS_LABEL: Record<string, string> = {
  published: "已发布",
  draft: "草稿",
  archived: "已归档",
};

export function BlocksPage() {
  const [blocks, setBlocks] = useState<BlockItem[] | null>(null);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("all");

  useEffect(() => {
    let alive = true;

    api
      .blocks()
      .then((list) => {
        if (alive) setBlocks(list);
      })
      .catch((cause: unknown) => {
        if (alive) setError(cause instanceof Error ? cause.message : "加载失败");
      });

    return () => {
      alive = false;
    };
  }, []);

  const reload = (): void => {
    setError("");
    setBlocks(null);
    api
      .blocks()
      .then(setBlocks)
      .catch((cause: unknown) => {
        setError(cause instanceof Error ? cause.message : "加载失败");
        setBlocks([]);
      });
  };

  const setStatus = async (block: BlockItem, status: string): Promise<void> => {
    if (status === block.status) return;
    const previous = block.status;

    setBlocks((current) =>
      current ? current.map((row) => (row.id === block.id ? { ...row, status } : row)) : current,
    );

    try {
      await api.setBlockStatus(block.id, status);
      showToast(`《${block.name}》已更新为${STATUS_LABEL[status] ?? status}`);
    } catch (cause: unknown) {
      setBlocks((current) =>
        current
          ? current.map((row) => (row.id === block.id ? { ...row, status: previous } : row))
          : current,
      );
      showToast(cause instanceof Error ? cause.message : "更新失败", "error");
    }
  };

  const counts = useMemo(() => {
    if (!blocks) return { all: 0, published: 0, draft: 0, archived: 0 };
    return {
      all: blocks.length,
      published: blocks.filter((block) => block.status === "published").length,
      draft: blocks.filter((block) => block.status === "draft").length,
      archived: blocks.filter((block) => block.status === "archived").length,
    };
  }, [blocks]);

  const rows = useMemo(() => {
    if (!blocks) return [];
    const keyword = query.trim().toLowerCase();
    return blocks.filter((block) => {
      if (filter !== "all" && block.status !== filter) return false;
      if (!keyword) return true;
      return (
        block.name.toLowerCase().includes(keyword) ||
        block.slug.toLowerCase().includes(keyword) ||
        block.tags.some((tag) => tag.toLowerCase().includes(keyword))
      );
    });
  }, [blocks, filter, query]);

  const columns: TableColumn<BlockItem>[] = [
    {
      key: "name",
      header: "名称",
      sortValue: (block) => block.name,
      cell: (block) => (
        <>
          <span className="ad-table__title">{block.name}</span>
          <span className="ad-table__sub">
            <span className="ad-mono">{block.slug}</span>
            {block.summary ? ` · ${block.summary}` : ""}
          </span>
        </>
      ),
    },
    {
      key: "tags",
      header: "标签",
      hide: "md",
      cell: (block) => (
        <div className="ad-chiprow">
          {block.tags.slice(0, 3).map((tag) => (
            <Pill key={tag} tone="muted">
              {tag}
            </Pill>
          ))}
        </div>
      ),
    },
    {
      key: "updated",
      header: "更新",
      width: "11rem",
      hide: "md",
      sortValue: (block) => block.updatedAt,
      cell: (block) => (
        <span className="ad-mono ad-muted whitespace-nowrap">{formatDateTime(block.updatedAt)}</span>
      ),
    },
    {
      key: "status",
      header: "状态",
      width: "8rem",
      sortValue: (block) => block.status,
      cell: (block) => (
        <Select
          className="ad-select--sm w-[7rem]"
          aria-label={`调整《${block.name}》的状态`}
          value={block.status}
          onChange={(next) => void setStatus(block, next)}
          options={STATUS_EDIT}
        />
      ),
    },
  ];

  return (
    <>
      <PageHeader
        title="积木库"
        description="公开站仍走静态 demo，这里只负责上下架；描述和代码一起发布。"
        actions={
          <Button
            size="sm"
            variant="ghost"
            icon={<Icon name="refresh" size={13} />}
            onClick={reload}
            loading={blocks === null && !error}
          >
            刷新
          </Button>
        }
      />

      {error ? (
        <Card>
          <CardBody>
            <Empty
              icon={<Icon name="error" size={20} />}
              title="积木读取失败"
              hint={error}
              action={<Button onClick={reload}>重试</Button>}
            />
          </CardBody>
        </Card>
      ) : (
        <Card>
          <CardBody flush>
            <div className="ad-toolbar">
              <div className="ad-search">
                <Icon name="search" size={14} />
                <Input
                  placeholder="搜索名称、slug 或标签"
                  aria-label="搜索积木"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                />
              </div>

              <div className="ad-toolbar__spacer" />
              <span className="ad-muted text-xs">
                {rows.length} / {blocks?.length ?? 0}
              </span>
            </div>

            <Tabs
              className="ad-list-tabs"
              label="按状态筛选积木"
              value={filter}
              onChange={setFilter}
              items={[
                { value: "all", label: "全部", count: counts.all },
                { value: "published", label: "已发布", count: counts.published },
                { value: "draft", label: "草稿", count: counts.draft },
                { value: "archived", label: "已归档", count: counts.archived },
              ]}
            />

            <DataTable
              bare
              rows={rows}
              columns={columns}
              rowKey={(block) => block.id}
              loading={blocks === null}
              pageSize={20}
              initialSort={{ key: "updated", direction: "desc" }}
              caption="积木列表"
              empty={
                <Empty
                  icon={<Icon name="blocks" size={20} />}
                  title={blocks?.length === 0 ? "还没有积木记录" : "没有匹配的积木"}
                  hint={
                    blocks?.length === 0
                      ? "先用导入脚本把 effects/*/meta.json 写进 D1。"
                      : "换一个关键词或状态。"
                  }
                />
              }
            />
          </CardBody>
          <CardFoot>
            <span>共 {blocks?.length ?? 0} 个积木</span>
            <span>改动即时写入 D1</span>
          </CardFoot>
        </Card>
      )}
    </>
  );
}
