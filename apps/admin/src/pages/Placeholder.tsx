import { Link } from "react-router-dom";
import { Icon } from "../components/icons";
import { PageHeader } from "../components/Shell";
import { Card, CardBody, Pill } from "../components/ui";
import { FEATURE_PAGES } from "../config/feature-pages";
import { FEATURES, type FeatureKey } from "../config/features";

export function PlaceholderPage({ feature }: { feature: FeatureKey }) {
  const meta = FEATURE_PAGES[feature];
  const enabled = FEATURES[feature];

  return (
    <>
      <PageHeader title={meta.label} description={meta.description} />
      <Card>
        <CardBody className="ad-placeholder">
          <div className="ad-placeholder__head">
            <span className="ad-placeholder__icon" aria-hidden="true">
              <Icon name={meta.icon} size={20} />
            </span>
            <div className="min-w-0">
              <div className="ad-placeholder__title-row">
                <h2 className="ad-placeholder__title">{meta.label}</h2>
                <Pill tone={enabled ? "info" : "muted"} dot>
                  {enabled ? "待接入" : "未启用"}
                </Pill>
              </div>
              <p className="ad-placeholder__desc">
                {enabled
                  ? "功能开关已经打开，但页面还没有接入数据；先保留入口，避免误以为已经可以操作。"
                  : "这个模块还没有开放，入口不会出现在侧栏。直接访问地址时会停在这里，不会执行任何写操作。"}
              </p>
            </div>
          </div>

          <div className="ad-placeholder__section">
            <p className="ad-placeholder__label">计划范围</p>
            <ul className="ad-placeholder__list">
              {meta.planned.map((item) => (
                <li key={item}>
                  <Icon name="check" size={13} />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="ad-placeholder__actions">
            <Link className="ad-btn ad-btn--ghost" to="/">
              返回概览
            </Link>
            <Link className="ad-btn ad-btn--ghost" to="/audit">
              查看审计
            </Link>
          </div>
        </CardBody>
      </Card>
    </>
  );
}
