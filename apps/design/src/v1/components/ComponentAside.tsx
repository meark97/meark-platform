import { COMPONENT_LIBRARY } from "../data/components";
import { Link } from "../router";
import type { ComponentDefinition } from "../types";

export function ComponentAside({ component }: { component: ComponentDefinition }) {
  const related = COMPONENT_LIBRARY.filter(
    (item) => item.category === component.category && item.slug !== component.slug,
  );

  return (
    <aside className="bl-component-aside" aria-label="组件信息">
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
  );
}
