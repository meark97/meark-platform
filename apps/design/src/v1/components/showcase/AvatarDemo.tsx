import { useState } from "react";

type AvatarSize = "sm" | "md" | "lg";
type AvatarStatus = "online" | "busy" | "offline";

const PORTRAIT = "/avatar-demo.svg";

function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  const first = parts[0];
  if (!first) return "?";
  if (parts.length === 1) return first.slice(0, 2).toUpperCase();
  const last = parts.at(-1) ?? first;
  return `${first.charAt(0)}${last.charAt(0)}`.toUpperCase();
}

function Avatar({
  name,
  src,
  alt,
  size = "md",
  status,
  statusLabel,
}: {
  name: string;
  src?: string;
  alt?: string;
  size?: AvatarSize;
  status?: AvatarStatus;
  statusLabel?: string;
}) {
  const [failed, setFailed] = useState(false);
  const showImage = Boolean(src) && !failed;

  return (
    <span className={`ui-avatar ui-avatar--${size}`}>
      {showImage ? (
        <img src={src} alt={alt ?? name} onError={() => setFailed(true)} />
      ) : (
        <span className="ui-avatar__fallback" role="img" aria-label={name}>
          {initials(name)}
        </span>
      )}
      {status && (
        <span
          className={`ui-avatar__status ui-avatar__status--${status}`}
          title={statusLabel}
          aria-hidden="true"
        />
      )}
    </span>
  );
}

export function AvatarDemo() {
  return (
    <div className="ui-demo-stack">
      <div className="ui-demo-group">
        <span className="ui-demo-label">Size</span>
        <div className="ui-demo-row">
          <Avatar name="MeArk Design" size="sm" />
          <Avatar name="MeArk Design" size="md" />
          <Avatar name="MeArk Design" size="lg" />
        </div>
      </div>

      <div className="ui-demo-group">
        <span className="ui-demo-label">Image / status</span>
        <div className="ui-demo-row">
          <Avatar
            name="MeArk Design"
            src={PORTRAIT}
            alt="MeArk Design 示例头像"
            size="lg"
            status="online"
            statusLabel="在线"
          />
          <span className="ui-demo-inline-note">在线</span>
          <Avatar name="MeArk Design" status="busy" statusLabel="忙碌" />
          <span className="ui-demo-inline-note">忙碌</span>
          <Avatar name="MeArk Design" status="offline" statusLabel="离线" />
          <span className="ui-demo-inline-note">离线</span>
        </div>
      </div>

      <p className="ui-demo-note">图片失败时自动回退到姓名首字母；状态点旁边始终保留可见文字。</p>
    </div>
  );
}
