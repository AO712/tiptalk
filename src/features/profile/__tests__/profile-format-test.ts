import { initials, joinLabel } from "../format";

describe("profile formatting", () => {
  test("initials take the first letter of the first two words", () => {
    expect(initials("Maya Chen")).toBe("MC");
    expect(initials("maya chen obi")).toBe("MC");
    expect(initials("Maya")).toBe("M");
    expect(initials("  Maya   Chen  ")).toBe("MC");
  });

  test("a nameless profile falls back to a question mark", () => {
    expect(initials("")).toBe("?");
    expect(initials("   ")).toBe("?");
  });

  test("the join label names the month and year", () => {
    expect(joinLabel("2026-12-13T09:00:00.000Z")).toBe("Joined December 2026");
    expect(joinLabel("2026-01-02T09:00:00.000Z")).toBe("Joined January 2026");
  });
});
