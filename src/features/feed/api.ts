import type { SupabaseClient } from "@supabase/supabase-js";

import { getSupabase } from "@/lib/supabase/client";
import type { Database } from "@/types/database";
import { excerpt } from "@/features/tips/format";
import { tipKindOf, type TipSummary } from "@/features/tips/types";

export const FEED_PAGE_SIZE = 20;

/** The last row of the previous page: the stable cursor. */
export type FeedCursor = {
  createdAt: string;
  id: string;
};

export type FeedPage = {
  items: TipSummary[];
  nextCursor: FeedCursor | null;
};

export type FeedQuery = {
  /** `null` means All. */
  categoryId: string | null;
  cursor: FeedCursor | null;
};

type TipRow = {
  id: string;
  kind: string;
  title: string;
  body: string;
  category_id: string;
  author_id: string;
  created_at: string;
};

/**
 * One page of the public feed, newest first.
 *
 * Ordering is `created_at desc, id desc`; the id tiebreaker is what makes the
 * cursor stable when several rows share a timestamp. The next page starts
 * strictly after the last row of this one — never an offset.
 */
export async function fetchFeedPage(
  { categoryId, cursor }: FeedQuery,
  client: SupabaseClient<Database> = getSupabase(),
): Promise<FeedPage> {
  let query = client
    .from("tips")
    .select("id, kind, title, body, category_id, author_id, created_at")
    .order("created_at", { ascending: false })
    .order("id", { ascending: false })
    .limit(FEED_PAGE_SIZE);

  if (categoryId) query = query.eq("category_id", categoryId);

  if (cursor) {
    query = query.or(
      `created_at.lt.${cursor.createdAt},` +
        `and(created_at.eq.${cursor.createdAt},id.lt.${cursor.id})`,
    );
  }

  const { data, error } = await query;

  if (error) throw error;

  const tips = data as TipRow[];

  if (tips.length === 0) return { items: [], nextCursor: null };

  const ids = tips.map((tip) => tip.id);
  const categoryIds = [...new Set(tips.map((tip) => tip.category_id))];
  const authorIds = [...new Set(tips.map((tip) => tip.author_id))];

  const [categoryResult, authorResult, countResult] = await Promise.all([
    client.from("categories").select("id, name").in("id", categoryIds),
    client.from("profiles").select("id, display_name").in("id", authorIds),
    client.from("tip_like_counts").select("tip_id, likes").in("tip_id", ids),
  ]);

  if (categoryResult.error) throw categoryResult.error;
  if (authorResult.error) throw authorResult.error;
  if (countResult.error) throw countResult.error;

  const categoryNames = new Map(
    (categoryResult.data ?? []).map((category) => [category.id, category.name]),
  );
  const authorNames = new Map(
    (authorResult.data ?? []).map((profile) => [profile.id, profile.display_name]),
  );
  const likeCounts = new Map(
    (countResult.data ?? []).map((count) => [count.tip_id, count.likes ?? 0]),
  );

  const items = tips.map((tip) => ({
    id: tip.id,
    kind: tipKindOf(tip.kind),
    title: tip.title,
    excerpt: excerpt(tip.body),
    categoryId: tip.category_id,
    categoryName: categoryNames.get(tip.category_id) ?? tip.category_id,
    authorName: authorNames.get(tip.author_id) ?? "Member",
    createdAt: tip.created_at,
    likeCount: likeCounts.get(tip.id) ?? 0,
  }));

  const last = tips[tips.length - 1];

  return {
    items,
    nextCursor: tips.length === FEED_PAGE_SIZE ? { createdAt: last.created_at, id: last.id } : null,
  };
}
