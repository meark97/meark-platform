import { useEffect, useState } from "react";
import { Icon } from "../Icon";

type Tone = "info" | "success" | "danger";

const COPY: Record<Tone, string> = {
  info: "已复制当前预设的 CSS 变量。",
  success: "组件代码已复制到剪贴板。",
  danger: "复制失败，请手动选择代码。",
};

export function ToastDemo() {
  const [tone, setTone] = useState<Tone>("info");
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    if (!visible) return;
    const timer = window.setTimeout(() => setVisible(false), 5000);
    return () => window.clearTimeout(timer);
  }, [visible, tone]);

  const show = (next: Tone) => {
    setTone(next);
    setVisible(true);
  };

  return (
    <div className="ui-demo-stack">
      <div className="ui-demo-row">
        <button type="button" className="ui-button" onClick={() => show("info")}>信息</button>
        <button type="button" className="ui-button" onClick={() => show("success")}>成功</button>
        <button type="button" className="ui-button" onClick={() => show("danger")}>错误</button>
      </div>

      <div className="ui-demo-toast-region">
        {visible && (
          <div
            className={`ui-toast ui-toast--${tone}`}
            role={tone === "danger" ? "alert" : "status"}
          >
            <span className="ui-toast__dot" aria-hidden="true" />
            <p>{COPY[tone]}</p>
            <button
              type="button"
              className="ui-toast__close"
              aria-label="关闭提示"
              onClick={() => setVisible(false)}
            >
              <Icon name="close" size={14} />
            </button>
          </div>
        )}
      </div>

      <p className="ui-demo-note">5 秒后自动关闭；关闭按钮始终可键盘到达。</p>
    </div>
  );
}
