import {
  useSyncExternalStore,
  type AnchorHTMLAttributes,
  type MouseEvent,
  type ReactNode,
} from "react";

const NAVIGATION_EVENT = "meark:navigate";

export type Route =
  | "home"
  | "colors"
  | "colors-editor"
  | "icons"
  | "tokens"
  | "components"
  | "component-detail"
  | "motion"
  | "not-found";

function normalizePath(pathname: string): string {
  if (pathname.length > 1 && pathname.endsWith("/")) return pathname.slice(0, -1);
  return pathname;
}

export function getPathname(): string {
  if (typeof window === "undefined") return "/";
  return normalizePath(window.location.pathname);
}

function subscribe(callback: () => void): () => void {
  window.addEventListener("popstate", callback);
  window.addEventListener(NAVIGATION_EVENT, callback);
  return () => {
    window.removeEventListener("popstate", callback);
    window.removeEventListener(NAVIGATION_EVENT, callback);
  };
}

export function usePathname(): string {
  return useSyncExternalStore(subscribe, getPathname, () => "/");
}

export function navigate(to: string): void {
  if (typeof window === "undefined") return;
  const next = normalizePath(to);
  if (next === getPathname()) return;
  window.history.pushState({}, "", next);
  window.dispatchEvent(new Event(NAVIGATION_EVENT));
  window.scrollTo(0, 0);
}

export function routeFromPath(pathname: string): Route {
  switch (pathname) {
    case "/":
      return "home";
    case "/colors":
      return "colors";
    case "/colors/editor":
      return "colors-editor";
    case "/icons":
      return "icons";
    case "/tokens":
      return "tokens";
    case "/components":
      return "components";
    case "/motion":
      return "motion";
    default:
      if (pathname.startsWith("/components/") && pathname.length > "/components/".length) {
        return "component-detail";
      }
      return "not-found";
  }
}

export function componentSlugFromPath(pathname: string): string | null {
  const prefix = "/components/";
  if (!pathname.startsWith(prefix)) return null;
  const slug = pathname.slice(prefix.length);
  if (!slug || slug.includes("/")) return null;
  return slug;
}

interface LinkProps extends Omit<AnchorHTMLAttributes<HTMLAnchorElement>, "href"> {
  to: string;
  children: ReactNode;
}

export function Link({ to, onClick, children, ...rest }: LinkProps) {
  const handleClick = (event: MouseEvent<HTMLAnchorElement>) => {
    onClick?.(event);
    if (event.defaultPrevented) return;
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    navigate(to);
  };

  return (
    <a href={to} onClick={handleClick} {...rest}>
      {children}
    </a>
  );
}
