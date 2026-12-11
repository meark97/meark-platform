const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export function parseIntegerParam(
  raw: string | null,
  fallback: number,
  min: number,
  max: number,
): number | null {
  if (raw === null || raw.trim() === "") {
    return Number.isInteger(fallback) && fallback >= min && fallback <= max ? fallback : null;
  }
  if (!/^\d+$/.test(raw)) return null;

  const value = Number(raw);
  if (!Number.isInteger(value) || value < min || value > max) return null;
  return value;
}

export function parseSlug(raw: string | null, maxLength: number): string | null {
  if (raw === null) return null;
  const value = raw.trim();
  if (value.length === 0 || value.length > maxLength || !SLUG_PATTERN.test(value)) return null;
  return value;
}
