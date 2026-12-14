import { format } from "date-fns";

/**
 * Avatar fallback initials: the first letter of the first two words. A blank
 * name still renders something rather than an empty circle.
 */
export function initials(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);

  if (words.length === 0) return "?";

  return words
    .slice(0, 2)
    .map((word) => word.charAt(0).toUpperCase())
    .join("");
}

/** "Joined December 2026" for the profile summary. */
export function joinLabel(iso: string): string {
  return `Joined ${format(new Date(iso), "MMMM yyyy")}`;
}
