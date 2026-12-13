import type { SupabaseClient } from "@supabase/supabase-js";

import { getSupabase } from "@/lib/supabase/client";
import type { Database } from "@/types/database";
import { excerpt } from "@/features/tips/format";
import { tipKindOf, type TipSummary } from "@/features/tips/types";

/** The ids of every Tip/Guide the Member has saved, for the button state. */
export async function fetchMyBookmarkedTipIds(
  userId: string,
  client: SupabaseClient<Database> = getSupabase(),
): Promise<string[]> {
  const { data, error } = await client.from("bookmarks").select("tip_id").eq("member_id", userId);

  if (error) throw error;

  return (data ?? []).map((row) => row.tip_id);
}

/** Save an item. The `(tip_id, member_id)` primary key rejects duplicates. */
export async function bookmarkTip(
  tipId: string,
  userId: string,
  client: SupabaseClient<Database> = getSupabase(),
): Promise<void> {
  const { error } = await client.from("bookmarks").insert({ tip_id: tipId, member_id: userId });

  if (error) throw error;
}

/** Remove a bookmark. */
export async function unbookmarkTip(
  tipId: string,
  userId: string,
  client: SupabaseClient<Database> = getSupabase(),
): Promise<void> {
  const { error } = await client
    .from("bookmarks")
    .delete()
    .eq("tip_id", tipId)
    .eq("member_id", userId);

  if (error) throw error;
}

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
 * The Member's saved Tips and Guides, newest saved first, as full card summaries.
 * Order comes from the `bookmarks.created_at` ordering; the tips are then
 * fetched and joined back in that same order.
 */
export async function fetchSavedTips(
  userId: string,
  client: SupabaseClient<Database> = getSupabase(),
): Promise<TipSummary[]> {
  const { data: bookmarks, error: bookmarksError } = await client
    .from("bookmarks")
    .select("tip_id, created_at")
    .eq("member_id", userId)
    .order("created_at", { ascending: false });

  if (bookmarksError) throw bookmarksError;
  if (!bookmarks || bookmarks.length === 0) return [];

  const tipIds = bookmarks.map((bookmark) => bookmark.tip_id);

  const { data: tips, error: tipsError } = await client
    .from("tips")
    .select("id, kind, title, body, category_id, author_id, created_at")
    .in("id", tipIds);

  if (tipsError) throw tipsError;

  const rows = tips as unknown as TipRow[];
  const byId = new Map(rows.map((tip) => [tip.id, tip]));

  const categoryIds = [...new Set(rows.map((tip) => tip.category_id))];
  const authorIds = [...new Set(rows.map((tip) => tip.author_id))];

  const [categoryResult, authorResult, countResult] = await Promise.all([
    client.from("categories").select("id, name").in("id", categoryIds),
    client.from("profiles").select("id, display_name").in("id", authorIds),
    client.from("tip_like_counts").select("tip_id, likes").in("tip_id", tipIds),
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

  return bookmarks.flatMap((bookmark) => {
    const tip = byId.get(bookmark.tip_id);
    if (!tip) return [];

    return [
      {
        id: tip.id,
        kind: tipKindOf(tip.kind),
        title: tip.title,
        excerpt: excerpt(tip.body),
        categoryId: tip.category_id,
        categoryName: categoryNames.get(tip.category_id) ?? tip.category_id,
        authorName: authorNames.get(tip.author_id) ?? "Member",
        createdAt: tip.created_at,
        likeCount: likeCounts.get(tip.id) ?? 0,
      },
    ];
  });
}
