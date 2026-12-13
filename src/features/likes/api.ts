import type { SupabaseClient } from "@supabase/supabase-js";

import { getSupabase } from "@/lib/supabase/client";
import type { Database } from "@/types/database";

/** The ids of every Tip/Guide the Member has liked, for the button state. */
export async function fetchMyLikedTipIds(
  userId: string,
  client: SupabaseClient<Database> = getSupabase(),
): Promise<string[]> {
  const { data, error } = await client.from("tip_likes").select("tip_id").eq("member_id", userId);

  if (error) throw error;

  return (data ?? []).map((row) => row.tip_id);
}

/** Add a like. The schema's `(tip_id, member_id)` primary key rejects duplicates. */
export async function likeTip(
  tipId: string,
  userId: string,
  client: SupabaseClient<Database> = getSupabase(),
): Promise<void> {
  const { error } = await client.from("tip_likes").insert({ tip_id: tipId, member_id: userId });

  if (error) throw error;
}

/** Remove a like. */
export async function unlikeTip(
  tipId: string,
  userId: string,
  client: SupabaseClient<Database> = getSupabase(),
): Promise<void> {
  const { error } = await client
    .from("tip_likes")
    .delete()
    .eq("tip_id", tipId)
    .eq("member_id", userId);

  if (error) throw error;
}
