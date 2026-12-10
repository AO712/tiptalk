/**
 * Typed access to public environment variables.
 *
 * Expo inlines `process.env.EXPO_PUBLIC_*` at build time, so every value must be
 * read with a literal key — no dynamic lookup. Values are optional here on
 * purpose: importing the app must never fail because `.env.local` is missing.
 */

function present(value: string | undefined): string | undefined {
  const trimmed = value?.trim();
  return trimmed && trimmed.length > 0 ? trimmed : undefined;
}

export const env = {
  supabaseUrl: present(process.env.EXPO_PUBLIC_SUPABASE_URL),
  supabaseAnonKey: present(process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY),
} as const;

/** Read the Supabase config, failing loudly only when a caller actually needs it. */
export function requireSupabaseEnv(): { url: string; anonKey: string } {
  if (!env.supabaseUrl || !env.supabaseAnonKey) {
    throw new Error(
      "Supabase is not configured. Copy .env.example to .env.local and set " +
        "EXPO_PUBLIC_SUPABASE_URL and EXPO_PUBLIC_SUPABASE_ANON_KEY, then restart the dev server.",
    );
  }

  return { url: env.supabaseUrl, anonKey: env.supabaseAnonKey };
}
