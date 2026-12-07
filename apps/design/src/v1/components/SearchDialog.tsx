import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from "react";
import { COMPONENT_COUNTS, COMPONENT_LIBRARY } from "../data/components";
import { navigate } from "../router";
import { Icon } from "./Icon";

interface SearchEntry {
  id: string;
  group: "页面" | "组件";
  title: string;
  meta: string;
  href: string;
  keywords: string;
}

const PAGE_ENTRIES: SearchEntry[] = [
  {
    id: "page-home",
    group: "页面",
    title: "总览",
    meta: "MeArk Design 首页",
    href: "/",
    keywords: "home overview 首页 总览",
  },
  {
    id: "page-colors",
    group: "页面",
    title: "Colors",
    meta: "颜色 token、对比度与色板",
    href: "/colors",
    keywords: "colors color token 色彩 颜色 色板",
  },
  {
    id: "page-colors-editor",
    group: "页面",
    title: "Colors 工作台",
    meta: "编辑暗色，自动推导亮色",
    href: "/colors/editor",
    keywords: "colors editor 工作台 编辑器 预设",
  },
  {
    id: "page-icons",
    group: "页面",
    title: "Icons",
    meta: "24×24 线性图标库",
    href: "/icons",
    keywords: "icons icon 图标 线性",
  },
  {
    id: "page-tokens",
    group: "页面",
    title: "Tokens",
    meta: "字号、间距与 manifest",
    href: "/tokens",
    keywords: "tokens token 字号 间距 manifest",
  },
  {
    id: "page-components",
    group: "页面",
    title: "Components",
    meta: `${COMPONENT_COUNTS.total} 个基础组件与用法`,
    href: "/components",
    keywords: "components 组件 button input select switch slider dialog dropdown tabs pagination toast tooltip",
  },
  {
    id: "page-motion",
    group: "页面",
    title: "Motion",
    meta: "动效 token、反馈与进出场",
    href: "/motion",
    keywords: "motion 动效 动画 duration easing reduced",
  },
];

const COMPONENT_ENTRIES: SearchEntry[] = COMPONENT_LIBRARY.map((component) => ({
  id: `component-${component.slug}`,
  group: "组件",
  title: `${component.name} · ${component.title}`,
  meta: `${component.category} · ${component.summary}`,
  href: `/components/${component.slug}`,
  keywords: [
    component.slug,
    component.name,
    component.title,
    component.category,
    component.summary,
    component.tags.join(" "),
  ].join(" "),
}));

const ENTRIES = [...PAGE_ENTRIES, ...COMPONENT_ENTRIES];

function isEditableTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  return (
    target.isContentEditable ||
    target.tagName === "INPUT" ||
    target.tagName === "TEXTAREA" ||
    target.tagName === "SELECT"
  );
}

export function SearchDialog() {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);

  const normalizedQuery = query.trim().toLowerCase();
  const results = useMemo(() => {
    if (!normalizedQuery) return ENTRIES;
    return ENTRIES
      .map((entry, index) => {
        const title = entry.title.toLowerCase();
        const meta = entry.meta.toLowerCase();
        const keywords = entry.keywords.toLowerCase();
        let score = Number.POSITIVE_INFINITY;
        if (title === normalizedQuery) score = 0;
        else if (title.startsWith(normalizedQuery)) score = 1;
        else if (title.includes(normalizedQuery)) score = 2;
        else if (meta.includes(normalizedQuery)) score = 3;
        else if (keywords.includes(normalizedQuery)) score = 4;
        return { entry, index, score };
      })
      .filter((item) => Number.isFinite(item.score))
      .sort((a, b) => a.score - b.score || a.index - b.index)
      .map((item) => item.entry);
  }, [normalizedQuery]);

  const active = results[activeIndex];

  useEffect(() => {
    setActiveIndex(0);
  }, [normalizedQuery]);

  const openSearch = () => {
    const dialog = dialogRef.current;
    if (!dialog || dialog.open) return;
    setQuery("");
    setActiveIndex(0);
    dialog.showModal();
  };

  const closeSearch = () => {
    dialogRef.current?.close();
  };

  useEffect(() => {
    const onKeyDown = (event: globalThis.KeyboardEvent) => {
      const command = (event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k";
      const slash = event.key === "/" && !isEditableTarget(event.target);
      if (!command && !slash) return;
      event.preventDefault();
      openSearch();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const select = (href: string) => {
    navigate(href);
    closeSearch();
  };

  const onInputKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Escape") {
      event.preventDefault();
      closeSearch();
      return;
    }
    if (event.key === "ArrowDown") {
      event.preventDefault();
      if (results.length > 0) setActiveIndex((index) => (index + 1) % results.length);
      return;
    }
    if (event.key === "ArrowUp") {
      event.preventDefault();
      if (results.length > 0) setActiveIndex((index) => (index - 1 + results.length) % results.length);
      return;
    }
    if (event.key === "Enter" && active) {
      event.preventDefault();
      select(active.href);
    }
  };

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        className="bl-header__search"
        aria-label="搜索文档"
        aria-haspopup="dialog"
        aria-keyshortcuts="/ Control+K Meta+K"
        onClick={openSearch}
      >
        <Icon name="search" size={16} />
        <span>搜索文档...</span>
        <kbd>/</kbd>
      </button>

      <dialog
        ref={dialogRef}
        className="bl-search-dialog"
        aria-label="搜索文档"
        onClose={() => {
          setQuery("");
          triggerRef.current?.focus();
        }}
        onClick={(event) => {
          if (event.target === event.currentTarget) closeSearch();
        }}
      >
        <div className="bl-search-dialog__inner">
          <div className="bl-search-dialog__field">
            <Icon name="search" size={18} />
            <input
              type="search"
              value={query}
              placeholder="搜索页面、组件、token..."
              aria-label="搜索文档"
              role="combobox"
              aria-expanded="true"
              aria-controls={results.length > 0 ? "search-results" : undefined}
              aria-autocomplete="list"
              aria-activedescendant={active ? `search-result-${active.id}` : undefined}
              autoFocus
              onChange={(event) => setQuery(event.target.value)}
              onKeyDown={onInputKeyDown}
            />
            <button type="button" className="bl-search-dialog__close" aria-label="关闭搜索" onClick={closeSearch}>
              <Icon name="close" size={18} />
            </button>
          </div>

          {results.length === 0 ? (
            <p className="bl-search-dialog__empty">没有匹配的页面或组件。</p>
          ) : (
            <ul id="search-results" className="bl-search-dialog__results" role="listbox" aria-label="搜索结果">
              {results.map((entry, index) => (
                <li key={entry.id} role="presentation">
                  {index === 0 || results[index - 1]?.group !== entry.group ? (
                    <p className="bl-search-dialog__group" role="presentation">{entry.group}</p>
                  ) : null}
                  <button
                    type="button"
                    id={`search-result-${entry.id}`}
                    role="option"
                    aria-selected={index === activeIndex}
                    className="bl-search-dialog__result"
                    onMouseEnter={() => setActiveIndex(index)}
                    onClick={() => select(entry.href)}
                  >
                    <Icon name={entry.group === "组件" ? "component" : "book"} size={16} />
                    <span className="bl-search-dialog__copy">
                      <strong>{entry.title}</strong>
                      <small>{entry.meta}</small>
                    </span>
                    <Icon name="arrow-up-right" size={14} />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </dialog>
    </>
  );
}
