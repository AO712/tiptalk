# 0005. Guide Steps are rewritten at positions 1..n; no drafts, no images in the MVP

Status: accepted (2026-12-13)

## Context

Phase 04 lets a Member publish a Tip or a Guide whose Steps are added, removed, and reordered in an editor. `guide_steps` carries an **immediate** `unique (tip_id, position)` constraint, so a naive reorder that swaps two rows violates the constraint mid-transaction. Supabase exposes no transactions to the client, so a single `update ... set position = position + 1`-style shift is not available. Separately, the phase had to decide whether publishing has a draft state and whether images are in scope.

## Decision

- **Steps are replaced, never shifted.** On create, insert the parent `tips` row then its Steps at positions `1..n` in editor order; if the step insert fails, delete the just-inserted parent so a Guide is never left with zero Steps. On edit, delete the Guide's Steps and re-insert them at `1..n` in the new editor order. The constraint is satisfied at every statement because positions are always a fresh dense `1..n`.
- **No drafts.** Row existence means published. This removes any need for a `published` flag and a `published` predicate in `tip_like_counts`.
- **No images.** `image_url`, a storage bucket, and a picker are deferred to a later phase with a secured bucket.

Rejected: deferring the `unique (tip_id, position)` constraint (would complicate the cascade and per-row indexes); a partial renumber that shifts a range of rows (needs a transaction the client cannot express); a Supabase RPC for step writes (adds a security-definer surface for no integrity gain).

## Consequences

+ Reordering and the position constraint cannot conflict, on any client.
+ No draft semantics to thread through feed, detail, counts, or RLS.
+ No public storage bucket to secure in this phase.
- A failed step re-insert after a delete leaves the Guide with zero Steps for that save; the author sees the save error and can retry. Accepted over a wider surface.
- Editing a Guide rewrites all its Steps on every save (delete + insert), which is fine at the intended scale of ≤20 steps.
- Kind is fixed at creation; converting a Tip to a Guide is an out-of-scope migration, not a silent edit.
