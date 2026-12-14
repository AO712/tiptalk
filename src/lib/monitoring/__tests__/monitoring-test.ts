import type { ErrorEvent } from "@sentry/react-native";

import { captureTestError, initMonitoring, monitoringEnabled } from "../index";
import { scrubEvent } from "../scrub";
import * as Sentry from "@sentry/react-native";

jest.mock("@sentry/react-native", () => ({
  init: jest.fn(),
  captureException: jest.fn(),
}));

const mockInit = Sentry.init as jest.Mock;
const mockCapture = Sentry.captureException as jest.Mock;

beforeEach(() => {
  jest.clearAllMocks();
  delete process.env.EXPO_PUBLIC_SENTRY_DSN;
});

describe("initMonitoring", () => {
  test("does nothing without a DSN so development still runs", () => {
    expect(initMonitoring()).toBe(false);
    expect(mockInit).not.toHaveBeenCalled();
    expect(monitoringEnabled()).toBe(false);
  });

  test("initializes Sentry with the DSN and never sends default PII", () => {
    expect(initMonitoring("https://key@o123.ingest.sentry.io/456")).toBe(true);

    expect(mockInit).toHaveBeenCalledTimes(1);
    const options = mockInit.mock.calls[0][0];
    expect(options.dsn).toBe("https://key@o123.ingest.sentry.io/456");
    expect(options.sendDefaultPii).toBe(false);
    expect(typeof options.beforeSend).toBe("function");
  });

  test("reads the DSN from the public environment when none is passed", () => {
    process.env.EXPO_PUBLIC_SENTRY_DSN = "https://key@o123.ingest.sentry.io/789";

    expect(initMonitoring()).toBe(true);
    expect(mockInit.mock.calls[0][0].dsn).toBe("https://key@o123.ingest.sentry.io/789");
  });
});

describe("captureTestError", () => {
  test("is a no-op without a DSN", () => {
    expect(captureTestError()).toBe(false);
    expect(mockCapture).not.toHaveBeenCalled();
  });

  test("sends one readable error when monitoring is configured", () => {
    process.env.EXPO_PUBLIC_SENTRY_DSN = "https://key@o123.ingest.sentry.io/789";

    expect(captureTestError()).toBe(true);
    expect(mockCapture).toHaveBeenCalledTimes(1);
    expect(mockCapture.mock.calls[0][0]).toBeInstanceOf(Error);
    expect((mockCapture.mock.calls[0][0] as Error).message).toMatch(/monitoring/i);
  });
});

describe("scrubEvent", () => {
  const event = {
    user: {
      id: "u-1",
      email: "maya@example.com",
      username: "maya",
      ip_address: "203.0.113.9",
    },
    request: {
      data: { password: "hunter2" },
      cookies: { session: "secret" },
      headers: { authorization: "Bearer secret" },
      query_string: "token=abc",
    },
    message: "Sign-in failed for maya@example.com",
    extra: { email: "maya@example.com", displayName: "Maya Chen", safe: "kept" },
    tags: { token: "abc", route: "/sign-in" },
    breadcrumbs: [
      {
        message: "maya@example.com pressed Save",
        data: { password: "hunter2", route: "/feed" },
      },
    ],
    exception: {
      values: [{ type: "Error", value: "No member maya@example.com" }],
    },
  } as unknown as ErrorEvent;

  const scrubbed = scrubEvent(event);

  test("keeps the member id and drops every other user field", () => {
    expect(scrubbed.user).toEqual({ id: "u-1" });
  });

  test("drops request bodies, cookies, headers, and query strings wholesale", () => {
    expect(scrubbed.request?.data).toBeUndefined();
    expect(scrubbed.request?.cookies).toBeUndefined();
    expect(scrubbed.request?.headers).toBeUndefined();
    expect(scrubbed.request?.query_string).toBeUndefined();
  });

  test("redacts email addresses in messages and exception values", () => {
    expect(scrubbed.message).not.toContain("maya@example.com");
    expect(scrubbed.message).toContain("[redacted]");
    expect(scrubbed.exception?.values?.[0]?.value).not.toContain("maya@example.com");
  });

  test("removes sensitive extra and tag keys but keeps safe context", () => {
    expect(scrubbed.extra).toEqual({ safe: "kept" });
    expect(scrubbed.tags).toEqual({ route: "/sign-in" });
  });

  test("scrubs breadcrumb data without losing the trail", () => {
    expect(scrubbed.breadcrumbs?.[0]?.data).toEqual({ route: "/feed" });
    expect(scrubbed.breadcrumbs?.[0]?.message).not.toContain("maya@example.com");
    expect(scrubbed.breadcrumbs).toHaveLength(1);
  });
});
