import { useState } from "react";

export function SwitchDemo() {
  const [live, setLive] = useState(true);

  return (
    <div className="ui-demo-stack">
      <div className="ui-demo-group">
        <p className="ui-demo-label">State</p>
        <label className="ui-switch">
          <input
            className="ui-switch__input"
            type="checkbox"
            role="switch"
            checked={live}
            onChange={(event) => setLive(event.target.checked)}
          />
          <span className="ui-switch__track" aria-hidden="true">
            <span className="ui-switch__thumb" />
          </span>
          <span className="ui-switch__copy">
            <span className="ui-switch__label">实时预览</span>
            <span className="ui-switch__description">改动会立即反映到当前页面。</span>
          </span>
        </label>

        <label className="ui-switch">
          <input className="ui-switch__input" type="checkbox" role="switch" defaultChecked />
          <span className="ui-switch__track" aria-hidden="true">
            <span className="ui-switch__thumb" />
          </span>
          <span className="ui-switch__copy">
            <span className="ui-switch__label">同步 token</span>
            <span className="ui-switch__description">导出时包含语义色与色阶。</span>
          </span>
        </label>

        <label className="ui-switch">
          <input className="ui-switch__input" type="checkbox" role="switch" disabled />
          <span className="ui-switch__track" aria-hidden="true">
            <span className="ui-switch__thumb" />
          </span>
          <span className="ui-switch__copy">
            <span className="ui-switch__label">实验性 API</span>
            <span className="ui-switch__description">当前版本暂不可用。</span>
          </span>
        </label>
      </div>
      <p className="ui-demo-note" aria-live="polite">
        实时预览已{live ? "开启" : "关闭"}。
      </p>
    </div>
  );
}
