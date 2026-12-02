const NOTE_COVERS: Record<string, string> = {
  "css-grid-sucha": "/images/notes/css-grid.jpg",
  "ai-tiwen-fa": "/images/notes/ai-search.jpg",
  "kapian-bijifa": "/images/notes/card-notes.jpg",
};

export function noteCover(slug: string): string {
  return NOTE_COVERS[slug] ?? "/images/book.jpg";
}
