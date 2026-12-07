import type { ReactNode } from "react";

const TONES = [
  { tone: "neutral", label: "默认" },
  { tone: "success", label: "成功" },
  { tone: "warning", label: "警告" },
  { tone: "danger", label: "危险" },
] as const;

function Badge({
  children,
  tone = "neutral",
  dot = false,
  label,
}: {
  children?: ReactNode;
  tone?: (typeof TONES)[number]["tone"] | "accent";
  dot?: boolean;
  label?: string;
}) {
  const dotOnly = dot && !children;
  return (
    <span
      className={[
        "ui-badge",
        `ui-badge--${tone}`,
        dot ? "ui-badge--with-dot" : "",
        dotOnly ? "ui-badge--dot-only" : "",
      ].filter(Boolean).join(" ")}
      role={dotOnly ? "img" : undefined}
      aria-label={label}
    >
      {dot && <span className="ui-badge__dot" aria-hidden="true" />}
      {children}
    </span>
  );
}

export function BadgeDemo() {
  return (
    <div className="ui-demo-stack">
      <div className="ui-demo-group">
        <span className="ui-demo-label">Tone</span>
        <div className="ui-demo-row">
          {TONES.map((item) => (
            <Badge key={item.tone} tone={item.tone}>{item.label}</Badge>
          ))}
          <Badge tone="accent">Beta</Badge>
        </div>
      </div>

      <div className="ui-demo-group">
        <span className="ui-demo-label">Status</span>
        <div className="ui-demo-row">
          <Badge tone="success" dot>在线</Badge>
          <Badge tone="warning" dot>忙碌</Badge>
          <Badge tone="neutral" dot>离线</Badge>
          <Badge tone="accent" dot label="3 条未读" />
        </div>
      </div>

      <p className="ui-demo-note">徽标只补充信息，不进入 Tab 顺序；数量徽标要能读出数量和含义。</p>
    </div>
  );
}
