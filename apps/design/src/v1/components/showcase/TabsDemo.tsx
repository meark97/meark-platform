import { useId, useRef, useState, type KeyboardEvent } from "react";

const ITEMS = [
  {
    id: "preview",
    label: "预览",
    content: "预览区展示组件在亮暗主题下的真实状态，不生成静态截图。",
  },
  {
    id: "api",
    label: "API",
    content: "属性表列出类型、默认值与用途；没有实现的属性不写进表里。",
  },
  {
    id: "a11y",
    label: "无障碍",
    content: "键盘可操作、焦点可见、语义正确，是组件进入稳定版的最低门槛。",
  },
];

export function TabsDemo() {
  const [active, setActive] = useState(ITEMS[0]?.id ?? "");
  const refs = useRef<Record<string, HTMLButtonElement | null>>({});
  const baseId = useId();

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const index = ITEMS.findIndex((item) => item.id === active);
    if (index < 0) return;
    const last = ITEMS.length - 1;
    let next = index;
    if (event.key === "ArrowRight") next = index === last ? 0 : index + 1;
    if (event.key === "ArrowLeft") next = index === 0 ? last : index - 1;
    if (event.key === "Home") next = 0;
    if (event.key === "End") next = last;
    if (next === index) return;
    event.preventDefault();
    const nextId = ITEMS[next]?.id;
    if (!nextId) return;
    setActive(nextId);
    refs.current[nextId]?.focus();
  };

  return (
    <div className="ui-demo-tabs">
      <div className="ui-tabs">
      <div className="ui-tablist" role="tablist" aria-label="组件文档分区" onKeyDown={onKeyDown}>
        {ITEMS.map((item) => (
          <button
            key={item.id}
            ref={(node) => { refs.current[item.id] = node; }}
            type="button"
            role="tab"
            id={`${baseId}-tab-${item.id}`}
            aria-selected={active === item.id}
            aria-controls={`${baseId}-panel-${item.id}`}
            tabIndex={active === item.id ? 0 : -1}
            className="ui-tab"
            onClick={() => setActive(item.id)}
          >
            {item.label}
          </button>
        ))}
      </div>
      {ITEMS.map((item) => (
        <div
          key={item.id}
          role="tabpanel"
          id={`${baseId}-panel-${item.id}`}
          aria-labelledby={`${baseId}-tab-${item.id}`}
          hidden={active !== item.id}
          tabIndex={0}
          className="ui-tabpanel"
        >
          {item.content}
        </div>
      ))}
    </div>
    </div>
  );
}
