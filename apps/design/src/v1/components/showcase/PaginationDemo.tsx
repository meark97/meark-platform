import { useState } from "react";
import { Icon } from "../Icon";

type PageItem = number | "ellipsis";

function buildPages(current: number, total: number): PageItem[] {
  if (total <= 5) return Array.from({ length: total }, (_, index) => index + 1);
  if (current <= 3) return [1, 2, 3, 4, "ellipsis", total];
  if (current >= total - 2) return [1, "ellipsis", total - 3, total - 2, total - 1, total];
  return [1, "ellipsis", current - 1, current, current + 1, "ellipsis", total];
}

export function PaginationDemo() {
  const total = 8;
  const [page, setPage] = useState(3);
  const items = buildPages(page, total);

  return (
    <div className="ui-demo-stack">
      <nav className="ui-pagination" aria-label="分页">
        <button
          type="button"
          className="ui-pagination__button ui-pagination__button--nav"
          aria-label="上一页"
          disabled={page === 1}
          onClick={() => setPage((value) => Math.max(1, value - 1))}
        >
          <Icon name="arrow-left" size={16} />
        </button>
        {items.map((item, index) => (
          item === "ellipsis" ? (
            <span className="ui-pagination__ellipsis" aria-hidden="true" key={`ellipsis-${index}`}>…</span>
          ) : (
            <button
              key={item}
              type="button"
              className="ui-pagination__button"
              aria-label={`第 ${item} 页`}
              aria-current={item === page ? "page" : undefined}
              onClick={() => setPage(item)}
            >
              {item}
            </button>
          )
        ))}
        <button
          type="button"
          className="ui-pagination__button ui-pagination__button--nav"
          aria-label="下一页"
          disabled={page === total}
          onClick={() => setPage((value) => Math.min(total, value + 1))}
        >
          <Icon name="chevron-right" size={16} />
        </button>
      </nav>
      <p className="ui-demo-note" aria-live="polite">第 {page} / {total} 页</p>
    </div>
  );
}
