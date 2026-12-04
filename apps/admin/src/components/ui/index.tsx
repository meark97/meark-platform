import { AlertCircle, Check, CheckCircle2, ChevronDown, Info, Loader2, TriangleAlert } from "lucide-react";
import {
  cloneElement,
  isValidElement,
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type ButtonHTMLAttributes,
  type InputHTMLAttributes,
  type ReactNode,
  type SelectHTMLAttributes,
  type TextareaHTMLAttributes,
} from "react";
import { createPortal } from "react-dom";
import { cn } from "../../lib/cn";
import { dismissToast, subscribeToasts, type ToastItem } from "../../lib/toast";
import { Icon, type IconName } from "../icons";

/* ------------------------------------------------------------------ 按钮 */

type ButtonVariant = "default" | "primary" | "soft" | "ghost" | "danger" | "danger-solid";
type ButtonSize = "sm" | "md";

const variantClass: Record<ButtonVariant, string> = {
  default: "",
  primary: "ad-btn--primary",
  soft: "ad-btn--soft",
  ghost: "ad-btn--ghost",
  danger: "ad-btn--danger",
  "danger-solid": "ad-btn--danger-solid",
};

const sizeClass: Record<ButtonSize, string> = {
  sm: "ad-btn--sm",
  md: "",
};

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  icon?: ReactNode;
  block?: boolean;
  ref?: React.Ref<HTMLButtonElement>;
}

export function Button({
  variant = "default",
  size = "md",
  loading = false,
  icon,
  block = false,
  className,
  children,
  disabled,
  ref,
  ...rest
}: ButtonProps) {
  return (
    <button
      ref={ref}
      type="button"
      className={cn("ad-btn", variantClass[variant], sizeClass[size], block && "w-full", className)}
      disabled={disabled || loading}
      {...rest}
    >
      {loading ? <Loader2 size={14} className="animate-spin" /> : icon}
      {children}
    </button>
  );
}

export function IconButton({
  label,
  className,
  children,
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & { label: string }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      className={cn("ad-btn ad-btn--ghost ad-btn--sm ad-btn--icon", className)}
      {...rest}
    >
      {children}
    </button>
  );
}

/* ------------------------------------------------------------------ 输入 */

export function Input({ className, ...rest }: InputHTMLAttributes<HTMLInputElement>) {
  return <input className={cn("ad-input", className)} {...rest} />;
}

export function Textarea({ className, ...rest }: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea className={cn("ad-textarea", className)} {...rest} />;
}

export interface SelectOption {
  value: string;
  label: string;
}

export interface SelectProps extends Omit<SelectHTMLAttributes<HTMLSelectElement>, "onChange" | "value"> {
  value: string;
  onChange: (value: string) => void;
  options: SelectOption[];
  placeholder?: string;
  menuClassName?: string;
}

/** 自绘下拉：弹层挂到 body，避免被表格/面板的 overflow 裁掉 */
export function Select({
  value,
  onChange,
  options,
  placeholder = "请选择",
  className,
  menuClassName,
  id,
  disabled,
  "aria-label": ariaLabel,
  "aria-describedby": describedBy,
  "aria-invalid": invalid,
}: SelectProps) {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const [position, setPosition] = useState<{ top: number; left: number; width: number } | null>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const menuId = useId();
  const current = options.find((option) => option.value === value);

  const close = useCallback(() => {
    setOpen(false);
    setPosition(null);
  }, []);

  const place = useCallback((): void => {
    const button = buttonRef.current;
    if (!button) return;

    const rect = button.getBoundingClientRect();
    const estimated = Math.min(options.length, 6) * 30 + 12;
    const below = window.innerHeight - rect.bottom;
    const top = below < estimated + 16 ? Math.max(8, rect.top - estimated - 4) : rect.bottom + 4;

    setPosition({ top, left: rect.left, width: rect.width });
  }, [options.length]);

  useEffect(() => {
    if (!open) return;

    const onPointerDown = (event: MouseEvent): void => {
      const target = event.target as Node;
      if (rootRef.current?.contains(target) || menuRef.current?.contains(target)) return;
      close();
    };

    const onScroll = (): void => close();

    document.addEventListener("mousedown", onPointerDown);
    window.addEventListener("resize", place);
    window.addEventListener("scroll", onScroll, true);

    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      window.removeEventListener("resize", place);
      window.removeEventListener("scroll", onScroll, true);
    };
  }, [open, close, place]);

  const choose = (next: string): void => {
    onChange(next);
    close();
    buttonRef.current?.focus();
  };

  const openMenu = (): void => {
    const index = Math.max(
      0,
      options.findIndex((option) => option.value === value),
    );
    setActive(index);
    place();
    setOpen(true);
  };

  const onKeyDown = (event: React.KeyboardEvent<HTMLButtonElement>): void => {
    if (!open) {
      if (event.key === "ArrowDown" || event.key === "ArrowUp") {
        event.preventDefault();
        openMenu();
      }
      return;
    }

    if (event.key === "Escape") {
      event.preventDefault();
      close();
      return;
    }

    if (event.key === "Tab") {
      close();
      return;
    }

    if (event.key === "ArrowDown") {
      event.preventDefault();
      setActive((index) => (index + 1) % options.length);
      return;
    }

    if (event.key === "ArrowUp") {
      event.preventDefault();
      setActive((index) => (index - 1 + options.length) % options.length);
      return;
    }

    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      const option = options[active];
      if (option) choose(option.value);
    }
  };

  const menu =
    open && position
      ? createPortal(
          <div
            ref={menuRef}
            id={menuId}
            className={cn("ad-menu ad-menu--fixed", menuClassName)}
            style={{ top: position.top, left: position.left, width: position.width }}
            role="listbox"
            aria-label={ariaLabel}
          >
            {options.map((option, index) => (
              <div
                key={option.value}
                role="option"
                aria-selected={option.value === value}
                tabIndex={-1}
                className={cn("ad-menu__item", index === active && "is-active")}
                onMouseEnter={() => setActive(index)}
                onClick={() => choose(option.value)}
              >
                <span className="truncate">{option.label}</span>
                {option.value === value ? <Check size={14} aria-hidden="true" /> : null}
              </div>
            ))}
          </div>,
          // 选择器在 <dialog> 里打开时，菜单要挂进 dialog（top layer），
          // 否则会落在模态层后面，点不到选项
          buttonRef.current?.closest("dialog") ?? document.body,
        )
      : null;

  return (
    <div ref={rootRef} className={cn("ad-select", className)}>
      <button
        ref={buttonRef}
        type="button"
        id={id}
        className="ad-selectbtn"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        aria-label={ariaLabel}
        aria-describedby={describedBy}
        aria-invalid={invalid}
        disabled={disabled}
        onClick={() => (open ? close() : openMenu())}
        onKeyDown={onKeyDown}
      >
        <span className={cn("truncate", !current && "ad-muted")}>{current?.label ?? placeholder}</span>
        <ChevronDown size={14} aria-hidden="true" />
      </button>
      {menu}
    </div>
  );
}

/* ------------------------------------------------------------------ 字段 */

export interface FieldProps {
  label: string;
  hint?: string;
  error?: string;
  required?: boolean;
  children: ReactNode;
  className?: string;
  full?: boolean;
}

function useControl(children: ReactNode, hint?: string, error?: string, required?: boolean) {
  const generatedId = useId();
  const hintId = useId();
  const errorId = useId();

  const controlId =
    isValidElement<{ id?: string }>(children) && typeof children.props.id === "string"
      ? children.props.id
      : generatedId;

  const describedBy = [hint ? hintId : null, error ? errorId : null].filter(Boolean).join(" ");

  const control = isValidElement<Record<string, unknown>>(children)
    ? cloneElement(children, {
        id: controlId,
        "aria-invalid": error ? true : false,
        "aria-describedby": describedBy || undefined,
        "aria-required": required || undefined,
      })
    : children;

  return { controlId, hintId, errorId, describedBy, control };
}

export function Field({ label, hint, error, required, children, className, full }: FieldProps) {
  const { controlId, hintId, errorId, control } = useControl(children, hint, error, required);

  return (
    <div className={cn("ad-field", full && "ad-field--full", className)}>
      <label className="ad-field__label" htmlFor={controlId}>
        {label}
        {required ? (
          <span className="ad-field__req" aria-hidden="true">
            *
          </span>
        ) : null}
      </label>
      {control}
      {hint && !error ? (
        <span id={hintId} className="ad-field__hint">
          {hint}
        </span>
      ) : null}
      {error ? (
        <span id={errorId} className="ad-field__error" role="alert">
          {error}
        </span>
      ) : null}
    </div>
  );
}

/** 设置类表单：左侧标签列 + 右侧控件列，行间一条 1px */
export function FormRow({ label, hint, error, required, children, className }: FieldProps) {
  const { controlId, hintId, errorId, control } = useControl(children, hint, error, required);

  return (
    <div className={cn("ad-row", className)}>
      <div className="ad-row__label">
        <label className="ad-field__label" htmlFor={controlId}>
          {label}
          {required ? (
            <span className="ad-field__req" aria-hidden="true">
              *
            </span>
          ) : null}
        </label>
      </div>
      <div className="ad-row__control">
        {control}
        {hint && !error ? (
          <span id={hintId} className="ad-field__hint">
            {hint}
          </span>
        ) : null}
        {error ? (
          <span id={errorId} className="ad-field__error" role="alert">
            {error}
          </span>
        ) : null}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ 状态 */

type StatusTone = "success" | "warning" | "danger" | "muted";

const statusMeta: Record<string, { tone: StatusTone; label: string }> = {
  published: { tone: "success", label: "已发布" },
  draft: { tone: "warning", label: "草稿" },
  archived: { tone: "muted", label: "已归档" },
};

export function Status({ status }: { status: string }) {
  const meta = statusMeta[status] ?? { tone: "muted" as StatusTone, label: status };
  return <span className={`ad-status ad-status--${meta.tone}`}>{meta.label}</span>;
}

export function Switch({
  checked,
  onChange,
  label,
  id,
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  label: string;
  id?: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      id={id}
      aria-checked={checked}
      className="ad-switch"
      onClick={() => onChange(!checked)}
    >
      <span className="ad-switch__track" aria-hidden="true" />
      {label}
    </button>
  );
}

/* ---------------------------------------------------------------- 容器 */

export function Panel({
  title,
  note,
  actions,
  children,
  footer,
  className,
  bodyClassName,
}: {
  title?: string;
  note?: string;
  actions?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
  className?: string;
  bodyClassName?: string;
}) {
  return (
    <section className={cn("ad-panel", className)}>
      {title || actions ? (
        <header className="ad-panel__head">
          <div className="min-w-0">
            {title ? <h2 className="ad-panel__title">{title}</h2> : null}
            {note ? <p className="ad-panel__note">{note}</p> : null}
          </div>
          {actions ? <div className="flex items-center gap-1.5">{actions}</div> : null}
        </header>
      ) : null}
      <div className={bodyClassName}>{children}</div>
      {footer ? <footer className="ad-panel__foot">{footer}</footer> : null}
    </section>
  );
}

export function Empty({
  icon,
  title,
  hint,
  action,
}: {
  icon?: ReactNode;
  title: string;
  hint?: string;
  action?: ReactNode;
}) {
  return (
    <div className="ad-empty">
      {icon ?? null}
      <p className="ad-empty__title">{title}</p>
      {hint ? <p className="ad-empty__hint">{hint}</p> : null}
      {action}
    </div>
  );
}

export function Spinner({ label }: { label?: string }) {
  return (
    <div className="ad-loading">
      <Loader2 size={14} className="animate-spin" />
      {label ?? "加载中"}
    </div>
  );
}

/* ------------------------------------------------------------------ 标签 */

type PillTone = "ok" | "warn" | "danger" | "info" | "brand" | "muted";

export function Pill({
  tone = "muted",
  dot = false,
  className,
  children,
}: {
  tone?: PillTone;
  dot?: boolean;
  className?: string;
  children: ReactNode;
}) {
  return (
    <span className={cn("ad-pill", `ad-pill--${tone}`, className)}>
      {dot ? <span className="ad-pill__dot" aria-hidden="true" /> : null}
      {children}
    </span>
  );
}

/* ---------------------------------------------------------------- 卡片 */

export function Card({ children, className }: { children: ReactNode; className?: string }) {
  return <section className={cn("ad-card", className)}>{children}</section>;
}

export function CardHead({
  title,
  note,
  actions,
}: {
  title: ReactNode;
  note?: ReactNode;
  actions?: ReactNode;
}) {
  return (
    <header className="ad-card__head">
      <div className="min-w-0">
        <h2 className="ad-card__title">{title}</h2>
        {note ? <p className="ad-card__note">{note}</p> : null}
      </div>
      {actions ? <div className="ad-card__actions">{actions}</div> : null}
    </header>
  );
}

export function CardBody({
  children,
  flush = false,
  className,
}: {
  children: ReactNode;
  flush?: boolean;
  className?: string;
}) {
  return (
    <div className={cn("ad-card__body", flush && "ad-card__body--flush", className)}>{children}</div>
  );
}

export function CardFoot({ children, className }: { children: ReactNode; className?: string }) {
  return <footer className={cn("ad-card__foot", className)}>{children}</footer>;
}

/* ---------------------------------------------------------------- 表格 */

export interface TableColumn<T> {
  key: string;
  header: ReactNode;
  cell: (row: T) => ReactNode;
  sortValue?: (row: T) => string | number;
  align?: "start" | "end";
  width?: string;
  className?: string;
  hide?: "sm" | "md";
}

type SortDirection = "asc" | "desc";

export interface DataTableProps<T> {
  rows: T[];
  columns: TableColumn<T>[];
  rowKey: (row: T) => string | number;
  caption?: string;
  empty?: ReactNode;
  loading?: boolean;
  pageSize?: number;
  initialSort?: { key: string; direction: SortDirection };
  rowActions?: (row: T) => ReactNode;
  actionsLabel?: string;
  footer?: ReactNode;
  bare?: boolean;
  className?: string;
}

export function DataTable<T>({
  rows,
  columns,
  rowKey,
  caption,
  empty,
  loading = false,
  pageSize = 0,
  initialSort,
  rowActions,
  actionsLabel = "操作",
  footer,
  bare = false,
  className,
}: DataTableProps<T>) {
  const [sort, setSort] = useState<{ key: string; direction: SortDirection } | null>(
    initialSort ?? null,
  );
  const [page, setPage] = useState(1);

  const sorted = useMemo(() => {
    if (!sort) return rows;
    const column = columns.find((item) => item.key === sort.key);
    const sortValue = column?.sortValue;
    if (!sortValue) return rows;
    const factor = sort.direction === "asc" ? 1 : -1;
    return [...rows].sort((a, b) => {
      const left = sortValue(a);
      const right = sortValue(b);
      if (typeof left === "number" && typeof right === "number") return (left - right) * factor;
      return String(left).localeCompare(String(right), "zh-CN") * factor;
    });
  }, [rows, columns, sort]);

  const pageCount = pageSize > 0 ? Math.max(1, Math.ceil(sorted.length / pageSize)) : 1;
  const current = Math.min(page, pageCount);
  const visible =
    pageSize > 0 ? sorted.slice((current - 1) * pageSize, current * pageSize) : sorted;
  const colCount = columns.length + (rowActions ? 1 : 0);

  const toggleSort = (key: string): void => {
    setSort((previous) => {
      if (previous?.key !== key) return { key, direction: "asc" };
      return { key, direction: previous.direction === "asc" ? "desc" : "asc" };
    });
    setPage(1);
  };

  return (
    <div className={cn("ad-datatable", bare && "ad-datatable--bare", className)}>
      <div className="ad-table-wrap">
        <table className="ad-table">
          {caption ? <caption className="sr-only">{caption}</caption> : null}
          <thead>
            <tr>
              {columns.map((column) => {
                const active = sort?.key === column.key;
                return (
                  <th
                    key={column.key}
                    scope="col"
                    className={cn(
                      column.align === "end" && "is-end",
                      column.hide === "sm" && "ad-hide-sm",
                      column.hide === "md" && "ad-hide-md",
                      column.className,
                    )}
                    style={column.width ? { width: column.width } : undefined}
                    aria-sort={
                      column.sortValue
                        ? active
                          ? sort?.direction === "asc"
                            ? "ascending"
                            : "descending"
                          : "none"
                        : undefined
                    }
                  >
                    {column.sortValue ? (
                      <button
                        type="button"
                        className="ad-thbtn"
                        onClick={() => toggleSort(column.key)}
                      >
                        {column.header}
                        <Icon
                          name={active && sort?.direction === "desc" ? "arrowDown" : "arrowUp"}
                          size={12}
                          className={cn("ad-thbtn__arrow", active && "is-active")}
                        />
                      </button>
                    ) : (
                      column.header
                    )}
                  </th>
                );
              })}
              {rowActions ? (
                <th scope="col" className="is-tight is-end ad-col-actions">
                  {actionsLabel}
                </th>
              ) : null}
            </tr>
          </thead>
          <tbody>
            {loading ? (
              Array.from({ length: 3 }, (_, index) => (
                <tr key={`skeleton-${index}`}>
                  <td colSpan={colCount}>
                    <div className="ad-skeleton ad-skeleton--row" />
                  </td>
                </tr>
              ))
            ) : visible.length === 0 ? (
              <tr>
                <td colSpan={colCount}>
                  <div className="ad-table__empty">{empty ?? "没有匹配的记录。"}</div>
                </td>
              </tr>
            ) : (
              visible.map((row) => (
                <tr key={rowKey(row)}>
                  {columns.map((column) => (
                    <td
                      key={column.key}
                      className={cn(
                        column.align === "end" && "is-end",
                        column.hide === "sm" && "ad-hide-sm",
                        column.hide === "md" && "ad-hide-md",
                        column.className,
                      )}
                    >
                      {column.cell(row)}
                    </td>
                  ))}
                  {rowActions ? (
                    <td className="is-tight is-end ad-col-actions">
                      <div className="ad-table__actions">{rowActions(row)}</div>
                    </td>
                  ) : null}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {footer || (pageSize > 0 && sorted.length > pageSize) ? (
        <div className="ad-table__foot">
          <div className="ad-table__foot-main">{footer}</div>
          {pageSize > 0 && sorted.length > pageSize ? (
            <div className="ad-table__pager">
              <span className="ad-table__count">共 {sorted.length} 条</span>
              <Button
                size="sm"
                variant="ghost"
                disabled={current <= 1}
                aria-label="上一页"
                onClick={() => setPage(Math.max(1, current - 1))}
              >
                <Icon name="chevronLeft" size={14} />
              </Button>
              <span className="ad-table__count">
                {current} / {pageCount}
              </span>
              <Button
                size="sm"
                variant="ghost"
                disabled={current >= pageCount}
                aria-label="下一页"
                onClick={() => setPage(Math.min(pageCount, current + 1))}
              >
                <Icon name="chevronRight" size={14} />
              </Button>
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

/* ---------------------------------------------------------------- 弹层 */

export function Modal({
  open,
  onClose,
  title,
  description,
  size = "md",
  children,
  footer,
}: {
  open: boolean;
  onClose: () => void;
  title: ReactNode;
  description?: ReactNode;
  size?: "sm" | "md" | "lg";
  children: ReactNode;
  footer?: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    else if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      className={cn("ad-modal", `ad-modal--${size}`)}
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClose={() => {
        if (open) onClose();
      }}
      onClick={(event) => {
        if (event.target === ref.current) onClose();
      }}
    >
      <header className="ad-modal__head">
        <div className="min-w-0">
          <h2 id={titleId} className="ad-modal__title">
            {title}
          </h2>
          {description ? <p className="ad-modal__desc">{description}</p> : null}
        </div>
        <button type="button" className="ad-modal__close" aria-label="关闭对话框" onClick={onClose}>
          <Icon name="close" size={16} />
        </button>
      </header>
      <div className="ad-modal__body">{children}</div>
      {footer ? <footer className="ad-modal__foot">{footer}</footer> : null}
    </dialog>
  );
}

export function Drawer({
  open,
  onClose,
  title,
  description,
  size = "md",
  children,
  footer,
}: {
  open: boolean;
  onClose: () => void;
  title: ReactNode;
  description?: ReactNode;
  size?: "sm" | "md";
  children: ReactNode;
  footer?: ReactNode;
}) {
  const panelRef = useRef<HTMLDivElement>(null);
  const titleId = useId();

  useEffect(() => {
    if (!open) return;
    const panel = panelRef.current;
    const previous = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const focusables = (): HTMLElement[] =>
      panel
        ? Array.from(
            panel.querySelectorAll<HTMLElement>(
              'a[href], button:not([disabled]), textarea, input, select, [tabindex]:not([tabindex="-1"])',
            ),
          ).filter((element) => element.offsetParent !== null)
        : [];

    const timer = window.setTimeout(() => focusables()[0]?.focus(), 0);

    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.key === "Escape") {
        event.preventDefault();
        onClose();
        return;
      }
      if (event.key !== "Tab") return;
      const list = focusables();
      if (list.length === 0) return;
      const first = list[0];
      const last = list[list.length - 1];
      if (!first || !last) return;
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener("keydown", onKeyDown);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = overflow;
      previous?.focus();
    };
  }, [open, onClose]);

  if (!open) return null;

  return createPortal(
    <div className="ad-drawer-layer">
      <button
        type="button"
        className="ad-drawer__scrim"
        tabIndex={-1}
        aria-label="关闭抽屉"
        onClick={onClose}
      />
      <div
        ref={panelRef}
        className={cn("ad-drawer", `ad-drawer--${size}`)}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
      >
        <header className="ad-drawer__head">
          <div className="min-w-0">
            <h2 id={titleId} className="ad-drawer__title">
              {title}
            </h2>
            {description ? <p className="ad-drawer__desc">{description}</p> : null}
          </div>
          <button type="button" className="ad-modal__close" aria-label="关闭抽屉" onClick={onClose}>
            <Icon name="close" size={16} />
          </button>
        </header>
        <div className="ad-drawer__body">{children}</div>
        {footer ? <footer className="ad-drawer__foot">{footer}</footer> : null}
      </div>
    </div>,
    document.body,
  );
}

/* -------------------------------------------------------------- 占位 / 页签 */

export function Skeleton({
  variant = "line",
  rows = 3,
  className,
}: {
  variant?: "line" | "card" | "table";
  rows?: number;
  className?: string;
}) {
  if (variant === "card") {
    return <div className={cn("ad-skeleton ad-skeleton--card", className)} aria-hidden="true" />;
  }

  if (variant === "table") {
    return (
      <div className={cn("ad-skeleton-stack", className)} aria-hidden="true">
        {Array.from({ length: rows }, (_, index) => (
          <div key={index} className="ad-skeleton ad-skeleton--row" />
        ))}
      </div>
    );
  }

  return (
    <div className={cn("ad-skeleton-stack", className)} aria-hidden="true">
      {Array.from({ length: rows }, (_, index) => (
        <div
          key={index}
          className="ad-skeleton ad-skeleton--line"
          style={{ width: `${index === rows - 1 ? 62 : 100}%` }}
        />
      ))}
    </div>
  );
}

export interface TabItem {
  value: string;
  label: ReactNode;
  count?: number;
}

export function Tabs({
  value,
  onChange,
  items,
  label,
  className,
}: {
  value: string;
  onChange: (value: string) => void;
  items: TabItem[];
  label: string;
  className?: string;
}) {
  const refs = useRef<Array<HTMLButtonElement | null>>([]);
  const current = Math.max(
    0,
    items.findIndex((item) => item.value === value),
  );

  const move = (delta: number): void => {
    const next = (current + delta + items.length) % items.length;
    const item = items[next];
    if (!item) return;
    onChange(item.value);
    refs.current[next]?.focus();
  };

  return (
    <div className={cn("ad-tabs", className)} role="tablist" aria-label={label}>
      {items.map((item, index) => (
        <button
          key={item.value}
          ref={(element) => {
            refs.current[index] = element;
          }}
          type="button"
          role="tab"
          aria-selected={item.value === value}
          tabIndex={item.value === value ? 0 : -1}
          className={cn("ad-tabs__btn", item.value === value && "is-active")}
          onClick={() => onChange(item.value)}
          onKeyDown={(event) => {
            if (event.key === "ArrowRight") {
              event.preventDefault();
              move(1);
            } else if (event.key === "ArrowLeft") {
              event.preventDefault();
              move(-1);
            } else if (event.key === "Home") {
              event.preventDefault();
              onChange(items[0]?.value ?? value);
              refs.current[0]?.focus();
            } else if (event.key === "End") {
              event.preventDefault();
              const last = items[items.length - 1];
              if (last) onChange(last.value);
              refs.current[items.length - 1]?.focus();
            }
          }}
        >
          {item.label}
          {item.count === undefined ? null : <span className="ad-tabs__count">{item.count}</span>}
        </button>
      ))}
    </div>
  );
}

/* ---------------------------------------------------------------- 指标 */

export function Sparkline({
  values,
  width = 96,
  height = 26,
  label,
}: {
  values: number[];
  width?: number;
  height?: number;
  label?: string;
}) {
  const points = useMemo(() => {
    if (values.length < 2) return "";
    const min = Math.min(...values);
    const max = Math.max(...values);
    const span = max - min || 1;
    return values
      .map((value, index) => {
        const x = (index / (values.length - 1)) * width;
        const y = height - ((value - min) / span) * (height - 4) - 2;
        return `${x.toFixed(2)},${y.toFixed(2)}`;
      })
      .join(" ");
  }, [values, width, height]);

  if (!points) return null;

  return (
    <svg
      className="ad-spark"
      viewBox={`0 0 ${width} ${height}`}
      width={width}
      height={height}
      preserveAspectRatio="none"
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
    >
      <polyline
        points={points}
        fill="none"
        stroke="var(--mk-accent)"
        strokeWidth="1.5"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  );
}

export function MiniBars({ values, label }: { values: number[]; label?: string }) {
  const max = Math.max(...values, 1);
  return (
    <div
      className="ad-bars"
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
    >
      {values.map((value, index) => (
        <span
          key={index}
          className="ad-bars__bar"
          style={{ height: `${Math.max(6, Math.round((value / max) * 100))}%` }}
        />
      ))}
    </div>
  );
}

export function KpiCard({
  label,
  value,
  note,
  icon,
  trend,
  series,
}: {
  label: string;
  value: ReactNode;
  note?: ReactNode;
  icon?: IconName;
  trend?: { label: string; direction: "up" | "down" | "flat"; tone?: "ok" | "warn" | "muted" };
  series?: number[];
}) {
  return (
    <article className="ad-kpi">
      <div className="ad-kpi__top">
        <span className="ad-kpi__label">{label}</span>
        {icon ? (
          <span className="ad-kpi__icon">
            <Icon name={icon} size={15} />
          </span>
        ) : null}
      </div>
      <p className="ad-kpi__value">{value}</p>
      <div className="ad-kpi__bottom">
        {trend ? (
          <span className={cn("ad-kpi__trend", `is-${trend.tone ?? "muted"}`)}>
            {trend.direction === "flat" ? null : (
              <Icon name={trend.direction === "up" ? "arrowUp" : "arrowDown"} size={12} />
            )}
            {trend.label}
          </span>
        ) : null}
        {note ? <span className="ad-kpi__note">{note}</span> : null}
      </div>
      {series && series.length > 1 ? (
        <span className="ad-kpi__spark">
          <Sparkline values={series} label={`${label}走势`} />
        </span>
      ) : null}
    </article>
  );
}

/* ------------------------------------------------------------------ 提示 */

const toastIcon: Record<ToastItem["kind"], ReactNode> = {
  success: <CheckCircle2 size={15} />,
  warn: <TriangleAlert size={15} />,
  error: <AlertCircle size={15} />,
  info: <Info size={15} />,
};

export function ToastHost() {
  const [items, setItems] = useState<ToastItem[]>([]);

  useEffect(() => subscribeToasts(setItems), []);

  if (items.length === 0) return null;

  return (
    <div role="status" aria-live="polite" aria-atomic="false" className="ad-toasts">
      {items.map((item) => (
        <div key={item.id} className={cn("ad-toast", `ad-toast--${item.kind}`)}>
          {toastIcon[item.kind]}
          <span className="flex-1">{item.message}</span>
          <button
            type="button"
            className="ad-toast__close"
            aria-label="关闭提示"
            onClick={() => dismissToast(item.id)}
          >
            <Icon name="close" size={13} />
          </button>
        </div>
      ))}
    </div>
  );
}
