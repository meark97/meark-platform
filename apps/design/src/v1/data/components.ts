import rawComponents from "../../../content/components.json";
import type { ComponentDefinition, ComponentFile } from "../types";

const source = rawComponents as unknown as ComponentFile;

export const COMPONENT_LIBRARY = source.components;
export const COMPONENT_CATEGORIES = Array.from(
  new Set(COMPONENT_LIBRARY.map((component) => component.category)),
);
export const COMPONENT_MAP: Record<string, ComponentDefinition> = Object.fromEntries(
  COMPONENT_LIBRARY.map((component) => [component.slug, component]),
);
export const COMPONENT_COUNTS = {
  total: COMPONENT_LIBRARY.length,
  categories: COMPONENT_CATEGORIES.length,
  states: COMPONENT_LIBRARY.reduce((total, component) => total + component.states.length, 0),
  tokens: new Set(COMPONENT_LIBRARY.flatMap((component) => component.tokens)).size,
};

export function componentBySlug(slug: string): ComponentDefinition | undefined {
  return COMPONENT_MAP[slug];
}

export function componentIndex(slug: string): number {
  return COMPONENT_LIBRARY.findIndex((component) => component.slug === slug);
}

export function componentNeighbours(slug: string): {
  previous?: ComponentDefinition;
  next?: ComponentDefinition;
} {
  const index = componentIndex(slug);
  if (index < 0) return {};
  return {
    previous: index > 0 ? COMPONENT_LIBRARY[index - 1] : undefined,
    next: index < COMPONENT_LIBRARY.length - 1 ? COMPONENT_LIBRARY[index + 1] : undefined,
  };
}
