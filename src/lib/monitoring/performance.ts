import { useEffect, useRef } from "react";

/**
 * Lightweight, dev-only timing for the performance checks in
 * `docs/release.md`. It logs to Metro so numbers can be read from a real
 * device without a native profiler; nothing is sent anywhere.
 */

/** Process start, used as the cold-start baseline. */
export const appStartedAt = nowMs();

export function nowMs(): number {
  return typeof performance !== "undefined" && typeof performance.now === "function"
    ? performance.now()
    : Date.now();
}

export function elapsedMs(start: number, end: number): number {
  return Math.max(0, end - start);
}

export function formatMeasure(name: string, durationMs: number): string {
  return `[perf] ${name} ${durationMs.toFixed(0)}ms`;
}

export function reportMeasure(name: string, durationMs: number): void {
  if (__DEV__) {
    console.log(formatMeasure(name, durationMs));
  }
}

/**
 * Report once, when a screen has the data it needs to be usable. The default
 * start is "now" (screen mount); pass `appStartedAt` for cold-start timing.
 */
export function useReadinessMeasure(name: string, ready: boolean, startAt: number = nowMs()): void {
  const start = useRef(startAt);
  const reported = useRef(false);

  useEffect(() => {
    if (!ready || reported.current) return;

    reported.current = true;
    reportMeasure(name, elapsedMs(start.current, nowMs()));
  }, [name, ready]);
}

/** Time an async action (a publish, a save) and report it when it settles. */
export async function measureAsync<T>(name: string, run: () => Promise<T>): Promise<T> {
  const start = nowMs();

  try {
    return await run();
  } finally {
    reportMeasure(name, elapsedMs(start, nowMs()));
  }
}
