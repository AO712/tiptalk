import * as Sentry from "@sentry/react-native";

import { scrubEvent } from "./scrub";

/**
 * Crash reporting is opt-in through the public DSN. Without it — every local
 * run and any build where the key is absent — the app behaves exactly as
 * before, so development never depends on a Sentry account.
 */
export function monitoringDsn(): string | undefined {
  return process.env.EXPO_PUBLIC_SENTRY_DSN;
}

export function monitoringEnabled(): boolean {
  return Boolean(monitoringDsn());
}

/**
 * Start crash reporting once, from the root layout. Returns whether the SDK
 * was initialized so callers can log a single line in development.
 */
export function initMonitoring(dsn: string | undefined = monitoringDsn()): boolean {
  if (!dsn) return false;

  Sentry.init({
    dsn,
    // Never attach IP addresses, cookies, or the signed-in user by default;
    // `scrubEvent` is the second line of defence.
    sendDefaultPii: false,
    tracesSampleRate: 0.2,
    beforeSend: scrubEvent,
  });

  return true;
}

/**
 * The verification hook behind the release checklist: a deliberate error with
 * a readable stack trace that must appear in Sentry once a DSN is configured.
 */
export function captureTestError(): boolean {
  if (!monitoringEnabled()) return false;

  Sentry.captureException(new Error("Tip Talk monitoring check"));

  return true;
}
