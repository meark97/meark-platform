import { useEffect, useState } from "react";

export type SiteTheme = "system" | "light" | "dark";

const STORAGE_KEY = "meark-design-site-theme";
const THEME_EVENT = "meark-design-theme-change";

export function readSiteTheme(): SiteTheme {
  if (typeof window === "undefined") return "system";
  try {
    const value = window.localStorage.getItem(STORAGE_KEY);
    return value === "light" || value === "dark" ? value : "system";
  } catch {
    return "system";
  }
}

export function applySiteTheme(theme: SiteTheme): void {
  if (theme === "system") {
    delete document.documentElement.dataset.theme;
    return;
  }
  document.documentElement.dataset.theme = theme;
}

export function useSiteTheme(): {
  theme: SiteTheme;
  setTheme: (theme: SiteTheme) => void;
} {
  const [theme, setTheme] = useState<SiteTheme>(readSiteTheme);

  useEffect(() => {
    const sync = () => setTheme(readSiteTheme());
    window.addEventListener(THEME_EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(THEME_EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  useEffect(() => {
    applySiteTheme(theme);
    try {
      window.localStorage.setItem(STORAGE_KEY, theme);
    } catch {
      // The theme still applies for the current session.
    }
    window.dispatchEvent(new Event(THEME_EVENT));
  }, [theme]);

  return { theme, setTheme };
}
