import type { SupabaseClient } from "@supabase/supabase-js";

import { getSupabase } from "@/lib/supabase/client";
import type { Database } from "@/types/database";

import { excerpt } from "./format";
import { tipKindOf, type TipDetail, type TipStep } from "./types";

/** A full Tip or Guide for the detail screen, or `null` if it is gone. */
export async function fetchTipDetail(
  id: string,
  client: SupabaseClient<Database> = getSupabase(),
): Promise<TipDetail | null> {
  const { data: tip, error } = await client
    .from("tips")
    .select("id, kind, title, body, category_id, author_id, created_at")
    .eq("id", id)
    .maybeSingle();

  if (error) throw error;
  if (!tip) return null;

  const [categoryResult, authorResult, countResult] = await Promise.all([
    client.from("categories").select("name").eq("id", tip.category_id).maybeSingle(),
    client.from("profiles").select("display_name").eq("id", tip.author_id).maybeSingle(),
    client.from("tip_like_counts").select("likes").eq("tip_id", tip.id).maybeSingle(),
  ]);

  if (categoryResult.error) throw categoryResult.error;
  if (authorResult.error) throw authorResult.error;
  if (countResult.error) throw countResult.error;

  let steps: TipStep[] = [];

  if (tip.kind === "guide") {
    const { data, error: stepsError } = await client
      .from("guide_steps")
      .select("id, position, body")
      .eq("tip_id", tip.id)
      .order("position", { ascending: true });

    if (stepsError) throw stepsError;

    // PostgREST sorts, but the reader's promise is "in position order"; keep it
    // true even if a future query loses the order clause.
    steps = [...(data ?? [])].sort((a, b) => a.position - b.position);
  }

  return {
    id: tip.id,
    kind: tipKindOf(tip.kind),
    title: tip.title,
    excerpt: excerpt(tip.body),
    body: tip.body,
    categoryId: tip.category_id,
    categoryName: categoryResult.data?.name ?? tip.category_id,
    authorId: tip.author_id,
    authorName: authorResult.data?.display_name ?? "Member",
    createdAt: tip.created_at,
    likeCount: countResult.data?.likes ?? 0,
    steps,
  };
}
