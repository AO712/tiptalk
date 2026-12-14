# Roadmap

## Current state (2026-12-11)

Brownfield adoption of pstack into a working Expo scaffold.

- Expo SDK **58.1.2**, React Native **0.88.2**, React **19.3.0**; TypeScript strict already enabled.
- Expo Router at `app/` (moved from `src/app/` in uncommitted work); `src/` currently empty of routes.
- NativeWind **4.2.7** partially wired: babel/metro/tailwind config and `global.css` exist, but `global.css` is not imported and no screen uses `className`.
- Later-phase packages installed ahead of need (TanStack Query, Zustand, RHF, Zod, date-fns, lucide, image-picker, notifications, haptics, file-system).
- No ESLint, no Prettier, no env handling, no `.env.example`, no CI, no tests, no Supabase project.
- No Android SDK or iOS simulator on this machine (Windows); device checks limited to Metro/web/Expo Go where available.

The Phase 00 spec records the foundation gap; phases 01–07 are the forward product map. No product features are implemented until Phase 00 closes.

**Phase 00 is complete** (2026-12-11) — see [docs/phase-0-summary.md](docs/phase-0-summary.md) for checks run, review findings, and the device-verification gaps.

**Phase 01 is complete** (2026-12-11) — hosted Supabase schema, RLS, seed, generated types, and 85 pgTAP assertions. See [docs/phase-1-summary.md](docs/phase-1-summary.md). Dockerless deviation from the spec is recorded there and in [docs/supabase.md](docs/supabase.md).

**Phase 02 is complete** (closed 2026-12-12) — email/password auth, session restore, routing guard, profile repair, and 43 app tests. Review findings were fixed in a second pass. See [docs/phase-2-summary.md](docs/phase-2-summary.md) and [ADR 0004](docs/adr/0004-email-password-auth-pkce.md). **Two acceptance criteria remain open as external blockers:** sign-up confirmation and reset delivery need Supabase SMTP; everything they depend on is tested.

**Phase 03 is complete** (2026-12-12) — public feed with cursor pagination, Category filter, Tip/Guide detail, read-only like counts, and offline/stale states; 95 app tests and 98 pgTAP assertions. Review findings were fixed in a second pass. See [docs/phase-3-summary.md](docs/phase-3-summary.md).

**Phase 04 is complete** (2026-12-13) — Tip/Guide authoring with Zod validation, a Steps editor, immediate publish, My content, and author-only edit/delete; 175 app tests and 110 pgTAP assertions. See [ADR 0005](docs/adr/0005-authoring-steps-no-drafts-no-images.md) and [specs/04-authoring.md](specs/04-authoring.md).

**Phase 05 is complete** (2026-12-13) — optimistic likes and bookmarks on cards and detail, a Saved tab, and a signed-out → sign-in → auto-complete flow; 213 app tests. No database change (the likes/bookmarks schema and RLS already existed). See [ADR 0006](docs/adr/0006-engagement-server-state.md) and [specs/05-engagement.md](specs/05-engagement.md).

**Phase 06 is complete** (2026-12-15) - a self-only Profile tab with initials, join date, published/likes-received counts, inline name editing, the moved My content list, and sign-out that clears the query cache and returns to the public feed; 239 app tests. No database change (likes received is an on-read aggregate over `tip_like_counts`). See [ADR 0007](docs/adr/0007-profile-stats-and-signout.md) and [specs/06-profile.md](specs/06-profile.md).

**Phase 07 is complete** (2026-12-15) - hardening & release readiness: Sentry crash reporting (DSN-guarded, PII scrubbed, source maps wired), dev-only performance marks, an accessibility pass (labels + 44pt targets, accent darkened to `#C2410C` for WCAG AA), a live RLS audit (`docs/rls-audit.md`, 15 pgTAP assertions), seven Maestro flows, `eas.json` + `com.tiptalk.app` identifiers, and store/checklist docs. 37 suites · 272 app tests; 9 files · 125 DB assertions. Three hardstops fired and are recorded, not faked: the Sentry live event (no DSN), the Maestro run (no device tooling on this machine), and EAS builds (no account). See [specs/07-hardening.md](specs/07-hardening.md) and [docs/phase-7-summary.md](docs/phase-7-summary.md).

## Phases

| Phase | Name | Status | In MVP | Spec |
|---|---|---|---|---|
| 00 | Project foundation | done | yes | [specs/00-foundation.md](specs/00-foundation.md) |
| 01 | Data model & access rules | done | yes | [specs/01-data-model.md](specs/01-data-model.md) |
| 02 | Authentication | done | yes | [specs/02-auth.md](specs/02-auth.md) |
| 03 | Public browsing | done | yes | [specs/03-browsing.md](specs/03-browsing.md) |
| 04 | Authoring tips & guides | done | yes | [specs/04-authoring.md](specs/04-authoring.md) |
| 05 | Likes & bookmarks | done | yes | [specs/05-engagement.md](specs/05-engagement.md) |
| 06 | Profile & my content | done | yes | [specs/06-profile.md](specs/06-profile.md) |
| 07 | Hardening & release | done | no | [specs/07-hardening.md](specs/07-hardening.md) |

## MVP boundary

**Phases 00–06.** A Visitor can browse and read; a Member can join, publish a Tip or Guide, like, bookmark, and manage their own content. Phase 07 (observability, E2E, store readiness, performance) is post-MVP.

## Dependency shape

```
00 → 01 → 02 → 04 → 06
        ↘ 03 → 05 ↗
```

- 03 needs only 01 (no auth), so browsing can build alongside 02.
- 04, 05, and 06 are independent of each other once 02/03 land; they can run in a parallel wave when their Surfaces stay disjoint.

## Deferred dependencies

Removed as part of Phase 00 to honor "no anticipated dependencies"; reinstall per phase with `npx expo install` (or `npm install` for pure-JS packages) when the phase that needs them starts.

| Package | Needed by |
|---|---|
| `@tanstack/react-query` | 03 |
| `zustand` | only if a phase proves it needs client global state (not planned) |
| `react-hook-form`, `@hookform/resolvers`, `zod` | 04 |
| `lucide-react-native` | 03 |
| `date-fns` | 03 (relative timestamps) |
| `expo-image-picker` | 04, if image upload is confirmed |
| `expo-notifications` | unplanned |
| `expo-haptics` | 05, optional polish |
| `expo-file-system` | 04, if image upload is confirmed |
| `expo-device` | unplanned |

## Open product questions

Carried as `[OPEN: ...]` markers in the phase specs and raised when that phase starts:

- ~~Public like counts.~~ **Resolved by Phase 03:** `tip_like_counts` security-definer view exposes counts only; `tip_likes` stays private.
- ~~Step reordering.~~ **Resolved by Phase 04:** Guide Steps are replaced by delete-then-insert at positions `1..n` in editor order, so the immediate `unique (tip_id, position)` constraint holds at every statement.
- Release hygiene. Remove or rotate the seeded demo accounts (`maya@tiptalk.test`, `noah@tiptalk.test`, password `tiptalk-demo`) before any production build — Phase 07 gate.
- ~~Feed ordering.~~ **Decided:** newest first (`created_at desc, id desc`), no ranking.
- ~~Images on tips/guides~~ — **deferred by Phase 04:** no `image_url`, bucket, or picker in the MVP; a later phase with a secured bucket.
- ~~Drafts before publishing~~ — **decided in Phase 04:** none; publishing is immediate and row existence means published.
- ~~Public profiles (viewing other Members)~~ — **deferred by Phase 06:** the Profile tab is self-only; author names stay plain text.

## Unplanned ideas

Search, comments, following, push notifications, moderation tooling, tags, trending. Parked; not spec'd.
