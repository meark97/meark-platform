import { useEffect, useId, useRef, useState } from "react";
import { Icon } from "../Icon";

function DemoTooltip({
  label,
  placement,
  buttonLabel,
}: {
  label: string;
  placement: "top" | "bottom";
  buttonLabel: string;
}) {
  const id = useId();
  const [open, setOpen] = useState(false);
  const timer = useRef<number | undefined>(undefined);

  const show = () => {
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setOpen(true), 120);
  };

  const hide = () => {
    window.clearTimeout(timer.current);
    setOpen(false);
  };

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [open]);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  return (
    <span
      className="ui-tooltip"
      onMouseEnter={show}
      onMouseLeave={hide}
      onFocus={show}
      onBlur={hide}
    >
      <button
        type="button"
        className="ui-button"
        aria-label={buttonLabel}
        aria-describedby={open ? id : undefined}
      >
        <Icon name="info" size={16} />
      </button>
      {open && (
        <span id={id} role="tooltip" className={`ui-tooltip__bubble ui-tooltip__bubble--${placement}`}>
          {label}
        </span>
      )}
    </span>
  );
}

export function TooltipDemo() {
  return (
    <div className="ui-demo-stack">
      <div className="ui-demo-tooltip-row">
        <DemoTooltip
          label="悬停或聚焦后显示，Esc 关闭。"
          placement="top"
          buttonLabel="查看上方提示"
        />
        <DemoTooltip
          label="下方位置用于靠近页面顶部的控件。"
          placement="bottom"
          buttonLabel="查看下方提示"
        />
      </div>
      <p className="ui-demo-note">提示内容只做补充说明，不承载必须阅读的信息。</p>
    </div>
  );
}
