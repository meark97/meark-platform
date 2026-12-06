export interface ComponentCode {
  react: string;
  css: string;
}

export const COMPONENT_CODE: Record<string, ComponentCode> = {
  "button": {
    react: `import type { ButtonHTMLAttributes } from "react";

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "secondary" | "ghost";
  size?: "sm" | "md" | "lg";
  loading?: boolean;
};

export function Button({
  variant = "secondary",
  size = "md",
  loading = false,
  disabled,
  className,
  children,
  ...props
}: ButtonProps) {
  const classes = [
    "ui-button",
    "ui-button--" + variant,
    size === "md" ? "" : "ui-button--" + size,
    className,
  ].filter(Boolean).join(" ");

  return (
    <button
      type="button"
      className={classes}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      {...props}
    >
      {loading && <span className="ui-button__spinner" aria-hidden="true" />}
      {children}
    </button>
  );
}`,
    css: `.ui-button {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: var(--mk-space-2);
  min-height: var(--mk-control-md);
  padding: 0 var(--mk-space-4);
  border: 1px solid var(--mk-line-strong);
  border-radius: var(--mk-radius-sm);
  background: transparent;
  color: var(--mk-text);
  font: inherit;
  font-size: 0.9375rem;
  font-weight: 500;
  white-space: nowrap;
  cursor: pointer;
  transition: background var(--mk-dur-fast) var(--mk-ease),
    border-color var(--mk-dur-fast) var(--mk-ease);
}

.ui-button:hover:not(:disabled) {
  background: var(--mk-surface-2);
}

.ui-button--primary {
  border-color: var(--mk-accent);
  background: var(--mk-accent);
  color: var(--mk-bg);
}

.ui-button--primary:hover:not(:disabled) {
  border-color: var(--mk-accent-strong);
  background: var(--mk-accent-strong);
}

.ui-button--ghost {
  border-color: transparent;
  color: var(--mk-text-2);
}

.ui-button--sm {
  min-height: var(--mk-control-sm);
  padding-inline: var(--mk-space-3);
  font-size: 0.8125rem;
}

.ui-button--lg {
  min-height: var(--mk-control-lg);
  padding-inline: var(--mk-space-5);
}

.ui-button:disabled {
  opacity: 0.4;
  cursor: not-allowed;
}

.ui-button__spinner {
  width: 0.875rem;
  height: 0.875rem;
  border: 2px solid currentColor;
  border-right-color: transparent;
  border-radius: 50%;
  animation: ui-spin 700ms linear infinite;
}

@keyframes ui-spin {
  to { transform: rotate(360deg); }
}`,
  },
  "input": {
    react: `import { useId, type InputHTMLAttributes } from "react";

type InputProps = InputHTMLAttributes<HTMLInputElement> & {
  label: string;
  hint?: string;
  error?: string;
};

export function Input({ label, hint, error, id, className, ...props }: InputProps) {
  const autoId = useId();
  const inputId = id ?? autoId;
  const noteId = inputId + "-note";
  const note = error ?? hint;
  const classes = ["ui-input", className].filter(Boolean).join(" ");

  return (
    <div className="ui-field">
      <label className="ui-field__label" htmlFor={inputId}>{label}</label>
      <input
        id={inputId}
        className={classes}
        aria-invalid={error ? true : undefined}
        aria-describedby={note ? noteId : undefined}
        {...props}
      />
      {note && (
        <p id={noteId} className={error ? "ui-field__error" : "ui-field__hint"}>
          {note}
        </p>
      )}
    </div>
  );
}`,
    css: `.ui-field {
  display: grid;
  gap: var(--mk-space-2);
  min-width: 0;
}

.ui-field__label {
  color: var(--mk-text-2);
  font-size: 0.8125rem;
}

.ui-field__hint {
  margin: 0;
  color: var(--mk-text-3);
  font-size: 0.75rem;
}

.ui-field__error {
  margin: 0;
  color: var(--mk-danger);
  font-size: 0.75rem;
}

.ui-input {
  width: 100%;
  min-width: 0;
  height: var(--mk-control-md);
  padding-inline: var(--mk-space-3);
  border: 1px solid var(--mk-line-strong);
  border-radius: var(--mk-radius-sm);
  background: var(--mk-surface-2);
  color: var(--mk-text);
  font: inherit;
  font-size: 0.9375rem;
}

.ui-input::placeholder {
  color: var(--mk-text-3);
}

.ui-input:focus {
  border-color: var(--mk-accent);
  outline: 2px solid var(--mk-accent);
  outline-offset: 2px;
}

.ui-input[aria-invalid="true"] {
  border-color: var(--mk-danger);
}

.ui-input:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}`,
  },
  "select": {
    react: `import { useId } from "react";

interface Option {
  value: string;
  label: string;
}

interface SelectProps {
  label: string;
  options: Option[];
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
}

export function Select({ label, options, value, onChange, disabled }: SelectProps) {
  const id = useId();
  return (
    <div className="ui-field">
      <label className="ui-field__label" htmlFor={id}>{label}</label>
      <select
        id={id}
        className="ui-select"
        value={value}
        disabled={disabled}
        onChange={(event) => onChange(event.target.value)}
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>{option.label}</option>
        ))}
      </select>
    </div>
  );
}`,
    css: `.ui-select {
  width: 100%;
  min-width: 0;
  height: var(--mk-control-md);
  padding-inline: var(--mk-space-3);
  border: 1px solid var(--mk-line-strong);
  border-radius: var(--mk-radius-sm);
  background: var(--mk-surface-2);
  color: var(--mk-text);
  font: inherit;
  font-size: 0.9375rem;
}

.ui-select:focus {
  border-color: var(--mk-accent);
  outline: 2px solid var(--mk-accent);
  outline-offset: 2px;
}

.ui-select:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}`,
  },
  "checkbox-radio": {
    react: `import { useId, type InputHTMLAttributes } from "react";

type ChoiceProps = Omit<InputHTMLAttributes<HTMLInputElement>, "type"> & {
  type?: "checkbox" | "radio";
  label: string;
  description?: string;
};

export function Choice({
  type = "checkbox",
  label,
  description,
  id,
  className,
  ...props
}: ChoiceProps) {
  const autoId = useId();
  const inputId = id ?? autoId;
  const noteId = inputId + "-note";
  const classes = ["ui-choice__input", className].filter(Boolean).join(" ");
  return (
    <label className="ui-choice" htmlFor={inputId}>
      <input
        id={inputId}
        type={type}
        className={classes}
        aria-describedby={description ? noteId : undefined}
        {...props}
      />
      <span className="ui-choice__box" aria-hidden="true" />
      <span className="ui-choice__copy">
        <span className="ui-choice__label">{label}</span>
        {description && <span id={noteId} className="ui-choice__description">{description}</span>}
      </span>
    </label>
  );
}`,
    css: `.ui-choice {
  position: relative;
  display: flex;
  align-items: flex-start;
  gap: var(--mk-space-3);
  cursor: pointer;
}

.ui-choice__input {
  position: absolute;
  width: 0;
  height: 0;
  opacity: 0;
}

.ui-choice__box {
  display: grid;
  place-items: center;
  flex: none;
  width: 1.125rem;
  height: 1.125rem;
  margin-top: var(--mk-space-1);
  border: 1px solid var(--mk-line-strong);
  border-radius: var(--mk-radius-xs);
  background: var(--mk-bg);
}

.ui-choice__input[type="radio"] + .ui-choice__box {
  border-radius: var(--mk-radius-pill);
}

.ui-choice__input:checked + .ui-choice__box {
  border-color: var(--mk-accent);
  background: var(--mk-accent);
}

.ui-choice__input[type="radio"]:checked + .ui-choice__box {
  background: var(--mk-bg);
}

.ui-choice__input:checked + .ui-choice__box::after {
  content: "";
  width: 0.3rem;
  height: 0.55rem;
  border: solid var(--mk-bg);
  border-width: 0 2px 2px 0;
  transform: rotate(45deg) translateY(-1px);
}

.ui-choice__input[type="radio"]:checked + .ui-choice__box::after {
  width: 0.4rem;
  height: 0.4rem;
  border: 0;
  border-radius: 50%;
  background: var(--mk-accent);
  transform: none;
}

.ui-choice__input:focus-visible + .ui-choice__box {
  outline: 2px solid var(--mk-accent);
  outline-offset: 2px;
}

.ui-choice__copy {
  display: grid;
  gap: 0;
}

.ui-choice__label {
  color: var(--mk-text);
  font-size: 0.9375rem;
}

.ui-choice__description {
  color: var(--mk-text-3);
  font-size: 0.75rem;
}`,
  },
  "dialog": {
    react: `import { useId, useRef, type ReactNode } from "react";

interface DialogProps {
  trigger: string;
  title: string;
  children: ReactNode;
}

export function Dialog({ trigger, title, children }: DialogProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  return (
    <>
      <button type="button" className="ui-button ui-button--primary" onClick={() => ref.current?.showModal()}>
        {trigger}
      </button>
      <dialog
        ref={ref}
        className="ui-dialog"
        aria-labelledby={titleId}
        onClick={(event) => {
          if (event.target === event.currentTarget) ref.current?.close();
        }}
      >
        <div className="ui-dialog__body">
          <h2 id={titleId}>{title}</h2>
          {children}
          <div className="ui-dialog__actions">
            <button type="button" className="ui-button" onClick={() => ref.current?.close()}>
              取消
            </button>
            <button type="button" className="ui-button ui-button--primary" onClick={() => ref.current?.close()}>
              确认
            </button>
          </div>
        </div>
      </dialog>
    </>
  );
}`,
    css: `.ui-dialog {
  width: min(30rem, calc(100vw - 2rem));
  max-width: none;
  max-height: none;
  margin: auto;
  padding: 0;
  border: 1px solid var(--mk-line-strong);
  border-radius: var(--mk-radius-md);
  background: var(--mk-surface);
  color: var(--mk-text);
  box-shadow: var(--mk-shadow-3);
}

.ui-dialog:modal {
  overscroll-behavior: contain;
}

.ui-dialog::backdrop {
  background: rgb(0 0 0 / 0.6);
  overflow: hidden;
  overscroll-behavior: contain;
}

.ui-dialog__body {
  display: grid;
  gap: var(--mk-space-4);
  padding: var(--mk-space-6);
}

.ui-dialog__body h2 {
  margin: 0;
  font-size: 1.375rem;
  letter-spacing: -0.02em;
}

.ui-dialog__body p {
  margin: 0;
  color: var(--mk-text-2);
  font-size: 0.9375rem;
}

.ui-dialog__actions {
  display: flex;
  justify-content: flex-end;
  gap: var(--mk-space-2);
  padding-top: var(--mk-space-2);
}`,
  },
  "tabs": {
    react: `import { useId, useRef, useState, type KeyboardEvent, type ReactNode } from "react";

interface TabItem {
  id: string;
  label: string;
  content: ReactNode;
}

export function Tabs({ items }: { items: TabItem[] }) {
  const [active, setActive] = useState(items[0]?.id ?? "");
  const refs = useRef<Record<string, HTMLButtonElement | null>>({});
  const baseId = useId();

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (!["ArrowRight", "ArrowLeft", "Home", "End"].includes(event.key)) return;
    event.preventDefault();
    const index = items.findIndex((item) => item.id === active);
    if (index < 0) return;
    const last = items.length - 1;
    let next = index;
    if (event.key === "ArrowRight") next = index === last ? 0 : index + 1;
    if (event.key === "ArrowLeft") next = index === 0 ? last : index - 1;
    if (event.key === "Home") next = 0;
    if (event.key === "End") next = last;
    if (next === index) return;
    setActive(items[next].id);
    refs.current[items[next].id]?.focus();
  };

  return (
    <div className="ui-tabs">
      <div className="ui-tablist" role="tablist" onKeyDown={onKeyDown}>
        {items.map((item) => (
          <button
            key={item.id}
            ref={(node) => { refs.current[item.id] = node; }}
            type="button"
            role="tab"
            id={baseId + "-tab-" + item.id}
            aria-selected={active === item.id}
            aria-controls={baseId + "-panel-" + item.id}
            tabIndex={active === item.id ? 0 : -1}
            className="ui-tab"
            onClick={() => setActive(item.id)}
          >
            {item.label}
          </button>
        ))}
      </div>
      {items.map((item) => (
        <div
          key={item.id}
          role="tabpanel"
          id={baseId + "-panel-" + item.id}
          aria-labelledby={baseId + "-tab-" + item.id}
          hidden={active !== item.id}
          tabIndex={0}
          className="ui-tabpanel"
        >
          {item.content}
        </div>
      ))}
    </div>
  );
}`,
    css: `.ui-tabs {
  display: grid;
  gap: var(--mk-space-4);
}

.ui-tablist {
  display: flex;
  gap: var(--mk-space-1);
  overflow-x: auto;
  border-bottom: 1px solid var(--mk-line);
  scrollbar-width: none;
}

.ui-tablist::-webkit-scrollbar {
  display: none;
}

.ui-tab {
  position: relative;
  flex: none;
  min-height: 2.5rem;
  padding: 0 var(--mk-space-3);
  border: 0;
  background: transparent;
  color: var(--mk-text-3);
  font: inherit;
  font-size: 0.875rem;
  white-space: nowrap;
  cursor: pointer;
}

.ui-tab:hover {
  color: var(--mk-text);
}

.ui-tab[aria-selected="true"] {
  color: var(--mk-text);
}

.ui-tab[aria-selected="true"]::after {
  content: "";
  position: absolute;
  inset: auto 0 0;
  border-bottom: 2px solid var(--mk-accent);
}

.ui-tabpanel {
  color: var(--mk-text-2);
  font-size: 0.9375rem;
  line-height: 1.65;
}`,
  },
  "toast": {
    react: `interface ToastProps {
  message: string;
  tone?: "info" | "success" | "danger";
  onDismiss: () => void;
}

export function Toast({ message, tone = "info", onDismiss }: ToastProps) {
  const className = "ui-toast ui-toast--" + tone;
  return (
    <div
      className={className}
      role={tone === "danger" ? "alert" : "status"}
      aria-live={tone === "danger" ? "assertive" : "polite"}
    >
      <span className="ui-toast__dot" aria-hidden="true" />
      <p>{message}</p>
      <button type="button" className="ui-toast__close" aria-label="关闭提示" onClick={onDismiss}>
        ×
      </button>
    </div>
  );
}`,
    css: `.ui-toast {
  display: flex;
  align-items: flex-start;
  gap: var(--mk-space-3);
  max-width: min(28rem, 100%);
  padding: var(--mk-space-3) var(--mk-space-4);
  border: 1px solid var(--mk-line-strong);
  border-radius: var(--mk-radius-sm);
  background: var(--mk-inverse-bg);
  color: var(--mk-inverse-ink);
  box-shadow: var(--mk-shadow-2);
  font-size: 0.8125rem;
}

.ui-toast p {
  flex: 1;
  margin: 0;
}

.ui-toast__dot {
  flex: none;
  width: 0.5rem;
  height: 0.5rem;
  margin-top: var(--mk-space-1);
  border-radius: 50%;
  background: var(--mk-inverse-muted);
}

.ui-toast--success .ui-toast__dot {
  background: var(--mk-success);
}

.ui-toast--danger .ui-toast__dot {
  background: var(--mk-danger);
}

.ui-toast__close {
  flex: none;
  width: 1.5rem;
  height: 1.5rem;
  margin: -0.25rem -0.25rem 0 0;
  border: 0;
  background: transparent;
  color: var(--mk-inverse-muted);
  font: inherit;
  font-size: 1rem;
  line-height: 1;
  cursor: pointer;
}

.ui-toast__close:hover {
  color: var(--mk-inverse-ink);
}`,
  },
  "tooltip": {
    react: `import {
  cloneElement,
  useEffect,
  useId,
  useRef,
  useState,
  type ReactElement,
} from "react";

interface TooltipProps {
  label: string;
  placement?: "top" | "bottom";
  children: ReactElement<{ "aria-describedby"?: string }>;
}

export function Tooltip({ label, placement = "top", children }: TooltipProps) {
  const id = useId();
  const [open, setOpen] = useState(false);
  const timer = useRef<number | undefined>(undefined);

  const show = () => {
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setOpen(true), 120);
  };
  const hide = () => {
    window.clearTimeout(timer.current);
    setOpen(false);
  };

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [open]);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  return (
    <span
      className="ui-tooltip"
      onMouseEnter={show}
      onMouseLeave={hide}
      onFocus={show}
      onBlur={hide}
    >
      {cloneElement(children, { "aria-describedby": open ? id : undefined })}
      {open && (
        <span
          id={id}
          role="tooltip"
          className={"ui-tooltip__bubble ui-tooltip__bubble--" + placement}
        >
          {label}
        </span>
      )}
    </span>
  );
}`,
    css: `.ui-tooltip {
  position: relative;
  display: inline-flex;
}

.ui-tooltip__bubble {
  position: absolute;
  left: 50%;
  z-index: var(--mk-z-overlay);
  max-width: 16rem;
  padding: var(--mk-space-2) var(--mk-space-3);
  transform: translateX(-50%);
  border-radius: var(--mk-radius-sm);
  background: var(--mk-inverse-bg);
  color: var(--mk-inverse-ink);
  box-shadow: var(--mk-shadow-2);
  font-size: 0.75rem;
  line-height: 1.5;
  white-space: nowrap;
}

.ui-tooltip__bubble--top {
  bottom: calc(100% + 0.5rem);
}

.ui-tooltip__bubble--bottom {
  top: calc(100% + 0.5rem);
}`,
  },
};
