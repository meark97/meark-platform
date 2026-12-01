import { useEffect, useRef, useState, type ReactNode } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import type { Identity } from "../lib/api";
import { cn } from "../lib/cn";
import {
  resolveTheme,
  setThemeMode,
  useSystemTheme,
  useThemeMode,
  useThemeEffect,
  type ThemeMode,
} from "../lib/theme";
import { NAV_GROUPS, visibleGroups } from "../config/nav";
import { FEATURE_PAGES } from "../config/feature-pages";
import { CommandPalette } from "./CommandPalette";
import { NotificationBell } from "./NotificationBell";
import { Icon, type IconName } from "./icons";

const COLLAPSE_KEY = "meark.sidebar";
const MOBILE_QUERY = "(max-width: 64rem)";

function readCollapsed(): boolean {
  try {
    return localStorage.getItem(COLLAPSE_KEY) === "collapsed";
  } catch {
    return false;
  }
}

function crumbFor(pathname: string): { group: string; label: string } {
  if (pathname.startsWith("/posts/new")) return { group: "内容", label: "写文章" };
  if (/^\/posts\/\d+/.test(pathname)) return { group: "内容", label: "编辑文章" };
  for (const group of NAV_GROUPS) {
    const item = group.items.find((entry) => entry.to === pathname);
    if (item) return { group: group.label, label: item.label };
  }
  for (const meta of Object.values(FEATURE_PAGES)) {
    if (meta.path === pathname) return { group: meta.group, label: meta.label };
  }
  return { group: "内容", label: "概览" };
}

const THEME_OPTIONS: Array<{ value: ThemeMode; label: string; icon: IconName }> = [
  { value: "system", label: "跟随系统", icon: "system" },
  { value: "light", label: "亮色", icon: "sun" },
  { value: "dark", label: "暗色", icon: "moon" },
];

export function Shell({ identity, children }: { identity: Identity; children: ReactNode }) {
  const { pathname } = useLocation();
  const crumb = crumbFor(pathname);
  const themeMode = useThemeMode();
  const systemTheme = useSystemTheme();
  const resolved = resolveTheme(themeMode, systemTheme);
  useThemeEffect();

  const [collapsed, setCollapsed] = useState(readCollapsed);
  const [mobile, setMobile] = useState(() => window.matchMedia(MOBILE_QUERY).matches);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [commandOpen, setCommandOpen] = useState(false);
  const [menu, setMenu] = useState<null | "theme" | "user">(null);

  const sidebarRef = useRef<HTMLElement>(null);
  const menuButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const query = window.matchMedia(MOBILE_QUERY);
    const onChange = (): void => {
      setMobile(query.matches);
      if (!query.matches) setDrawerOpen(false);
    };
    query.addEventListener("change", onChange);
    return () => query.removeEventListener("change", onChange);
  }, []);

  useEffect(() => {
    setDrawerOpen(false);
    setMenu(null);
  }, [pathname]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent): void => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setCommandOpen((open) => !open);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  useEffect(() => {
    if (!menu) return;
    const onPointerDown = (event: MouseEvent): void => {
      if (!(event.target instanceof Element) || !event.target.closest(".ad-menu-wrap")) {
        setMenu(null);
      }
    };
    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.key === "Escape") setMenu(null);
    };
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [menu]);

  useEffect(() => {
    if (!drawerOpen) return;
    const previous = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const timer = window.setTimeout(() => {
      sidebarRef.current?.querySelector<HTMLElement>(".ad-nav__item")?.focus();
    }, 0);

    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.key === "Escape") setDrawerOpen(false);
    };
    document.addEventListener("keydown", onKeyDown);

    return () => {
      window.clearTimeout(timer);
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = overflow;
      previous?.focus();
    };
  }, [drawerOpen]);

  const toggleCollapsed = (): void => {
    setCollapsed((current) => {
      const next = !current;
      try {
        localStorage.setItem(COLLAPSE_KEY, next ? "collapsed" : "expanded");
      } catch {
        /* 存储不可用时本次仍然生效 */
      }
      return next;
    });
  };

  const groups = visibleGroups();
  const themeLabel =
    themeMode === "system" ? `跟随系统（当前${resolved === "dark" ? "暗色" : "亮色"}）` : themeMode === "dark" ? "暗色" : "亮色";

  return (
    <>
      <a className="ad-skip" href="#ad-main">
        跳到主内容
      </a>

      <div className={cn("ad-shell", collapsed && !mobile && "is-collapsed", drawerOpen && "is-drawer")}>
        {drawerOpen ? (
          <button
            type="button"
            className="ad-scrim"
            tabIndex={-1}
            aria-label="关闭导航"
            onClick={() => setDrawerOpen(false)}
          />
        ) : null}

        <aside
          ref={sidebarRef}
          id="ad-sidebar"
          className={cn("ad-sidebar", drawerOpen && "is-open")}
          aria-label="主导航"
          inert={mobile && !drawerOpen ? true : undefined}
        >
          <div className="ad-brand">
            <span className="ad-brand__mark" aria-hidden="true">
              M
            </span>
            <span className="ad-brand__name">MEARK</span>
            <span className="ad-brand__note">控制台</span>
          </div>

          <button
            type="button"
            className="ad-searchbtn"
            aria-label="打开命令面板"
            onClick={() => setCommandOpen(true)}
          >
            <Icon name="search" size={14} />
            <span className="ad-searchbtn__text">搜索</span>
            <kbd className="ad-kbd">⌘K</kbd>
          </button>

          <nav className="ad-nav">
            {groups.map((group) => (
              <div key={group.label} className="ad-nav__section">
                <p className="ad-nav__group">{group.label}</p>
                {group.items.map((item) => (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.end}
                    aria-label={item.label}
                    title={collapsed && !mobile ? item.label : undefined}
                    data-label={item.label}
                    className={({ isActive }) => cn("ad-nav__item", isActive && "is-active")}
                  >
                    <Icon name={item.icon} size={15} />
                    <span className="ad-nav__label">{item.label}</span>
                  </NavLink>
                ))}
              </div>
            ))}
          </nav>

          <div className="ad-sidebar__foot">
            <div className="ad-user">
              <span className="ad-user__avatar" aria-hidden="true">
                {identity.email.slice(0, 1).toUpperCase()}
              </span>
              <div className="ad-user__body">
                <p className="ad-user__mail" title={identity.email}>
                  {identity.email}
                </p>
                <p className="ad-user__meta">
                  {identity.source === "dev"
                    ? "本地开发身份"
                    : identity.source === "github"
                      ? "GitHub 登录"
                      : "Cloudflare Access"}
                </p>
              </div>
            </div>

            <button
              type="button"
              className="ad-collapse"
              onClick={toggleCollapsed}
              aria-label={collapsed ? "展开侧栏" : "折叠侧栏"}
              aria-pressed={collapsed}
            >
              <Icon name={collapsed ? "expand" : "collapse"} size={15} />
              <span>{collapsed ? "展开侧栏" : "折叠侧栏"}</span>
            </button>

            <a className="ad-sidebar__link" href="https://meark.cn" target="_blank" rel="noreferrer">
              <Icon name="arrowUpRight" size={13} />
              <span>站群首页</span>
            </a>
          </div>
        </aside>

        <div className="ad-body" inert={mobile && drawerOpen ? true : undefined}>
          <header className="ad-topbar">
            <button
              ref={menuButtonRef}
              type="button"
              className="ad-topbar__menu"
              aria-label="打开导航"
              aria-controls="ad-sidebar"
              aria-expanded={drawerOpen}
              onClick={() => setDrawerOpen(true)}
            >
              <Icon name="menu" size={18} />
            </button>

            <nav className="ad-crumb" aria-label="位置">
              <span>{crumb.group}</span>
              <span className="ad-crumb__sep" aria-hidden="true">
                /
              </span>
              <span className="ad-crumb__now" aria-current="page">
                {crumb.label}
              </span>
            </nav>

            <div className="ad-topbar__actions">
              <button
                type="button"
                className="ad-topbar__search"
                aria-label="搜索"
                onClick={() => setCommandOpen(true)}
              >
                <Icon name="search" size={15} />
                <kbd className="ad-kbd">⌘K</kbd>
              </button>

              <NotificationBell onOpen={() => setMenu(null)} />

              <div className="ad-menu-wrap">
                <button
                  type="button"
                  className={cn("ad-iconbtn", menu === "theme" && "is-open")}
                  aria-label={`外观：${themeLabel}`}
                  aria-haspopup="true"
                  aria-expanded={menu === "theme"}
                  onClick={() => setMenu(menu === "theme" ? null : "theme")}
                >
                  <Icon name={resolved === "dark" ? "moon" : "sun"} size={16} />
                </button>
                {menu === "theme" ? (
                  <div className="ad-pop" role="group" aria-label="外观">
                    <div className="ad-pop__head">
                      <p className="ad-pop__title">外观</p>
                      <span className="ad-pop__meta">{themeLabel}</span>
                    </div>
                    {THEME_OPTIONS.map((option) => (
                      <button
                        key={option.value}
                        type="button"
                        className={cn("ad-pop__item", themeMode === option.value && "is-active")}
                        aria-pressed={themeMode === option.value}
                        onClick={() => {
                          setThemeMode(option.value);
                          setMenu(null);
                        }}
                      >
                        <Icon name={option.icon} size={14} />
                        {option.label}
                        {themeMode === option.value ? (
                          <Icon name="check" size={14} className="ad-pop__check" />
                        ) : null}
                      </button>
                    ))}
                  </div>
                ) : null}
              </div>

              <div className="ad-menu-wrap">
                <button
                  type="button"
                  className={cn("ad-userbtn", menu === "user" && "is-open")}
                  aria-label="账号菜单"
                  aria-haspopup="true"
                  aria-expanded={menu === "user"}
                  onClick={() => setMenu(menu === "user" ? null : "user")}
                >
                  <span className="ad-userbtn__avatar" aria-hidden="true">
                    {identity.email.slice(0, 1).toUpperCase()}
                  </span>
                  <span className="ad-userbtn__mail">{identity.email}</span>
                  <Icon name="chevronDown" size={14} />
                </button>
                {menu === "user" ? (
                  <div className="ad-pop" role="group" aria-label="账号">
                    <div className="ad-pop__head">
                      <p className="ad-pop__title">{identity.email}</p>
                      <span className="ad-pop__meta">
                        {identity.source === "dev"
                          ? "本地开发身份"
                          : identity.source === "github"
                            ? "GitHub 登录"
                            : "Cloudflare Access"}
                      </span>
                    </div>
                    <Link className="ad-pop__item" to="/profile" onClick={() => setMenu(null)}>
                      <Icon name="profile" size={14} />
                      个人资料
                    </Link>
                    <a className="ad-pop__item" href="https://meark.cn" target="_blank" rel="noreferrer">
                      <Icon name="arrowUpRight" size={14} />
                      站群首页
                    </a>
                    <div className="ad-pop__sep" />
                    <a className="ad-pop__item ad-pop__item--danger" href="/auth/logout">
                      <Icon name="logout" size={14} />
                      退出登录
                    </a>
                  </div>
                ) : null}
              </div>
            </div>
          </header>

          <main className="ad-main" id="ad-main">
            {children}
          </main>
        </div>
      </div>

      <CommandPalette open={commandOpen} onClose={() => setCommandOpen(false)} />
    </>
  );
}

export function PageHeader({
  title,
  description,
  actions,
}: {
  title: string;
  description?: string;
  actions?: ReactNode;
}) {
  return (
    <header className="ad-page__head">
      <div className="min-w-0">
        <h1 className="ad-page__title">{title}</h1>
        {description ? <p className="ad-page__desc">{description}</p> : null}
      </div>
      {actions ? <div className="ad-page__actions">{actions}</div> : null}
    </header>
  );
}
