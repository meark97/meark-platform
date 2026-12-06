import { useEffect, useMemo, useRef, useState } from "react";
import { PageHeader } from "../components/PageHeader";
import { Icon } from "../components/Icon";
import { Toast } from "../components/Toast";
import {
  ICON_CATEGORIES,
  ICON_LIBRARY,
  ICON_TAGS,
  iconReact,
  iconSvg,
  toReactName,
} from "../data/icons";
import { BASE_TOKENS } from "../data/tokens";
import { parseColor, toHex } from "../lib/color";
import { copyText, downloadText } from "../lib/download";
import { useTransientMessage } from "../lib/toast";
import { Link } from "../router";
import type { IconDefinition } from "../types";

const SIZES = [16, 20, 24, 32] as const;

function defaultIconColor(): string {
  const parsed = parseColor(BASE_TOKENS["--mk-accent"] ?? "");
  return parsed ? toHex(parsed) : toHex({ r: 0, g: 0, b: 0, a: 1 });
}

function matches(icon: IconDefinition, query: string, category: string, tag: string): boolean {
  if (category !== "all" && icon.category !== category) return false;
  if (tag !== "all" && !icon.tags.includes(tag)) return false;
  if (!query) return true;
  const haystack = `${icon.slug} ${icon.title} ${icon.description} ${icon.tags.join(" ")}`.toLowerCase();
  return haystack.includes(query);
}

export function IconsPage() {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("all");
  const [tag, setTag] = useState("all");
  const [selectedSlug, setSelectedSlug] = useState<string | null>(null);
  const [size, setSize] = useState<(typeof SIZES)[number]>(24);
  const [useCurrentColor, setUseCurrentColor] = useState(true);
  const [customColor, setCustomColor] = useState(defaultIconColor);
  const [codeTab, setCodeTab] = useState<"svg" | "react">("svg");
  const [message, showMessage] = useTransientMessage();
  const dialogRef = useRef<HTMLDialogElement>(null);

  const normalizedQuery = query.trim().toLowerCase();
  const filtered = useMemo(
    () => ICON_LIBRARY.filter((icon) => matches(icon, normalizedQuery, category, tag)),
    [normalizedQuery, category, tag],
  );
  const selectedIcon = selectedSlug ? ICON_LIBRARY.find((icon) => icon.slug === selectedSlug) : undefined;
  const outputColor = useCurrentColor ? "currentColor" : customColor;
  const code = selectedIcon
    ? codeTab === "svg"
      ? iconSvg(selectedIcon, { size, color: outputColor })
      : iconReact(selectedIcon)
    : "";

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (selectedIcon && !dialog.open) dialog.showModal();
  }, [selectedIcon]);

  const closeDrawer = () => {
    dialogRef.current?.close();
    setSelectedSlug(null);
  };

  const copyCode = async () => {
    if (!selectedIcon) return;
    const copied = await copyText(code);
    showMessage(copied ? `已复制 ${codeTab === "svg" ? "SVG" : "React"} 代码。` : "复制失败，请手动选择代码。");
  };

  const downloadIcon = () => {
    if (!selectedIcon) return;
    downloadText(`${selectedIcon.slug}.svg`, iconSvg(selectedIcon, { size, color: outputColor }), "image/svg+xml;charset=utf-8");
    showMessage(`已下载 ${selectedIcon.slug}.svg。`);
  };

  return (
    <div className="bl-page">
      <PageHeader
        title="Icons"
        lead="一套自己画的线性图标。24×24、1.5 描边、圆头端点、currentColor。站内所有 UI 图标都必须来自这里。"
        actions={
          <LinkToTokens />
        }
        meta={
          <div className="bl-stats">
            <div>
              <strong>{ICON_LIBRARY.length}</strong>
              <span>图标</span>
            </div>
            <div>
              <strong>{ICON_CATEGORIES.length}</strong>
              <span>分类</span>
            </div>
            <div>
              <strong>24</strong>
              <span>viewBox</span>
            </div>
            <div>
              <strong>1.5</strong>
              <span>描边</span>
            </div>
          </div>
        }
      />

      <div className="bl-toolbar">
        <label className="bl-search">
          <Icon name="search" size={18} />
          <span className="bl-visually-hidden">搜索图标</span>
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="搜索名称、slug、标签"
          />
        </label>
        <div className="bl-select-group">
          <label>
            <span>分类</span>
            <select value={category} onChange={(event) => setCategory(event.target.value)}>
              <option value="all">全部分类</option>
              {ICON_CATEGORIES.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </label>
          <label>
            <span>标签</span>
            <select value={tag} onChange={(event) => setTag(event.target.value)}>
              <option value="all">全部标签</option>
              {ICON_TAGS.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </label>
        </div>
      </div>

      <p className="bl-result-line">
        {filtered.length} 个图标
        {category !== "all" && <span> · {category}</span>}
        {tag !== "all" && <span> · #{tag}</span>}
      </p>

      {filtered.length === 0 ? (
        <div className="bl-empty">
          <Icon name="search" size={24} />
          <h2>没有匹配的图标</h2>
          <p>换一个关键词，或清空分类和标签筛选。</p>
        </div>
      ) : (
        <div className="bl-icon-grid">
          {filtered.map((icon) => (
            <button
              key={icon.slug}
              type="button"
              className="bl-icon-card"
              aria-label={`打开 ${icon.title} 图标详情`}
              onClick={() => {
                setSelectedSlug(icon.slug);
                setCodeTab("svg");
              }}
            >
              <span className="bl-icon-card__glyph">
                <Icon name={icon.slug} size={28} />
              </span>
              <span className="bl-icon-card__title">{icon.title}</span>
              <code>{icon.slug}</code>
              <span className="bl-icon-card__meta">{icon.category}</span>
            </button>
          ))}
        </div>
      )}

      <dialog
        ref={dialogRef}
        className="bl-drawer"
        aria-labelledby="icon-drawer-title"
        onClose={() => setSelectedSlug(null)}
        onClick={(event) => {
          if (event.target === event.currentTarget) closeDrawer();
        }}
      >
        {selectedIcon && (
          <>
            <header className="bl-drawer__head">
              <div>
                <p className="bl-kicker">ICON / {selectedIcon.category}</p>
                <h2 id="icon-drawer-title">{selectedIcon.title}</h2>
                <code>{selectedIcon.slug}</code>
              </div>
              <button type="button" className="bl-icon-button" aria-label="关闭图标详情" autoFocus onClick={closeDrawer}>
                <Icon name="close" size={20} />
              </button>
            </header>

            <div className="bl-drawer__preview" style={{ color: outputColor === "currentColor" ? "var(--mk-text)" : outputColor }}>
              <Icon name={selectedIcon.slug} size={64} />
            </div>

            <p className="bl-drawer__description">{selectedIcon.description}</p>

            <div className="bl-drawer__section">
              <h3>尺寸</h3>
              <div className="bl-segmented" role="group" aria-label="图标尺寸">
                {SIZES.map((value) => (
                  <button
                    key={value}
                    type="button"
                    className={size === value ? "bl-segmented__button is-active" : "bl-segmented__button"}
                    aria-pressed={size === value}
                    onClick={() => setSize(value)}
                  >
                    {value}
                  </button>
                ))}
              </div>
            </div>

            <div className="bl-drawer__section">
              <h3>颜色</h3>
              <div className="bl-color-control">
                <button
                  type="button"
                  className={useCurrentColor ? "bl-chip is-active" : "bl-chip"}
                  aria-pressed={useCurrentColor}
                  onClick={() => setUseCurrentColor(true)}
                >
                  currentColor
                </button>
                <label className="bl-color-input">
                  <span className="bl-visually-hidden">自定义图标颜色</span>
                  <input
                    type="color"
                    value={customColor}
                    onChange={(event) => {
                      setCustomColor(event.target.value);
                      setUseCurrentColor(false);
                    }}
                  />
                  <code>{useCurrentColor ? "自定义" : customColor}</code>
                </label>
              </div>
            </div>

            <div className="bl-drawer__section">
              <div className="bl-code-tabs" role="tablist" aria-label="代码格式">
                <button
                  type="button"
                  role="tab"
                  aria-selected={codeTab === "svg"}
                  className={codeTab === "svg" ? "bl-code-tabs__button is-active" : "bl-code-tabs__button"}
                  onClick={() => setCodeTab("svg")}
                >
                  SVG
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={codeTab === "react"}
                  className={codeTab === "react" ? "bl-code-tabs__button is-active" : "bl-code-tabs__button"}
                  onClick={() => setCodeTab("react")}
                >
                  React
                </button>
              </div>
              <pre className="bl-code-block"><code>{code}</code></pre>
              <div className="bl-drawer__actions">
                <button type="button" className="bl-button" onClick={copyCode}>
                  <Icon name="copy" size={16} />
                  复制 {codeTab === "svg" ? "SVG" : "React"}
                </button>
                <button type="button" className="bl-button" onClick={downloadIcon}>
                  <Icon name="download" size={16} />
                  下载 SVG
                </button>
              </div>
            </div>

            <dl className="bl-meta-list">
              <div>
                <dt>分类</dt>
                <dd>{selectedIcon.category}</dd>
              </div>
              <div>
                <dt>React 名称</dt>
                <dd>{toReactName(selectedIcon.slug)}</dd>
              </div>
              <div>
                <dt>标签</dt>
                <dd>{selectedIcon.tags.join(", ")}</dd>
              </div>
              <div>
                <dt>规格</dt>
                <dd>24×24 / 1.5 描边 / 无填充</dd>
              </div>
            </dl>
          </>
        )}
      </dialog>

      <Toast message={message} />
    </div>
  );
}

function LinkToTokens() {
  return (
    <Link className="bl-button" to="/tokens">
      <Icon name="type" size={16} />
      查看 Tokens
    </Link>
  );
}
