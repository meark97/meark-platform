export type NavId = "notes" | "archive" | "rss";

export interface NavItem {
  readonly id: NavId;
  readonly label: string;
  readonly href: string;
  readonly active: boolean;
}

const trimTrailingSlashes = (pathname: string): string => {
  const trimmed = pathname.replace(/\/+$/, "");
  return trimmed === "" ? "/" : trimmed;
};

export const isHomePath = (pathname: string): boolean =>
  pathname === "/" || pathname === "/index.html";

export const isArchivePath = (pathname: string): boolean => {
  const path = trimTrailingSlashes(pathname);
  return path === "/knowledge" || path.startsWith("/knowledge/");
};

export const getPrimaryNav = (pathname: string): readonly NavItem[] => {
  const home = isHomePath(pathname);
  const archive = isArchivePath(pathname);

  return [
    { id: "notes", label: "笔记", href: "/#notes", active: home },
    { id: "archive", label: "归档", href: "/knowledge/", active: archive },
    { id: "rss", label: "RSS", href: "/rss.xml", active: false },
  ];
};
