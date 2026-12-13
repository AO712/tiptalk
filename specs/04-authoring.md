# Phase 04: Authoring tips & guides

## Goal

Let a Member publish practical knowledge in under two minutes: create and edit a short Tip or a step-by-step Guide, choose a Category, validate cleanly, and see it in the feed immediately.

## Coordination

- Depends on: 02, 03
- Surface: `app/(tabs)/create/**`, `app/tip/edit/[id].tsx`, `src/features/editor/**`
- Complexity: hard

## Requirements

1. **Dependencies.** Install React Hook Form, `@hookform/resolvers`, and Zod — only now.
2. **Create flow.** A Create entry point (tab or prominent action) opens a form: kind toggle (Tip / Guide), title, Category picker (eight), body, and for Guides an ordered Steps editor (add, remove, reorder up/down). Save publishes immediately — no draft state. The Create tab also lists the Member's own content with Edit and Delete, so deletion is visible in feed, detail, and My content. **Decided:** no drafts in the MVP; publishing is immediate and editing is the escape hatch.
3. **Validation (Zod).** Title 3–80 characters; body 10–500 for Tips and 10–600 for Guide intros; each Step 3–280; 1–20 Steps per Guide; Category required. Messages are specific and inline; the submit button communicates invalid state.
4. **Edit & delete.** Authors can edit or delete their own Tip/Guide from the detail screen or from My content. Delete requires confirmation. Editing a Guide preserves step positions on reorder. Steps are saved as positions `1..n` in editor order, so the immediate `unique (tip_id, position)` constraint is never violated. Kind is chosen at creation and fixed on edit (converting a Tip to a Guide would discard content); title, body, Category, and Steps stay editable.
5. **Data integrity.** Mutations write through Supabase under RLS; on success invalidate the affected feed/detail queries so the change is visible without a full refresh. On failure, keep the draft in the form and show a retry.
6. **UX safeguards.** Keyboard-safe scroll, unsaved-changes guard on back, loading state on submit, and no duplicate submissions.
7. **Tests.** Zod schema unit tests for every boundary; form tests for kind switching, steps add/remove/reorder, validation messages, and a mocked successful publish; a failure path that preserves input.
8. **Images.** Deferred. No `image_url`, storage bucket, or picker in the MVP; images arrive in a later phase with a secured bucket. **Decided:** defer.

## Acceptance criteria

- [x] A Member can publish a Tip that appears in the feed with the correct Category and author.
- [x] A Member can publish a Guide with at least two Steps, and the detail screen shows them in order.
- [x] Reordering Steps in the editor persists the new order after saving and reopening.
- [x] Every Zod boundary is covered by a test: title length, body length, step count, step length, missing Category.
- [x] Saving with invalid input shows inline messages and sends no request.
- [x] Editing another Member's content is impossible in the UI and rejected by RLS if forced.
- [x] Deleting requires confirmation and removes the item from feed, detail, and My content.
- [x] A failed save preserves the entered content and offers retry.
- [x] Leaving a dirty form prompts before discarding.
- [x] `npm test` covers the schemas, the steps editor, and one success and one failure mutation path.

## Hardstop / kill criteria

- The Steps editor needs a drag-and-drop library that would add native dependencies → use up/down controls instead; confirm before adding anything native.
- Image support is confirmed but storage/RLS cannot be secured in this phase → defer images rather than ship a public bucket.

## Open questions

Resolved at build start, 2026-12-13:

- [DECIDED: images in the MVP — deferred to a later phase; no bucket or schema change now.]
- [DECIDED: drafts before publishing — none; publish directly. Row existence still means published, so `tip_like_counts` needs no published predicate.]
- [DECIDED: character limits — confirmed as written: title 3–80; Tip body 10–500; Guide intro 10–600; Step 3–280; 1–20 Steps; Category required.]
- [DECIDED: Category is editable after publish, like any other field. Kind is not editable on this phase's edit screen.]

## Out of scope

- Likes, bookmarks (05).
- Moderation, reporting, rich text, mentions.
- Scheduling or draft autosave.
