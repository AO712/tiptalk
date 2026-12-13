import { QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook } from "@testing-library/react-native";
import type { PropsWithChildren } from "react";

import { createQueryClient } from "@/lib/query-client";

import { createTip, deleteTip, updateTip } from "../api";
import { useDeleteTip, usePublishTip, useUpdateTip } from "../queries";
import type { EditorPayload } from "../schema";

jest.mock("../api", () => ({
  createTip: jest.fn(),
  updateTip: jest.fn(),
  deleteTip: jest.fn(),
  fetchMyTips: jest.fn(),
}));

const mockCreate = createTip as jest.Mock;
const mockUpdate = updateTip as jest.Mock;
const mockDelete = deleteTip as jest.Mock;

const payload: EditorPayload = {
  kind: "tip",
  title: "Freeze ginger",
  categoryId: "cooking",
  body: "Grate it frozen for fine threads.",
  steps: [],
};

function setup() {
  const client = createQueryClient();
  const invalidate = jest.spyOn(client, "invalidateQueries");
  const remove = jest.spyOn(client, "removeQueries");
  const wrapper = ({ children }: PropsWithChildren) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );

  return { client, invalidate, remove, wrapper };
}

beforeEach(() => {
  jest.clearAllMocks();
  mockCreate.mockResolvedValue("f-9");
  mockUpdate.mockResolvedValue(undefined);
  mockDelete.mockResolvedValue(undefined);
});

test("a publish invalidates the feed and My content", async () => {
  const { invalidate, wrapper } = setup();
  const { result } = await renderHook(() => usePublishTip("u-1"), { wrapper });

  await act(async () => {
    await result.current.mutateAsync(payload);
  });

  expect(mockCreate).toHaveBeenCalledWith(payload, "u-1");
  expect(invalidate).toHaveBeenCalledWith({ queryKey: ["feed"] });
  expect(invalidate).toHaveBeenCalledWith({ queryKey: ["my-content"] });
});

test("an edit invalidates the feed, the edited detail, and My content", async () => {
  const { invalidate, wrapper } = setup();
  const { result } = await renderHook(() => useUpdateTip("f-9"), { wrapper });

  await act(async () => {
    await result.current.mutateAsync(payload);
  });

  expect(mockUpdate).toHaveBeenCalledWith("f-9", payload);
  expect(invalidate).toHaveBeenCalledWith({ queryKey: ["feed"] });
  expect(invalidate).toHaveBeenCalledWith({ queryKey: ["tips", "detail", "f-9"] });
  expect(invalidate).toHaveBeenCalledWith({ queryKey: ["my-content"] });
});

test("a delete drops the cached detail and invalidates the feed and My content", async () => {
  const { invalidate, remove, wrapper } = setup();
  const { result } = await renderHook(() => useDeleteTip(), { wrapper });

  await act(async () => {
    await result.current.mutateAsync("f-9");
  });

  expect(mockDelete).toHaveBeenCalledWith("f-9");
  expect(remove).toHaveBeenCalledWith({ queryKey: ["tips", "detail", "f-9"] });
  expect(invalidate).toHaveBeenCalledWith({ queryKey: ["feed"] });
  expect(invalidate).toHaveBeenCalledWith({ queryKey: ["my-content"] });
});
