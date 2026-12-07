import { useId, useState } from "react";

export function SliderDemo() {
  const [gap, setGap] = useState(16);
  const radius = 12;
  const gapId = useId();
  const radiusId = useId();

  return (
    <div className="ui-demo-stack">
      <div className="ui-slider">
        <div className="ui-slider__head">
          <label htmlFor={gapId}>内容间距</label>
          <output className="ui-slider__value" htmlFor={gapId}>{gap}px</output>
        </div>
        <input
          id={gapId}
          className="ui-slider__input"
          type="range"
          min={4}
          max={32}
          step={4}
          value={gap}
          aria-valuetext={`${gap}px`}
          onChange={(event) => setGap(Number(event.target.value))}
        />
        <span className="ui-slider__scale" aria-hidden="true"><span>4</span><span>32</span></span>
      </div>

      <div className="ui-slider">
        <div className="ui-slider__head">
          <label htmlFor={radiusId}>圆角</label>
          <output className="ui-slider__value" htmlFor={radiusId}>{radius}px</output>
        </div>
        <input
          id={radiusId}
          className="ui-slider__input"
          type="range"
          min={0}
          max={24}
          defaultValue={12}
          aria-valuetext={radius + "px"}
          disabled
        />
        <span className="ui-slider__scale" aria-hidden="true"><span>0</span><span>24</span></span>
      </div>

      <p className="ui-demo-note">滑块使用原生 range，保留键盘步进与触屏拖动。</p>
    </div>
  );
}
