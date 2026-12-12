import * as Linking from "expo-linking";

import { getSupabase } from "@/lib/supabase/client";

export type AuthRedirect = {
  code?: string;
  accessToken?: string;
  refreshToken?: string;
  type?: string;
  error?: string;
  errorDescription?: string;
};

function readParams(url: string): Map<string, string> {
  const hashIndex = url.indexOf("#");
  const queryIndex = url.indexOf("?");
  const queryEnd = hashIndex >= 0 ? hashIndex : url.length;
  const query = queryIndex >= 0 ? url.slice(queryIndex + 1, queryEnd) : "";
  const fragment = hashIndex >= 0 ? url.slice(hashIndex + 1) : "";
  const params = new Map<string, string>();

  for (const section of [query, fragment]) {
    for (const pair of section.split("&")) {
      if (!pair) continue;
      const [rawKey, rawValue = ""] = pair.split("=");
      params.set(decodeURIComponent(rawKey), decodeURIComponent(rawValue));
    }
  }

  return params;
}

/** Extract the auth payload Supabase sends back on a `tiptalk://` deep link. */
export function parseAuthRedirect(url: string): AuthRedirect {
  const params = readParams(url);
  const redirect: AuthRedirect = {};

  const code = params.get("code");
  const accessToken = params.get("access_token");
  const refreshToken = params.get("refresh_token");
  const type = params.get("type");
  const error = params.get("error");
  const errorDescription = params.get("error_description");

  if (code) redirect.code = code;
  if (accessToken) redirect.accessToken = accessToken;
  if (refreshToken) redirect.refreshToken = refreshToken;
  if (type) redirect.type = type;
  if (error) redirect.error = error;
  if (errorDescription) redirect.errorDescription = errorDescription;

  return redirect;
}

/** Finish a confirmation or recovery redirect and open the session. */
export async function completeAuthRedirect(url: string): Promise<void> {
  const redirect = parseAuthRedirect(url);

  if (redirect.error) {
    throw new Error(redirect.errorDescription || redirect.error);
  }

  const supabase = getSupabase();

  if (redirect.code) {
    const { error } = await supabase.auth.exchangeCodeForSession(redirect.code);
    if (error) throw error;
    return;
  }

  if (redirect.accessToken && redirect.refreshToken) {
    const { error } = await supabase.auth.setSession({
      access_token: redirect.accessToken,
      refresh_token: redirect.refreshToken,
    });
    if (error) throw error;
  }
}

/** The deep link Supabase should send people back to. */
export function authRedirectUrl(path: string): string {
  return Linking.createURL(path);
}
