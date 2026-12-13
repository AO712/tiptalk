import type { SupabaseClient } from "@supabase/supabase-js";

import { tipKindOf, type TipKind } from "@/features/tips/types";
import { getSupabase } from "@/lib/supabase/client";
import type { Database } from "@/types/database";

import type { EditorPayload } from "./schema";

/** One row in the Member's own content list. */
export type MyTip = {
  id: string;
  kind: TipKind;
  title: string;
  categoryName: string;
  createdAt: string;
};

/**
 * Publish a Tip or Guide. A Guide's Steps are inserted after its parent row;
 * if that half fails, the orphaned parent is removed so a Guide is never left
 * with no Steps by a partial write.
 */
export async function createTip(
  input: EditorPayload,
  authorId: string,
  client: SupabaseClient<Database> = getSupabase(),
): Promise<string> {
  const { data, error } = await client
    .from("tips")
    .insert({
      author_id: authorId,
      category_id: input.categoryId,
      kind: input.kind,
      title: input.title,
      body: input.body,
    })
    .select("id")
    .single();

  if (error) throw error;

  if (input.kind === "guide" && input.steps.length > 0) {
    const { error: stepsError } = await client.from("guide_steps").insert(
      input.steps.map((body, index) => ({
        tip_id: data.id,
        position: index + 1,
        body,
      })),
    );

    if (stepsError) {
      // Best effort: the author sees the save error and can retry.
      await client.from("tips").delete().eq("id", data.id);
      throw stepsError;
    }
  }

  return data.id;
}

/**
 * Edit a Tip or Guide. A Guide's Steps are replaced in editor order, so the
 * new positions are always `1..n` and the immediate unique constraint holds.
 */
export async function updateTip(
  id: string,
  input: EditorPayload,
  client: SupabaseClient<Database> = getSupabase(),
): Promise<void> {
  const { data, error } = await client
    .from("tips")
    .update({
      category_id: input.categoryId,
      title: input.title,
      body: input.body,
    })
    .eq("id", id)
    .select("id");

  if (error) throw error;
  if (!data || data.length === 0) throw new Error("This tip no longer exists.");

  if (input.kind !== "guide") return;

  const { error: deleteError } = await client.from("guide_steps").delete().eq("tip_id", id);

  if (deleteError) throw deleteError;

  if (input.steps.length === 0) return;

  const { error: insertError } = await client.from("guide_steps").insert(
    input.steps.map((body, index) => ({
      tip_id: id,
      position: index + 1,
      body,
    })),
  );

  if (insertError) throw insertError;
}

/** Delete a Tip/Guide; Steps, likes, and bookmarks cascade in the database. */
export async function deleteTip(
  id: string,
  client: SupabaseClient<Database> = getSupabase(),
): Promise<void> {
  const { error } = await client.from("tips").delete().eq("id", id);

  if (error) throw error;
}

/** The Member's own content, newest first, with Category names for the list. */
export async function fetchMyTips(
  authorId: string,
  client: SupabaseClient<Database> = getSupabase(),
): Promise<MyTip[]> {
  const { data, error } = await client
    .from("tips")
    .select("id, kind, title, category_id, created_at")
    .eq("author_id", authorId)
    .order("created_at", { ascending: false });

  if (error) throw error;
  if (!data || data.length === 0) return [];

  const categoryIds = [...new Set(data.map((tip) => tip.category_id))];
  const { data: categories, error: categoryError } = await client
    .from("categories")
    .select("id, name")
    .in("id", categoryIds);

  if (categoryError) throw categoryError;

  const names = new Map((categories ?? []).map((category) => [category.id, category.name]));

  return data.map((tip) => ({
    id: tip.id,
    kind: tipKindOf(tip.kind),
    title: tip.title,
    categoryName: names.get(tip.category_id) ?? tip.category_id,
    createdAt: tip.created_at,
  }));
}
