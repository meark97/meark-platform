import { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { api, type AuditEntry } from "../lib/api";
import { auditActionLabel } from "../lib/audit";
import { formatRelative } from "../lib/format";
import { cn } from "../lib/cn";
import { Icon } from "./icons";

const SEEN_KEY = "meark.notice.seen";

function readSeen(): number | null {
  try {
    const raw = localStorage.getItem(SEEN_KEY);
    if (!raw) return null;
    const value = Number(raw);
    return Number.isFinite(value) ? value : null;
  } catch {
    return null;
  }
}

function writeSeen(id: number): void {
  try {
    localStorage.setItem(SEEN_KEY, String(id));
  } catch {
    /* 隐私模式写不进去，本次会话内仍然按内存值运行 */
  }
}

export function NotificationBell({ onOpen }: { onOpen?: () => void }) {
  const [open, setOpen] = useState(false);
  const [entries, setEntries] = useState<AuditEntry[]>([]);
  const [seen, setSeen] = useState<number | null>(() => readSeen());
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const wrapRef = useRef<HTMLDivElement>(null);
  const loadingRef = useRef(false);
  const seenRef = useRef<number | null>(seen);

  const load = useCallback(async (): Promise<void> => {
    if (loadingRef.current) return;
    loadingRef.current = true;
    setLoading(true);
    setError("");
    try {
      const result = await api.audit({ limit: 20 });
      setEntries(result.entries);
      const latest = result.entries[0]?.id;
      if (seenRef.current === null && latest !== undefined) {
        seenRef.current = latest;
        setSeen(latest);
        writeSeen(latest);
      }
    } catch (cause: unknown) {
      setError(cause instanceof Error ? cause.message : "通知加载失败");
    } finally {
      loadingRef.current = false;
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
    const timer = window.setInterval(() => {
      if (document.visibilityState === "visible") void load();
    }, 60_000);
    const onFocus = (): void => {
      void load();
    };
    window.addEventListener("focus", onFocus);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener("focus", onFocus);
    };
  }, [load]);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: MouseEvent): void => {
      if (!(event.target instanceof Node) || !wrapRef.current?.contains(event.target)) {
        setOpen(false);
      }
    };
    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  const unread = seen === null ? 0 : entries.filter((entry) => entry.id > seen).length;
  const badge = unread > 9 ? "9+" : unread > 0 ? String(unread) : "";

  const markAllRead = (): void => {
    const latest = entries[0]?.id;
    if (latest === undefined) return;
    seenRef.current = latest;
    setSeen(latest);
    writeSeen(latest);
  };

  return (
    <div className="ad-menu-wrap" ref={wrapRef}>
      <button
        type="button"
        className={cn("ad-iconbtn", open && "is-open")}
        aria-label={unread > 0 ? `通知，${unread} 条未读` : "通知"}
        aria-haspopup="true"
        aria-expanded={open}
        onClick={() => {
          const next = !open;
          setOpen(next);
          if (next) {
            onOpen?.();
            void load();
          }
        }}
      >
        <Icon name="bell" size={16} />
        {badge ? (
          <span className="ad-notice__badge" aria-hidden="true">
            {badge}
          </span>
        ) : null}
      </button>

      {open ? (
        <div className="ad-pop ad-pop--wide ad-notice" role="group" aria-label="通知">
          <div className="ad-pop__head ad-notice__head">
            <div>
              <p className="ad-pop__title">通知</p>
              <span className="ad-pop__meta">
                {loading
                  ? "正在读取审计…"
                  : unread > 0
                    ? `${unread} 条未读 · 最近 20 条审计`
                    : "最近 20 条审计"}
              </span>
            </div>
            {unread > 0 ? (
              <button type="button" className="ad-notice__read" onClick={markAllRead}>
                全部已读
              </button>
            ) : null}
          </div>

          {error ? (
            <div className="ad-notice__state">
              <p>通知加载失败</p>
              <span>{error}</span>
              <button type="button" className="ad-notice__retry" onClick={() => void load()}>
                重试
              </button>
            </div>
          ) : entries.length === 0 ? (
            <div className="ad-pop__empty">
              <Icon name="bell" size={16} />
              <p>{loading ? "正在读取通知" : "暂无通知"}</p>
              <span>写操作会先进入审计，再显示在这里。</span>
            </div>
          ) : (
            <ul className="ad-notice__list">
              {entries.slice(0, 6).map((entry) => (
                <li key={entry.id}>
                  <Link className="ad-notice__item" to="/audit" onClick={() => setOpen(false)}>
                    <span
                      className={cn(
                        "ad-notice__dot",
                        seen !== null && entry.id > seen && "is-unread",
                      )}
                      aria-hidden="true"
                    />
                    <span className="ad-notice__body">
                      <span className="ad-notice__action">{auditActionLabel(entry.action)}</span>
                      <span className="ad-notice__target">{entry.target || "—"}</span>
                    </span>
                    <span className="ad-notice__time">{formatRelative(entry.createdAt)}</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}

          <Link className="ad-pop__item ad-notice__all" to="/audit" onClick={() => setOpen(false)}>
            <Icon name="audit" size={14} />
            查看审计日志
          </Link>
        </div>
      ) : null}
    </div>
  );
}
