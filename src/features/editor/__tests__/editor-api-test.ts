import type { SupabaseClient } from "@supabase/supabase-js";

import type { Database } from "@/types/database";

import { createTip, deleteTip, fetchMyTips, updateTip } from "../api";
import type { EditorPayload } from "../schema";

type Result = { data?: unknown; error?: unknown };

type Table = {
  select: jest.Mock;
  eq: jest.Mock;
  order: jest.Mock;
  in: jest.Mock;
  insert: jest.Mock;
  update: jest.Mock;
  delete: jest.Mock;
  single: jest.Mock;
  maybeSingle: jest.Mock;
  then: jest.Mock;
};

function makeTable(result: Result = { data: null, error: null }): Table {
  const table = {} as Table;

  Object.assign(table, {
    select: jest.fn(() => table),
    eq: jest.fn(() => table),
    order: jest.fn(() => table),
    in: jest.fn(() => table),
    insert: jest.fn(() => table),
    update: jest.fn(() => table),
    delete: jest.fn(() => table),
    single: jest.fn(async () => result),
    maybeSingle: jest.fn(async () => result),
    then: jest.fn((resolve: (value: Result) => unknown) => Promise.resolve(result).then(resolve)),
  });

  return table;
}

function makeClient(tables: Record<string, Table>) {
  const from = jest.fn((table: string) => tables[table]);
  return { client: { from } as unknown as SupabaseClient<Database>, from, tables };
}

function payload(overrides: Partial<EditorPayload> = {}): EditorPayload {
  return {
    kind: "guide",
    title: "Make rice",
    categoryId: "cooking",
    body: "Rinse, measure, and leave it alone.",
    steps: ["Rinse the rice", "Cover with water"],
    ...overrides,
  };
}

describe("createTip", () => {
  test("inserts the Tip then its Steps at positions 1..n", async () => {
    const tips = makeTable({ data: { id: "f-9" }, error: null });
    const steps = makeTable();
    const { client, from } = makeClient({ tips, guide_steps: steps });

    const id = await createTip(payload(), "u-1", client);

    expect(id).toBe("f-9");
    expect(from).toHaveBeenNthCalledWith(1, "tips");
    expect(from).toHaveBeenNthCalledWith(2, "guide_steps");
    expect(tips.insert).toHaveBeenCalledWith({
      author_id: "u-1",
      category_id: "cooking",
      kind: "guide",
      title: "Make rice",
      body: "Rinse, measure, and leave it alone.",
    });
    expect(tips.select).toHaveBeenCalledWith("id");
    expect(steps.insert).toHaveBeenCalledWith([
      { tip_id: "f-9", position: 1, body: "Rinse the rice" },
      { tip_id: "f-9", position: 2, body: "Cover with water" },
    ]);
  });

  test("inserts no Steps for a Tip", async () => {
    const tips = makeTable({ data: { id: "f-9" }, error: null });
    const steps = makeTable();
    const { client } = makeClient({ tips, guide_steps: steps });

    await createTip(payload({ kind: "tip", steps: [] }), "u-1", client);

    expect(steps.insert).not.toHaveBeenCalled();
  });

  test("deletes the orphaned Tip and rethrows when Steps fail", async () => {
    const tips = makeTable({ data: { id: "f-9" }, error: null });
    const steps = makeTable({ error: new Error("steps failed") });
    const { client } = makeClient({ tips, guide_steps: steps });

    await expect(createTip(payload(), "u-1", client)).rejects.toThrow("steps failed");

    expect(tips.delete).toHaveBeenCalled();
    expect(tips.eq).toHaveBeenCalledWith("id", "f-9");
  });
});

describe("updateTip", () => {
  test("updates the fields and replaces Guide Steps in their new order", async () => {
    const tips = makeTable({ data: [{ id: "f-9" }], error: null });
    const steps = makeTable();
    const { client } = makeClient({ tips, guide_steps: steps });

    await updateTip("f-9", payload({ steps: ["Cover with water", "Rinse the rice"] }), client);

    expect(tips.update).toHaveBeenCalledWith({
      category_id: "cooking",
      title: "Make rice",
      body: "Rinse, measure, and leave it alone.",
    });
    expect(tips.eq).toHaveBeenCalledWith("id", "f-9");
    expect(steps.delete).toHaveBeenCalled();
    expect(steps.eq).toHaveBeenCalledWith("tip_id", "f-9");
    expect(steps.insert).toHaveBeenCalledWith([
      { tip_id: "f-9", position: 1, body: "Cover with water" },
      { tip_id: "f-9", position: 2, body: "Rinse the rice" },
    ]);
  });

  test("leaves Steps untouched when a Tip is edited", async () => {
    const tips = makeTable({ data: [{ id: "f-9" }], error: null });
    const steps = makeTable();
    const { client } = makeClient({ tips, guide_steps: steps });

    await updateTip("f-9", payload({ kind: "tip", steps: [] }), client);

    expect(steps.delete).not.toHaveBeenCalled();
    expect(steps.insert).not.toHaveBeenCalled();
  });

  test("rejects an update that the database refused to touch", async () => {
    const tips = makeTable({ data: [], error: null });
    const steps = makeTable();
    const { client } = makeClient({ tips, guide_steps: steps });

    await expect(updateTip("f-9", payload(), client)).rejects.toThrow("This tip no longer exists.");
  });

  test("does not replace Steps when the Tip update fails", async () => {
    const tips = makeTable({ error: new Error("update failed") });
    const steps = makeTable();
    const { client } = makeClient({ tips, guide_steps: steps });

    await expect(updateTip("f-9", payload(), client)).rejects.toThrow("update failed");
    expect(steps.delete).not.toHaveBeenCalled();
  });
});

describe("deleteTip", () => {
  test("deletes the Tip by id", async () => {
    const tips = makeTable();
    const { client } = makeClient({ tips });

    await deleteTip("f-9", client);

    expect(tips.delete).toHaveBeenCalled();
    expect(tips.eq).toHaveBeenCalledWith("id", "f-9");
  });

  test("rethrows a delete error", async () => {
    const tips = makeTable({ error: new Error("delete failed") });
    const { client } = makeClient({ tips });

    await expect(deleteTip("f-9", client)).rejects.toThrow("delete failed");
  });
});

describe("fetchMyTips", () => {
  test("reads the author's Tips newest first and maps Category names", async () => {
    const tips = makeTable({
      data: [
        {
          id: "f-2",
          kind: "guide",
          title: "Make rice",
          category_id: "cooking",
          created_at: "2026-12-13T10:00:00.000Z",
        },
        {
          id: "f-1",
          kind: "tip",
          title: "Freeze ginger",
          category_id: "cooking",
          created_at: "2026-12-12T10:00:00.000Z",
        },
      ],
      error: null,
    });
    const categories = makeTable({ data: [{ id: "cooking", name: "Cooking" }], error: null });
    const { client } = makeClient({ tips, categories });

    const mine = await fetchMyTips("u-1", client);

    expect(tips.eq).toHaveBeenCalledWith("author_id", "u-1");
    expect(tips.order).toHaveBeenCalledWith("created_at", { ascending: false });
    expect(mine).toEqual([
      {
        id: "f-2",
        kind: "guide",
        title: "Make rice",
        categoryName: "Cooking",
        createdAt: "2026-12-13T10:00:00.000Z",
      },
      {
        id: "f-1",
        kind: "tip",
        title: "Freeze ginger",
        categoryName: "Cooking",
        createdAt: "2026-12-12T10:00:00.000Z",
      },
    ]);
  });

  test("returns an empty list without a Category lookup", async () => {
    const tips = makeTable({ data: [], error: null });
    const categories = makeTable();
    const { client } = makeClient({ tips, categories });

    expect(await fetchMyTips("u-1", client)).toEqual([]);
    expect(categories.select).not.toHaveBeenCalled();
  });
});
