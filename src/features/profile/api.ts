import type { SupabaseClient } from "@supabase/supabase-js";

import { getSupabase } from "@/lib/supabase/client";
import type { Database } from "@/types/database";

/** The signed-in Member's own profile, including the join date. */
export type Profile = {
  id: string;
  displayName: string;
  avatarUrl: string | null;
  joinedAt: string;
};

/** The summary counts shown beside the profile. */
export type ProfileStats = {
  itemCount: number;
  likesReceived: number;
};

export async function fetchProfile(
  userId: string,
  client: SupabaseClient<Database> = getSupabase(),
): Promise<Profile> {
  const { data, error } = await client
    .from("profiles")
    .select("id, display_name, avatar_url, created_at")
    .eq("id", userId)
    .single();

  if (error) throw error;

  return {
    id: data.id,
    displayName: data.display_name.trim(),
    avatarUrl: data.avatar_url,
    joinedAt: data.created_at,
  };
}

/**
 * Published items and likes received, aggregated on read through the public
 * `tip_like_counts` view. No denormalized counter to keep correct: the view is
 * already the one source for like totals, and the author's tip set is small.
 */
export async function fetchProfileStats(
  userId: string,
  client: SupabaseClient<Database> = getSupabase(),
): Promise<ProfileStats> {
  const { data, error } = await client.from("tips").select("id").eq("author_id", userId);

  if (error) throw error;

  const ids = (data ?? []).map((tip) => tip.id);

  if (ids.length === 0) return { itemCount: 0, likesReceived: 0 };

  const { data: counts, error: countError } = await client
    .from("tip_like_counts")
    .select("likes")
    .in("tip_id", ids);

  if (countError) throw countError;

  const likesReceived = (counts ?? []).reduce((sum, row) => sum + (row.likes ?? 0), 0);

  return { itemCount: ids.length, likesReceived };
}

/**
 * Rename the Member's Profile. Only `display_name` is sent — the column grant
 * rejects timestamps, and the owner-only RLS policy enforces the row.
 */
export async function updateDisplayName(
  userId: string,
  displayName: string,
  client: SupabaseClient<Database> = getSupabase(),
): Promise<void> {
  const { data, error } = await client
    .from("profiles")
    .update({ display_name: displayName.trim() })
    .eq("id", userId)
    .select("id");

  if (error) throw error;
  if (!data || data.length === 0) throw new Error("This profile no longer exists.");
}
