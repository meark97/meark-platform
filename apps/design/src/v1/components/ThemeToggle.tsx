import { useEffect, useId, useRef, useState, type KeyboardEvent as ReactKeyboardEvent } from "react";
import { Icon } from "./Icon";
import { useSiteTheme, type SiteTheme } from "../lib/site-theme";
import { Link, usePathname } from "../router";

const DEFAULT_OPTION = { value: "system", label: "跟随系统", icon: "monitor" } as const;

const OPTIONS: Array<{ value: SiteTheme; label: string; icon: string }> = [
  DEFAULT_OPTION,
  { value: "light", label: "浅色主题", icon: "sun" },
  { value: "dark", label: "暗黑主题", icon: "moon" },
];

export function ThemeToggle() {
  const { theme, setTheme } = useSiteTheme();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const menuId = useId();
  const triggerId = `${menuId}-trigger`;
  const current = OPTIONS.find((option) => option.value === theme) ?? DEFAULT_OPTION;

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!open) return;
    const selected = menuRef.current?.querySelector<HTMLElement>(
      '[role="menuitemradio"][aria-checked="true"]',
    );
    selected?.focus();

    const onPointerDown = (event: PointerEvent) => {
      if (!(event.target instanceof Node) || !rootRef.current?.contains(event.target)) {
        setOpen(false);
      }
    };
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, [open]);

  const closeMenu = (restoreFocus = true) => {
    setOpen(false);
    if (restoreFocus) triggerRef.current?.focus();
  };

  const onTriggerKeyDown = (event: ReactKeyboardEvent<HTMLButtonElement>) => {
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      setOpen(true);
      return;
    }
    if (event.key === "Escape") {
      event.preventDefault();
      setOpen(false);
    }
  };

  const onMenuKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    if (event.key === "Escape") {
      event.preventDefault();
      closeMenu();
      return;
    }
    if (event.key === "Tab") {
      setOpen(false);
      return;
    }

    const items = Array.from(
      menuRef.current?.querySelectorAll<HTMLElement>('[role^="menuitem"]') ?? [],
    );
    if (items.length === 0) return;
    const currentIndex = items.indexOf(document.activeElement as HTMLElement);
    let nextIndex: number | null = null;

    if (event.key === "ArrowDown") nextIndex = (currentIndex + 1) % items.length;
    if (event.key === "ArrowUp") nextIndex = (currentIndex - 1 + items.length) % items.length;
    if (event.key === "Home") nextIndex = 0;
    if (event.key === "End") nextIndex = items.length - 1;

    if (nextIndex !== null) {
      event.preventDefault();
      items[nextIndex]?.focus();
    }
  };

  return (
    <div
      ref={rootRef}
      className="bl-theme"
      onBlur={(event) => {
        const next = event.relatedTarget;
        if (!(next instanceof Node) || !event.currentTarget.contains(next)) {
          setOpen(false);
        }
      }}
    >
      <button
        ref={triggerRef}
        id={triggerId}
        type="button"
        className="bl-theme__trigger"
        aria-label={`主题：${current.label}`}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={`${menuId}-menu`}
        title={`主题：${current.label}`}
        onClick={() => setOpen((value) => !value)}
        onKeyDown={onTriggerKeyDown}
      >
        <Icon name={current.icon} size={17} />
      </button>

      {open ? (
        <div
          ref={menuRef}
          id={`${menuId}-menu`}
          className="bl-theme-menu"
          role="menu"
          aria-labelledby={triggerId}
          onKeyDown={onMenuKeyDown}
        >
          <div role="group" aria-label="主题">
            {OPTIONS.map((option) => (
              <button
                key={option.value}
                type="button"
                role="menuitemradio"
                aria-checked={theme === option.value}
                tabIndex={-1}
                className="bl-theme-menu__item"
                onClick={() => {
                  setTheme(option.value);
                  closeMenu();
                }}
              >
                <span className="bl-theme-menu__icon"><Icon name={option.icon} size={16} /></span>
                <span>{option.label}</span>
                <span className="bl-theme-menu__check" aria-hidden="true" />
              </button>
            ))}
          </div>
          <hr className="bl-theme-menu__divider" />
          <Link
            to="/colors/editor"
            role="menuitem"
            tabIndex={-1}
            className="bl-theme-menu__item"
            onClick={() => setOpen(false)}
          >
            <span className="bl-theme-menu__icon"><Icon name="palette" size={16} /></span>
            <span>主题编辑器</span>
            <Icon className="bl-theme-menu__external" name="external" size={14} />
          </Link>
        </div>
      ) : null}
    </div>
  );
}
