export function ChoiceDemo() {
  return (
    <div className="ui-demo-stack">
      <fieldset className="ui-demo-group ui-demo-fieldset">
        <legend className="ui-demo-label">Checkbox · 多选</legend>
        <label className="ui-choice" htmlFor="demo-check-tokens">
          <input id="demo-check-tokens" className="ui-choice__input" type="checkbox" defaultChecked />
          <span className="ui-choice__box" aria-hidden="true" />
          <span className="ui-choice__copy">
            <span className="ui-choice__label">同步 token</span>
            <span className="ui-choice__description">导出时包含语义色与色阶。</span>
          </span>
        </label>
        <label className="ui-choice" htmlFor="demo-check-icons">
          <input id="demo-check-icons" className="ui-choice__input" type="checkbox" />
          <span className="ui-choice__box" aria-hidden="true" />
          <span className="ui-choice__copy">
            <span className="ui-choice__label">同步图标</span>
            <span className="ui-choice__description">导出 24×24 SVG 与 React 组件。</span>
          </span>
        </label>
        <label className="ui-choice" htmlFor="demo-check-disabled">
          <input id="demo-check-disabled" className="ui-choice__input" type="checkbox" disabled />
          <span className="ui-choice__box" aria-hidden="true" />
          <span className="ui-choice__copy">
            <span className="ui-choice__label">包含实验性 API</span>
            <span className="ui-choice__description">当前版本暂不可用。</span>
          </span>
        </label>
      </fieldset>

      <fieldset className="ui-demo-group ui-demo-fieldset">
        <legend className="ui-demo-label">Radio · 互斥</legend>
        <label className="ui-choice" htmlFor="demo-radio-light">
          <input id="demo-radio-light" className="ui-choice__input" type="radio" name="demo-theme" />
          <span className="ui-choice__box" aria-hidden="true" />
          <span className="ui-choice__copy">
            <span className="ui-choice__label">跟随系统</span>
            <span className="ui-choice__description">亮暗由设备偏好决定。</span>
          </span>
        </label>
        <label className="ui-choice" htmlFor="demo-radio-dark">
          <input id="demo-radio-dark" className="ui-choice__input" type="radio" name="demo-theme" defaultChecked />
          <span className="ui-choice__box" aria-hidden="true" />
          <span className="ui-choice__copy">
            <span className="ui-choice__label">固定暗色</span>
            <span className="ui-choice__description">适用于展示型页面。</span>
          </span>
        </label>
      </fieldset>
    </div>
  );
}
