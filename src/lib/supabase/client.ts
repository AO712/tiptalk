import AsyncStorage from "@react-native-async-storage/async-storage";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

import { requireSupabaseEnv } from "@/config/env";

let client: SupabaseClient | undefined;

/**
 * Lazily created Supabase client.
 *
 * - Only the anon key reaches the app; the service-role key must never ship here.
 * - Sessions persist through AsyncStorage and refresh automatically.
 * - Importing this module is safe without env vars; the error arrives on first use.
 */
export function getSupabase(): SupabaseClient {
  if (!client) {
    const { url, anonKey } = requireSupabaseEnv();

    client = createClient(url, anonKey, {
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
