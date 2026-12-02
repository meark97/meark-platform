import { useEffect, useRef, useState } from "react";
import { Check, Copy, ExternalLink, Plus, X } from "lucide-react";
import type { Block } from "../types";
import { metaList, metaParams } from "../types";
import { CATEGORY_LABELS, FEEL_LABELS, SCENE_LABELS, labelOf } from "../lib/constants";
import { copyText } from "../lib/composer";

interface BlockDrawerProps {
  block: Block | null;
  selected: boolean;
  onClose: () => void;
  onToggle: () => void;
}

export function BlockDrawer({ block, selected, onClose, onToggle }: BlockDrawerProps) {
  const [copied, setCopied] = useState(false);
  const [copyError, setCopyError] = useState(false);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const copyTimer = useRef<number | undefined>(undefined);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!block || !dialog || dialog.open) return;
    dialog.showModal();
    dialog.querySelector<HTMLElement>("[data-autofocus]")?.focus();

    const body = document.body;
    const root = document.documentElement;
    const previousOverflow = body.style.overflow;
    const previousGutter = root.style.scrollbarGutter;
    root.style.scrollbarGutter = "stable";
    body.style.overflow = "hidden";
    return () => {
      body.style.overflow = previousOverflow;
      root.style.scrollbarGutter = previousGutter;
    };
  }, [block?.slug]);

  useEffect(() => {
    setCopied(false);
    setCopyError(false);
  }, [block?.slug]);

  useEffect(() => () => window.clearTimeout(copyTimer.current), []);

  if (!block) return null;

  const params = metaParams(block.meta);
  const a11y = block.meta.a11y ?? "";
  const notFor = metaList(block.meta, "notFor");
  const aka = metaList(block.meta, "aka");
  const feel = metaList(block.meta, "feel");
  const scenes = metaList(block.meta, "scenes");
  const demoUrl = `/effects/${block.demoKey}`;

  function requestClose(): void {
    dialogRef.current?.close();
  }

  async function onCopy(text: string): Promise<void> {
    const ok = await copyText(text);
    window.clearTimeout(copyTimer.current);
    setCopied(ok);
    setCopyError(!ok);
    copyTimer.current = window.setTimeout(() => {
      setCopied(false);
      setCopyError(false);
    }, 1600);
  }

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="bk-drawer-title"
      onClose={onClose}
      onClick={(event) => {
        if (event.target === event.currentTarget) requestClose();
      }}
      className="bl-sheet"
    >
      <header className="bl-sheet__head">
        <div className="bl-sheet__topline">
          <p className="bl-sheet__kicker">
            {labelOf(CATEGORY_LABELS, block.meta.category ?? "")}
            {scenes.length > 0 && ` · ${scenes.map((scene) => labelOf(SCENE_LABELS, scene)).join(" / ")}`}
          </p>
          <button
            type="button"
            data-autofocus
            onClick={requestClose}
            aria-label="关闭"
            className="bl-sheet__close"
          >
            <X size={20} />
          </button>
        </div>
        <h2 id="bk-drawer-title" className="bl-sheet__title">
          {block.name}
        </h2>
        {aka.length > 0 && <p className="bl-sheet__aka">{aka.join(" / ")}</p>}
        <p className="bl-sheet__summary">{block.summary || "该积木没有写一句话摘要。"}</p>
      </header>

      <div className="bl-sheet__scroll">
        <section className="bl-sheet__section">
          <div className="bl-sheet__stage">
            <iframe
              src={demoUrl}
              title={`${block.name} 实时演示`}
              sandbox="allow-scripts allow-forms"
              className="bl-sheet__iframe"
            />
          </div>
          <div className="bl-sheet__caption">
            <p>{block.name} · 实时演示</p>
            <a href={demoUrl} target="_blank" rel="noreferrer">
              全屏打开 <ExternalLink size={14} />
            </a>
          </div>
        </section>

        <section className="bl-sheet__section">
          <SectionTitle>参数</SectionTitle>
          {params.length > 0 ? (
            <div className="bl-spec-table">
              <div className="bl-spec-table__head" aria-hidden="true">
                <span>参数</span>
                <span>说明</span>
                <span>默认</span>
              </div>
              {params.map((param) => (
                <div key={param.key} className="bl-spec-table__row">
                  <code>{`{{${param.key}}}`}</code>
                  <span>{param.label}</span>
                  <span className="bl-spec-table__value">
                    {String(param.default)}
                    {param.unit ?? ""}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <p className="bl-sheet__muted">这块没有可调参数。</p>
          )}
          {feel.length > 0 && (
            <p className="bl-sheet__feel">
              <span>手感</span>
              {feel.map((item) => labelOf(FEEL_LABELS, item)).join(" / ")}
            </p>
          )}
        </section>

        <section className="bl-sheet__section">
          <SectionTitle>无障碍与边界</SectionTitle>
          <dl className="bl-facts">
            <div>
              <dt>无障碍</dt>
              <dd>{a11y || "未标注。"}</dd>
            </div>
            <div>
              <dt>不要用在这些场景</dt>
              <dd>
                {notFor.length > 0 ? (
                  <ul className="bl-facts__list">
                    {notFor.map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                ) : (
                  "未标注。"
                )}
              </dd>
            </div>
          </dl>
        </section>

        <section className="bl-sheet__section">
          <div className="bl-sheet__section-head">
            <SectionTitle>实现规格</SectionTitle>
            <button type="button" onClick={() => void onCopy(block.prompt)} className="bl-sheet__action">
              {copied ? <Check size={14} /> : <Copy size={14} />}
              {copied ? "已复制" : "复制规格"}
            </button>
          </div>
          <pre className="bl-sheet__spec">{block.prompt}</pre>
          <p className="bl-sheet__muted">更新于 {block.updatedAt.slice(0, 10)}</p>
        </section>
      </div>

      <footer className="bl-sheet__footer">
        <button
          type="button"
          onClick={onToggle}
          className={`bl-sheet__cta${selected ? " bl-sheet__cta--selected" : ""}`}
          aria-pressed={selected}
        >
          {selected ? <Check size={16} /> : <Plus size={16} />}
          {selected ? "已加入组合，点击移出" : "加入组合"}
        </button>
      </footer>

      <div className={`bl-toast${copied || copyError ? " bl-toast--in" : ""}`} role="status" aria-live="polite">
        {copied ? "规格已复制" : copyError ? "复制失败，请手动选择" : ""}
      </div>
    </dialog>
  );
}

function SectionTitle({ children }: { children: React.ReactNode }) {
  return <h3 className="bl-sheet__section-title">{children}</h3>;
}
