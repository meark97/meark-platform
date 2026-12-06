import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  COMPONENT_CATEGORIES,
  COMPONENT_COUNTS,
  COMPONENT_LIBRARY,
  componentBySlug,
} from "../data/components";
import { componentSlugFromPath, Link, usePathname } from "../router";
import { Icon } from "./Icon";
import { ComponentAside } from "./ComponentAside";

function ComponentsNav({
  activeSlug,
  onNavigate,
}: {
  activeSlug: string | null;
  onNavigate?: () => void;
}) {
  return (
    <nav className="bl-components-nav__tree" aria-label="组件列表">
      <Link
        to="/components"
        className="bl-components-nav__all"
        aria-current={activeSlug ? undefined : "page"}
        onClick={onNavigate}
      >
        <span className="bl-components-nav__all-icon"><Icon name="book" size={14} /></span>
        <span>总览</span>
        <small>{COMPONENT_COUNTS.total}</small>
      </Link>

      {COMPONENT_CATEGORIES.map((category) => {
        const items = COMPONENT_LIBRARY.filter((component) => component.category === category);
        return (
          <div className="bl-components-nav__group" key={category}>
            <p>{category}</p>
            <ul>
              {items.map((component) => {
                const active = component.slug === activeSlug;
                return (
                  <li key={component.slug}>
                    <Link
                      to={`/components/${component.slug}`}
                      className="bl-components-nav__link"
                      aria-current={active ? "page" : undefined}
                      onClick={onNavigate}
                    >
                      <span>{component.name}</span>
                      <small>{component.title}</small>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        );
      })}
    </nav>
  );
}

export function ComponentsShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const activeSlug = componentSlugFromPath(pathname);
  const active = activeSlug ? componentBySlug(activeSlug) : undefined;
  const [drawerOpen, setDrawerOpen] = useState(false);
  const drawerRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    if (drawerRef.current?.open) drawerRef.current.close();
  }, [pathname]);

  const openDrawer = () => {
    if (!drawerRef.current || drawerRef.current.open) return;
    drawerRef.current.showModal();
    setDrawerOpen(true);
  };

  const closeDrawer = () => {
    drawerRef.current?.close();
  };

  return (
    <div className="bl-components-shell" data-view={active ? "detail" : "overview"}>
      <aside className="bl-components-nav" aria-label="组件目录">
        <div className="bl-components-nav__head">
          <Link to="/components">组件目录</Link>
          <span>{COMPONENT_COUNTS.total} 个</span>
        </div>
        <ComponentsNav activeSlug={active?.slug ?? null} />
      </aside>

      <div className="bl-components-content">
        <div className="bl-components-mobile-bar">
          <button
            type="button"
            className="bl-components-mobile-trigger"
            aria-expanded={drawerOpen}
            aria-controls="components-drawer"
            aria-haspopup="dialog"
            onClick={openDrawer}
          >
            <span className="bl-components-mobile-trigger__label">
              <Icon name="menu" size={16} />
              <span>{active ? `${active.name} · ${active.title}` : "组件总览"}</span>
            </span>
            <Icon name="chevron-down" size={14} />
          </button>
        </div>
        {children}
      </div>

      {active && <ComponentAside component={active} />}

      <dialog
        ref={drawerRef}
        id="components-drawer"
        className="bl-components-drawer"
        aria-label="组件目录"
        onClose={() => setDrawerOpen(false)}
        onClick={(event) => {
          if (event.target === event.currentTarget) closeDrawer();
        }}
      >
        <div className="bl-components-drawer__inner">
          <div className="bl-components-drawer__head">
            <span>组件目录</span>
            <button
              type="button"
              className="bl-icon-button"
              aria-label="关闭组件目录"
              onClick={closeDrawer}
            >
              <Icon name="close" size={18} />
            </button>
          </div>
          <ComponentsNav activeSlug={active?.slug ?? null} onNavigate={closeDrawer} />
        </div>
      </dialog>
    </div>
  );
}
