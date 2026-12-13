import { editorSchema, toPayload, type EditorValues } from "../schema";

function base(overrides: Partial<EditorValues> = {}): EditorValues {
  return {
    kind: "tip",
    title: "Freeze ginger",
    categoryId: "cooking",
    body: "Grate it frozen for fine threads.",
    steps: [],
    ...overrides,
  };
}

function issues(values: EditorValues) {
  const result = editorSchema.safeParse(values);
  return result.success ? [] : result.error.issues;
}

function messages(values: EditorValues) {
  return issues(values).map((issue) => issue.message);
}

describe("editorSchema title boundaries", () => {
  test("accepts a three-character title", () => {
    expect(issues(base({ title: "Tip" }))).toEqual([]);
  });

  test("accepts an eighty-character title", () => {
    expect(issues(base({ title: "t".repeat(80) }))).toEqual([]);
  });

  test("rejects a title shorter than three characters", () => {
    expect(messages(base({ title: "Hi" }))).toContain("A title needs at least 3 characters.");
  });

  test("rejects a title longer than eighty characters", () => {
    expect(messages(base({ title: "t".repeat(81) }))).toContain(
      "A title can be at most 80 characters.",
    );
  });

  test("does not count leading or trailing whitespace toward the title", () => {
    expect(messages(base({ title: "  Hi  " }))).toContain("A title needs at least 3 characters.");
  });
});

describe("editorSchema Tip body boundaries", () => {
  test("accepts a ten-character Tip body", () => {
    expect(issues(base({ body: "1234567890" }))).toEqual([]);
  });

  test("accepts a five-hundred-character Tip body", () => {
    expect(issues(base({ body: "b".repeat(500) }))).toEqual([]);
  });

  test("rejects a Tip body shorter than ten characters", () => {
    expect(messages(base({ body: "short" }))).toContain("Add at least 10 characters.");
  });

  test("rejects a Tip body longer than five hundred characters", () => {
    expect(messages(base({ body: "b".repeat(501) }))).toContain(
      "A tip can be at most 500 characters.",
    );
  });

  test("the same body is valid as a Guide intro when it exceeds the Tip limit", () => {
    const body = "b".repeat(550);

    expect(messages(base({ kind: "tip", body }))).toContain("A tip can be at most 500 characters.");
    expect(issues(base({ kind: "guide", body, steps: [{ body: "First step" }] }))).toEqual([]);
  });
});

describe("editorSchema Guide boundaries", () => {
  const guide = (overrides: Partial<EditorValues> = {}) =>
    base({ kind: "guide", steps: [{ body: "First step" }], ...overrides });

  test("accepts a six-hundred-character Guide intro", () => {
    expect(issues(guide({ body: "b".repeat(600) }))).toEqual([]);
  });

  test("rejects a Guide intro longer than six hundred characters", () => {
    expect(messages(guide({ body: "b".repeat(601) }))).toContain(
      "A guide intro can be at most 600 characters.",
    );
  });

  test("accepts exactly one step", () => {
    expect(issues(guide({ steps: [{ body: "One" }] }))).toEqual([]);
  });

  test("accepts exactly twenty steps", () => {
    const steps = Array.from({ length: 20 }, (_, index) => ({ body: `Step ${index + 1}` }));
    expect(issues(guide({ steps }))).toEqual([]);
  });

  test("rejects a Guide with no steps", () => {
    expect(messages(guide({ steps: [] }))).toContain("A guide needs at least one step.");
  });

  test("rejects a Guide with more than twenty steps", () => {
    const steps = Array.from({ length: 21 }, (_, index) => ({ body: `Step ${index + 1}` }));
    expect(messages(guide({ steps }))).toContain("A guide can have at most 20 steps.");
  });

  test("rejects a step shorter than three characters at its own path", () => {
    const found = issues(guide({ steps: [{ body: "Hi" }] }));

    expect(found).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          path: ["steps", 0, "body"],
          message: "A step needs at least 3 characters.",
        }),
      ]),
    );
  });

  test("accepts a three-character step and a two-hundred-eighty-character step", () => {
    expect(issues(guide({ steps: [{ body: "One" }, { body: "s".repeat(280) }] }))).toEqual([]);
  });

  test("rejects a step longer than two hundred eighty characters", () => {
    expect(messages(guide({ steps: [{ body: "s".repeat(281) }] }))).toContain(
      "A step can be at most 280 characters.",
    );
  });

  test("does not count step whitespace toward the limits", () => {
    expect(messages(guide({ steps: [{ body: " Hi " }] }))).toContain(
      "A step needs at least 3 characters.",
    );
  });
});

describe("editorSchema Category boundary", () => {
  test("requires a Category", () => {
    expect(messages(base({ categoryId: "" }))).toContain("Choose a category.");
  });

  test("accepts any of the fixed Category ids", () => {
    expect(issues(base({ categoryId: "home-diy" }))).toEqual([]);
  });
});

describe("editorSchema ignores Steps for a Tip", () => {
  test("a Tip may carry leftover Steps from a kind switch without failing validation", () => {
    expect(issues(base({ kind: "tip", steps: [{ body: "" }, { body: "x".repeat(400) }] }))).toEqual(
      [],
    );
  });
});

describe("toPayload", () => {
  test("trims every value and keeps the Step order", () => {
    const payload = toPayload({
      kind: "guide",
      title: "  Rinse rice  ",
      categoryId: "cooking",
      body: "  Rinse until the water runs clear.  ",
      steps: [{ body: "  Cover with water.  " }, { body: "  Simmer twelve minutes.  " }],
    });

    expect(payload).toEqual({
      kind: "guide",
      title: "Rinse rice",
      categoryId: "cooking",
      body: "Rinse until the water runs clear.",
      steps: ["Cover with water.", "Simmer twelve minutes."],
    });
  });

  test("drops Steps from a Tip payload", () => {
    const payload = toPayload(base({ kind: "tip", steps: [{ body: "Not part of a tip." }] }));

    expect(payload.steps).toEqual([]);
  });
});
