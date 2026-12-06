const PREVIEW_ORDER: Record<string, number> = {
  "bento-grid": 1,
  "data-card": 2,
  glassmorphism: 3,
  "gradient-flow": 4,
  "hover-preview": 5,
  "hover-spotlight": 6,
  "inertia-drag": 7,
  "magnetic-button": 8,
  "masonry-grid": 9,
  "noise-texture": 10,
  "noise-wave": 11,
  "number-countup": 12,
  "particle-follow": 13,
  "scroll-parallax": 14,
  "segmented-control": 15,
  "skeleton-screen": 16,
  "sticky-sidebar": 17,
  "tag-input": 18,
  "text-reveal": 19,
  "toast-queue": 20,
};

export function previewSrc(slug: string): string {
  const index = PREVIEW_ORDER[slug];
  return index ? `/images/preview/block-${String(index).padStart(2, "0")}.jpg` : "/images/preview/block-01.jpg";
}
