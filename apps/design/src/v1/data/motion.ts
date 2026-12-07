export interface MotionDuration {
  id: "fast" | "base" | "slow";
  label: string;
  token: string;
  value: string;
  usage: string;
}

export interface MotionPattern {
  id: "feedback" | "overlay" | "sequence";
  label: string;
  title: string;
  summary: string;
}

export const MOTION_DURATIONS = [
  {
    id: "fast",
    label: "快",
    token: "--mk-dur-fast",
    value: "120ms",
    usage: "按下、hover、焦点反馈",
  },
  {
    id: "base",
    label: "中",
    token: "--mk-dur-base",
    value: "200ms",
    usage: "菜单、轻量面板、状态切换",
  },
  {
    id: "slow",
    label: "慢",
    token: "--mk-dur-slow",
    value: "400ms",
    usage: "对话框、页面级进出",
  },
] as const satisfies readonly MotionDuration[];

export const MOTION_EASE = {
  token: "--mk-ease",
  value: "cubic-bezier(0.22, 1, 0.36, 1)",
  label: "进入快，落点稳",
};

export const MOTION_PATTERNS = [
  {
    id: "feedback",
    label: "Feedback",
    title: "反馈",
    summary: "按下时缩小一点，松手回弹。只回答“我按到了没有”，不解释业务。",
  },
  {
    id: "overlay",
    label: "Enter / Exit",
    title: "进入与退出",
    summary: "面板从触发点附近淡入，离开比进入快。焦点、Esc 和遮罩都走同一条退出路径。",
  },
  {
    id: "sequence",
    label: "Sequence",
    title: "顺序出现",
    summary: "一组内容按阅读顺序出现，每行间隔 60ms；不是整块一起淡入。",
  },
] as const satisfies readonly MotionPattern[];

export const MOTION_RULES = [
  "只动 transform、opacity 和 clip-path；不改宽高、位置、margin 或 padding。",
  "反馈用 120ms，界面切换用 200ms，对话框最多 400ms；离开约为进入的 70%。",
  "键盘连续操作不叠加延迟；减少动效时保留最终状态，不把内容留在 opacity: 0。",
  "不用 bounce、elastic、无限循环装饰；动效只解释状态，不替内容表演。",
];

export const MOTION_CODE = {
  tokens: `:root {
  --mk-ease: cubic-bezier(0.22, 1, 0.36, 1);
  --mk-dur-fast: 120ms;
  --mk-dur-base: 200ms;
  --mk-dur-slow: 400ms;
}`,
  sequence: `@media (prefers-reduced-motion: no-preference) {
  .stack > * {
    animation: row-in var(--mk-dur-slow) var(--mk-ease) both;
    animation-delay: calc(var(--row) * 60ms);
  }
}

@keyframes row-in {
  from { opacity: 0; transform: translateY(var(--mk-space-3)); }
  to { opacity: 1; transform: none; }
}`,
  dialog: `.dialog {
  opacity: 0;
  transition:
    opacity var(--mk-dur-base) var(--mk-ease),
    transform var(--mk-dur-base) var(--mk-ease),
    display var(--mk-dur-base),
    overlay var(--mk-dur-base);
  transition-behavior: allow-discrete;
}

.dialog[open] {
  opacity: 1;
  transform: none;
  @starting-style {
    opacity: 0;
    transform: translateY(var(--mk-space-2)) scale(0.98);
  }
}`,
};

export const MOTION_COUNTS = {
  durations: MOTION_DURATIONS.length,
  patterns: MOTION_PATTERNS.length,
  tokens: MOTION_DURATIONS.length + 1,
};
