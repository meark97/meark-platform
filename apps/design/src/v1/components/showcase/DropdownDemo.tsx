import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import { Icon } from "../Icon";

interface MenuItem {
  id: string;
  label: string;
  description: string;
  icon: string;
  shortcut: string;
  tone?: "danger";
}

const MENU_ITEMS: MenuItem[] = [
  {
    id: "copy",
    label: "复制链接",
    description: "复制当前组件的文档地址",
    icon: "copy",
    shortcut: "⌘C",
  },
  {
    id: "code",
    label: "查看代码",
    description: "跳到可复制的 React 实现",
    icon: "code",
    shortcut: "⌘E",
  },
  {
    id: "archive",
    label: "归档草稿",
    description: "从工作区移除，不会删除源文件",
    icon: "trash",
    shortcut: "⌘⌫",
    tone: "danger",
  },
];

export function DropdownDemo() {
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const [message, setMessage] = useState("尚未执行操作");
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const itemRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const baseId = useId();
  const triggerId = `${baseId}-trigger`;
  const menuId = `${baseId}-menu`;

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: PointerEvent) => {
      if (rootRef.current && !rootRef.current.contains(event.target as Node)) setOpen(false);
    };
    const onFocusIn = (event: FocusEvent) => {
      if (rootRef.current && !rootRef.current.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("focusin", onFocusIn);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("focusin", onFocusIn);
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const item = MENU_ITEMS[activeIndex];
    if (item) itemRefs.current[item.id]?.focus();
  }, [activeIndex, open]);

  const openMenu = (index: number) => {
    setActiveIndex(index);
    setOpen(true);
  };

  const closeMenu = () => {
    setOpen(false);
    triggerRef.current?.focus();
  };

  const runItem = (item: MenuItem) => {
    setMessage(`已执行：${item.label}`);
    closeMenu();
  };

  const onTriggerKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      openMenu(0);
    }
    if (event.key === "ArrowUp") {
      event.preventDefault();
      openMenu(MENU_ITEMS.length - 1);
    }
    if (event.key === "Escape" && open) {
      event.preventDefault();
      closeMenu();
    }
  };

  const onMenuKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === "Escape") {
      event.preventDefault();
      closeMenu();
      return;
    }
    if (event.key === "Tab") {
      setOpen(false);
      return;
    }
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      const direction = event.key === "ArrowDown" ? 1 : -1;
      const next = (activeIndex + direction + MENU_ITEMS.length) % MENU_ITEMS.length;
      setActiveIndex(next);
      return;
    }
    if (event.key === "Home" || event.key === "End") {
      event.preventDefault();
      setActiveIndex(event.key === "Home" ? 0 : MENU_ITEMS.length - 1);
    }
  };

  return (
    <div className="ui-demo-stack">
      <div className="ui-dropdown" ref={rootRef}>
        <button
          ref={triggerRef}
          id={triggerId}
          type="button"
          className="ui-button"
          aria-haspopup="menu"
          aria-expanded={open}
          aria-controls={open ? menuId : undefined}
          onClick={() => (open ? closeMenu() : openMenu(0))}
          onKeyDown={onTriggerKeyDown}
        >
          <Icon name="menu" size={16} />
          更多操作
          <Icon name="chevron-down" size={14} />
        </button>
        {open && (
          <div
            id={menuId}
            className="ui-dropdown__menu"
            role="menu"
            aria-labelledby={triggerId}
            onKeyDown={onMenuKeyDown}
          >
            {MENU_ITEMS.map((item) => (
              <button
                key={item.id}
                ref={(node) => { itemRefs.current[item.id] = node; }}
                type="button"
                role="menuitem"
                tabIndex={-1}
                className="ui-dropdown__item"
                data-tone={item.tone}
                onClick={() => runItem(item)}
              >
                <Icon name={item.icon} size={16} />
                <span className="ui-dropdown__copy">
                  <span className="ui-dropdown__label">{item.label}</span>
                  <span className="ui-dropdown__description">{item.description}</span>
                </span>
                <kbd className="ui-dropdown__shortcut">{item.shortcut}</kbd>
              </button>
            ))}
          </div>
        )}
      </div>
      <p className="ui-demo-note" aria-live="polite">{message}</p>
    </div>
  );
}
