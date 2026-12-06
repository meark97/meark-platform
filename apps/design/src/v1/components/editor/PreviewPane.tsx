import type { CSSProperties } from "react";

interface PreviewPaneProps {
  mode: "dark" | "light";
  label: string;
  tokens: Record<string, string>;
}

function previewStyle(tokens: Record<string, string>): CSSProperties {
  const style: Record<string, string> = {};
  for (const [name, value] of Object.entries(tokens)) {
    if (name.startsWith("--mk-")) style[name] = value;
  }
  return style as CSSProperties;
}

export function PreviewPane({ mode, label, tokens }: PreviewPaneProps) {
  return (
    <div className="bl-preview__pane" style={previewStyle(tokens)} data-mode={mode}>
      <div className="bl-preview__chrome">
        <span>{label}</span>
        <code>{mode === "dark" ? "编辑值" : "自动推导"}</code>
      </div>
      <div className="bl-preview__canvas">
        <p className="bl-preview__eyebrow">SURFACE / TEXT</p>
        <h3>设计语言是约束，不是装饰。</h3>
        <p className="bl-preview__body">
          用一套 token 决定颜色、字号和间距。预览只改这块画布，不动站点外壳。
        </p>
        <div className="bl-preview__actions">
          <span className="bl-preview__button bl-preview__button--primary">主要操作</span>
          <span className="bl-preview__button">次要操作</span>
        </div>
        <div className="bl-preview__chips">
          <span className="bl-preview__chip bl-preview__chip--success">成功</span>
          <span className="bl-preview__chip bl-preview__chip--warning">警告</span>
          <span className="bl-preview__chip bl-preview__chip--danger">危险</span>
        </div>
        <div className="bl-preview__inverse">
          <strong>Inverse</strong>
          <span>反色块只用于需要跳出的区域。</span>
        </div>
      </div>
    </div>
  );
}
