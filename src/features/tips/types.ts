/** A Tip is one idea; a Guide is an ordered set of Steps. */
export type TipKind = "tip" | "guide";

/**
 * Narrow the database's free-form `kind` column to `TipKind`. One definition,
 * because both the feed and the detail read the same column.
 */
export function tipKindOf(value: string): TipKind {
  return value === "guide" ? "guide" : "tip";
}

/** What a feed card needs. `excerpt` is derived from the body, not stored. */
export type TipSummary = {
  id: string;
  kind: TipKind;
  title: string;
  excerpt: string;
  categoryId: string;
  categoryName: string;
  authorName: string;
  createdAt: string;
  likeCount: number;
};

export type TipStep = {
  id: string;
  position: number;
  body: string;
};

/** A full Tip or Guide, including the body and — for Guides — its Steps. */
export type TipDetail = TipSummary & {
  authorId: string;
  body: string;
  steps: TipStep[];
};
