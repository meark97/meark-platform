import { ICON_LIBRARY } from "../data/icons";
import { COMPONENT_COUNTS } from "../data/components";
import { MOTION_PATTERNS } from "../data/motion";
import { TOKEN_COUNTS } from "../data/tokens";
import { Link } from "../router";
import { Icon } from "../components/Icon";

interface HomeUpdate {
  href: string;
  tag?: string;
  version: string;
  title: string;
  description: string;
  action: string;
}

const UPDATES: HomeUpdate[] = [
  {
    href: "/components",
    tag: "NEW",
    version: "v0.6.0",
    title: "Components v0.3",
    description: "新增 Badge、Avatar、Alert、Progress；继续扩充数据展示与反馈层，仍保留实时预览、API 与可复制代码。",
    action: "浏览组件",
  },
  {
    href: "/colors/editor",
    version: "v0.3.0",
    title: "Colors 工作台",
    description: "从暗色出发改一个 token，亮色自动推导；导出 CSS，直接带到下一个项目。",
    action: "打开工作台",
  },
  {
    href: "/icons",
    version: "v0.1.0",
    title: `${ICON_LIBRARY.length} 个线性图标`,
    description: "24×24、1.5 像素描边的自绘图标库；站内所有 UI 图标都从这里取。",
    action: "浏览图标",
  },
];

const LIBRARIES = [
  {
    href: "/colors",
    label: "Colors",
    icon: "palette",
    count: `${TOKEN_COUNTS.total} tokens`,
  },
  {
    href: "/icons",
    label: "Icons",
    icon: "shapes",
    count: `${ICON_LIBRARY.length} icons`,
  },
  {
    href: "/components",
    label: "Components",
    icon: "component",
    count: `${COMPONENT_COUNTS.total} components`,
  },
  {
    href: "/motion",
    label: "Motion",
    icon: "motion",
    count: `${MOTION_PATTERNS.length} patterns`,
  },
] as const;

const STRIP_KEYS = [
  "--mk-bg",
  "--mk-surface-2",
  "--mk-text-2",
  "--mk-accent",
  "--mk-success",
  "--mk-warning",
  "--mk-danger",
] as const;

export function HomePage() {
  return (
    <div className="bl-home">
      <section className="bl-home__hero" aria-labelledby="home-title">
        <div className="bl-home__inner">
          <h1 id="home-title">MeArk Design</h1>
          <p className="bl-home__lead">
            <span>一套属于 MeArk 的设计语言。</span><span>颜色、图标、组件和代码，都能直接拿走。</span>
          </p>
          <div className="bl-home__actions">
            <Link className="bl-button bl-button--primary" to="/components">
              开始使用
              <Icon name="arrow-up-right" size={16} />
            </Link>
            <Link className="bl-button" to="/colors">
              设计语言
              <Icon name="chevron-right" size={16} />
            </Link>
          </div>
        </div>
      </section>

      <section className="bl-home__updates" aria-label="最新更新">
        <div className="bl-home__inner">
          <div className="bl-update-grid">
            {UPDATES.map((update) => (
              <Link className="bl-update-card" to={update.href} key={update.href}>
                <span className="bl-update-card__meta">
                  {update.tag ? <span className="bl-update-card__tag">{update.tag}</span> : <span />}
                  <span className="bl-update-card__version">{update.version}</span>
                </span>
                <h2>{update.title}</h2>
                <p>{update.description}</p>
                <span className="bl-update-card__action">
                  {update.action}
                  <Icon name="chevron-right" size={14} />
                </span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="bl-home__libraries" aria-label="设计资产">
        <div className="bl-home__inner">
          <p className="bl-home__libraries-label">LIBRARIES</p>
          <div className="bl-home__libraries-list">
            {LIBRARIES.map((library) => (
              <Link className="bl-home__library" to={library.href} key={library.href}>
                <Icon name={library.icon} size={18} />
                <span>{library.label}</span>
                <small>{library.count}</small>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="bl-home__theme" aria-labelledby="theme-title">
        <div className="bl-home__inner">
          <div className="bl-home__theme-head">
            <h2 id="theme-title">定制主题，随心所欲</h2>
            <p>
              <span>颜色、字号、间距都挂在 token 上。</span><span>改一处，整站跟着变。</span>
            </p>
            <div className="bl-home__actions">
              <Link className="bl-button bl-button--primary" to="/colors/editor">
                打开主题编辑器
                <Icon name="arrow-up-right" size={16} />
              </Link>
              <Link className="bl-button" to="/tokens">
                查看 Tokens
                <Icon name="chevron-right" size={16} />
              </Link>
            </div>
          </div>
          <div className="bl-home__swatches" aria-label="当前预设色板">
            {STRIP_KEYS.map((key) => (
              <div className="bl-home__swatch" key={key}>
                <span style={{ background: `var(${key})` }} />
                <code>{key.replace("--mk-", "")}</code>
              </div>
            ))}
          </div>
        </div>
      </section>

      <footer className="bl-home__foot">
        <div className="bl-home__inner">
          <p>MeArk Design · 个人设计语言库</p>
          <div className="bl-home__foot-links">
            <Link className="bl-text-link" to="/tokens">
              Tokens <Icon name="chevron-right" size={14} />
            </Link>
            <a className="bl-text-link" href="https://github.com/meark97" target="_blank" rel="noreferrer">
              GitHub <Icon name="arrow-up-right" size={14} />
            </a>
            <span>v0.6.0</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
