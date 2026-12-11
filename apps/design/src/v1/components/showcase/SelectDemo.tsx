export function SelectDemo() {
  return (
    <div className="ui-demo-grid">
      <div className="ui-field">
        <label className="ui-field__label" htmlFor="demo-select-size">控件尺寸</label>
        <select id="demo-select-size" className="ui-select" defaultValue="md">
          <option value="sm">Small</option>
          <option value="md">Medium</option>
          <option value="lg">Large</option>
        </select>
      </div>

      <div className="ui-field">
        <label className="ui-field__label" htmlFor="demo-select-focus">聚焦状态</label>
        <select id="demo-select-focus" className="ui-select is-focus" defaultValue="design" aria-describedby="demo-select-focus-hint">
          <option value="design">design.meark.cn</option>
          <option value="wiki-site">wiki.meark.cn</option>
          <option value="web-home">meark.cn</option>
        </select>
        <p id="demo-select-focus-hint" className="ui-field__hint">原生选择器保留系统键盘行为。</p>
      </div>

      <div className="ui-field">
        <label className="ui-field__label" htmlFor="demo-select-disabled">禁用状态</label>
        <select id="demo-select-disabled" className="ui-select" defaultValue="stable" disabled>
          <option value="stable">Stable</option>
          <option value="beta">Beta</option>
        </select>
      </div>

      <div className="ui-field">
        <label className="ui-field__label" htmlFor="demo-select-empty">请选择</label>
        <select id="demo-select-empty" className="ui-select" defaultValue="">
          <option value="" disabled>请选择一个站点</option>
          <option value="design">design.meark.cn</option>
          <option value="wiki-site">wiki.meark.cn</option>
        </select>
      </div>
    </div>
  );
}
