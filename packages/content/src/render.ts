import GithubSlugger from "github-slugger";
import type { Heading, Root } from "mdast";
import { toString } from "mdast-util-to-string";
import rehypeSanitize, { defaultSchema } from "rehype-sanitize";
import rehypeStringify from "rehype-stringify";
import remarkGfm from "remark-gfm";
import remarkParse from "remark-parse";
import remarkRehype from "remark-rehype";
import { unified } from "unified";
import { visit } from "unist-util-visit";

import type { TocItem } from "./toc";

export type { TocItem } from "./toc";

export interface RenderResult {
  html: string;
  toc: TocItem[];
  plainText: string;
  readingMinutes: number;
}

/** 标题 id 与目录共用同一个 slugger，保证锚点一致 */
function remarkHeadingIds(options: { toc: TocItem[] }) {
  const toc = options.toc;
  return (tree: Root) => {
    const slugger = new GithubSlugger();
    visit(tree, "heading", (node: Heading) => {
      const text = toString(node).trim();
      if (!text) return;
      const id = slugger.slug(text);
      const data = (node.data ?? {}) as {
        hProperties?: Record<string, string | number | boolean | (string | number)[] | null | undefined>;
      };
      data.hProperties = { ...(data.hProperties ?? {}), id };
      node.data = data;
      if (node.depth <= 3) toc.push({ id, text, level: node.depth });
    });
  };
}

const sanitizeSchema = {
  ...defaultSchema,
  // 关掉 rehype-sanitize 的 user-content- 前缀，否则标题 id 与目录锚点对不上。
  // id 由 github-slugger 生成，只含中英文、数字、连字符，不存在 DOM clobbering 风险。
  clobberPrefix: "",
  attributes: {
    ...defaultSchema.attributes,
    h1: [...(defaultSchema.attributes?.h1 ?? []), "id"],
    h2: [...(defaultSchema.attributes?.h2 ?? []), "id"],
    h3: [...(defaultSchema.attributes?.h3 ?? []), "id"],
    h4: [...(defaultSchema.attributes?.h4 ?? []), "id"],
    h5: [...(defaultSchema.attributes?.h5 ?? []), "id"],
    h6: [...(defaultSchema.attributes?.h6 ?? []), "id"],
  },
};

/** 中文按字计、西文按词计，400 字/分钟对中文阅读比较接近 */
export function estimateReadingMinutes(text: string): number {
  const cjk = (text.match(/[\u4e00-\u9fff\u3000-\u303f]/g) ?? []).length;
  const latin = (text.replace(/[\u4e00-\u9fff\u3000-\u303f]/g, " ").match(/[A-Za-z0-9]+/g) ?? [])
    .length;
  const minutes = cjk / 400 + latin / 200;
  return Math.max(1, Math.round(minutes));
}

export async function renderMarkdown(markdown: string): Promise<RenderResult> {
  const toc: TocItem[] = [];
  let plainText = "";

  const processor = unified()
    .use(remarkParse)
    .use(remarkGfm)
    .use(remarkHeadingIds, { toc })
    .use(() => (tree: Root) => {
      plainText = toString(tree).replace(/\s+/g, " ").trim();
    })
    .use(remarkRehype, { allowDangerousHtml: false })
    .use(rehypeSanitize, sanitizeSchema)
    .use(rehypeStringify);

  const file = await processor.process(markdown);

  return {
    html: String(file),
    toc,
    plainText,
    readingMinutes: estimateReadingMinutes(plainText),
  };
}

/** 列表页摘要：剥离 Markdown 语法，按字符截断 */
export function plainExcerpt(markdown: string, max = 120): string {
  const text = markdown
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/!\[[^\]]*\]\([^)]*\)/g, " ")
    .replace(/\[([^\]]*)]\([^)]*\)/g, "$1")
    .replace(/[#>*_`~|-]/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  return text.length > max ? `${text.slice(0, max)}…` : text;
}
