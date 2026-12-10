# 0001. Expo SDK 58 + React Native 0.88 + NativeWind 4 + Supabase

Status: accepted (2026-12-11)

## Context

Tip Talk is a cross-platform community app targeting iOS and Android. The repository already carried an Expo scaffold on SDK 58.1.2 / RN 0.88.2 / React 19.3.0 with Expo Router, and NativeWind 4.2.7 configuration had been started. The product needs a backend with authentication and row-level access rules, and the team wants a single TypeScript stack with minimal custom native code. Alternatives considered: bare React Native (more native control, slower to ship, more maintenance), Flutter (different language/ecosystem), and a self-hosted Node API (more infrastructure to own).

## Decision

Stay on Expo SDK 58 with Expo Router for navigation, NativeWind 4 for styling, and Supabase for auth/database/storage. Native builds are generated and configured through CNG (`app.json` + config plugins), not checked-in native projects. Pin Expo-managed packages through `npx expo install` so versions stay SDK-compatible.

## Consequences

+ One language and one toolchain; over-the-air JS updates; no local Xcode/Android Studio requirement for day-to-day work.
+ Supabase supplies auth and Postgres with RLS in one service; no separate API tier for the MVP.
- Expo and NativeWind move quickly; every SDK upgrade needs a docs check before touching config.
- NativeWind 4 with RN 0.88/Reanimated 4 must be validated in Phase 00; if incompatible, the fix is an SDK-compatible version, not a styling rewrite.
- RLS becomes the security boundary; policy review is mandatory on every migration.
