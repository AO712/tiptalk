import * as Linking from "expo-linking";

import { getSupabase } from "@/lib/supabase/client";

export type AuthRedirect = {
  code?: string;
  error?: string;
  errorDescription?: string;
};

/** Decode one link component without letting malformed input throw. */
function decode(value: string): string {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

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
      const separator = pair.indexOf("=");
      const rawKey = separator >= 0 ? pair.slice(0, separator) : pair;
      const rawValue = separator >= 0 ? pair.slice(separator + 1) : "";
      params.set(decode(rawKey), decode(rawValue));
    }
  }

  return params;
}

/**
 * Extract the auth payload Supabase sends back on a `tiptalk://` deep link.
 *
 * Only a PKCE code is honoured. Raw tokens in a link are ignored: they are not
 * bound to this device, so acting on them would let any link sign the app into
 * somebody else's account.
 */
export function parseAuthRedirect(url: string): AuthRedirect {
  const params = readParams(url);
  const redirect: AuthRedirect = {};

  const code = params.get("code");
  const error = params.get("error");
  const errorDescription = params.get("error_description");

  if (code) redirect.code = code;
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

  if (!redirect.code) {
    throw new Error("Email link is invalid or has expired.");
  }

  const { error } = await getSupabase().auth.exchangeCodeForSession(redirect.code);
  if (error) throw error;
}

/** The deep link Supabase should send people back to. */
export function authRedirectUrl(path: string): string {
  return Linking.createURL(path);
}
