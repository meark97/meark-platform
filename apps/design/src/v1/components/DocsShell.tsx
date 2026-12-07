import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  COMPONENT_CATEGORIES,
  COMPONENT_COUNTS,
  COMPONENT_LIBRARY,
  componentBySlug,
} from "../data/components";
import { componentSlugFromPath, Link, usePathname } from "../router";
import { ComponentAside } from "./ComponentAside";
import { Icon } from "./Icon";

type DocsSection = "design" | "components";

interface DocsNavItem {
  href: string;
  label: string;
  meta?: string;
}

interface DocsNavGroup {
  id: string;
  label: string;
  items: DocsNavItem[];
}

interface DocsNavConfig {
  title: string;
  meta: string;
  mobileLabel: string;
  overview?: DocsNavItem & { count: number };
  groups: DocsNavGroup[];
}

function isCurrent(href: string, pathname: string): boolean {
  return pathname === href;
}

function buildDocsNav(section: DocsSection, pathname: string): DocsNavConfig {
  if (section === "design") {
    const designItems: DocsNavItem[] = [
      { href: "/colors", label: "Colors" },
      { href: "/icons", label: "Icons" },
      { href: "/tokens", label: "Tokens" },
    ];
    const current = designItems.find((item) => isCurrent(item.href, pathname));
    return {
      title: "设计",
      meta: "v0.4.0",
      mobileLabel: current?.label ?? "设计",
      groups: [
        { id: "design-foundation", label: "全局样式", items: designItems },
        {
          id: "design-tools",
          label: "工具",
          items: [{ href: "/colors/editor", label: "Colors 工作台" }],
        },
      ],
    };
  }

  const activeSlug = componentSlugFromPath(pathname);
  const active = activeSlug ? componentBySlug(activeSlug) : undefined;
  return {
    title: "组件",
    meta: `${COMPONENT_COUNTS.total} 个`,
    mobileLabel: active ? `${active.name} · ${active.title}` : "组件总览",
    overview: { href: "/components", label: "总览", count: COMPONENT_COUNTS.total },
    groups: COMPONENT_CATEGORIES.map((category) => ({
      id: `component-${category.toLowerCase()}`,
      label: category,
      items: COMPONENT_LIBRARY
        .filter((component) => component.category === category)
        .map((component) => ({
          href: `/components/${component.slug}`,
          label: component.name,
          meta: component.title,
        })),
    })),
  };
}

function DocsSidebar({
  nav,
  pathname,
  idPrefix,
  onNavigate,
  compact = false,
}: {
  nav: DocsNavConfig;
  pathname: string;
  idPrefix: string;
  onNavigate?: () => void;
  compact?: boolean;
}) {
  const [closedGroups, setClosedGroups] = useState<Record<string, boolean>>({});

  return (
    <div className="bl-docs-sidebar__body">
      {compact ? null : (
        <div className="bl-docs-sidebar__head">
          <span>{nav.title}</span>
          <small>{nav.meta}</small>
        </div>
      )}

      <nav className="bl-docs-sidebar__nav" aria-label={`${nav.title}导航`}>
        {nav.overview ? (
          <Link
            to={nav.overview.href}
            className="bl-docs-nav__item bl-docs-nav__overview"
            aria-current={isCurrent(nav.overview.href, pathname) ? "page" : undefined}
            onClick={onNavigate}
          >
            <span className="bl-docs-nav__overview-icon"><Icon name="book" size={14} /></span>
            <span>{nav.overview.label}</span>
            <small>{nav.overview.count}</small>
          </Link>
        ) : null}

        {nav.groups.map((group) => {
          const open = closedGroups[group.id] !== true;
          return (
            <div className="bl-docs-nav__group" key={group.id}>
              <button
                type="button"
                className="bl-docs-nav__trigger"
                aria-expanded={open}
                aria-controls={`${idPrefix}-${group.id}`}
                onClick={() => {
                  setClosedGroups((current) => ({ ...current, [group.id]: open }));
                }}
              >
                <span>{group.label}</span>
                <span className="bl-docs-nav__chevron"><Icon name="chevron-down" size={14} /></span>
              </button>
              <ul id={`${idPrefix}-${group.id}`} className="bl-docs-nav__list" hidden={!open}>
                {group.items.map((item) => (
                  <li key={item.href}>
                    <Link
                      to={item.href}
                      className="bl-docs-nav__item"
                      aria-current={isCurrent(item.href, pathname) ? "page" : undefined}
                      onClick={onNavigate}
                    >
                      <span>{item.label}</span>
                      {item.meta ? <small>{item.meta}</small> : null}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          );
        })}
      </nav>
    </div>
  );
}

export function DocsShell({ section, children }: { section: DocsSection; children: ReactNode }) {
  const pathname = usePathname();
  const activeSlug = section === "components" ? componentSlugFromPath(pathname) : null;
  const activeComponent = activeSlug ? componentBySlug(activeSlug) : undefined;
  const nav = buildDocsNav(section, pathname);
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
    <div className="bl-docs-shell" data-view={activeComponent ? "detail" : "index"}>
      <aside className="bl-docs-sidebar" aria-label={`${nav.title}导航`}>
        <DocsSidebar nav={nav} pathname={pathname} idPrefix="docs-sidebar" />
      </aside>

      <div className="bl-docs-content">
        <div className="bl-docs-mobile-bar">
          <button
            type="button"
            className="bl-docs-mobile-trigger"
            aria-expanded={drawerOpen}
            aria-controls="docs-drawer"
            aria-haspopup="dialog"
            onClick={openDrawer}
          >
            <span className="bl-docs-mobile-trigger__label">
              <Icon name="menu" size={16} />
              <span>{nav.mobileLabel}</span>
            </span>
            <Icon name="chevron-down" size={14} />
          </button>
        </div>
        {children}
      </div>

      {activeComponent && <ComponentAside component={activeComponent} />}

      <dialog
        ref={drawerRef}
        id="docs-drawer"
        className="bl-docs-drawer"
        aria-label={`${nav.title}导航`}
        onClose={() => setDrawerOpen(false)}
        onClick={(event) => {
          if (event.target === event.currentTarget) closeDrawer();
        }}
      >
        <div className="bl-docs-drawer__inner">
          <div className="bl-docs-drawer__head">
            <span>{nav.title}目录</span>
            <button
              type="button"
              className="bl-icon-button"
              aria-label={`关闭${nav.title}目录`}
              onClick={closeDrawer}
            >
              <Icon name="close" size={18} />
            </button>
          </div>
          <DocsSidebar
            nav={nav}
            pathname={pathname}
            idPrefix="docs-drawer-nav"
            onNavigate={closeDrawer}
            compact
          />
        </div>
      </dialog>
    </div>
  );
}
