import rawIcons from "../../../content/icons.json";
import type { IconDefinition, IconElement, IconFile } from "../types";

const source = rawIcons as unknown as IconFile;

export const ICON_LIBRARY = source.icons;
export const ICON_VIEW_BOX = source.viewBox;
export const ICON_STROKE_WIDTH = source.strokeWidth;
export const ICON_MAP: Record<string, IconDefinition> = Object.fromEntries(
  ICON_LIBRARY.map((icon) => [icon.slug, icon]),
);
export const ICON_CATEGORIES = Array.from(new Set(ICON_LIBRARY.map((icon) => icon.category)));
export const ICON_TAGS = Array.from(new Set(ICON_LIBRARY.flatMap((icon) => icon.tags))).sort();

export function toReactName(slug: string): string {
  return slug
    .split("-")
    .filter(Boolean)
    .map((part) => `${part.charAt(0).toUpperCase()}${part.slice(1)}`)
    .join("");
}

export interface SvgOptions {
  size?: number | string;
  color?: string;
  strokeWidth?: number;
  className?: string;
  title?: string;
}

function elementToSvg(element: IconElement): string {
  switch (element.tag) {
    case "path":
      return `<path d="${element.d}"/>`;
    case "circle":
      return `<circle cx="${element.cx}" cy="${element.cy}" r="${element.r}"/>`;
    case "rect": {
      const radius = element.rx === undefined ? "" : ` rx="${element.rx}"`;
      return `<rect x="${element.x}" y="${element.y}" width="${element.width}" height="${element.height}"${radius}/>`;
    }
    case "line":
      return `<line x1="${element.x1}" y1="${element.y1}" x2="${element.x2}" y2="${element.y2}"/>`;
  }
}

export function iconSvg(icon: IconDefinition, options: SvgOptions = {}): string {
  const size = options.size ?? 24;
  const color = options.color ?? "currentColor";
  const strokeWidth = options.strokeWidth ?? ICON_STROKE_WIDTH;
  const classAttribute = options.className ? ` class="${options.className}"` : "";
  const title = options.title ? `<title>${options.title}</title>` : "";
  const body = icon.elements.map(elementToSvg).join("");
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="${ICON_VIEW_BOX}" fill="none" stroke="${color}" stroke-width="${strokeWidth}" stroke-linecap="round" stroke-linejoin="round"${classAttribute} aria-hidden="true">${title}${body}</svg>`;
}

function elementToJsx(element: IconElement): string {
  switch (element.tag) {
    case "path":
      return `      <path d="${element.d}" />`;
    case "circle":
      return `      <circle cx={${element.cx}} cy={${element.cy}} r={${element.r}} />`;
    case "rect": {
      const radius = element.rx === undefined ? "" : ` rx={${element.rx}}`;
      return `      <rect x={${element.x}} y={${element.y}} width={${element.width}} height={${element.height}}${radius} />`;
    }
    case "line":
      return `      <line x1={${element.x1}} y1={${element.y1}} x2={${element.x2}} y2={${element.y2}} />`;
  }
}

export function iconReact(icon: IconDefinition): string {
  const componentName = toReactName(icon.slug);
  const body = icon.elements.map(elementToJsx).join("\n");
  return `import type { SVGProps } from "react";

export function ${componentName}(props: SVGProps<SVGSVGElement>) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="24"
      height="24"
      viewBox="${ICON_VIEW_BOX}"
      fill="none"
      stroke="currentColor"
      strokeWidth={${ICON_STROKE_WIDTH}}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...props}
    >
${body}
    </svg>
  );
}
`;
}

export function iconFileName(icon: IconDefinition): string {
  return `${icon.slug}.svg`;
}
