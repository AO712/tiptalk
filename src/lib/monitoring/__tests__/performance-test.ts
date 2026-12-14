import { act, renderHook } from "@testing-library/react-native";

import { elapsedMs, formatMeasure, measureAsync, useReadinessMeasure } from "../performance";

describe("performance measures", () => {
  test("reports the elapsed milliseconds between two marks", () => {
    expect(elapsedMs(100, 250)).toBe(150);
  });

  test("never returns a negative duration when the clock jumps", () => {
    expect(elapsedMs(250, 100)).toBe(0);
  });

  test("formats a measure for the Metro log", () => {
    expect(formatMeasure("cold-start-to-feed", 812.4)).toBe("[perf] cold-start-to-feed 812ms");
  });
});

describe("useReadinessMeasure", () => {
  test("reports exactly once when the screen becomes ready", async () => {
    const log = jest.spyOn(console, "log").mockImplementation(() => {});

    try {
      const { rerender } = await renderHook<unknown, { ready: boolean }>(
        ({ ready }) => useReadinessMeasure("feed", ready),
        { initialProps: { ready: false } },
      );

      expect(log).not.toHaveBeenCalled();

      await act(async () => {
        rerender({ ready: true });
      });

      expect(log).toHaveBeenCalledTimes(1);
      expect(log.mock.calls[0][0]).toMatch(/^\[perf\] feed \d+ms$/);
    } finally {
      log.mockRestore();
    }
  });
});

describe("measureAsync", () => {
  test("returns the action's value and reports its duration", async () => {
    const log = jest.spyOn(console, "log").mockImplementation(() => {});

    try {
      const value = await measureAsync("publish", async () => "done");

      expect(value).toBe("done");
      expect(log).toHaveBeenCalledTimes(1);
      expect(log.mock.calls[0][0]).toMatch(/^\[perf\] publish \d+ms$/);
    } finally {
      log.mockRestore();
    }
  });
});
