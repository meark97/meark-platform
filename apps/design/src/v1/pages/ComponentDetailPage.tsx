import { useState } from "react";
import { Icon } from "../components/Icon";
import { Toast } from "../components/Toast";
import { COMPONENT_DEMOS } from "../components/showcase";
import {
  COMPONENT_LIBRARY,
  componentBySlug,
  componentNeighbours,
} from "../data/components";
import { COMPONENT_CODE } from "../data/component-code";
import { copyText } from "../lib/download";
import { useTransientMessage } from "../lib/toast";
import { Link } from "../router";
import { NotFoundPage } from "./PlaceholderPage";
import type { ComponentDefinition } from "../types";

const STATUS_LABELS: Record<ComponentDefinition["status"], string> = {
  stable: "Stable",
  beta: "Beta",
  draft: "Draft",
};

type CodeTab = "react" | "css";

export function ComponentDetailPage({ slug }: { slug: string }) {
  const component = componentBySlug(slug);
  const demo = COMPONENT_DEMOS[slug];
  const code = COMPONENT_CODE[slug];

  if (!component || !demo || !code) return <NotFoundPage />;

  return <ComponentDetailContent component={component} demo={demo} code={code} />;
}

function ComponentDetailContent({
  component,
  demo,
  code,
}: {
  component: ComponentDefinition;
  demo: (typeof COMPONENT_DEMOS)[string];
  code: (typeof COMPONENT_CODE)[string];
}) {
  const { previous, next } = componentNeighbours(component.slug);
  const related = COMPONENT_LIBRARY.filter(
    (item) => item.category === component.category && item.slug !== component.slug,
  );
  const [codeTab, setCodeTab] = useState<CodeTab>("react");
  const [width, setWidth] = useState<"full" | "390">("full");
  const [message, showMessage] = useTransientMessage();
  const codeText = code[codeTab];
  const Demo = demo;

  const copyCode = async () => {
    const copied = await copyText(codeText);
    showMessage(copied ? `已复制 ${codeTab === "react" ? "React" : "CSS"} 代码。` : "复制失败，请手动选择代码。");
  };

  return (
    <div className="bl-page bl-component-detail">
      <header className="bl-component-hero">
        <div className="bl-component-hero__crumb">
          <Link to="/components">Components</Link>
          <span>/</span>
          <span>{component.category}</span>
          <span>/</span>
          <span>{component.slug}</span>
        </div>

        <h1 className="bl-component-hero__title">
          {component.name}
          <span>{component.title}</span>
        </h1>
        <p className="bl-component-hero__lead">{component.summary}</p>

        <div className="bl-component-hero__meta">
          <span className={`bl-status${component.status === "stable" ? " is-ready" : ""}`}>
            {STATUS_LABELS[component.status]}
          </span>
          <span>v{component.since}</span>
          <span>{component.category}</span>
          <code>/components/{component.slug}</code>
        </div>

        <div className="bl-component-hero__actions">
          <button type="button" className="bl-button bl-button--primary" onClick={copyCode}>
            <Icon name="copy" size={16} />
            复制 {codeTab === "react" ? "React" : "CSS"}
          </button>
          <Link className="bl-button" to="/components">
            <Icon name="arrow-left" size={16} />
            返回目录
          </Link>
        </div>
      </header>

      <div className="bl-component-layout">
        <div className="bl-component-main">
          <section id="preview" className="bl-component-section">
            <div className="bl-component-section__head">
              <h2>预览</h2>
              <p>实时 React 渲染，跟随站点的亮暗主题。</p>
            </div>

            <div className="bl-demo-frame">
              <div className="bl-demo-frame__bar">
                <span className="bl-demo-frame__label">
                  <span className="bl-demo-frame__dot" />
                  live preview
                </span>
                <div className="bl-demo-frame__modes" role="group" aria-label="预览宽度">
                  <button
                    type="button"
                    className="bl-demo-frame__mode"
                    aria-pressed={width === "full"}
                    onClick={() => setWidth("full")}
                  >
                    Full
                  </button>
                  <button
                    type="button"
                    className="bl-demo-frame__mode"
                    aria-pressed={width === "390"}
                    onClick={() => setWidth("390")}
                  >
                    390
                  </button>
                </div>
              </div>
              <div className="bl-demo-frame__canvas" data-width={width === "390" ? "390" : undefined}>
                <Demo />
              </div>
            </div>

            <div className="bl-state-list" aria-label="关键状态">
              {component.states.map((state) => (
                <span className="bl-state-chip" key={state.name}>
                  <span aria-hidden="true" />
                  {state.label}
                </span>
              ))}
            </div>
          </section>

          <section id="guidance" className="bl-component-section">
            <div className="bl-component-section__head">
              <h2>怎么用</h2>
              <p>先判断场景，再决定形态；不要为了统一而统一。</p>
            </div>
            <div className="bl-component-intro">
              <p>{component.description}</p>
            </div>
            <div className="bl-component-columns">
              <div className="bl-component-note">
                <h3><Icon name="check" size={16} />适合</h3>
                <ul>
                  {component.usage.map((item) => <li key={item}>{item}</li>)}
                </ul>
              </div>
              <div className="bl-component-note">
                <h3><Icon name="alert" size={16} />避免</h3>
                <ul>
                  {component.avoid.map((item) => <li key={item}>{item}</li>)}
                </ul>
              </div>
            </div>
          </section>

          <section id="api" className="bl-component-section">
            <div className="bl-component-section__head">
              <h2>API</h2>
              <p>只列已经实现、并且可验证的属性。</p>
            </div>
            <div className="bl-table-scroll">
              <table className="bl-api-table">
                <thead>
                  <tr>
                    <th scope="col">属性</th>
                    <th scope="col">类型</th>
                    <th scope="col">默认</th>
                    <th scope="col">说明</th>
                  </tr>
                </thead>
                <tbody>
                  {component.api.map((row) => (
                    <tr key={row.name}>
                      <td><code>{row.name}</code></td>
                      <td><code>{row.type}</code></td>
                      <td><code>{row.default}</code></td>
                      <td>{row.description}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <section id="code" className="bl-component-section">
            <div className="bl-component-section__head">
              <h2>代码</h2>
              <p>React 实现与配套 CSS；颜色、间距、圆角全部引用 MeArk token。</p>
            </div>
            <div className="bl-code-shell">
              <div className="bl-code-tabs" role="group" aria-label="代码类型">
                {(["react", "css"] as const).map((tab) => (
                  <button
                    key={tab}
                    type="button"
                    aria-pressed={codeTab === tab}
                    className={codeTab === tab ? "bl-code-tabs__button is-active" : "bl-code-tabs__button"}
                    onClick={() => setCodeTab(tab)}
                  >
                    {tab === "react" ? "React" : "CSS"}
                  </button>
                ))}
              </div>
              <pre className="bl-code-block" tabIndex={0} aria-label={`${component.name} ${codeTab === "react" ? "React" : "CSS"} 代码`}>{codeText}</pre>
              <div className="bl-code-shell__actions">
                <span className="bl-code-shell__hint">
                  {codeTab === "react" ? "依赖 React 19；样式来自下面的 CSS。" : "所有变量来自 --mk-* token。"}
                </span>
                <button type="button" className="bl-button" onClick={copyCode}>
                  <Icon name="copy" size={16} />
                  复制
                </button>
              </div>
            </div>
          </section>

          <section id="a11y" className="bl-component-section">
            <div className="bl-component-section__head">
              <h2>无障碍</h2>
              <p>键盘可达、焦点可见、语义正确，缺一项都不算稳定。</p>
            </div>
            <div className="bl-component-columns">
              <div className="bl-component-note">
                <h3><Icon name="check" size={16} />检查项</h3>
                <ul>
                  {component.a11y.map((item) => <li key={item}>{item}</li>)}
                </ul>
              </div>
              <div className="bl-component-note">
                <h3><Icon name="command" size={16} />键盘</h3>
                <ul>
                  {component.keyboard.map((item) => <li key={item}>{item}</li>)}
                </ul>
              </div>
            </div>
          </section>

          <nav className="bl-component-pager" aria-label="上一个与下一个组件">
            {previous ? (
              <Link to={`/components/${previous.slug}`}>
                <small>上一个</small>
                <strong>← {previous.name}</strong>
              </Link>
            ) : <span />}
            {next ? (
              <Link to={`/components/${next.slug}`}>
                <small>下一个</small>
                <strong>{next.name} →</strong>
              </Link>
            ) : <span />}
          </nav>
        </div>

        <aside className="bl-component-aside">
          <div className="bl-aside-block">
            <h2>本页</h2>
            <ul>
              <li><a href="#preview">预览</a></li>
              <li><a href="#guidance">怎么用</a></li>
              <li><a href="#api">API</a></li>
              <li><a href="#code">代码</a></li>
              <li><a href="#a11y">无障碍</a></li>
            </ul>
          </div>

          <div className="bl-aside-block">
            <h2>依赖 token</h2>
            <div className="bl-token-chips">
              {component.tokens.map((token) => (
                <code className="bl-token-chip" key={token}>--mk-{token}</code>
              ))}
            </div>
          </div>

          <div className="bl-aside-block">
            <h2>键盘</h2>
            <ul>
              {component.keyboard.map((item) => <li key={item}>{item}</li>)}
            </ul>
          </div>

          <div className="bl-aside-block">
            <h2>相关组件</h2>
            {related.length === 0 ? (
              <p>这个分类目前只有 {component.name}。</p>
            ) : (
              <ul>
                {related.map((item) => (
                  <li key={item.slug}>
                    <Link to={`/components/${item.slug}`}>{item.name} · {item.title}</Link>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </aside>
      </div>

      <Toast message={message} />
    </div>
  );
}
