import { ICON_LIBRARY } from "../data/icons";
import { COMPONENT_COUNTS } from "../data/components";
import { TOKEN_COUNTS } from "../data/tokens";
import { loadPresetState } from "../lib/presets";
import { Link } from "../router";
import { Icon } from "../components/Icon";

const LIBRARIES = [
  {
    href: "/colors",
    label: "Colors",
    icon: "palette",
    description: "语义色、原始色阶、透明层与自定义 token。",
    count: `${TOKEN_COUNTS.total} tokens`,
    state: "可用",
  },
  {
    href: "/icons",
    label: "Icons",
    icon: "shapes",
    description: "一套自绘的 24×24 线性图标，站内所有 UI 图标都从这里取。",
    count: `${ICON_LIBRARY.length} icons`,
    state: "可用",
  },
  {
    href: "/components",
    label: "Components",
    icon: "component",
    description: `${COMPONENT_COUNTS.total} 个基础组件的预览、状态、API、代码与无障碍说明。`,
    count: `${COMPONENT_COUNTS.total} components`,
    state: "可用",
  },
  {
    href: "/motion",
    label: "Motion",
    icon: "motion",
    description: "动效曲线、时长与交互节奏。",
    count: "整理中",
    state: "即将上线",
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
  const state = loadPresetState();
  const active = state.presets.find((preset) => preset.id === state.activeId) ?? state.presets[0];
  const tokens = active?.tokens ?? {};

  return (
    <div className="bl-home">
      <section className="bl-home__hero">
        <div className="bl-home__hero-copy">
          <p className="bl-kicker">MEARK DESIGN SYSTEM · V0.3.1</p>
          <h1>
            把设计语言，
            <br />
            收进一个站。
          </h1>
          <p className="bl-home__lead">
            Components、Motion、Icons、Colors 四类资产集中在一处。Components 先跑通 8 个基础件，再用 Colors 与 Icons 固定日常决定。
          </p>
          <div className="bl-actions">
            <Link className="bl-button bl-button--primary" to="/colors/editor">
              打开 Colors 工作台
              <Icon name="arrow-up-right" size={16} />
            </Link>
            <Link className="bl-button" to="/icons">
              浏览 Icons
              <Icon name="chevron-right" size={16} />
            </Link>
          </div>
        </div>

        <div className="bl-home__strip" aria-label="当前预设色板">
          {STRIP_KEYS.map((key) => (
            <div className="bl-home__strip-item" key={key}>
              <span style={{ background: tokens[key] ?? "var(--mk-surface-3)" }} />
              <code>{key.replace("--mk-", "")}</code>
            </div>
          ))}
        </div>
      </section>

      <section className="bl-home__section" aria-labelledby="libraries-title">
        <div className="bl-section-head">
          <h2 id="libraries-title">四个库，一套语言</h2>
          <p>同一个 token、同一套图标、同一个品牌色。</p>
        </div>
        <div className="bl-library-list">
          {LIBRARIES.map((library) => (
            <Link className="bl-library-row" to={library.href} key={library.href}>
              <span className="bl-library-row__icon">
                <Icon name={library.icon} size={22} />
              </span>
              <span className="bl-library-row__copy">
                <strong>{library.label}</strong>
                <small>{library.description}</small>
              </span>
              <span className="bl-library-row__meta">
                <span>{library.count}</span>
                <span className={library.state === "可用" ? "bl-status is-ready" : "bl-status"}>
                  {library.state}
                </span>
              </span>
              <Icon name="chevron-right" size={18} />
            </Link>
          ))}
        </div>
      </section>

      <section className="bl-home__section bl-home__principles" aria-labelledby="principles-title">
        <div className="bl-section-head">
          <h2 id="principles-title">这一版只做三件事</h2>
        </div>
        <div className="bl-principle-grid">
          <div>
            <span className="bl-principle-grid__index">01</span>
            <h3>一个品牌色</h3>
            <p>强调色只保留一个。成功、警告、危险作为状态色保留，不参与品牌表达。</p>
          </div>
          <div>
            <span className="bl-principle-grid__index">02</span>
            <h3>所有值都 token 化</h3>
            <p>字号不设档数上限，但每个字号必须有名字、用途和可复制的值。</p>
          </div>
          <div>
            <span className="bl-principle-grid__index">03</span>
            <h3>组件先跑通</h3>
            <p>先做 8 个基础件，每个都有真实预览、键盘路径和可复制代码，再谈数量。</p>
          </div>
        </div>
      </section>

      <footer className="bl-home__foot">
        <p>MeArk Design 是个人设计语言库：Components、Colors、Icons、Tokens 与可复制的代码输出收在一处。</p>
        <Link className="bl-text-link" to="/tokens">
          查看 Tokens <Icon name="chevron-right" size={14} />
        </Link>
      </footer>
    </div>
  );
}
