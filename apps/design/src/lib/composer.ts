import type { Block, Stack } from "../types";
import { ADAPTERS } from "./adapters";
import { DEPS_LABELS, OUTPUT_LABELS, STYLING_LABELS } from "./constants";

export interface ComposerProfile {
  stack: Stack;
  styling: keyof typeof STYLING_LABELS;
  deps: keyof typeof DEPS_LABELS;
  output: keyof typeof OUTPUT_LABELS;
}

/**
 * 组合 prompt：任务 → 页面结构 → 效果清单（单块规格正文）→ 技术栈适配 → 全局约束。
 * 与旧站同一套骨架，改动的只是来源（旧站读本地 catalog，这里读 D1）。
 */
export function buildComposerPrompt(blocks: Block[], profile: ComposerProfile, pageTitle: string): string {
  if (blocks.length === 0) return "";

  const lines: string[] = [];

  lines.push(`【任务】实现一个包含 ${blocks.length} 个效果的页面：${pageTitle.trim() || "未命名页面"}。`);
  lines.push("");

  lines.push("【页面结构】");
  lines.push("按下列顺序从上到下排布；每个效果独占一个区块，区块之间使用统一间距。");
  blocks.forEach((block, index) => lines.push(`${index + 1}. ${block.name}`));
  lines.push("");

  lines.push("【效果清单】");
  blocks.forEach((block, index) => {
    lines.push(`### ${index + 1}. ${block.name}`);
    // prompt.md 的首行是一级标题，和上面的小标题重复，去掉
    lines.push(block.prompt.replace(/^#\s+.+\r?\n+/, "").trim());
    lines.push("");
  });

  lines.push("【技术栈适配】");
  lines.push(ADAPTERS[profile.stack].trim());
  lines.push("");

  lines.push("【全局约束】");
  lines.push("- 所有效果共用同一套设计变量（颜色、间距、圆角、时长），不要每个区块各写一套。");
  lines.push("- 所有动效都必须支持「减弱动态效果」降级，降级后信息不丢失。");
  lines.push(
    `- 依赖策略：${DEPS_LABELS[profile.deps]}；样式方案：${STYLING_LABELS[profile.styling]}；输出形态：${OUTPUT_LABELS[profile.output]}。`,
  );
  lines.push("- 页面在 375px 宽度下不得横向滚动。");
  lines.push("- 不要实现需求之外的功能、页面或数据。");

  return lines.join("\n");
}

/** 复制到剪贴板：优先异步 API，失败时退回 execCommand，兼容非 https 的本地预览 */
export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const area = document.createElement("textarea");
    area.value = text;
    area.style.position = "fixed";
    area.style.opacity = "0";
    document.body.appendChild(area);
    area.select();
    const ok = document.execCommand("copy");
    area.remove();
    return ok;
  }
}
