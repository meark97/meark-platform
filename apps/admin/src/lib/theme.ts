import { useEffect, useSyncExternalStore } from "react";

export type ThemeMode = "system" | "light" | "dark";
export type ResolvedTheme = "light" | "dark";

const STORAGE_KEY = "meark.theme";
const listeners = new Set<() => void>();
const systemQuery = window.matchMedia("(prefers-color-scheme: light)");

function readStoredTheme(): ThemeMode {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    return stored === "light" || stored === "dark" ? stored : "system";
  } catch {
    return "system";
  }
}

let mode: ThemeMode = readStoredTheme();

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function getMode(): ThemeMode {
  return mode;
}

function subscribeSystem(listener: () => void): () => void {
  systemQuery.addEventListener("change", listener);
  return () => {
    systemQuery.removeEventListener("change", listener);
  };
}

function getSystem(): ResolvedTheme {
  return systemQuery.matches ? "light" : "dark";
}

/** 把主题写到 <html> 上；system 时移除属性，交还给媒体查询 */
export function setThemeMode(next: ThemeMode): void {
  mode = next;
  const root = document.documentElement;
  if (next === "system") delete root.dataset.theme;
  else root.dataset.theme = next;

  try {
    localStorage.setItem(STORAGE_KEY, next);
  } catch {
    /* 隐私模式写不进去，本次会话仍然生效 */
  }

  for (const listener of listeners) listener();
}

export function useThemeMode(): ThemeMode {
  return useSyncExternalStore(subscribe, getMode, getMode);
}

export function useSystemTheme(): ResolvedTheme {
  return useSyncExternalStore(subscribeSystem, getSystem, () => "dark");
}

export function resolveTheme(modeValue: ThemeMode, system: ResolvedTheme): ResolvedTheme {
  return modeValue === "system" ? system : modeValue;
}

/** 把解析后的主题同步到浏览器 UI：原生控件、滚动条与地址栏 theme-color */
export function useThemeEffect(): void {
  const mode = useThemeMode();
  const system = useSystemTheme();
  const resolved = resolveTheme(mode, system);

  useEffect(() => {
    const root = document.documentElement;
    root.style.colorScheme = resolved;
    const meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
    const background = getComputedStyle(root).getPropertyValue("--mk-bg").trim();
    if (meta && background) meta.content = background;
  }, [resolved]);
}
