import type { SupabaseClient } from "@supabase/supabase-js";

import type { Database } from "@/types/database";

import { FEED_PAGE_SIZE, fetchFeedPage } from "../api";

type Row = Record<string, unknown>;

type Builder = {
  select: jest.Mock;
  order: jest.Mock;
  limit: jest.Mock;
  eq: jest.Mock;
  in: jest.Mock;
  or: jest.Mock;
  maybeSingle: jest.Mock;
  then: jest.Mock;
};

function makeBuilder(data: unknown): Builder {
  const result = { data, error: null };
  const builder = {} as Builder;

  Object.assign(builder, {
    select: jest.fn(() => builder),
    order: jest.fn(() => builder),
    limit: jest.fn(() => builder),
    eq: jest.fn(() => builder),
    in: jest.fn(() => builder),
    or: jest.fn(() => builder),
    maybeSingle: jest.fn(() => Promise.resolve(result)),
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

function tipRow(overrides: Row = {}): Row {
  return {
    id: "f-1",
    kind: "tip",
    title: "Freeze ginger before grating",
    body: "Frozen ginger grates into fine threads instead of stringy pulp.",
    category_id: "cooking",
    author_id: "u-1",
    created_at: "2026-12-12T09:00:00.000Z",
    updated_at: "2026-12-12T09:00:00.000Z",
    ...overrides,
  };
}

const categories = [
  { id: "cooking", name: "Cooking", position: 3 },
  { id: "technology", name: "Technology", position: 1 },
];
const profiles = [
  { id: "u-1", display_name: "Maya Chen" },
  { id: "u-2", display_name: "Noah Idris" },
];
const counts = [
  { tip_id: "f-1", likes: 4 },
  { tip_id: "f-2", likes: 2 },
];

function feedTables(rows: Row[]) {
  return { tips: rows, categories, profiles, tip_like_counts: counts };
}

describe("fetchFeedPage", () => {
  test("loads the newest twenty published tips and guides with an id tiebreaker", async () => {
    const rows = Array.from({ length: FEED_PAGE_SIZE }, (_, index) =>
      tipRow({
        id: `f-${index + 1}`,
        created_at: `2026-12-12T09:${String(index).padStart(2, "0")}:00.000Z`,
      }),
    );
    const { client, builders } = makeClient(feedTables(rows));

    await fetchFeedPage({ cursor: null, categoryId: null }, client);

    expect(builders.tips.select).toHaveBeenCalled();
    expect(builders.tips.order).toHaveBeenNthCalledWith(1, "created_at", { ascending: false });
    expect(builders.tips.order).toHaveBeenNthCalledWith(2, "id", { ascending: false });
    expect(builders.tips.limit).toHaveBeenCalledWith(FEED_PAGE_SIZE);
    expect(builders.tips.eq).not.toHaveBeenCalled();
    expect(builders.tips.or).not.toHaveBeenCalled();
  });

  test("starts the next page after the last cursor instead of an offset", async () => {
    const rows = Array.from({ length: FEED_PAGE_SIZE }, (_, index) =>
      tipRow({ id: `f-${index + 1}` }),
    );
    const { client, builders } = makeClient(feedTables(rows));

    const page = await fetchFeedPage(
      {
        cursor: { createdAt: "2026-12-12T09:00:00.000Z", id: "f-4" },
        categoryId: null,
      },
      client,
    );

    expect(builders.tips.or).toHaveBeenCalledWith(
      "created_at.lt.2026-12-12T09:00:00.000Z,and(created_at.eq.2026-12-12T09:00:00.000Z,id.lt.f-4)",
    );
    expect(builders.tips.limit).toHaveBeenCalledWith(FEED_PAGE_SIZE);
    expect(page.nextCursor).toEqual({ createdAt: "2026-12-12T09:00:00.000Z", id: "f-20" });
  });

  test("carries the timestamp shape PostgREST actually returns into the cursor", async () => {
    const rows = Array.from({ length: FEED_PAGE_SIZE }, (_, index) =>
      tipRow({ id: `f-${index + 1}` }),
    );
    const { client, builders } = makeClient(feedTables(rows));

    await fetchFeedPage(
      {
        // PostgREST returns an offset and microseconds, not a `Z` ISO string.
        cursor: { createdAt: "2026-12-11T14:05:25.330506+00:00", id: "f-4" },
        categoryId: null,
      },
      client,
    );

    expect(builders.tips.or).toHaveBeenCalledWith(
      "created_at.lt.2026-12-11T14:05:25.330506+00:00," +
        "and(created_at.eq.2026-12-11T14:05:25.330506+00:00,id.lt.f-4)",
    );
  });

  test("filters by the selected category", async () => {
    const { client, builders } = makeClient(
      feedTables([tipRow({ id: "f-1", category_id: "cooking" })]),
    );

    await fetchFeedPage({ cursor: null, categoryId: "cooking" }, client);

    expect(builders.tips.eq).toHaveBeenCalledWith("category_id", "cooking");
  });

  test("maps cards with author, category, relative time data, and counts from the view", async () => {
    const { client, builders } = makeClient(feedTables([tipRow({ id: "f-1" })]));

    const page = await fetchFeedPage({ cursor: null, categoryId: null }, client);

    expect(builders.tip_like_counts.select).toHaveBeenCalled();
    expect(builders.tip_like_counts.in).toHaveBeenCalledWith("tip_id", ["f-1"]);
    expect(page.items).toEqual([
      {
        id: "f-1",
        kind: "tip",
        title: "Freeze ginger before grating",
        excerpt: "Frozen ginger grates into fine threads instead of stringy pulp.",
        categoryId: "cooking",
        categoryName: "Cooking",
        authorName: "Maya Chen",
        createdAt: "2026-12-12T09:00:00.000Z",
        likeCount: 4,
      },
    ]);
  });

  test("defaults a missing count to zero", async () => {
    const { client } = makeClient({
      ...feedTables([tipRow({ id: "f-1" })]),
      tip_like_counts: [],
    });

    const page = await fetchFeedPage({ cursor: null, categoryId: null }, client);

    expect(page.items[0].likeCount).toBe(0);
  });

  test("returns no next cursor when the page is short", async () => {
    const { client } = makeClient(feedTables([tipRow({ id: "f-1" })]));

    const page = await fetchFeedPage({ cursor: null, categoryId: null }, client);

    expect(page.nextCursor).toBeNull();
  });

  test("cuts the excerpt at 160 characters on a word boundary", async () => {
    const body =
      "A practical opening sentence that runs on so it cannot fit on a card. " +
      "Then a second sentence gives the detail that belongs on the detail screen. " +
      "And a third sentence that should never appear in the feed excerpt.";
    const { client } = makeClient(feedTables([tipRow({ body })]));

    const page = await fetchFeedPage({ cursor: null, categoryId: null }, client);

    const excerpt = page.items[0].excerpt;
    expect(excerpt.length).toBeLessThanOrEqual(160);
    expect(excerpt.endsWith(" ")).toBe(false);
    expect(body.startsWith(excerpt)).toBe(true);
    // Cut after a complete word, never mid-word.
    expect(body.charAt(excerpt.length)).toMatch(/\s/);
  });

  test("skips batch lookups when the page is empty", async () => {
    const { client, from } = makeClient(feedTables([]));

    const page = await fetchFeedPage({ cursor: null, categoryId: null }, client);

    expect(page).toEqual({ items: [], nextCursor: null });
    expect(from).toHaveBeenCalledTimes(1);
    expect(from).toHaveBeenCalledWith("tips");
  });
});
