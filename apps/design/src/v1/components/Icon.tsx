import type { SVGProps } from "react";
import { ICON_MAP, ICON_STROKE_WIDTH } from "../data/icons";
import type { IconElement } from "../types";

interface IconProps extends Omit<SVGProps<SVGSVGElement>, "name"> {
  name: string;
  size?: number | string;
  strokeWidth?: number;
}

function renderElement(element: IconElement, index: number) {
  switch (element.tag) {
    case "path":
      return <path key={index} d={element.d} />;
    case "circle":
      return <circle key={index} cx={element.cx} cy={element.cy} r={element.r} />;
    case "rect":
      return (
        <rect
          key={index}
          x={element.x}
          y={element.y}
          width={element.width}
          height={element.height}
          rx={element.rx}
        />
      );
    case "line":
      return (
        <line
          key={index}
          x1={element.x1}
          y1={element.y1}
          x2={element.x2}
          y2={element.y2}
        />
      );
  }
}

export function Icon({ name, size = 24, strokeWidth = ICON_STROKE_WIDTH, ...props }: IconProps) {
  const icon = ICON_MAP[name];
  if (!icon) return null;
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      {...props}
    >
      {icon.elements.map(renderElement)}
    </svg>
  );
}
