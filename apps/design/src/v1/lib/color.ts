export interface Rgba {
  r: number;
  g: number;
  b: number;
  a: number;
}

export interface Oklch {
  l: number;
  c: number;
  h: number;
  alpha: number;
}

const HEX_PATTERN = /^#([0-9a-f]{3,8})$/i;
const FUNCTION_PATTERN = /^rgba?\((.*)\)$/i;

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

export function parseColor(input: string): Rgba | null {
  const value = input.trim();

  if (value.toLowerCase() === "transparent") {
    return { r: 0, g: 0, b: 0, a: 0 };
  }

  const hex = value.match(HEX_PATTERN);
  if (hex) {
    const digits = hex[1];
    if (!digits) return null;
    if (digits.length === 3 || digits.length === 4) {
      const r = Number.parseInt(`${digits[0]}${digits[0]}`, 16);
      const g = Number.parseInt(`${digits[1]}${digits[1]}`, 16);
      const b = Number.parseInt(`${digits[2]}${digits[2]}`, 16);
      const a = digits.length === 4 ? Number.parseInt(`${digits[3]}${digits[3]}`, 16) / 255 : 1;
      return { r, g, b, a: roundAlpha(a) };
    }
    if (digits.length === 6 || digits.length === 8) {
      const r = Number.parseInt(digits.slice(0, 2), 16);
      const g = Number.parseInt(digits.slice(2, 4), 16);
      const b = Number.parseInt(digits.slice(4, 6), 16);
      const a = digits.length === 8 ? Number.parseInt(digits.slice(6, 8), 16) / 255 : 1;
      return { r, g, b, a: roundAlpha(a) };
    }
    return null;
  }

  const fn = value.match(FUNCTION_PATTERN);
  if (!fn) return null;
  const body = fn[1];
  if (!body) return null;
  const parts = body
    .replace(/,/g, " ")
    .replace(/\//g, " / ")
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length < 3) return null;
  const channel = (part: string): number | null => {
    if (part.endsWith("%")) {
      const numeric = Number.parseFloat(part);
      return Number.isFinite(numeric) ? (numeric / 100) * 255 : null;
    }
    const numeric = Number.parseFloat(part);
    return Number.isFinite(numeric) ? numeric : null;
  };
  const r = channel(parts[0] ?? "");
  const g = channel(parts[1] ?? "");
  const b = channel(parts[2] ?? "");
  if (r === null || g === null || b === null) return null;
  const alphaPart = parts[3];
  let a = 1;
  if (alphaPart) {
    if (alphaPart.endsWith("%")) {
      const numeric = Number.parseFloat(alphaPart);
      if (!Number.isFinite(numeric)) return null;
      a = numeric / 100;
    } else {
      const numeric = Number.parseFloat(alphaPart);
      if (!Number.isFinite(numeric)) return null;
      a = numeric;
    }
  }
  return {
    r: Math.round(clamp(r, 0, 255)),
    g: Math.round(clamp(g, 0, 255)),
    b: Math.round(clamp(b, 0, 255)),
    a: roundAlpha(clamp(a, 0, 1)),
  };
}

function roundAlpha(alpha: number): number {
  return Math.round(alpha * 1000) / 1000;
}

function toHexByte(value: number): string {
  return Math.round(clamp(value, 0, 255)).toString(16).padStart(2, "0");
}

export function toHex(color: Rgba): string {
  return `#${toHexByte(color.r)}${toHexByte(color.g)}${toHexByte(color.b)}`;
}

export function formatColor(color: Rgba): string {
  if (color.a >= 0.999) return toHex(color);
  const alpha = Number(color.a.toFixed(2));
  return `rgba(${Math.round(color.r)}, ${Math.round(color.g)}, ${Math.round(color.b)}, ${alpha})`;
}

export function replaceRgbKeepingAlpha(existing: Rgba, nextHex: string): Rgba | null {
  const next = parseColor(nextHex);
  if (!next) return null;
  return { r: next.r, g: next.g, b: next.b, a: existing.a };
}

function srgbToLinear(channel: number): number {
  const normalized = channel / 255;
  return normalized <= 0.04045
    ? normalized / 12.92
    : Math.pow((normalized + 0.055) / 1.055, 2.4);
}

function linearToSrgb(channel: number): number {
  const value = channel <= 0.0031308
    ? channel * 12.92
    : 1.055 * Math.pow(channel, 1 / 2.4) - 0.055;
  return clamp(value, 0, 1) * 255;
}

export function composite(foreground: Rgba, background: Rgba): Rgba {
  if (foreground.a >= 0.999) return foreground;
  const a = foreground.a;
  return {
    r: foreground.r * a + background.r * (1 - a),
    g: foreground.g * a + background.g * (1 - a),
    b: foreground.b * a + background.b * (1 - a),
    a: 1,
  };
}

export function relativeLuminance(color: Rgba): number {
  const r = srgbToLinear(color.r);
  const g = srgbToLinear(color.g);
  const b = srgbToLinear(color.b);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function contrastRatio(foreground: Rgba, background: Rgba): number {
  const fg = composite(foreground, background);
  const bg = background.a >= 0.999 ? background : composite(background, { r: 255, g: 255, b: 255, a: 1 });
  const l1 = relativeLuminance(fg);
  const l2 = relativeLuminance(bg);
  const light = Math.max(l1, l2);
  const dark = Math.min(l1, l2);
  return (light + 0.05) / (dark + 0.05);
}

export function rgbaToOklch(color: Rgba): Oklch {
  const r = srgbToLinear(color.r);
  const g = srgbToLinear(color.g);
  const b = srgbToLinear(color.b);

  const l = 0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b;
  const m = 0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b;
  const s = 0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b;

  const lRoot = Math.cbrt(l);
  const mRoot = Math.cbrt(m);
  const sRoot = Math.cbrt(s);

  const okL = 0.2104542553 * lRoot + 0.793617785 * mRoot - 0.0040720468 * sRoot;
  const okA = 1.9779984951 * lRoot - 2.428592205 * mRoot + 0.4505937099 * sRoot;
  const okB = 0.0259040371 * lRoot + 0.7827717662 * mRoot - 0.808675766 * sRoot;

  const chroma = Math.sqrt(okA * okA + okB * okB);
  const hue = chroma < 0.0001 ? 0 : ((Math.atan2(okB, okA) * 180) / Math.PI + 360) % 360;
  return { l: okL, c: chroma, h: hue, alpha: color.a };
}

export function oklchToRgba(color: Oklch): Rgba {
  let chroma = Math.max(0, color.c);
  const hueRadians = (color.h * Math.PI) / 180;
  let linear = oklchToLinearRgb(color.l, chroma, hueRadians);

  let guard = 0;
  while (
    guard < 40 &&
    (linear.r < -0.0005 || linear.r > 1.0005 ||
      linear.g < -0.0005 || linear.g > 1.0005 ||
      linear.b < -0.0005 || linear.b > 1.0005)
  ) {
    chroma *= 0.92;
    linear = oklchToLinearRgb(color.l, chroma, hueRadians);
    guard += 1;
  }

  return {
    r: Math.round(linearToSrgb(linear.r)),
    g: Math.round(linearToSrgb(linear.g)),
    b: Math.round(linearToSrgb(linear.b)),
    a: roundAlpha(clamp(color.alpha, 0, 1)),
  };
}

function oklchToLinearRgb(l: number, c: number, hueRadians: number): { r: number; g: number; b: number } {
  const a = c * Math.cos(hueRadians);
  const b = c * Math.sin(hueRadians);

  const lRoot = l + 0.3963377774 * a + 0.2158037573 * b;
  const mRoot = l - 0.1055613458 * a - 0.0638541728 * b;
  const sRoot = l - 0.0894841775 * a - 1.291485548 * b;

  const l3 = lRoot * lRoot * lRoot;
  const m3 = mRoot * mRoot * mRoot;
  const s3 = sRoot * sRoot * sRoot;

  return {
    r: 4.0767416621 * l3 - 3.3077115913 * m3 + 0.2309699292 * s3,
    g: -1.2684380046 * l3 + 2.6097574011 * m3 - 0.3413193965 * s3,
    b: -0.0041960863 * l3 - 0.7034186147 * m3 + 1.707614701 * s3,
  };
}

export function withLightness(color: Rgba, lightness: number): Rgba {
  const oklch = rgbaToOklch(color);
  return oklchToRgba({ ...oklch, l: clamp(lightness, 0, 1) });
}

export function mirrorLightness(color: Rgba, min = 0.08, max = 0.97): Rgba {
  const oklch = rgbaToOklch(color);
  return oklchToRgba({ ...oklch, l: clamp(1 - oklch.l, min, max) });
}

export function colorDistance(a: Rgba, b: Rgba): number {
  const da = rgbaToOklch(a);
  const db = rgbaToOklch(b);
  return Math.abs(da.l - db.l) + Math.abs(da.c - db.c) * 0.5 + Math.abs(da.h - db.h) / 360;
}
