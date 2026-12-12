import type { SupabaseClient } from "@supabase/supabase-js";

import { getSupabase } from "@/lib/supabase/client";
import type { Database } from "@/types/database";

import type { Category } from "./types";

/** Categories are fixed reference data, read in their documented order. */
export async function fetchCategories(
  client: SupabaseClient<Database> = getSupabase(),
): Promise<Category[]> {
  const { data, error } = await client
    .from("categories")
    .select("id, name, position")
    .order("position", { ascending: true });

  if (error) throw error;

  return data;
}
