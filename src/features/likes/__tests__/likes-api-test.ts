import type { SupabaseClient } from "@supabase/supabase-js";

import type { Database } from "@/types/database";

import { fetchMyLikedTipIds, likeTip, unlikeTip } from "../api";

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

describe("likes api", () => {
  test("fetchMyLikedTipIds reads the Member's liked tip ids", async () => {
    const likes = makeChain({ data: [{ tip_id: "f-1" }, { tip_id: "f-2" }], error: null });
    const { client, from } = makeClient({ tip_likes: likes });

    const ids = await fetchMyLikedTipIds("u-1", client);

    expect(from).toHaveBeenCalledWith("tip_likes");
    expect(likes.select).toHaveBeenCalledWith("tip_id");
    expect(likes.eq).toHaveBeenCalledWith("member_id", "u-1");
    expect(ids).toEqual(["f-1", "f-2"]);
  });

  test("likeTip inserts a row for the Member and item", async () => {
    const likes = makeChain();
    const { client } = makeClient({ tip_likes: likes });

    await likeTip("f-1", "u-1", client);

    expect(likes.insert).toHaveBeenCalledWith({ tip_id: "f-1", member_id: "u-1" });
  });

  test("unlikeTip deletes the Member's row", async () => {
    const likes = makeChain();
    const { client } = makeClient({ tip_likes: likes });

    await unlikeTip("f-1", "u-1", client);

    expect(likes.delete).toHaveBeenCalled();
    expect(likes.eq).toHaveBeenCalledWith("tip_id", "f-1");
    expect(likes.eq).toHaveBeenCalledWith("member_id", "u-1");
  });

  test("likeTip rethrows a duplicate-like error", async () => {
    const likes = makeChain({ error: new Error("duplicate key") });
    const { client } = makeClient({ tip_likes: likes });

    await expect(likeTip("f-1", "u-1", client)).rejects.toThrow("duplicate key");
  });
});
