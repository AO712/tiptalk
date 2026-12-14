import type { SupabaseClient } from "@supabase/supabase-js";

import type { Database } from "@/types/database";

import { fetchProfile, fetchProfileStats, updateDisplayName } from "../api";

type Result = { data?: unknown; error?: unknown };
type Chain = Record<string, jest.Mock>;

function makeChain(result: Result = { data: null, error: null }): Chain {
  const chain: Chain = {};

  for (const method of ["select", "eq", "in", "update", "single", "order", "limit"]) {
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

describe("profile api", () => {
  test("fetchProfile maps the Profile row, including the join date", async () => {
    const profiles = makeChain({
      data: {
        id: "u-1",
        display_name: "  Maya Chen  ",
        avatar_url: null,
        created_at: "2026-12-13T09:00:00.000Z",
      },
      error: null,
    });
    const { client, from } = makeClient({ profiles });

    const profile = await fetchProfile("u-1", client);

    expect(from).toHaveBeenCalledWith("profiles");
    expect(profiles.select).toHaveBeenCalledWith("id, display_name, avatar_url, created_at");
    expect(profiles.eq).toHaveBeenCalledWith("id", "u-1");
    expect(profiles.single).toHaveBeenCalled();
    expect(profile).toEqual({
      id: "u-1",
      displayName: "Maya Chen",
      avatarUrl: null,
      joinedAt: "2026-12-13T09:00:00.000Z",
    });
  });

  test("fetchProfile rethrows a read error", async () => {
    const profiles = makeChain({ error: new Error("offline") });
    const { client } = makeClient({ profiles });

    await expect(fetchProfile("u-1", client)).rejects.toThrow("offline");
  });

  test("fetchProfileStats counts the Member's tips and sums their likes", async () => {
    const tips = makeChain({ data: [{ id: "f-1" }, { id: "f-2" }], error: null });
    const counts = makeChain({
      data: [
        { tip_id: "f-1", likes: 3 },
        { tip_id: "f-2", likes: 2 },
      ],
      error: null,
    });
    const { client, from } = makeClient({ tips, tip_like_counts: counts });

    const stats = await fetchProfileStats("u-1", client);

    expect(from).toHaveBeenCalledWith("tips");
    expect(tips.select).toHaveBeenCalledWith("id");
    expect(tips.eq).toHaveBeenCalledWith("author_id", "u-1");
    expect(from).toHaveBeenCalledWith("tip_like_counts");
    expect(counts.select).toHaveBeenCalledWith("likes");
    expect(counts.in).toHaveBeenCalledWith("tip_id", ["f-1", "f-2"]);
    expect(stats).toEqual({ itemCount: 2, likesReceived: 5 });
  });

  test("fetchProfileStats skips the counts read when the Member has no tips", async () => {
    const tips = makeChain({ data: [], error: null });
    const { client, from } = makeClient({ tips });

    const stats = await fetchProfileStats("u-1", client);

    expect(stats).toEqual({ itemCount: 0, likesReceived: 0 });
    expect(from).not.toHaveBeenCalledWith("tip_like_counts");
  });

  test("fetchProfileStats treats a null count as zero", async () => {
    const tips = makeChain({ data: [{ id: "f-1" }], error: null });
    const counts = makeChain({ data: [{ tip_id: "f-1", likes: null }], error: null });
    const { client } = makeClient({ tips, tip_like_counts: counts });

    await expect(fetchProfileStats("u-1", client)).resolves.toEqual({
      itemCount: 1,
      likesReceived: 0,
    });
  });

  test("updateDisplayName trims and writes only the name column", async () => {
    const profiles = makeChain({ data: [{ id: "u-1" }], error: null });
    const { client } = makeClient({ profiles });

    await updateDisplayName("u-1", "  Noah Idris  ", client);

    expect(profiles.update).toHaveBeenCalledWith({ display_name: "Noah Idris" });
    expect(profiles.eq).toHaveBeenCalledWith("id", "u-1");
    expect(profiles.select).toHaveBeenCalledWith("id");
  });

  test("updateDisplayName throws when the row no longer exists", async () => {
    const profiles = makeChain({ data: [], error: null });
    const { client } = makeClient({ profiles });

    await expect(updateDisplayName("u-1", "Noah", client)).rejects.toThrow(
      "This profile no longer exists.",
    );
  });

  test("updateDisplayName rethrows a write error", async () => {
    const profiles = makeChain({ error: new Error("denied") });
    const { client } = makeClient({ profiles });

    await expect(updateDisplayName("u-1", "Noah", client)).rejects.toThrow("denied");
  });
});
