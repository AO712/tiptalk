import { getSupabase } from "@/lib/supabase/client";
import { authRedirectUrl } from "./auth-redirect";
import type { Member } from "./types";

/** Load the signed-in person's Profile, or null when it is missing. */
export async function fetchMember(id: string): Promise<Member | null> {
  const { data, error } = await getSupabase()
    .from("profiles")
    .select("id, display_name, avatar_url")
    .eq("id", id)
    .maybeSingle();

  if (error) throw error;
  if (!data) return null;

  return {
    id: data.id,
    displayName: data.display_name.trim(),
    avatarUrl: data.avatar_url,
  };
}

/**
 * Create or repair the Profile row after sign-up and onboarding.
 *
 * Select-then-write rather than upsert: the column grant allows inserting only
 * `id` and `display_name`, while an upsert would also try to update `id`.
 */
export async function saveDisplayName(id: string, displayName: string): Promise<void> {
  const supabase = getSupabase();
  const name = displayName.trim();

  const { data: existing, error: readError } = await supabase
    .from("profiles")
    .select("id")
    .eq("id", id)
    .maybeSingle();

  if (readError) throw readError;

  if (existing) {
    const { error } = await supabase.from("profiles").update({ display_name: name }).eq("id", id);
    if (error) throw error;
    return;
  }

  const { error } = await supabase.from("profiles").insert({ id, display_name: name });

  if (error?.code === "23505") {
    // Another request created the row between the read and the insert.
    const { error: retry } = await supabase
      .from("profiles")
      .update({ display_name: name })
      .eq("id", id);
    if (retry) throw retry;
    return;
  }

  if (error) throw error;
}

export async function requestPasswordReset(email: string): Promise<void> {
  const { error } = await getSupabase().auth.resetPasswordForEmail(email.trim(), {
    redirectTo: authRedirectUrl("reset-password"),
  });

  if (error) throw error;
}

export async function updatePassword(password: string): Promise<void> {
  const { error } = await getSupabase().auth.updateUser({ password });
  if (error) throw error;
}
