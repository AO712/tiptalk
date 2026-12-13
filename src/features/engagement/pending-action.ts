/**
 * A Visitor's like/bookmark intent, held until they finish signing in. A tiny
 * module-level ref — no global store — so the "return completes the original
 * action" flow stays a single value that survives navigation without any
 * library.
 */
export type PendingAction = {
  type: "like" | "bookmark";
  tipId: string;
};

let pending: PendingAction | null = null;

export function setPendingAction(action: PendingAction): void {
  pending = action;
}

/** Returns and clears the pending action if it targets this item. */
export function takePendingAction(tipId: string): PendingAction | null {
  if (pending && pending.tipId === tipId) {
    const action = pending;
    pending = null;
    return action;
  }

  return null;
}

export function clearPendingAction(): void {
  pending = null;
}
