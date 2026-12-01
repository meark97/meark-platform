import { useCallback, useEffect, useState } from "react";
import { PageHeader } from "../components/Shell";
import { Icon } from "../components/icons";
import {
  Button,
  Card,
  CardBody,
  DataTable,
  Empty,
  IconButton,
  Input,
  Select,
  type TableColumn,
} from "../components/ui";
import { api, type AuditEntry } from "../lib/api";
import { AUDIT_ACTIONS, auditActionLabel } from "../lib/audit";
import { formatDateTime } from "../lib/format";

const PAGE_SIZE = 20;

const localBoundary = (date: string, endOfDay: boolean): string | undefined => {
  if (!date) return undefined;
  const parsed = new Date(`${date}T${endOfDay ? "23:59:59.999" : "00:00:00"}`);
  return Number.isNaN(parsed.getTime()) ? undefined : parsed.toISOString();
};

const columns: TableColumn<AuditEntry>[] = [
  {
    key: "created",
    header: "时间",
    width: "11rem",
    cell: (entry) => (
      <span className="ad-mono ad-muted whitespace-nowrap">{formatDateTime(entry.createdAt)}</span>
    ),
  },
  {
    key: "action",
    header: "动作",
    width: "9rem",
    cell: (entry) => <span className="ad-table__title">{auditActionLabel(entry.action)}</span>,
  },
  {
    key: "target",
    header: "对象",
    cell: (entry) => (
      <span className="ad-mono" title={entry.target}>
        {entry.target}
      </span>
    ),
  },
  {
    key: "actor",
    header: "操作者",
    width: "10rem",
    hide: "md",
    cell: (entry) => <span className="ad-muted">{entry.actor}</span>,
  },
  {
    key: "detail",
    header: "详情",
    width: "5rem",
    hide: "md",
    cell: (entry) =>
      entry.detailJson && entry.detailJson !== "{}" ? (
        <details className="ad-audit__detail">
          <summary>查看</summary>
          <pre className="ad-code ad-audit__json">{entry.detailJson}</pre>
        </details>
      ) : (
        <span className="ad-muted">—</span>
      ),
  },
];

export function AuditPage() {
  const [entries, setEntries] = useState<AuditEntry[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [qInput, setQInput] = useState("");
  const [query, setQuery] = useState("");
  const [action, setAction] = useState("all");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [page, setPage] = useState(1);

  const load = useCallback(async (): Promise<void> => {
    setLoading(true);
    setError("");
    try {
      const result = await api.audit({
        limit: PAGE_SIZE,
        offset: (page - 1) * PAGE_SIZE,
        action: action === "all" ? undefined : action,
        q: query || undefined,
        from: localBoundary(fromDate, false),
        to: localBoundary(toDate, true),
      });
      setEntries(result.entries);
      setTotal(result.total);
    } catch (cause: unknown) {
      setEntries([]);
      setTotal(0);
      setError(cause instanceof Error ? cause.message : "审计读取失败");
    } finally {
      setLoading(false);
    }
  }, [action, fromDate, page, query, toDate]);

  useEffect(() => {
    void load();
  }, [load]);

  const pageCount = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const filtered = Boolean(query || action !== "all" || fromDate || toDate);

  const clear = (): void => {
    setQInput("");
    setQuery("");
    setAction("all");
    setFromDate("");
    setToDate("");
    setPage(1);
  };

  return (
    <>
      <PageHeader
        title="审计"
        description="所有写操作都会落一条记录，按时间倒序，可筛动作、对象与日期。"
        actions={
          <Button
            size="sm"
            variant="ghost"
            icon={<Icon name="refresh" size={14} />}
            onClick={() => void load()}
            loading={loading}
          >
            刷新
          </Button>
        }
      />

      <Card>
        <CardBody flush>
          <form
            className="ad-audit-filter"
            onSubmit={(event) => {
              event.preventDefault();
              setPage(1);
              setQuery(qInput.trim());
            }}
          >
            <div className="ad-search">
              <Icon name="search" size={14} />
              <Input
                placeholder="搜索对象或操作者"
                aria-label="搜索审计对象或操作者"
                value={qInput}
                onChange={(event) => setQInput(event.target.value)}
              />
            </div>

            <Select
              className="w-[9.5rem]"
              aria-label="按动作筛选"
              value={action}
              onChange={(next) => {
                setAction(next);
                setPage(1);
              }}
              options={[{ value: "all", label: "全部动作" }, ...AUDIT_ACTIONS]}
            />

            <label className="ad-audit-date">
              <span>从</span>
              <Input
                type="date"
                aria-label="起始日期"
                value={fromDate}
                onChange={(event) => {
                  setFromDate(event.target.value);
                  setPage(1);
                }}
              />
            </label>

            <label className="ad-audit-date">
              <span>到</span>
              <Input
                type="date"
                aria-label="结束日期"
                value={toDate}
                onChange={(event) => {
                  setToDate(event.target.value);
                  setPage(1);
                }}
              />
            </label>

            <div className="ad-toolbar__spacer" />
            <Button size="sm" type="submit" icon={<Icon name="filter" size={13} />}>
              筛选
            </Button>
            {filtered ? (
              <Button size="sm" variant="ghost" onClick={clear}>
                清除
              </Button>
            ) : null}
          </form>

          {error ? (
            <Empty
              icon={<Icon name="error" size={20} />}
              title="审计读取失败"
              hint={error}
              action={<Button onClick={() => void load()}>重试</Button>}
            />
          ) : (
            <DataTable
              rows={entries}
              columns={columns}
              rowKey={(entry) => entry.id}
              loading={loading}
              caption="审计日志"
              empty={
                <Empty
                  title={filtered ? "没有匹配的记录" : "还没有审计记录"}
                  hint={
                    filtered
                      ? "换一个动作、关键词或日期范围。"
                      : "第一次保存内容后，这里会出现记录。"
                  }
                />
              }
              footer={
                <div className="ad-audit-pager">
                  <span>
                    共 {total} 条 · 第 {page} / {pageCount} 页
                  </span>
                  <div className="ad-audit-pager__btns">
                    <IconButton
                      label="上一页"
                      disabled={page <= 1 || loading}
                      onClick={() => setPage((current) => Math.max(1, current - 1))}
                    >
                      <Icon name="chevronLeft" size={13} />
                    </IconButton>
                    <IconButton
                      label="下一页"
                      disabled={page >= pageCount || loading}
                      onClick={() => setPage((current) => Math.min(pageCount, current + 1))}
                    >
                      <Icon name="chevronRight" size={13} />
                    </IconButton>
                  </div>
                </div>
              }
            />
          )}
        </CardBody>
      </Card>
    </>
  );
}
