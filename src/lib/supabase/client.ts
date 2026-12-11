import AsyncStorage from "@react-native-async-storage/async-storage";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

import { requireSupabaseEnv } from "@/config/env";
import type { Database } from "@/types/database";

let client: SupabaseClient<Database> | undefined;

/**
 * Lazily created Supabase client.
 *
 * - Only the project's public key reaches the app; the secret/service-role key
 *   must never ship here.
 * - Sessions persist through AsyncStorage and refresh automatically.
 * - Importing this module is safe without env vars; the error arrives on first use.
 * - Table types come from `src/types/database.ts`, generated from the database.
 */
export function getSupabase(): SupabaseClient<Database> {
  if (!client) {
    const { url, anonKey } = requireSupabaseEnv();

    client = createClient<Database>(url, anonKey, {
      auth: {
        storage: AsyncStorage,
        autoRefreshToken: true,
        persistSession: true,
        detectSessionInUrl: false,
      },
    });
  }

  return client;
}
