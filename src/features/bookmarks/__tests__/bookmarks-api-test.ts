import type { SupabaseClient } from "@supabase/supabase-js";

import type { Database } from "@/types/database";

import { bookmarkTip, fetchMyBookmarkedTipIds, fetchSavedTips, unbookmarkTip } from "../api";

type Result = { data?: unknown; error?: unknown };

type Chain = Record<string, jest.Mock>;

function makeChain(result: Result = { data: null, error: null }): Chain {
  const chain: Chain = {};

  for (const method of ["select", "eq", "insert", "delete", "order", "in"]) {
    chain[method] = jest.fn(() => chain);
  }

  chain.then = jest.fn((resolve: (value: Result) => unknown) =>
    Promise.resolve(result).then(resolve),
  );

  return chain;
}

function makeClient(tables: Record<string, Chain>) {
  const from = jest.fn((table: string) => tables[table]);
  return { client: { from } as unknown as SupabaseClient<Database>, from, tables };
}

describe("bookmarks api", () => {
  test("fetchMyBookmarkedTipIds reads the Member's saved tip ids", async () => {
    const bookmarks = makeChain({ data: [{ tip_id: "f-1" }], error: null });
    const { client, from } = makeClient({ bookmarks });

    expect(await fetchMyBookmarkedTipIds("u-1", client)).toEqual(["f-1"]);
    expect(from).toHaveBeenCalledWith("bookmarks");
    expect(bookmarks.eq).toHaveBeenCalledWith("member_id", "u-1");
  });

  test("bookmarkTip inserts a row", async () => {
    const bookmarks = makeChain();
    const { client } = makeClient({ bookmarks });

    await bookmarkTip("f-1", "u-1", client);

    expect(bookmarks.insert).toHaveBeenCalledWith({ tip_id: "f-1", member_id: "u-1" });
  });

  test("unbookmarkTip deletes the Member's row", async () => {
    const bookmarks = makeChain();
    const { client } = makeClient({ bookmarks });

    await unbookmarkTip("f-1", "u-1", client);

    expect(bookmarks.delete).toHaveBeenCalled();
    expect(bookmarks.eq).toHaveBeenCalledWith("tip_id", "f-1");
    expect(bookmarks.eq).toHaveBeenCalledWith("member_id", "u-1");
  });

  test("fetchSavedTips returns card summaries in saved order, newest first", async () => {
    const bookmarks = makeChain({
      data: [
        { tip_id: "f-2", created_at: "2026-12-13T10:00:00.000Z" },
        { tip_id: "f-1", created_at: "2026-12-13T09:00:00.000Z" },
      ],
      error: null,
    });
    const tips = makeChain({
      data: [
        {
          id: "f-1",
          kind: "tip",
          title: "Freeze ginger",
          body: "Grate it frozen for fine threads.",
          category_id: "cooking",
          author_id: "u-9",
          created_at: "2026-12-12T09:00:00.000Z",
        },
        {
          id: "f-2",
          kind: "guide",
          title: "Make rice",
          body: "Rinse, measure, and leave it alone.",
          category_id: "cooking",
          author_id: "u-9",
          created_at: "2026-12-13T09:00:00.000Z",
        },
      ],
      error: null,
    });
    const categories = makeChain({ data: [{ id: "cooking", name: "Cooking" }], error: null });
    const profiles = makeChain({
      data: [{ id: "u-9", display_name: "Maya Chen" }],
      error: null,
    });
    const counts = makeChain({ data: [{ tip_id: "f-1", likes: 3 }], error: null });
    const { client, from } = makeClient({
      bookmarks,
      tips,
      categories,
      profiles,
      tip_like_counts: counts,
    });

    const saved = await fetchSavedTips("u-1", client);

    expect(from).toHaveBeenCalledWith("bookmarks");
    expect(bookmarks.order).toHaveBeenCalledWith("created_at", { ascending: false });
    expect(saved.map((item) => item.id)).toEqual(["f-2", "f-1"]);
    expect(saved[0].title).toBe("Make rice");
    expect(saved[0].kind).toBe("guide");
    expect(saved[1].excerpt).toBe("Grate it frozen for fine threads.");
    expect(saved[1].likeCount).toBe(3);
  });

  test("fetchSavedTips returns an empty list without extra lookups", async () => {
    const bookmarks = makeChain({ data: [], error: null });
    const tips = makeChain();
    const { client } = makeClient({ bookmarks, tips });

    expect(await fetchSavedTips("u-1", client)).toEqual([]);
    expect(tips.select).not.toHaveBeenCalled();
  });
});
