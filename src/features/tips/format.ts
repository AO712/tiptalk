import { formatDistance } from "date-fns";

export const EXCERPT_LENGTH = 160;

/** Collapse whitespace so a paragraph never renders as a ragged block. */
function normalize(body: string): string {
  return body.trim().replace(/\s+/g, " ");
}

/**
 * The card's two-line excerpt: the first 160 characters, cut on a word
 * boundary. Derived from the body — there is no stored summary field.
 */
export function excerpt(body: string, limit = EXCERPT_LENGTH): string {
  const text = normalize(body);

  if (text.length <= limit) return text;

  const cut = text.slice(0, limit);
  const lastSpace = cut.lastIndexOf(" ");

  return (lastSpace > 0 ? cut.slice(0, lastSpace) : cut).trimEnd();
}

/** Relative timestamps for cards and detail screens. */
export function relativeTime(iso: string, now: number = Date.now()): string {
  return formatDistance(new Date(iso), new Date(now), { addSuffix: true });
}

/** "1 like" / "2 likes" — the count is shown as-is, only the noun agrees. */
export function likeLabel(count: number): string {
  return `${count} ${count === 1 ? "like" : "likes"}`;
}
