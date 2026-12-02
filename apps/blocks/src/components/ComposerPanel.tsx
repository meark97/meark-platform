import { useEffect, useMemo, useRef, useState } from "react";
import { Check, Copy, Trash2, X } from "lucide-react";
import type { Block, Stack } from "../types";
import { DEPS_LABELS, OUTPUT_LABELS, STACKS, STYLING_LABELS, CATEGORY_LABELS, labelOf } from "../lib/constants";
import { buildComposerPrompt, copyText, type ComposerProfile } from "../lib/composer";

interface ComposerPanelProps {
  open: boolean;
  blocks: Block[];
  stack: Stack;
  onStackChange: (stack: Stack) => void;
  onRemove: (slug: string) => void;
  onClear: () => void;
  onClose: () => void;
}

export function ComposerPanel({ open, blocks, stack, onStackChange, onRemove, onClear, onClose }: ComposerPanelProps) {
  const [title, setTitle] = useState("");
  const [styling, setStyling] = useState<ComposerProfile["styling"]>("css");
  const [deps, setDeps] = useState<ComposerProfile["deps"]>("zero");
  const [output, setOutput] = useState<ComposerProfile["output"]>("multi");
  const [copied, setCopied] = useState(false);
  const [copyError, setCopyError] = useState(false);
  const [outputKey, setOutputKey] = useState(0);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const copyTimer = useRef<number | undefined>(undefined);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!open || !dialog || dialog.open) return;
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
  }, [open]);

  const prompt = useMemo(
    () => buildComposerPrompt(blocks, { stack, styling, deps, output }, title),
    [blocks, stack, styling, deps, output, title],
  );

  useEffect(() => {
    setOutputKey((current) => current + 1);
  }, [blocks, stack, styling, deps, output]);

  useEffect(() => () => window.clearTimeout(copyTimer.current), []);

  useEffect(() => {
    setCopied(false);
    setCopyError(false);
  }, [prompt]);

  if (!open) return null;

  function requestClose(): void {
    dialogRef.current?.close();
  }

  async function onCopy(): Promise<void> {
    if (!prompt) return;
    const ok = await copyText(prompt);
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
      aria-labelledby="bk-composer-title"
      onClose={onClose}
      onClick={(event) => {
        if (event.target === event.currentTarget) requestClose();
      }}
      className="bl-composer"
    >
      <header className="bl-composer__head">
        <div>
          <h2 id="bk-composer-title">组合一份需求</h2>
          <p>
            {blocks.length} 块积木，生成一份可以直接交给 AI 的完整说明。
          </p>
        </div>
        <div className="bl-composer__head-actions">
          {blocks.length > 0 && (
            <button type="button" onClick={onClear} className="bl-composer__clear">
              <Trash2 size={14} /> 清空
            </button>
          )}
          <button type="button" onClick={requestClose} aria-label="关闭" className="bl-composer__close">
            <X size={20} />
          </button>
        </div>
      </header>

      <div className="bl-composer__body">
        <div className="bl-composer__rail">
          <div className="bl-composer__field">
            <label htmlFor="composer-title" className="bl-composer__label">
              页面主题
            </label>
            <input
              id="composer-title"
              data-autofocus
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              placeholder="例如：独立工作室官网首页"
              className="bl-composer__input"
            />
          </div>

          <div className="bl-composer__field">
            <span className="bl-composer__label">技术栈</span>
            <div className="bl-choice-grid">
              {STACKS.map((item) => (
                <button
                  key={item.value}
                  type="button"
                  onClick={() => onStackChange(item.value)}
                  aria-pressed={stack === item.value}
                  title={item.hint}
                  className="bl-choice"
                >
                  {item.label}
                </button>
              ))}
            </div>
            <p className="bl-composer__hint">{STACKS.find((item) => item.value === stack)?.hint}</p>
          </div>

          <div className="bl-composer__field bl-composer__field--triple">
            <SelectField
              label="依赖"
              value={deps}
              options={Object.entries(DEPS_LABELS)}
              onChange={(value) => setDeps(value as ComposerProfile["deps"])}
            />
            <SelectField
              label="样式"
              value={styling}
              options={Object.entries(STYLING_LABELS)}
              onChange={(value) => setStyling(value as ComposerProfile["styling"])}
            />
            <SelectField
              label="输出"
              value={output}
              options={Object.entries(OUTPUT_LABELS)}
              onChange={(value) => setOutput(value as ComposerProfile["output"])}
            />
          </div>

          <div className="bl-composer__field">
            <div className="bl-composer__label-row">
              <span className="bl-composer__label">已选积木</span>
              <span className="bl-composer__hint">按顺序排布</span>
            </div>
            {blocks.length > 0 ? (
              <ol className="bl-picked">
                {blocks.map((block, index) => (
                  <li key={block.slug} className="bl-picked__row">
                    <span className="bl-picked__index">{String(index + 1).padStart(2, "0")}</span>
                    <div className="bl-picked__name">
                      <p>{block.name}</p>
                      <span>{labelOf(CATEGORY_LABELS, block.meta.category ?? "")}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => onRemove(block.slug)}
                      aria-label={`移除「${block.name}」`}
                      className="bl-picked__remove"
                    >
                      <X size={15} />
                    </button>
                  </li>
                ))}
              </ol>
            ) : (
              <p className="bl-picked__empty">还没选积木。关掉面板，在卡片上的「+」或空格键加入。</p>
            )}
          </div>
        </div>

        <div className="bl-composer__output">
          <div className="bl-composer__output-head">
            <span className="bl-composer__label">生成结果</span>
            <div className="bl-composer__output-actions">
              <span className="bl-composer__hint">{prompt.length} 字</span>
              <button
                type="button"
                onClick={() => void onCopy()}
                disabled={!prompt}
                className="bl-composer__action"
              >
                {copied ? <Check size={14} /> : <Copy size={14} />}
                {copied ? "已复制" : "复制全文"}
              </button>
            </div>
          </div>
          <textarea
            key={outputKey}
            id="composer-output"
            readOnly
            value={prompt || "选 1 块以上积木后，这里会生成完整 prompt。"}
            className="bl-composer__text"
          />
        </div>
      </div>

      <div className={`bl-toast${copied || copyError ? " bl-toast--in" : ""}`} role="status" aria-live="polite">
        {copied ? "组合文本已复制" : copyError ? "复制失败，请手动选择" : ""}
      </div>
    </dialog>
  );
}

interface SelectFieldProps {
  label: string;
  value: string;
  options: Array<[string, string]>;
  onChange: (value: string) => void;
}

function SelectField({ label, value, options, onChange }: SelectFieldProps) {
  return (
    <label className="bl-composer__select-field">
      <span className="bl-composer__label">{label}</span>
      <select value={value} onChange={(event) => onChange(event.target.value)} className="bl-select">
        {options.map(([key, text]) => (
          <option key={key} value={key}>
            {text}
          </option>
        ))}
      </select>
    </label>
  );
}
