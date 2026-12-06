export function InputDemo() {
  return (
    <div className="ui-demo-grid">
      <div className="ui-field">
        <label className="ui-field__label" htmlFor="demo-input-name">组件名称</label>
        <input
          id="demo-input-name"
          className="ui-input"
          defaultValue="Button"
          aria-describedby="demo-input-name-hint"
        />
        <p id="demo-input-name-hint" className="ui-field__hint">用于目录与代码导出，建议使用英文。</p>
      </div>

      <div className="ui-field">
        <label className="ui-field__label" htmlFor="demo-input-focus">聚焦状态</label>
        <input
          id="demo-input-focus"
          className="ui-input is-focus"
          defaultValue="support@meark.cn"
          readOnly
        />
        <p className="ui-field__hint">2px 强调色轮廓，偏移 2px。</p>
      </div>

      <div className="ui-field">
        <label className="ui-field__label" htmlFor="demo-input-email">邮箱</label>
        <input
          id="demo-input-email"
          className="ui-input"
          defaultValue="hello@"
          aria-invalid="true"
          aria-describedby="demo-input-email-error"
        />
        <p id="demo-input-email-error" className="ui-field__error">请输入完整的邮箱地址，例如 name@domain.com。</p>
      </div>

      <div className="ui-field">
        <label className="ui-field__label" htmlFor="demo-input-disabled">只读字段</label>
        <input id="demo-input-disabled" className="ui-input" defaultValue="v0.3.0" disabled />
        <p className="ui-field__hint">禁用时不进入 Tab 序列。</p>
      </div>
    </div>
  );
}
