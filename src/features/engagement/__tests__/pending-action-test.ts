import { clearPendingAction, setPendingAction, takePendingAction } from "../pending-action";

describe("pending action", () => {
  beforeEach(() => {
    clearPendingAction();
  });

  test("takePendingAction returns and clears the matching action", () => {
    setPendingAction({ type: "like", tipId: "f-1" });

    expect(takePendingAction("f-1")).toEqual({ type: "like", tipId: "f-1" });
    expect(takePendingAction("f-1")).toBeNull();
  });

  test("takePendingAction ignores an action for a different item", () => {
    setPendingAction({ type: "bookmark", tipId: "f-2" });

    expect(takePendingAction("f-1")).toBeNull();
    expect(takePendingAction("f-2")).toEqual({ type: "bookmark", tipId: "f-2" });
  });

  test("clearPendingAction drops any pending action", () => {
    setPendingAction({ type: "like", tipId: "f-1" });
    clearPendingAction();

    expect(takePendingAction("f-1")).toBeNull();
  });
});
