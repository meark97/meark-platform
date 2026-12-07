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
  "switch": {
    react: `import { useId, useState } from "react";

interface SwitchProps {
  label: string;
  description?: string;
  checked?: boolean;
  defaultChecked?: boolean;
  disabled?: boolean;
  onCheckedChange?: (checked: boolean) => void;
}

export function Switch({
  label,
  description,
  checked,
  defaultChecked = false,
  disabled = false,
  onCheckedChange,
}: SwitchProps) {
  const id = useId();
  const [inner, setInner] = useState(defaultChecked);
  const isControlled = checked !== undefined;
  const value = isControlled ? checked : inner;

  return (
    <label className="ui-switch" htmlFor={id}>
      <input
        id={id}
        className="ui-switch__input"
        type="checkbox"
        role="switch"
        checked={value}
        disabled={disabled}
        aria-describedby={description ? id + "-description" : undefined}
        onChange={(event) => {
          if (!isControlled) setInner(event.target.checked);
          onCheckedChange?.(event.target.checked);
        }}
      />
      <span className="ui-switch__track" aria-hidden="true">
        <span className="ui-switch__thumb" />
      </span>
      <span className="ui-switch__copy">
        <span className="ui-switch__label">{label}</span>
        {description && (
          <span className="ui-switch__description" id={id + "-description"}>
            {description}
          </span>
        )}
      </span>
    </label>
  );
}`,
    css: `.ui-switch {
  display: flex;
  align-items: flex-start;
  gap: var(--mk-space-3);
  width: fit-content;
  max-width: 100%;
  cursor: pointer;
}

.ui-switch__input {
  position: absolute;
  width: 0;
  height: 0;
  opacity: 0;
}

.ui-switch__track {
  --ui-switch-travel: calc(2.5rem - 1rem - var(--mk-space-2));
  position: relative;
  flex: none;
  width: 2.5rem;
  height: 1.5rem;
  border: 0;
  border-radius: var(--mk-radius-pill);
  background: var(--mk-surface-2);
  box-shadow: inset 0 0 0 1px var(--mk-line-strong);
  transition: background var(--mk-dur-fast) var(--mk-ease), box-shadow var(--mk-dur-fast) var(--mk-ease);
}

.ui-switch__thumb {
  position: absolute;
  inset-block-start: 50%;
  inset-inline-start: var(--mk-space-1);
  width: 1rem;
  height: 1rem;
  border-radius: var(--mk-radius-pill);
  background: var(--mk-text-3);
  transform: translateY(-50%);
  transition: transform var(--mk-dur-fast) var(--mk-ease), background var(--mk-dur-fast) var(--mk-ease);
}

.ui-switch__input:checked + .ui-switch__track {
  background: var(--mk-accent);
  box-shadow: inset 0 0 0 1px var(--mk-accent);
}

.ui-switch__input:checked + .ui-switch__track .ui-switch__thumb {
  background: var(--mk-bg);
  transform: translate(var(--ui-switch-travel), -50%);
}

.ui-switch__input:focus-visible + .ui-switch__track {
  outline: 2px solid var(--mk-accent);
  outline-offset: 2px;
}

.ui-switch__input:disabled + .ui-switch__track {
  opacity: 0.4;
}

.ui-switch:has(.ui-switch__input:disabled) {
  cursor: not-allowed;
}

.ui-switch__copy {
  display: grid;
  gap: var(--mk-space-1);
}

.ui-switch__label {
  color: var(--mk-text);
  font-size: var(--bl-text-md);
}

.ui-switch__description {
  color: var(--mk-text-3);
  font-size: var(--bl-text-xs);
}`,
  },
  "slider": {
    react: `import { useId, useState } from "react";

interface SliderProps {
  label: string;
  value?: number;
  defaultValue?: number;
  min?: number;
  max?: number;
  step?: number;
  unit?: string;
  disabled?: boolean;
  onChange?: (value: number) => void;
}

export function Slider({
  label,
  value,
  defaultValue = 0,
  min = 0,
  max = 100,
  step = 1,
  unit = "",
  disabled = false,
  onChange,
}: SliderProps) {
  const id = useId();
  const [inner, setInner] = useState(defaultValue);
  const current = value ?? inner;

  return (
    <div className="ui-slider">
      <div className="ui-slider__head">
        <label htmlFor={id}>{label}</label>
        <output className="ui-slider__value" htmlFor={id}>
          {current}{unit}
        </output>
      </div>
      <input
        id={id}
        className="ui-slider__input"
        type="range"
        min={min}
        max={max}
        step={step}
        value={current}
        disabled={disabled}
        aria-valuetext={current + unit}
        onChange={(event) => {
          const next = Number(event.target.value);
          if (value === undefined) setInner(next);
          onChange?.(next);
        }}
      />
      <span className="ui-slider__scale" aria-hidden="true">
        <span>{min}</span>
        <span>{max}</span>
      </span>
    </div>
  );
}`,
    css: `.ui-slider {
  display: grid;
  gap: var(--mk-space-2);
  width: 100%;
}

.ui-slider__head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: var(--mk-space-3);
}

.ui-slider__head label {
  color: var(--mk-text-2);
  font-size: var(--bl-text-sm);
}

.ui-slider__value {
  color: var(--mk-accent);
  font-family: var(--mk-font-mono);
  font-size: var(--bl-text-xs);
}

.ui-slider__input {
  width: 100%;
  height: 1.5rem;
  margin: 0;
  appearance: none;
  background: transparent;
  cursor: pointer;
}

.ui-slider__input::-webkit-slider-runnable-track {
  height: 0.5rem;
  border-radius: var(--mk-radius-pill);
  background: var(--mk-line-strong);
}

.ui-slider__input::-webkit-slider-thumb {
  width: 1rem;
  height: 1rem;
  margin-block-start: -0.25rem;
  border: 2px solid var(--mk-accent);
  border-radius: 50%;
  background: var(--mk-bg);
  appearance: none;
}

.ui-slider__input::-moz-range-track {
  height: 0.5rem;
  border-radius: var(--mk-radius-pill);
  background: var(--mk-line-strong);
}

.ui-slider__input::-moz-range-thumb {
  width: 1rem;
  height: 1rem;
  border: 2px solid var(--mk-accent);
  border-radius: 50%;
  background: var(--mk-bg);
}

.ui-slider__input:focus-visible {
  outline: 2px solid var(--mk-accent);
  outline-offset: var(--mk-space-1);
}

.ui-slider__input:disabled {
  opacity: 0.4;
  cursor: not-allowed;
}

.ui-slider__scale {
  display: flex;
  justify-content: space-between;
  color: var(--mk-text-3);
  font-family: var(--mk-font-mono);
  font-size: var(--bl-text-xs);
}`,
  },
  "dropdown": {
    react: `import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";

export interface DropdownItem {
  id: string;
  label: string;
  onSelect: () => void;
}

interface DropdownProps {
  trigger?: string;
  items: DropdownItem[];
}

export function Dropdown({ trigger = "更多操作", items }: DropdownProps) {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const itemRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const id = useId();

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: PointerEvent) => {
      if (rootRef.current && !rootRef.current.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const item = items[active];
    if (item) itemRefs.current[item.id]?.focus();
  }, [active, items, open]);

  const close = () => {
    setOpen(false);
    triggerRef.current?.focus();
  };

  const onMenuKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === "Escape") {
      event.preventDefault();
      close();
      return;
    }
    if (event.key === "Tab") {
      setOpen(false);
      return;
    }
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      const direction = event.key === "ArrowDown" ? 1 : -1;
      setActive((active + direction + items.length) % items.length);
      return;
    }
    if (event.key === "Home" || event.key === "End") {
      event.preventDefault();
      setActive(event.key === "Home" ? 0 : items.length - 1);
    }
  };

  return (
    <div className="ui-dropdown" ref={rootRef}>
      <button
        ref={triggerRef}
        type="button"
        className="ui-button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? id : undefined}
        onClick={() => (open ? close() : setOpen(true))}
        onKeyDown={(event) => {
          if (event.key === "ArrowDown") {
            event.preventDefault();
            setOpen(true);
          }
        }}
      >
        {trigger}
      </button>
      {open && (
        <div
          id={id}
          role="menu"
          className="ui-dropdown__menu"
          aria-label={trigger}
          onKeyDown={onMenuKeyDown}
        >
          {items.map((item, index) => (
            <button
              key={item.id}
              ref={(node) => { itemRefs.current[item.id] = node; }}
              type="button"
              role="menuitem"
              tabIndex={-1}
              className="ui-dropdown__item"
              onMouseEnter={() => setActive(index)}
              onClick={() => {
                item.onSelect();
                close();
              }}
            >
              {item.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}`,
    css: `.ui-dropdown {
  position: relative;
  display: inline-flex;
  width: fit-content;
  max-width: 100%;
}

.ui-dropdown__menu {
  position: absolute;
  inset-block-start: calc(100% + var(--mk-space-1));
  inset-inline-start: 0;
  z-index: var(--mk-z-overlay);
  display: grid;
  gap: var(--mk-space-1);
  min-width: 16rem;
  max-width: calc(100vw - var(--mk-space-8));
  padding: var(--mk-space-1);
  border: 1px solid var(--mk-line-strong);
  border-radius: var(--mk-radius-sm);
  background: var(--mk-surface);
  box-shadow: var(--mk-shadow-2);
}

.ui-dropdown__item {
  min-height: var(--mk-control-md);
  padding: var(--mk-space-2);
  border: 1px solid transparent;
  border-radius: var(--mk-radius-xs);
  background: transparent;
  color: var(--mk-text-2);
  font-size: var(--bl-text-sm);
  text-align: start;
}

.ui-dropdown__item:hover,
.ui-dropdown__item:focus-visible {
  border-color: var(--mk-line);
  background: var(--mk-surface-2);
  color: var(--mk-text);
  outline: none;
}`,
  },
  "pagination": {
    react: `type PageItem = number | "ellipsis";

function buildPages(current: number, total: number): PageItem[] {
  if (total <= 5) return Array.from({ length: total }, (_, index) => index + 1);
  if (current <= 3) return [1, 2, 3, 4, "ellipsis", total];
  if (current >= total - 2) return [1, "ellipsis", total - 3, total - 2, total - 1, total];
  return [1, "ellipsis", current - 1, current, current + 1, "ellipsis", total];
}

interface PaginationProps {
  page: number;
  total: number;
  onPageChange: (page: number) => void;
}

export function Pagination({ page, total, onPageChange }: PaginationProps) {
  const items = buildPages(page, total);

  return (
    <nav className="ui-pagination" aria-label="分页">
      <button
        type="button"
        className="ui-pagination__button ui-pagination__button--nav"
        aria-label="上一页"
        disabled={page === 1}
        onClick={() => onPageChange(Math.max(1, page - 1))}
      >
        上一页
      </button>
      {items.map((item, index) => (
        item === "ellipsis" ? (
          <span className="ui-pagination__ellipsis" aria-hidden="true" key={"ellipsis-" + index}>
            …
          </span>
        ) : (
          <button
            key={item}
            type="button"
            className="ui-pagination__button"
            aria-label={"第 " + item + " 页"}
            aria-current={item === page ? "page" : undefined}
            onClick={() => onPageChange(item)}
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
        onClick={() => onPageChange(Math.min(total, page + 1))}
      >
        下一页
      </button>
    </nav>
  );
}`,
    css: `.ui-pagination {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--mk-space-1);
  margin: 0;
  padding: 0;
  list-style: none;
}

.ui-pagination__button {
  display: grid;
  place-items: center;
  min-width: 2rem;
  height: 2rem;
  padding: 0 var(--mk-space-1);
  border: 1px solid transparent;
  border-radius: var(--mk-radius-sm);
  background: transparent;
  color: var(--mk-text-2);
  font-size: var(--bl-text-sm);
}

.ui-pagination__button:hover:not(:disabled) {
  background: var(--mk-surface-2);
  color: var(--mk-text);
}

.ui-pagination__button[aria-current="page"] {
  border-color: var(--mk-accent-line);
  background: var(--mk-accent-soft);
  color: var(--mk-accent);
}

.ui-pagination__button:focus-visible {
  outline: 2px solid var(--mk-accent);
  outline-offset: 2px;
}

.ui-pagination__button:disabled {
  opacity: 0.4;
  cursor: not-allowed;
}

.ui-pagination__button--nav {
  border-color: var(--mk-line);
  color: var(--mk-text);
}

.ui-pagination__ellipsis {
  display: grid;
  place-items: center;
  min-width: 1.5rem;
  height: 2rem;
  color: var(--mk-text-3);
  font-family: var(--mk-font-mono);
  font-size: var(--bl-text-xs);
}`,
  },
  "badge": {
    react: `import type { ReactNode } from "react";

type BadgeTone = "neutral" | "accent" | "success" | "warning" | "danger";

interface BadgeProps {
  children?: ReactNode;
  tone?: BadgeTone;
  dot?: boolean;
  label?: string;
}

export function Badge({ children, tone = "neutral", dot = false, label }: BadgeProps) {
  const dotOnly = dot && !children;
  const classes = [
    "ui-badge",
    "ui-badge--" + tone,
    dot ? "ui-badge--with-dot" : "",
    dotOnly ? "ui-badge--dot-only" : "",
  ].filter(Boolean).join(" ");

  return (
    <span className={classes} role={dotOnly ? "img" : undefined} aria-label={label}>
      {dot && <span className="ui-badge__dot" aria-hidden="true" />}
      {children}
    </span>
  );
}`,
    css: `.ui-badge {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: var(--mk-space-2);
  min-height: 1.5rem;
  padding-inline: var(--mk-space-2);
  border: 1px solid var(--mk-line);
  border-radius: var(--mk-radius-pill);
  background: var(--mk-surface-3);
  color: var(--mk-text-2);
  font-family: var(--mk-font-mono);
  font-size: 0.75rem;
  line-height: 1;
  white-space: nowrap;
}

.ui-badge--accent {
  border-color: var(--mk-accent-line);
  background: var(--mk-accent-soft);
  color: var(--mk-accent);
}

.ui-badge--success { background: var(--mk-success-soft); color: var(--mk-success); }
.ui-badge--warning { background: var(--mk-warning-soft); color: var(--mk-warning); }
.ui-badge--danger { background: var(--mk-danger-soft); color: var(--mk-danger); }
.ui-badge--dot-only { width: 1.5rem; padding: 0; }
.ui-badge__dot { width: 0.375rem; height: 0.375rem; flex: none; border-radius: 50%; background: currentColor; }`,
  },
  "avatar": {
    react: `import { useState } from "react";

type AvatarSize = "sm" | "md" | "lg";
type AvatarStatus = "online" | "busy" | "offline";

interface AvatarProps {
  name: string;
  src?: string;
  alt?: string;
  size?: AvatarSize;
  status?: AvatarStatus;
}

function initials(name: string): string {
  const parts = name.trim().split(/\\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + (parts.at(-1)?.[0] ?? "")).toUpperCase();
}

export function Avatar({ name, src, alt, size = "md", status }: AvatarProps) {
  const [failed, setFailed] = useState(false);
  const showImage = Boolean(src) && !failed;

  return (
    <span className={"ui-avatar ui-avatar--" + size}>
      {showImage ? (
        <img src={src} alt={alt ?? name} onError={() => setFailed(true)} />
      ) : (
        <span className="ui-avatar__fallback" role="img" aria-label={name}>
          {initials(name)}
        </span>
      )}
      {status && <span className={"ui-avatar__status ui-avatar__status--" + status} aria-hidden="true" />}
    </span>
  );
}`,
    css: `.ui-avatar {
  --ui-avatar-size: var(--mk-control-md);
  position: relative;
  display: inline-grid;
  place-items: center;
  flex: none;
  inline-size: var(--ui-avatar-size);
  block-size: var(--ui-avatar-size);
  border: 1px solid var(--mk-line);
  border-radius: var(--mk-radius-pill);
  background: var(--mk-surface-2);
  color: var(--mk-text-2);
  vertical-align: middle;
}

.ui-avatar--sm { --ui-avatar-size: var(--mk-control-sm); }
.ui-avatar--lg { --ui-avatar-size: var(--mk-control-lg); }
.ui-avatar img { display: block; width: 100%; height: 100%; border-radius: inherit; object-fit: cover; }
.ui-avatar__fallback { display: grid; place-items: center; width: 100%; height: 100%; border-radius: inherit; font-family: var(--mk-font-mono); font-size: 0.75rem; font-weight: 600; }
.ui-avatar__status { position: absolute; inset-block-end: -1px; inset-inline-end: -1px; width: 0.625rem; height: 0.625rem; border: 2px solid var(--mk-bg); border-radius: 50%; background: var(--mk-text-3); }
.ui-avatar__status--online { background: var(--mk-success); }
.ui-avatar__status--busy { background: var(--mk-warning); }
.ui-avatar__status--offline { background: var(--mk-text-3); }`,
  },
  "alert": {
    react: `import type { ReactNode } from "react";

type AlertTone = "info" | "success" | "warning" | "danger";

interface AlertProps {
  tone: AlertTone;
  title: string;
  children: ReactNode;
  dismissible?: boolean;
  onDismiss?: () => void;
}

const MARKS: Record<AlertTone, string> = { info: "i", success: "ok", warning: "!", danger: "!" };

export function Alert({ tone, title, children, dismissible = false, onDismiss }: AlertProps) {
  return (
    <div className={"ui-alert ui-alert--" + tone} role={tone === "warning" || tone === "danger" ? "alert" : "status"}>
      <span className="ui-alert__icon" aria-hidden="true">{MARKS[tone]}</span>
      <div className="ui-alert__copy">
        <p className="ui-alert__title">{title}</p>
        <p className="ui-alert__body">{children}</p>
      </div>
      {dismissible && (
        <button type="button" className="ui-alert__close" aria-label={"关闭警告：" + title} onClick={onDismiss}>×</button>
      )}
    </div>
  );
}`,
    css: `.ui-alert {
  --ui-alert-tone: var(--mk-accent);
  display: grid;
  grid-template-columns: auto minmax(0, 1fr) auto;
  gap: var(--mk-space-3);
  padding: var(--mk-space-3) var(--mk-space-4);
  border: 1px solid var(--mk-line);
  border-inline-start: 2px solid var(--ui-alert-tone);
  border-radius: var(--mk-radius-sm);
  background: var(--mk-surface);
}
.ui-alert--info { --ui-alert-tone: var(--mk-accent); }
.ui-alert--success { --ui-alert-tone: var(--mk-success); }
.ui-alert--warning { --ui-alert-tone: var(--mk-warning); }
.ui-alert--danger { --ui-alert-tone: var(--mk-danger); }
.ui-alert__icon { display: grid; place-items: center; align-self: start; width: 1.25rem; height: 1.25rem; border-radius: 50%; background: var(--ui-alert-tone); color: var(--mk-bg); font-family: var(--mk-font-mono); font-size: 0.6875rem; font-weight: 700; }
.ui-alert__copy { min-width: 0; }
.ui-alert__title { margin: 0; color: var(--mk-text); font-size: 0.8125rem; font-weight: 600; line-height: 1.35; }
.ui-alert__body { margin: var(--mk-space-1) 0 0; color: var(--mk-text-2); font-size: 0.8125rem; line-height: 1.5; }
.ui-alert__close { display: grid; place-items: center; width: 2rem; height: 2rem; align-self: start; border: 1px solid transparent; border-radius: var(--mk-radius-sm); background: transparent; color: var(--mk-text-3); }
.ui-alert__close:hover { background: var(--mk-surface-2); color: var(--mk-text); }
.ui-alert__close:focus-visible { outline: 2px solid var(--mk-accent); outline-offset: 2px; }`,
  },
  "progress": {
    react: `import { useId } from "react";

interface ProgressProps {
  label: string;
  value: number;
  max?: number;
  showValue?: boolean;
  tone?: "accent" | "success";
}

export function Progress({ label, value, max = 100, showValue = true, tone = "accent" }: ProgressProps) {
  const id = useId();
  const clamped = Math.min(Math.max(value, 0), max);
  const percent = Math.round((clamped / max) * 100);

  return (
    <div className={"ui-progress ui-progress--" + tone}>
      <div className="ui-progress__head">
        <span id={id} className="ui-progress__label">{label}</span>
        {showValue && <span className="ui-progress__value">{percent}%</span>}
      </div>
      <progress value={clamped} max={max} aria-labelledby={id} />
    </div>
  );
}`,
    css: `.ui-progress { display: grid; gap: var(--mk-space-2); width: 100%; }
.ui-progress__head { display: flex; flex-wrap: wrap; align-items: baseline; justify-content: space-between; gap: var(--mk-space-2); }
.ui-progress__label { color: var(--mk-text-2); font-size: 0.8125rem; }
.ui-progress__value { color: var(--mk-text-3); font-family: var(--mk-font-mono); font-size: 0.75rem; }
.ui-progress progress { display: block; width: 100%; height: 0.5rem; overflow: clip; border: 0; border-radius: var(--mk-radius-pill); appearance: none; background: var(--mk-surface-3); }
.ui-progress progress::-webkit-progress-bar { background: transparent; }
.ui-progress progress::-webkit-progress-value { border-radius: var(--mk-radius-pill); background: var(--mk-accent); }
.ui-progress progress::-moz-progress-bar { border-radius: var(--mk-radius-pill); background: var(--mk-accent); }
.ui-progress--success progress::-webkit-progress-value { background: var(--mk-success); }
.ui-progress--success progress::-moz-progress-bar { background: var(--mk-success); }`,
  },

};
