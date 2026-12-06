import { PageHeader } from "../components/PageHeader";
import { Icon } from "../components/Icon";
import { Link } from "../router";

const COPY = {
  motion: {
    title: "Motion",
    icon: "motion",
    lead: "动效库还在整理。曲线、时长和交互节奏会跟组件一起定，不先造孤立的效果。",
    note: "Components 已经在 v0.3.1 上线。Motion 保留入口，等组件稳定后再定动效规范。",
  },
} as const;

export function PlaceholderPage({ kind }: { kind: keyof typeof COPY }) {
  const copy = COPY[kind];
  return (
    <div className="bl-page">
      <PageHeader
        title={copy.title}
        lead={copy.lead}
        actions={
          <Link className="bl-button" to="/">
            <Icon name="arrow-left" size={16} />
            回到总览
          </Link>
        }
      />
      <div className="bl-placeholder">
        <span className="bl-placeholder__icon">
          <Icon name={copy.icon} size={32} />
        </span>
        <p className="bl-status">即将上线</p>
        <h2>先把基础层做对</h2>
        <p>{copy.note}</p>
        <div className="bl-actions">
          <Link className="bl-button bl-button--primary" to="/components">
            看 Components
            <Icon name="chevron-right" size={16} />
          </Link>
          <Link className="bl-button" to="/tokens">
            看 Tokens
            <Icon name="chevron-right" size={16} />
          </Link>
        </div>
      </div>
    </div>
  );
}

export function NotFoundPage() {
  return (
    <div className="bl-page">
      <PageHeader title="404" lead="这条路径不存在，或者还没上线。" />
      <div className="bl-placeholder">
        <span className="bl-placeholder__icon">
          <Icon name="alert" size={32} />
        </span>
        <h2>换一条路</h2>
        <p>从总览、Colors 或 Icons 重新进入。</p>
        <div className="bl-actions">
          <Link className="bl-button bl-button--primary" to="/">
            回到总览
            <Icon name="arrow-left" size={16} />
          </Link>
        </div>
      </div>
    </div>
  );
}
