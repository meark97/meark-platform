import { useId, useState } from "react";

type ProgressTone = "accent" | "success";

function Progress({
  label,
  value,
  max = 100,
  showValue = true,
  tone = "accent",
}: {
  label: string;
  value: number;
  max?: number;
  showValue?: boolean;
  tone?: ProgressTone;
}) {
  const id = useId();
  const clamped = Math.min(Math.max(value, 0), max);
  const percent = Math.round((clamped / max) * 100);

  return (
    <div className={`ui-progress ui-progress--${tone}`}>
      <div className="ui-progress__head">
        <span id={id} className="ui-progress__label">{label}</span>
        {showValue && <span className="ui-progress__value">{percent}%</span>}
      </div>
      <progress value={clamped} max={max} aria-labelledby={id} />
    </div>
  );
}

export function ProgressDemo() {
  const [value, setValue] = useState(35);
  const complete = value >= 100;
  const statusText = complete ? "已完成" : value >= 72 ? "即将完成" : "正在处理";

  return (
    <div className="ui-demo-stack">
      <Progress
        label="导入组件代码"
        value={value}
        tone={complete ? "success" : "accent"}
      />

      <div className="ui-demo-row">
        <button
          type="button"
          className="ui-button ui-button--primary"
          onClick={() => setValue((current) => (current >= 100 ? 35 : current < 72 ? 72 : 100))}
        >
          {complete ? "重新开始" : "推进进度"}
        </button>
        <button type="button" className="ui-button" onClick={() => setValue(35)}>
          重置
        </button>
      </div>

      <p className="ui-demo-note" role="status" aria-live="polite">
        当前进度 {value}% · {statusText}。进度条不进入 Tab 顺序，完成时也不抢焦点。
      </p>

      <div className="ui-demo-group">
        <span className="ui-demo-label">无百分比文本</span>
        <Progress label="压缩预览图" value={62} showValue={false} />
      </div>
    </div>
  );
}
