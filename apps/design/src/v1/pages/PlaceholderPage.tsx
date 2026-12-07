import { Icon } from "../components/Icon";
import { PageHeader } from "../components/PageHeader";
import { Link } from "../router";

export function NotFoundPage() {
  return (
    <div className="bl-page">
      <PageHeader title="404" lead="这条路径不存在，或者还没上线。" />
      <div className="bl-placeholder">
        <span className="bl-placeholder__icon">
          <Icon name="warning-triangle" size={32} />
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
