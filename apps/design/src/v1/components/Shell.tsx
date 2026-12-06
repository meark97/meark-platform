import { useEffect, useRef, useState, type ReactNode } from "react";
import { Link, routeFromPath, usePathname, type Route } from "../router";
import { Icon } from "./Icon";
import { ThemeToggle } from "./ThemeToggle";

interface NavItem {
  route: Exclude<Route, "not-found" | "colors-editor">;
  href: string;
  label: string;
}

const NAV_ITEMS: NavItem[] = [
  { route: "home", href: "/", label: "总览" },
  { route: "colors", href: "/colors", label: "Colors" },
  { route: "icons", href: "/icons", label: "Icons" },
  { route: "components", href: "/components", label: "Components" },
  { route: "motion", href: "/motion", label: "Motion" },
  { route: "tokens", href: "/tokens", label: "Tokens" },
];

function isActive(item: NavItem, route: Route): boolean {
  if (item.route === "colors") return route === "colors" || route === "colors-editor";
  if (item.route === "components") return route === "components" || route === "component-detail";
  return item.route === route;
}

function NavList({ route, onNavigate }: { route: Route; onNavigate?: () => void }) {
  return (
    <nav className="bl-nav" aria-label="主导航">
      {NAV_ITEMS.map((item) => {
        const active = isActive(item, route);
        return (
          <Link
            key={item.route}
            to={item.href}
            className={active ? "bl-nav__item is-active" : "bl-nav__item"}
            aria-current={active ? "page" : undefined}
            onClick={onNavigate}
          >
            <span className="bl-nav__label">{item.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}

export function Shell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const route = routeFromPath(pathname);
  const [mobileOpen, setMobileOpen] = useState(false);
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    setMobileOpen(false);
    dialogRef.current?.close();
  }, [pathname]);

  const openMobile = () => {
    dialogRef.current?.showModal();
    setMobileOpen(true);
  };

  const closeMobile = () => {
    dialogRef.current?.close();
    setMobileOpen(false);
  };

  return (
    <div className="bl-shell">
      <a className="bl-skip" href="#main">
        跳到主内容
      </a>

      <header className="bl-header">
        <div className="bl-header__inner">
          <Link className="bl-brand" to="/" aria-label="MeArk Design 首页">
            <span className="bl-brand__mark">M</span>
            <span className="bl-brand__text">
              <strong>MEARK</strong>
              <small>DESIGN</small>
            </span>
          </Link>
          <NavList route={route} />
          <div className="bl-header__actions">
            <a className="bl-header__link" href="https://github.com/meark97" target="_blank" rel="noreferrer">
              GitHub <Icon name="arrow-up-right" size={14} />
            </a>
            <ThemeToggle />
            <button
              type="button"
              className="bl-icon-button bl-header__burger"
              aria-label="打开导航"
              aria-expanded={mobileOpen}
              aria-controls="mobile-nav"
              onClick={openMobile}
            >
              <Icon name="menu" size={20} />
            </button>
          </div>
        </div>
      </header>

      <main id="main" className={route === "colors-editor" ? "bl-main bl-main--wide" : "bl-main"} tabIndex={-1}>
        {children}
      </main>

      <dialog
        ref={dialogRef}
        id="mobile-nav"
        className="bl-mobile-nav"
        aria-label="站点导航"
        onClose={() => setMobileOpen(false)}
        onClick={(event) => {
          if (event.target === event.currentTarget) closeMobile();
        }}
      >
        <div className="bl-mobile-nav__head">
          <Link className="bl-brand" to="/" onClick={closeMobile}>
            <span className="bl-brand__mark">M</span>
            <span className="bl-brand__text">
              <strong>MEARK</strong>
              <small>DESIGN</small>
            </span>
          </Link>
          <button type="button" className="bl-icon-button" aria-label="关闭导航" autoFocus onClick={closeMobile}>
            <Icon name="close" size={20} />
          </button>
        </div>
        <NavList route={route} onNavigate={closeMobile} />
        <div className="bl-mobile-nav__foot">
          <a className="bl-header__link" href="https://github.com/meark97" target="_blank" rel="noreferrer">
            GitHub <Icon name="arrow-up-right" size={14} />
          </a>
          <ThemeToggle />
          <p className="bl-mobile-nav__version">MeArk Design v0.3 · 2026</p>
        </div>
      </dialog>
    </div>
  );
}
