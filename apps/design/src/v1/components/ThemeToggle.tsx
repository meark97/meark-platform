import { Icon } from "./Icon";
import { useSiteTheme, type SiteTheme } from "../lib/site-theme";

const OPTIONS: Array<{ value: SiteTheme; label: string; icon: string }> = [
  { value: "system", label: "跟随系统", icon: "monitor" },
  { value: "light", label: "亮色", icon: "sun" },
  { value: "dark", label: "暗色", icon: "moon" },
];

export function ThemeToggle() {
  const { theme, setTheme } = useSiteTheme();
  return (
    <div className="bl-theme" role="group" aria-label="站点主题">
      {OPTIONS.map((option) => (
        <button
          key={option.value}
          type="button"
          className={theme === option.value ? "bl-theme__button is-active" : "bl-theme__button"}
          aria-pressed={theme === option.value}
          aria-label={option.label}
          title={option.label}
          onClick={() => setTheme(option.value)}
        >
          <Icon name={option.icon} size={16} />
        </button>
      ))}
    </div>
  );
}
