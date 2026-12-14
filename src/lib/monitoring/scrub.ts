import type { ErrorEvent } from "@sentry/react-native";

/**
 * Anything that looks like a credential or an identifier of a person is
 * dropped before an event leaves the device. The member id stays so issues can
 * still be grouped per account without naming anyone.
 */
const SENSITIVE_KEY =
  /pass(word)?|secret|token|auth|cookie|session|email|username|phone|ip_?address|ssn|display_?name|\bname\b/i;

const EMAIL = /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi;

function redactString(value: string): string {
  return value.replace(EMAIL, "[redacted]");
}

function scrubValue(value: unknown): unknown {
  if (typeof value === "string") return redactString(value);
  if (Array.isArray(value)) return value.map(scrubValue);
  if (value && typeof value === "object") {
    return scrubRecord(value as Record<string, unknown>);
  }

  return value;
}

function scrubRecord(record: Record<string, unknown>): Record<string, unknown> {
  const scrubbed: Record<string, unknown> = {};

  for (const [key, value] of Object.entries(record)) {
    if (SENSITIVE_KEY.test(key)) continue;
    scrubbed[key] = scrubValue(value);
  }

  return scrubbed;
}

/**
 * Sentry `beforeSend` hook. No emails, names, request bodies, cookies,
 * headers, or credential-shaped keys reach the server.
 */
export function scrubEvent(event: ErrorEvent): ErrorEvent {
  const scrubbed: ErrorEvent = { ...event };

  if (scrubbed.user) {
    scrubbed.user = scrubbed.user.id ? { id: scrubbed.user.id } : undefined;
  }

  if (scrubbed.request) {
    scrubbed.request = { ...scrubbed.request };
    delete scrubbed.request.data;
    delete scrubbed.request.cookies;
    delete scrubbed.request.headers;
    delete scrubbed.request.query_string;
  }

  if (scrubbed.message) {
    scrubbed.message = redactString(scrubbed.message);
  }

  if (scrubbed.extra) {
    scrubbed.extra = scrubRecord(scrubbed.extra);
  }

  if (scrubbed.tags) {
    scrubbed.tags = scrubRecord(scrubbed.tags) as ErrorEvent["tags"];
  }

  if (scrubbed.contexts) {
    scrubbed.contexts = scrubRecord(scrubbed.contexts) as ErrorEvent["contexts"];
  }

  if (scrubbed.breadcrumbs) {
    scrubbed.breadcrumbs = scrubbed.breadcrumbs.map((breadcrumb) => ({
      ...breadcrumb,
      message: breadcrumb.message ? redactString(breadcrumb.message) : breadcrumb.message,
      data: breadcrumb.data ? scrubRecord(breadcrumb.data) : breadcrumb.data,
    }));
  }

  if (scrubbed.exception?.values) {
    scrubbed.exception = {
      ...scrubbed.exception,
      values: scrubbed.exception.values.map((exception) => ({
        ...exception,
        value: exception.value ? redactString(exception.value) : exception.value,
      })),
    };
  }

  return scrubbed;
}
