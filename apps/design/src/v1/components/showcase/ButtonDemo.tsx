import { Icon } from "../Icon";

export function ButtonDemo() {
  return (
    <div className="ui-demo-stack">
      <div className="ui-demo-group">
        <p className="ui-demo-label">Variant</p>
        <div className="ui-demo-row">
          <button type="button" className="ui-button ui-button--primary">保存更改</button>
          <button type="button" className="ui-button">取消</button>
          <button type="button" className="ui-button ui-button--ghost">查看详情</button>
        </div>
      </div>

      <div className="ui-demo-group">
        <p className="ui-demo-label">Size</p>
        <div className="ui-demo-row">
          <button type="button" className="ui-button ui-button--sm">Small</button>
          <button type="button" className="ui-button">Medium</button>
          <button type="button" className="ui-button ui-button--lg">Large</button>
        </div>
      </div>

      <div className="ui-demo-group">
        <p className="ui-demo-label">State</p>
        <div className="ui-demo-row">
          <button type="button" className="ui-button" disabled>禁用</button>
          <button type="button" className="ui-button" aria-busy="true" disabled>
            <span className="ui-button__spinner" aria-hidden="true" />
            保存中
          </button>
          <button type="button" className="ui-button ui-button--primary" aria-label="新建组件">
            <Icon name="plus" size={16} />
          </button>
        </div>
      </div>
    </div>
  );
}
