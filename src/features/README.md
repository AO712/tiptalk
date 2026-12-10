# Features

One directory per product feature: `src/features/<feature>/`.

Suggested internal shape, only as far as the feature needs:

```
feature/
  components/     # feature-owned UI
  hooks/          # state and side effects
  api.ts          # data access for this feature (Supabase calls)
  types.ts        # feature types
```

Rules:

- Features never import from `app/`. Route files compose features.
- Cross-feature UI belongs in `src/components/ui`; shared infrastructure in `src/lib`.
- Do not create a directory before the feature exists — empty scaffolding is not architecture.
- Feature names follow the glossary in `CONTEXT.md`.
