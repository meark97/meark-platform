import { useEffect, useRef, useState, type ReactNode } from "react";
import { Icon } from "../Icon";

type AlertTone = "info" | "success" | "warning" | "danger";

const ALERT_ICONS: Record<AlertTone, string> = {
  info: "info",
  success: "check",
  warning: "warning-triangle",
  danger: "warning-triangle",
};

function Alert({
  tone,
  title,
  children,
  dismissible = false,
  onDismiss,
}: {
  tone: AlertTone;
  title: string;
  children: ReactNode;
  dismissible?: boolean;
  onDismiss?: () => void;
}) {
  return (
    <div
      className={`ui-alert ui-alert--${tone}`}
      role={tone === "warning" || tone === "danger" ? "alert" : "status"}
    >
      <span className="ui-alert__icon" aria-hidden="true">
        <Icon name={ALERT_ICONS[tone]} size={18} />
      </span>
      <div className="ui-alert__copy">
        <p className="ui-alert__title">{title}</p>
        <p className="ui-alert__body">{children}</p>
      </div>
      {dismissible && (
        <button
          type="button"
          className="ui-alert__close"
          aria-label={`关闭警告：${title}`}
          onClick={onDismiss}
        >
          <Icon name="close" size={16} />
        </button>
      )}
    </div>
  );
}

export function AlertDemo() {
  const [visible, setVisible] = useState(true);
  const restoreRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!visible) restoreRef.current?.focus();
  }, [visible]);

  const dismiss = () => {
    setVisible(false);
  };

  return (
    <div className="ui-demo-stack">
      <Alert tone="info" title="正在使用本地预设">
        修改只作用于预览画布，不会影响站点外壳。
      </Alert>
      <Alert tone="success" title="导出已准备好">
        78 个颜色 token 与亮色推导结果已经写入 CSS。
      </Alert>
      <Alert tone="warning" title="有 1 组对比度未通过">
        修复前保存与导出保持锁定，避免把不可读的配色带到项目里。
      </Alert>
      <Alert tone="danger" title="导入预设失败">
        JSON 缺少 <code>tokens</code> 字段，请检查文件后重试。
      </Alert>

      <div className="ui-demo-group">
        <span className="ui-demo-label">可关闭</span>
        {visible ? (
          <Alert tone="warning" title="当前预设尚未保存" dismissible onDismiss={dismiss}>
            关闭提示不会保存修改；请使用保存按钮或撤销本次编辑。
          </Alert>
        ) : (
          <p className="ui-demo-note">警告已关闭，焦点已回到恢复入口。</p>
        )}
        {!visible && (
          <div className="ui-demo-row">
            <button
              ref={restoreRef}
              type="button"
              className="ui-button"
              onClick={() => setVisible(true)}
            >
              重新显示警告
            </button>
          </div>
        )}
      </div>

      <p className="ui-demo-note">Alert 不会自动消失；关闭可关闭项时，焦点交给恢复入口而不是丢到页面顶部。</p>
    </div>
  );
}
