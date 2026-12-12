import type { SupabaseClient } from "@supabase/supabase-js";

import type { Database } from "@/types/database";

import { fetchTipDetail } from "../api";

type Builder = {
  select: jest.Mock;
  order: jest.Mock;
  eq: jest.Mock;
  in: jest.Mock;
  maybeSingle: jest.Mock;
  then: jest.Mock;
};

function makeBuilder(data: unknown): Builder {
  const result = { data, error: null };
  const builder = {} as Builder;

  Object.assign(builder, {
    select: jest.fn(() => builder),
    order: jest.fn(() => builder),
    eq: jest.fn(() => builder),
    in: jest.fn(() => builder),
    maybeSingle: jest.fn(() =>
      Promise.resolve({
        data: Array.isArray(data) ? (data[0] ?? null) : data,
        error: null,
      }),
    ),
    then: jest.fn((resolve: (value: { data: unknown; error: null }) => unknown) =>
      Promise.resolve(result).then(resolve),
    ),
  });

  return builder;
}

function makeClient(tables: Record<string, unknown>) {
  const builders = Object.fromEntries(
    Object.entries(tables).map(([table, data]) => [table, makeBuilder(data)]),
  ) as Record<string, ReturnType<typeof makeBuilder>>;
  const from = jest.fn((table: string) => builders[table]);
  const client = { from } as unknown as SupabaseClient<Database>;
  return { client, from, builders };
}

const tipRow = {
  id: "f-1",
  kind: "tip",
  title: "Freeze ginger before grating",
  body: "Frozen ginger grates into fine threads.",
  category_id: "cooking",
  author_id: "u-1",
  created_at: "2026-12-12T09:00:00.000Z",
  updated_at: "2026-12-12T09:00:00.000Z",
};

const guideRow = {
  ...tipRow,
  id: "f-2",
  kind: "guide",
  title: "Make rice that never sticks",
  body: "Rinse, measure, and leave it alone.",
};

const categories = [{ id: "cooking", name: "Cooking", position: 3 }];
const profiles = [{ id: "u-1", display_name: "Maya Chen" }];
const counts = [{ tip_id: "f-1", likes: 4 }];

describe("fetchTipDetail", () => {
  test("renders a Tip's body with author, category, time, and like count", async () => {
    const { client } = makeClient({
      tips: tipRow,
      categories,
      profiles,
      tip_like_counts: counts,
      guide_steps: [],
    });

    const detail = await fetchTipDetail("f-1", client);

    expect(detail).toMatchObject({
      id: "f-1",
      kind: "tip",
      title: "Freeze ginger before grating",
      body: "Frozen ginger grates into fine threads.",
      categoryName: "Cooking",
      authorName: "Maya Chen",
      likeCount: 4,
      steps: [],
    });
  });

  test("returns every Guide step in position order", async () => {
    const { client, builders } = makeClient({
      tips: guideRow,
      categories,
      profiles,
      tip_like_counts: [{ tip_id: "f-2", likes: 1 }],
      guide_steps: [
        // Deliberately unordered: the API, not PostgREST's sort, decides.
        { id: "s-3", position: 3, body: "Leave it covered." },
        { id: "s-1", position: 1, body: "Rinse the rice." },
        { id: "s-2", position: 2, body: "Measure the water." },
      ],
    });

    const detail = await fetchTipDetail("f-2", client);

    expect(builders.guide_steps.order).toHaveBeenCalledWith("position", { ascending: true });
    expect(detail?.steps.map((step) => step.position)).toEqual([1, 2, 3]);
    expect(detail?.steps.map((step) => step.body)).toEqual([
      "Rinse the rice.",
      "Measure the water.",
      "Leave it covered.",
    ]);
  });

  test("does not query steps for a Tip", async () => {
    const { client, from } = makeClient({
      tips: tipRow,
      categories,
      profiles,
      tip_like_counts: counts,
      guide_steps: [],
    });

    await fetchTipDetail("f-1", client);

    expect(from).not.toHaveBeenCalledWith("guide_steps");
  });

  test("returns null when the tip no longer exists", async () => {
    const { client, from } = makeClient({
      tips: null,
      categories: [],
      profiles: [],
      tip_like_counts: [],
      guide_steps: [],
    });

    const detail = await fetchTipDetail("gone", client);

    expect(detail).toBeNull();
    expect(from).toHaveBeenCalledTimes(1);
  });
});
