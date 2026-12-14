# Store listing draft

Draft copy and assets for the App Store and Google Play. Submission is gated on
store accounts (see `docs/release.md`). Character counts are checked against the
current limits; keep them when editing.

## Identity

| Field | Value |
| --- | --- |
| App name | Tip Talk |
| Bundle ID / package | `com.tiptalk.app` |
| Primary category | Lifestyle (fallback: Productivity) |
| Secondary category (iOS) | Productivity |
| Content rating | Everyone / 4+ (user-generated text; no ads, no tracking) |
| Price | Free, no in-app purchases |

## Short copy

**Subtitle (iOS, 30 max):** Small tips. Big difference.

**Short description (Google Play, 80 max):** Practical tips and step-by-step guides from real people. Read free; share what works.

**Promo text (iOS, 170 max):** Unstick a drawer. Fix your rice. Bring a slow phone back. Short, useful answers from people who tried them — no accounts needed to read.

## Long description (both stores)

> **Small tips. Big difference.**
>
> Tip Talk is a quiet place for the small, practical things people learn and
> want to pass on: the ten-minute phone reset, the way to freeze ginger so it
> grates, the one habit that stops rice sticking.
>
> **Read without an account.** Open the app and browse eight everyday
> categories — Technology, Productivity, Cooking, Home & DIY, Education, Money,
> Health & Fitness, and Everyday Life. Every Tip and Guide is public.
>
> **Two formats, no filler.** A Tip is one useful idea. A Guide is an ordered
> set of steps for something that needs more than a sentence. No long intros.
>
> **Save what matters.** Sign in to like a Tip, bookmark it, and find it again
> in Saved. Publishing is member-only, so the feed stays human.
>
> **Calm by design.** Warm off-white pages, near-black type, and a single
> restrained orange accent. Built native for iOS and Android.
>
> Tip Talk is for people who want an answer, not a content strategy.

## Keywords (iOS, 100 max, comma-separated)

tips,guides,howto,life hacks,shortcuts,practical,community,diy,cooking,productivity

## What's new (1.0.0)

First release: public feed, Tips and Guides, likes, bookmarks, Saved, profiles,
and guest browsing.

## Screenshots

Capture on a recent phone at both required sizes. Keep the same order:

1. **Feed** — the public feed with categories visible; caption "Read without an account."
2. **Tip detail** — a short Tip with Like and Save; caption "One idea, no filler."
3. **Guide detail** — steps 1–3 visible; caption "Guides only as long as the task."
4. **Saved** — two saved items; caption "Keep what's useful."
5. **Create** — the authoring form with a Guide step; caption "Share what works."
6. **Profile** — initials, join date, counts, My content; caption "Your corner."

Android feature graphic (1024×500): canvas background `#FAF7F2`, "Tip Talk" in
ink `#141414`, the line "Small tips. Big difference." in accent `#C2410C`.

## Privacy summary (for App Privacy / Data safety)

- **Collected:** email address and display name (account), content the Member
  publishes, likes and bookmarks (linked to the account), crash diagnostics when
  Sentry is enabled.
- **Not collected:** location, contacts, advertising ID, browsing history.
- **Tracking:** none. No third-party ads or analytics SDKs.
- **Storage:** Supabase (hosted Postgres) for account and content data; Sentry
  for crash reports with PII scrubbed.
- **Deletion:** account deletion is **not in the MVP**. The privacy policy must
  say so and name the contact address for deletion requests, or the listing must
  wait for an account-deletion release. Decide before submitting.

## Support and legal placeholders

| Field | Value |
| --- | --- |
| Support URL | TODO — a page with a contact email |
| Marketing URL | TODO — optional |
| Privacy policy URL | TODO — required by both stores |
| Support email | TODO |

## Review notes for the stores

- Guest browsing: reviewers can read every Tip and Guide with no account.
- Demo account for review (remove before public launch or rotate):
  `maya@tiptalk.test` / `tiptalk-demo`.
- No purchases, no ads, no location permissions, no camera or photo access.
