import { PageHeader } from "../components/PageHeader";
import { Icon } from "../components/Icon";
import { Toast } from "../components/Toast";
import { ICON_LIBRARY } from "../data/icons";
import { SPACING_TOKENS, TOKEN_COUNTS, TYPOGRAPHY_TOKENS } from "../data/tokens";
import manifest from "../generated/manifest.json";
import { downloadText } from "../lib/download";
import { useTransientMessage } from "../lib/toast";
import { Link } from "../router";

const manifestEntries = manifest.entries;
const manifestCounts = {
  color: manifestEntries.filter((entry) => entry.type === "color").length,
  icon: manifestEntries.filter((entry) => entry.type === "icon").length,
  component: manifestEntries.filter((entry) => entry.type === "component").length,
  motion: manifestEntries.filter((entry) => entry.type === "motion").length,
};

export function TokensPage() {
  const [message, showMessage] = useTransientMessage();

  const downloadManifest = () => {
    downloadText("manifest.json", JSON.stringify(manifest, null, 2), "application/json;charset=utf-8");
    showMessage("已下载 manifest.json。");
  };

  return (
    <div className="bl-page">
      <PageHeader
        title="Tokens"
        lead="字号不设档数上限，但每个字号都必须 token 化；颜色、间距、图标和 manifest 都从同一份源数据生成。"
        actions={
          <button type="button" className="bl-button" onClick={downloadManifest}>
            <Icon name="download" size={16} />
            下载 Manifest
          </button>
        }
        meta={
          <div className="bl-stats">
            <div>
              <strong>{TYPOGRAPHY_TOKENS.length}</strong>
              <span>字号</span>
            </div>
            <div>
              <strong>{TOKEN_COUNTS.total}</strong>
              <span>颜色 token</span>
            </div>
            <div>
              <strong>{ICON_LIBRARY.length}</strong>
              <span>图标</span>
            </div>
            <div>
              <strong>{manifestEntries.length}</strong>
              <span>manifest 条目</span>
            </div>
          </div>
        }
      />

      <section className="bl-token-section" aria-labelledby="type-title">
        <div className="bl-section-head">
          <h2 id="type-title">Typography</h2>
          <p>站点只通过 token 使用字号；新增字号必须先在这里命名并写清用途。</p>
        </div>
        <div className="bl-type-list">
          {TYPOGRAPHY_TOKENS.map((token) => (
            <div className="bl-type-row" key={token.name}>
              <span className="bl-type-row__sample" style={{ fontSize: token.value }}>Aa</span>
              <code>{token.name}</code>
              <span>{token.value}</span>
              <p>{token.usage}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="bl-token-section" aria-labelledby="space-title">
        <div className="bl-section-head">
          <h2 id="space-title">Spacing</h2>
          <p>统一走 4 像素网格。这里列出常用步进，组件内不写裸间距。</p>
        </div>
        <div className="bl-space-list">
          {SPACING_TOKENS.map((token) => (
            <div className="bl-space-row" key={token.name}>
              <code>{token.name}</code>
              <span className="bl-space-row__track">
                <span style={{ width: `calc(${token.value} * 4)` }} />
              </span>
              <span>{token.value}</span>
              <p>{token.usage}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="bl-token-section" aria-labelledby="colors-title">
        <div className="bl-section-head">
          <h2 id="colors-title">Colors</h2>
          <p>颜色由 Colors 目录与工作台维护，这里只看入口和数量。</p>
        </div>
        <div className="bl-summary-grid">
          <Link className="bl-summary-card" to="/colors">
            <span><Icon name="palette" size={22} /></span>
            <strong>Colors 目录</strong>
            <p>{TOKEN_COUNTS.total} 个内置 token，按语义、色阶、透明层分组。</p>
            <small>打开目录 <Icon name="chevron-right" size={14} /></small>
          </Link>
          <Link className="bl-summary-card" to="/colors/editor">
            <span><Icon name="sliders" size={22} /></span>
            <strong>Colors 工作台</strong>
            <p>编辑暗色、自动推导亮色、检查对比度、导出代码。</p>
            <small>打开工作台 <Icon name="arrow-up-right" size={14} /></small>
          </Link>
        </div>
      </section>

      <section className="bl-token-section" aria-labelledby="manifest-title">
        <div className="bl-section-head">
          <h2 id="manifest-title">Manifest</h2>
          <p>构建时从 tokens.json 与 icons.json 生成；文档与索引不一致时 CI 失败。</p>
        </div>
        <div className="bl-manifest">
          <div className="bl-manifest__row">
            <span>type: color</span>
            <strong>{manifestCounts.color}</strong>
          </div>
          <div className="bl-manifest__row">
            <span>type: icon</span>
            <strong>{manifestCounts.icon}</strong>
          </div>
          <div className="bl-manifest__row">
            <span>type: component</span>
            <strong>{manifestCounts.component}</strong>
          </div>
          <div className="bl-manifest__row">
            <span>type: motion</span>
            <strong>{manifestCounts.motion}</strong>
          </div>
          <div className="bl-manifest__row">
            <span>生成文件</span>
            <code>src/v1/generated/manifest.json</code>
          </div>
        </div>
      </section>

      <Toast message={message} />
    </div>
  );
}
