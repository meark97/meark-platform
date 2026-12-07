import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent as ReactKeyboardEvent } from "react";
import { PageHeader } from "../components/PageHeader";
import { Icon } from "../components/Icon";
import { Toast } from "../components/Toast";
import {
  MOTION_CODE,
  MOTION_COUNTS,
  MOTION_DURATIONS,
  MOTION_EASE,
  MOTION_PATTERNS,
  MOTION_RULES,
  type MotionDuration,
} from "../data/motion";
import { copyText } from "../lib/download";
import { useTransientMessage } from "../lib/toast";

type CodeTab = "tokens" | "sequence" | "dialog";

const CODE_TABS: Array<{ id: CodeTab; label: string }> = [
  { id: "tokens", label: "Tokens" },
  { id: "sequence", label: "顺序出现" },
  { id: "dialog", label: "对话框" },
];

const SEQUENCE_ROWS = [
  { title: "打开命令面板", meta: "用户按下 / 或 Cmd + K" },
  { title: "输入组件名", meta: "结果随输入更新" },
  { title: "选中结果", meta: "路由切换，焦点回到主内容" },
  { title: "关闭面板", meta: "Esc 或再次点击触发按钮" },
];

function useSystemReducedMotion(): boolean {
  const [reduced, setReduced] = useState(
    () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches,
  );

  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const onChange = (event: MediaQueryListEvent) => setReduced(event.matches);
    setReduced(media.matches);
    media.addEventListener("change", onChange);
    return () => media.removeEventListener("change", onChange);
  }, []);

  return reduced;
}

export function MotionPage() {
  const systemReduced = useSystemReducedMotion();
  const [manualReduced, setManualReduced] = useState(false);
  const reduced = systemReduced || manualReduced;
  const [duration, setDuration] = useState<MotionDuration>(MOTION_DURATIONS[1]);
  const [run, setRun] = useState(0);
  const [sequenceRun, setSequenceRun] = useState(0);
  const [codeTab, setCodeTab] = useState<CodeTab>("tokens");
  const [message, showMessage] = useTransientMessage();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const dialogTriggerRef = useRef<HTMLButtonElement>(null);

  const playDuration = (next: MotionDuration) => {
    setDuration(next);
    setRun((value) => value + 1);
  };

  const replaySequence = () => {
    setSequenceRun((value) => value + 1);
  };

  const openDialog = () => {
    dialogRef.current?.showModal();
  };

  const closeDialog = () => {
    dialogRef.current?.close();
    dialogTriggerRef.current?.focus();
  };

  const trapDialogFocus = (event: ReactKeyboardEvent<HTMLDialogElement>) => {
    if (event.key !== "Tab") return;

    const focusable = Array.from(
      event.currentTarget.querySelectorAll<HTMLElement>(
        'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
      ),
    );
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (!first || !last) return;

    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  };

  const copyCode = async () => {
    const copied = await copyText(MOTION_CODE[codeTab]);
    showMessage(copied ? "已复制 Motion 代码。" : "复制失败，请手动选择代码。");
  };

  return (
    <div className="bl-page bl-motion" data-motion={reduced ? "reduced" : "full"}>
      <PageHeader
        title="Motion"
        lead="动效不是装饰。它只解释状态之间的变化：刚才发生了什么，接下来会去哪里，现在能不能操作。"
        actions={
          <>
            <button type="button" className="bl-button" onClick={replaySequence}>
              <Icon name="reset" size={16} />
              重播顺序
            </button>
            <button
              type="button"
              className="bl-motion-toggle"
              aria-pressed={reduced}
              aria-label={systemReduced ? "系统已开启减少动效" : "切换减少动效预览"}
              title={systemReduced ? "系统已开启减少动效" : "切换减少动效预览"}
              disabled={systemReduced}
              onClick={() => setManualReduced((value) => !value)}
            >
              <Icon name="motion" size={16} />
              减少动效
              <span aria-hidden="true">{reduced ? "开" : "关"}</span>
            </button>
          </>
        }
        meta={
          <div className="bl-stats">
            <div>
              <strong>{MOTION_COUNTS.durations}</strong>
              <span>时长档</span>
            </div>
            <div>
              <strong>{MOTION_COUNTS.patterns}</strong>
              <span>场景</span>
            </div>
            <div>
              <strong>{MOTION_COUNTS.tokens}</strong>
              <span>动效 token</span>
            </div>
            <div>
              <strong>v0.5.1</strong>
              <span>Motion v0.1</span>
            </div>
          </div>
        }
      />

      <section className="bl-motion-section" aria-labelledby="motion-rhythm-title">
        <div className="bl-section-head">
          <h2 id="motion-rhythm-title">先有节奏</h2>
          <p>同一段状态变化，只用三档时长。短反馈不拖，界面切换不抢，进出场留出呼吸。</p>
        </div>

        <div className="bl-motion-rhythm">
          <div className="bl-motion-rhythm__choices" role="group" aria-label="选择动效时长">
            {MOTION_DURATIONS.map((item) => (
              <button
                key={item.id}
                type="button"
                className="bl-motion-duration"
                aria-pressed={duration.id === item.id}
                onClick={() => playDuration(item)}
              >
                <span className="bl-motion-duration__label">{item.label}</span>
                <strong>{item.value}</strong>
                <small>{item.token}</small>
              </button>
            ))}
          </div>

          <div className="bl-motion-rhythm__stage">
            <div className="bl-motion-rhythm__axis" aria-hidden="true">
              <span>0</span>
              <span>{duration.value}</span>
            </div>
            <div className="bl-motion-rhythm__track" aria-hidden="true">
              <span
                key={run}
                className="bl-motion-rhythm__fill"
                data-duration={duration.id}
              />
              <span className="bl-motion-rhythm__dot" />
            </div>
            <p className="bl-motion-rhythm__caption">
              <strong>{duration.label} · {duration.value}</strong>
              <span>{duration.usage}</span>
            </p>
            <p className="bl-visually-hidden" aria-live="polite">
              当前时长 {duration.value}，{duration.usage}
            </p>
          </div>

          <div className="bl-motion-rhythm__curve">
            <span className="bl-motion-rhythm__curve-label">{MOTION_EASE.token}</span>
            <svg
              className="bl-motion-rhythm__chart"
              viewBox="0 0 180 96"
              role="img"
              aria-label="缓动曲线，先快后慢，落点稳定"
            >
              <path d="M 8 84 C 40 84 42 18 172 18" fill="none" stroke="currentColor" strokeWidth="2" />
              <path d="M 8 84 L 172 84" fill="none" stroke="currentColor" strokeWidth="1" opacity="0.24" />
              <circle cx="8" cy="84" r="3" fill="currentColor" />
              <circle cx="172" cy="18" r="3" fill="currentColor" />
            </svg>
            <code>{MOTION_EASE.value}</code>
            <small>{MOTION_EASE.label}</small>
          </div>
        </div>
      </section>

      <section className="bl-motion-section" aria-labelledby="motion-patterns-title">
        <div className="bl-section-head">
          <h2 id="motion-patterns-title">三种真实用法</h2>
          <p>动效只在状态变化时出现。每个演示都能从按钮触发，也能用键盘完成。</p>
        </div>

        <div className="bl-motion-patterns">
          <article className="bl-motion-pattern bl-motion-pattern--feedback" aria-labelledby="motion-feedback-title">
            <div className="bl-motion-pattern__head">
              <span className="bl-motion-pattern__label">{MOTION_PATTERNS[0].label}</span>
              <h3 id="motion-feedback-title">{MOTION_PATTERNS[0].title}</h3>
              <p>{MOTION_PATTERNS[0].summary}</p>
              <div className="bl-motion-pattern__meta">
                <span><code>--mk-dur-fast</code> 120ms</span>
                <span>scale 0.97</span>
              </div>
            </div>
            <div className="bl-motion-feedback">
              <button type="button" className="bl-motion-feedback__button">
                按住看反馈
              </button>
              <span className="bl-motion-feedback__hint">
                <Icon name="info" size={14} />
                鼠标按下，或聚焦后按住 Space
              </span>
            </div>
          </article>

          <article className="bl-motion-pattern bl-motion-pattern--overlay" aria-labelledby="motion-overlay-title">
            <div className="bl-motion-pattern__head">
              <span className="bl-motion-pattern__label">{MOTION_PATTERNS[1].label}</span>
              <h3 id="motion-overlay-title">{MOTION_PATTERNS[1].title}</h3>
              <p>{MOTION_PATTERNS[1].summary}</p>
              <div className="bl-motion-pattern__meta">
                <span><code>--mk-dur-base</code> 200ms</span>
                <span>焦点返回</span>
              </div>
            </div>
            <div className="bl-motion-overlay">
              <button
                ref={dialogTriggerRef}
                type="button"
                className="bl-button bl-button--primary"
                onClick={openDialog}
              >
                打开面板
              </button>
              <span className="bl-motion-overlay__hint">Esc、遮罩和关闭按钮走同一条退出路径</span>
            </div>
          </article>

          <article className="bl-motion-pattern bl-motion-pattern--sequence" aria-labelledby="motion-sequence-title">
            <div className="bl-motion-pattern__head">
              <span className="bl-motion-pattern__label">{MOTION_PATTERNS[2].label}</span>
              <h3 id="motion-sequence-title">{MOTION_PATTERNS[2].title}</h3>
              <p>{MOTION_PATTERNS[2].summary}</p>
              <div className="bl-motion-pattern__meta">
                <span><code>--mk-dur-slow</code> 400ms</span>
                <span>stagger 60ms</span>
                <span>4 rows</span>
              </div>
            </div>
            <div className="bl-motion-sequence__layout">
              <ol className="bl-motion-sequence" key={sequenceRun}>
                {SEQUENCE_ROWS.map((row, index) => (
                  <li
                    className="bl-motion-sequence__item"
                    key={row.title}
                    style={{ "--row": index } as CSSProperties}
                  >
                    <span className="bl-motion-sequence__index" aria-hidden="true">
                      <Icon name="check" size={14} />
                    </span>
                    <span>
                      <strong>{row.title}</strong>
                      <small>{row.meta}</small>
                    </span>
                  </li>
                ))}
              </ol>
              <button type="button" className="bl-button bl-motion-sequence__replay" onClick={replaySequence}>
                <Icon name="reset" size={14} />
                重播
              </button>
            </div>
          </article>
        </div>
      </section>

      <section className="bl-motion-section" aria-labelledby="motion-rules-title">
        <div className="bl-section-head">
          <h2 id="motion-rules-title">落地规则</h2>
          <p>这些规则比曲线更重要。动效不是每块内容都要有的装饰层。</p>
        </div>
        <ul className="bl-motion-rules">
          {MOTION_RULES.map((rule) => (
            <li key={rule}>
              <Icon name="check" size={16} />
              <span>{rule}</span>
            </li>
          ))}
        </ul>
      </section>

      <section className="bl-motion-section" aria-labelledby="motion-code-title">
        <div className="bl-section-head">
          <h2 id="motion-code-title">代码</h2>
          <p>复刻时先放 token，再按场景取用。不要把所有动画都塞进一个 `transition: all`。</p>
        </div>
        <div className="bl-code-shell bl-motion-code">
          <div className="bl-code-tabs" role="group" aria-label="Motion 代码类型">
            {CODE_TABS.map((tab) => (
              <button
                key={tab.id}
                type="button"
                className={codeTab === tab.id ? "bl-code-tabs__button is-active" : "bl-code-tabs__button"}
                aria-pressed={codeTab === tab.id}
                onClick={() => setCodeTab(tab.id)}
              >
                {tab.label}
              </button>
            ))}
          </div>
          <pre className="bl-code-block" tabIndex={0} aria-label={`Motion ${CODE_TABS.find((tab) => tab.id === codeTab)?.label} 代码`}>
            {MOTION_CODE[codeTab]}
          </pre>
          <div className="bl-code-shell__actions">
            <span className="bl-code-shell__hint">CSS · 复制后直接放进样式表</span>
            <button type="button" className="bl-button" onClick={copyCode}>
              <Icon name="copy" size={14} />
              复制代码
            </button>
          </div>
        </div>
      </section>

      <dialog
        ref={dialogRef}
        className="bl-motion-dialog"
        aria-labelledby="motion-dialog-title"
        aria-describedby="motion-dialog-copy"
        onClick={(event) => {
          if (event.target === event.currentTarget) closeDialog();
        }}
        onKeyDown={trapDialogFocus}
      >
        <div className="bl-motion-dialog__body">
          <button
            type="button"
            className="bl-motion-dialog__close"
            aria-label="关闭面板"
            autoFocus
            onClick={closeDialog}
          >
            <Icon name="close" size={18} />
          </button>
          <span className="bl-motion-dialog__label">Enter / Exit</span>
          <h2 id="motion-dialog-title">变更会立即生效</h2>
          <p id="motion-dialog-copy">这是一个真实的面板，不是截图。关闭后焦点会回到触发按钮。</p>
          <div className="bl-motion-dialog__actions">
            <button type="button" className="bl-button" onClick={closeDialog}>
              取消
            </button>
            <button type="button" className="bl-button bl-button--primary" onClick={closeDialog}>
              确认
            </button>
          </div>
        </div>
      </dialog>

      <Toast message={message} />
    </div>
  );
}
